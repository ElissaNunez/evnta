-- ============================================================
-- EVNTA 002 - Núcleo de autenticación y perfiles
-- Roles normalizados: 'cliente' | 'proveedor' | 'admin' (español, único estándar)
-- Correcciones sobre versiones anteriores:
--   * Trigger EXCEPTION-safe: un fallo NUNCA bloquea el registro.
--   * Perfil creado ÚNICAMENTE por el trigger (el frontend nunca inserta).
--   * PII protegida: email/teléfono no son públicos; vista public_profiles limitada.
--   * Migración desde esquemas legacy: client->cliente, provider->proveedor.
-- ============================================================

-- Tabla de auditoría (append-only)
CREATE TABLE IF NOT EXISTS public.audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id UUID,
    action TEXT NOT NULL,
    entity TEXT NOT NULL,
    entity_id TEXT,
    metadata JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "audit admin read" ON public.audit_logs;
CREATE POLICY "audit admin read" ON public.audit_logs
    FOR SELECT TO authenticated USING (public.is_admin());
-- Sin políticas de INSERT/UPDATE/DELETE para authenticated: solo service_role escribe.

-- Perfiles de usuario
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT,
    city TEXT,
    state TEXT,
    avatar_url TEXT,
    role TEXT NOT NULL DEFAULT 'cliente' CHECK (role IN ('cliente', 'proveedor', 'admin')),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

DROP TRIGGER IF EXISTS trg_profiles_guard_role ON public.profiles;
CREATE TRIGGER trg_profiles_guard_role BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.guard_role_change();

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "profiles_select_own_or_admin" ON public.profiles;
CREATE POLICY "profiles_select_own_or_admin" ON public.profiles
    FOR SELECT TO authenticated USING (id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "profiles_insert_own" ON public.profiles;
CREATE POLICY "profiles_insert_own" ON public.profiles
    FOR INSERT TO authenticated WITH CHECK (id = auth.uid() AND role IN ('cliente', 'proveedor'));

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own" ON public.profiles
    FOR UPDATE TO authenticated USING (id = auth.uid() OR public.is_admin());

-- Vista pública LIMITADA: jamás expone email ni teléfono.
-- La vista corre con permisos del dueño (bypass RLS) y expone solo columnas seguras.
CREATE OR REPLACE VIEW public.public_profiles AS
    SELECT id, name, avatar_url, city, state FROM public.profiles;
GRANT SELECT ON public.public_profiles TO anon, authenticated;

-- ============================================================
-- TRIGGER de registro: ÚNICA fuente de creación de perfil.
-- Idempotente (ON CONFLICT) y EXCEPTION-safe:
-- si algo falla, registra en audit_logs y deja pasar al usuario.
-- ============================================================
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_role TEXT;
  v_name TEXT;
BEGIN
  v_role := COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'role', ''), 'cliente');
  IF v_role NOT IN ('cliente', 'proveedor') THEN
    v_role := 'cliente';  -- jamás se auto-asigna 'admin' desde el registro público
  END IF;
  v_name := COALESCE(NULLIF(NEW.raw_user_meta_data ->> 'name', ''), split_part(NEW.email, '@', 1));

  INSERT INTO public.profiles (id, email, name, role)
  VALUES (NEW.id, NEW.email, v_name, v_role)
  ON CONFLICT (id) DO UPDATE SET email = EXCLUDED.email;

  IF v_role = 'proveedor' THEN
    INSERT INTO public.providers (user_id, business_name)
    VALUES (NEW.id, v_name)
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- El registro del usuario NUNCA falla por el trigger.
  INSERT INTO public.audit_logs (actor_id, action, entity, entity_id, metadata)
  VALUES (NEW.id, 'auth_trigger_error', 'profiles', NEW.id::text,
          jsonb_build_object('error', SQLERRM, 'severity', 'critical'));
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- MIGRACIÓN DESDE ESQUEMAS LEGACY (si existen datos previos):
--   UPDATE public.profiles SET role = 'cliente'    WHERE role = 'client';
--   UPDATE public.profiles SET role = 'proveedor'  WHERE role = 'provider';
--   UPDATE public.profiles SET role = 'admin'      WHERE role = 'admin';
-- Ejecutar una sola vez, antes de habilitar la app en producción.
-- ============================================================
