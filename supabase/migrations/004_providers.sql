-- ============================================================
-- EVNTA 004 - Proveedores
-- Correcciones sobre versiones anteriores:
--   * Teléfono/email NO son públicos por defecto: lectura pública vía vista
--     limitada + RPC de contacto condicionada a show_contact_publicly.
--   * subcategories TEXT[] legacy se normaliza en tabla puente provider_subcategories.
--   * plan y commission_rate quedan administrables (Fase 4 los usa con reglas).
-- ============================================================
CREATE TABLE IF NOT EXISTS public.providers (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
    business_name TEXT NOT NULL,
    description TEXT,
    category TEXT,                       -- categoría principal (legacy; la verdad es la tabla puente)
    city TEXT,
    state TEXT,
    address TEXT,
    phone TEXT,
    email TEXT,
    website TEXT,
    instagram TEXT,
    logo_url TEXT,
    cover_image_url TEXT,
    show_contact_publicly BOOLEAN NOT NULL DEFAULT false,
    rating NUMERIC(3,2) NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
    reviews_count INTEGER NOT NULL DEFAULT 0,
    is_verified BOOLEAN NOT NULL DEFAULT false,
    is_active BOOLEAN NOT NULL DEFAULT true,
    plan TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'professional', 'enterprise')),
    commission_rate NUMERIC(4,2) NOT NULL DEFAULT 10.00,
    trial_active BOOLEAN NOT NULL DEFAULT true,
    trial_ends_at TIMESTAMPTZ DEFAULT (NOW() + INTERVAL '30 days'),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

DROP TRIGGER IF EXISTS trg_providers_updated_at ON public.providers;
CREATE TRIGGER trg_providers_updated_at BEFORE UPDATE ON public.providers
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TABLE IF NOT EXISTS public.provider_subcategories (
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    subcategory_id TEXT NOT NULL REFERENCES public.subcategories(id) ON UPDATE CASCADE ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    PRIMARY KEY (provider_id, subcategory_id)
);
CREATE INDEX IF NOT EXISTS idx_provider_subcat_sub ON public.provider_subcategories(subcategory_id);

-- Vista pública del directorio: SIN teléfono ni email.
CREATE OR REPLACE VIEW public.providers_public AS
SELECT
    p.id, p.user_id, p.business_name, p.description, p.category, p.city, p.state,
    p.website, p.instagram, p.logo_url, p.cover_image_url,
    p.rating, p.reviews_count, p.is_verified, p.plan, p.created_at
FROM public.providers p
WHERE p.is_active = true;
GRANT SELECT ON public.providers_public TO anon, authenticated;

-- Contacto: solo si el proveedor lo hizo público, o el propio proveedor, o admin.
CREATE OR REPLACE FUNCTION public.get_provider_contact(p_provider_id UUID)
RETURNS TABLE (phone TEXT, email TEXT)
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT p.phone, p.email
  FROM public.providers p
  WHERE p.id = p_provider_id
    AND (p.show_contact_publicly OR p.user_id = auth.uid() OR public.is_admin());
END;
$$;

ALTER TABLE public.providers ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "providers_select_own_or_admin" ON public.providers;
CREATE POLICY "providers_select_own_or_admin" ON public.providers
    FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());

DROP POLICY IF EXISTS "providers_insert_own" ON public.providers;
CREATE POLICY "providers_insert_own" ON public.providers
    FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "providers_update_own" ON public.providers;
CREATE POLICY "providers_update_own" ON public.providers
    FOR UPDATE TO authenticated
    USING (user_id = auth.uid() OR public.is_admin())
    WITH CHECK (user_id = auth.uid() OR public.is_admin());
-- Nota: is_verified/plan/commission_rate solo los modifica el admin (guardia de columna, Fase 5).

ALTER TABLE public.provider_subcategories ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "psub_public_read" ON public.provider_subcategories;
CREATE POLICY "psub_public_read" ON public.provider_subcategories FOR SELECT USING (true);
DROP POLICY IF EXISTS "psub_own_write" ON public.provider_subcategories;
CREATE POLICY "psub_own_write" ON public.provider_subcategories
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid()));

CREATE INDEX IF NOT EXISTS idx_providers_city ON public.providers(city);
CREATE INDEX IF NOT EXISTS idx_providers_state ON public.providers(state);
CREATE INDEX IF NOT EXISTS idx_providers_rating ON public.providers(rating DESC);
CREATE INDEX IF NOT EXISTS idx_providers_active ON public.providers(is_active);
CREATE INDEX IF NOT EXISTS idx_providers_user_id ON public.providers(user_id);
