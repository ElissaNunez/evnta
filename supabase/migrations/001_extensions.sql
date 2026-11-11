-- ============================================================
-- EVNTA 001 - Extensiones y funciones helper
-- Idempotente. Ejecutar primero.
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto;
CREATE EXTENSION IF NOT EXISTS pg_trgm;

-- Función: ¿es el usuario actual administrador?
-- SECURITY DEFINER + STABLE: evita recursión RLS y se evalúa una vez por consulta.
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$;

-- Función: mantiene updated_at al día (usada por triggers de tablas).
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Regla: ningún usuario autenticado puede auto-asignarse el rol admin.
-- Los admins solo se promueven por SQL manual o funciones con service_role.
CREATE OR REPLACE FUNCTION public.guard_role_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND NEW.role IS DISTINCT FROM OLD.role
     AND auth.role() = 'authenticated'
     AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'No autorizado para cambiar el rol de usuario';
  END IF;
  RETURN NEW;
END;
$$;
