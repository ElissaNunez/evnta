-- ============================================================
-- EVNTA 011 - Pagos, comisiones y reembolsos
-- REGLAS DE ORO:
--   * El estado del pago SOLO lo cambia el webhook firmado (Edge Function
--     con service_role). Ni cliente ni proveedor tienen políticas de
--     INSERT/UPDATE en payments: la inserción la hace la Edge Function.
--   * Idempotencia: webhook_events (event_id único) + payments.idempotency_key
--     único. Un webhook repetido o un doble clic jamás duplican cargos.
--   * Nunca se almacenan datos de tarjeta: solo IDs de Stripe.
-- ============================================================

-- Cuenta Stripe Connect del proveedor (la asigna el admin tras el onboarding Connect)
ALTER TABLE public.providers ADD COLUMN IF NOT EXISTS stripe_account_id TEXT;

CREATE TABLE IF NOT EXISTS public.commission_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plan TEXT NOT NULL UNIQUE CHECK (plan IN ('free', 'professional', 'enterprise')),
    rate_percent NUMERIC(4,2) NOT NULL CHECK (rate_percent >= 0 AND rate_percent <= 100),
    applies_to TEXT NOT NULL DEFAULT 'advance' CHECK (applies_to IN ('advance', 'total')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

INSERT INTO public.commission_rules (plan, rate_percent, applies_to) VALUES
    ('free', 10.00, 'advance'),
    ('professional', 6.00, 'advance'),
    ('enterprise', 3.00, 'advance')
ON CONFLICT (plan) DO UPDATE SET rate_percent = EXCLUDED.rate_percent;

CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_id UUID REFERENCES public.contracts(id) ON DELETE SET NULL,
    payer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    payee_provider_id UUID REFERENCES public.providers(id) ON DELETE SET NULL,
    kind TEXT NOT NULL CHECK (kind IN ('advance', 'balance', 'subscription')),
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    currency TEXT NOT NULL DEFAULT 'mxn',
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'succeeded', 'failed', 'refunded')),
    fee_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    net_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    stripe_payment_intent_id TEXT UNIQUE,
    stripe_charge_id TEXT,
    idempotency_key TEXT NOT NULL UNIQUE,
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

DROP TRIGGER IF EXISTS trg_payments_updated_at ON public.payments;
CREATE TRIGGER trg_payments_updated_at BEFORE UPDATE ON public.payments
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Reembolsos (se registran desde Edge Function / admin)
CREATE TABLE IF NOT EXISTS public.refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id UUID NOT NULL REFERENCES public.payments(id) ON DELETE CASCADE,
    amount NUMERIC(14,2) NOT NULL CHECK (amount > 0),
    reason TEXT,
    stripe_refund_id TEXT,
    created_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Bitácora de webhooks procesados (idempotencia a nivel evento)
CREATE TABLE IF NOT EXISTS public.webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider TEXT NOT NULL DEFAULT 'stripe',
    event_id TEXT NOT NULL,
    event_type TEXT NOT NULL,
    payload JSONB NOT NULL DEFAULT '{}'::jsonb,
    processed_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE (provider, event_id)
);

-- Liquidaciones a proveedores (el neto que EVNTA transfiere)
CREATE TABLE IF NOT EXISTS public.settlements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    period_month TEXT NOT NULL,
    gross_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    fee_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    net_amount NUMERIC(14,2) NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid')),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE (provider_id, period_month)
);

-- ===== RLS: lectura por partes/admin; SIN políticas de escritura para authenticated =====
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "payments_participants_read" ON public.payments;
CREATE POLICY "payments_participants_read" ON public.payments FOR SELECT TO authenticated
    USING (payer_id = auth.uid() OR public.is_admin()
           OR payee_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));

ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "refunds_participants_read" ON public.refunds;
CREATE POLICY "refunds_participants_read" ON public.refunds FOR SELECT TO authenticated
    USING (public.is_admin() OR EXISTS (
        SELECT 1 FROM public.payments p WHERE p.id = payment_id
        AND (p.payer_id = auth.uid() OR p.payee_provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))));

ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "webhook_events_admin_read" ON public.webhook_events;
CREATE POLICY "webhook_events_admin_read" ON public.webhook_events FOR SELECT TO authenticated USING (public.is_admin());

ALTER TABLE public.settlements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "settlements_read" ON public.settlements;
CREATE POLICY "settlements_read" ON public.settlements FOR SELECT TO authenticated
    USING (public.is_admin() OR provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));

-- Reglas de comisión: lectura para proveedores (conocen su tarifa), escritura solo admin
ALTER TABLE public.commission_rules ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "commission_rules_read" ON public.commission_rules;
CREATE POLICY "commission_rules_read" ON public.commission_rules FOR SELECT TO authenticated USING (true);
DROP POLICY IF EXISTS "commission_rules_admin_write" ON public.commission_rules;
CREATE POLICY "commission_rules_admin_write" ON public.commission_rules
    FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

CREATE INDEX IF NOT EXISTS idx_payments_contract ON public.payments(contract_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_payments_payer ON public.payments(payer_id);
