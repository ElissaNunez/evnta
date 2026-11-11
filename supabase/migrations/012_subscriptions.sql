-- ============================================================
-- EVNTA 012 - Suscripciones administrables
-- Planes editables desde el admin (precio, comisión, límites).
-- El plan activo del proveedor vive en providers.plan (fuente de verdad
-- para comisiones); subscriptions conserva el historial por periodo.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.subscription_plans (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE CHECK (code IN ('free', 'professional', 'enterprise')),
    name TEXT NOT NULL,
    description TEXT,
    price_monthly NUMERIC(10,2) NOT NULL DEFAULT 0 CHECK (price_monthly >= 0),
    commission_percent NUMERIC(4,2) NOT NULL DEFAULT 10,
    max_categories INTEGER,
    featured_in_search BOOLEAN NOT NULL DEFAULT false,
    priority_support BOOLEAN NOT NULL DEFAULT false,
    trial_days INTEGER NOT NULL DEFAULT 30,
    is_active BOOLEAN NOT NULL DEFAULT true,
    display_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

INSERT INTO public.subscription_plans (code, name, description, price_monthly, commission_percent, max_categories, featured_in_search, priority_support, trial_days, display_order) VALUES
    ('free', 'Free', 'Para empezar a recibir solicitudes de cotización.', 0, 10.00, 1, false, false, 30, 1),
    ('professional', 'Professional', 'Para proveedores en crecimiento: más visibilidad y menor comisión.', 499, 6.00, NULL, true, false, 30, 2),
    ('enterprise', 'Enterprise', 'Para operaciones serias: visibilidad total, comisión mínima y soporte prioritario.', 1499, 3.00, NULL, true, true, 30, 3)
ON CONFLICT (code) DO UPDATE SET
    name = EXCLUDED.name, description = EXCLUDED.description, price_monthly = EXCLUDED.price_monthly,
    commission_percent = EXCLUDED.commission_percent, max_categories = EXCLUDED.max_categories,
    featured_in_search = EXCLUDED.featured_in_search, priority_support = EXCLUDED.priority_support,
    trial_days = EXCLUDED.trial_days, display_order = EXCLUDED.display_order;

CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    plan_code TEXT NOT NULL REFERENCES public.subscription_plans(code) ON UPDATE CASCADE,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('trialing', 'active', 'past_due', 'cancelled')),
    stripe_subscription_id TEXT UNIQUE,
    current_period_start TIMESTAMPTZ,
    current_period_end TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

DROP TRIGGER IF EXISTS trg_subs_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subs_updated_at BEFORE UPDATE ON public.subscriptions
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.subscription_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "plans_public_read" ON public.subscription_plans;
CREATE POLICY "plans_public_read" ON public.subscription_plans FOR SELECT USING (true);
DROP POLICY IF EXISTS "plans_admin_write" ON public.subscription_plans;
CREATE POLICY "plans_admin_write" ON public.subscription_plans
    FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "subs_own_read" ON public.subscriptions;
CREATE POLICY "subs_own_read" ON public.subscriptions FOR SELECT TO authenticated
    USING (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()) OR public.is_admin());
-- Sin política de escritura para authenticated: solo service_role (webhook).

CREATE INDEX IF NOT EXISTS idx_subs_provider ON public.subscriptions(provider_id, created_at DESC);
