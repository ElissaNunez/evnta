-- ============================================================
-- EVNTA 013 - Reputación y disputas
-- Reseñas: solo con contrato COMPLETED y una por contrato/persona.
-- El cliente marca el servicio como completado (complete_contract).
-- Disputas: las abre cualquiera de las partes; las resuelve el admin.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.reviews (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
    reviewer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    reviewee_provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT CHECK (char_length(comment) <= 2000),
    status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('published', 'hidden')),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE (contract_id, reviewer_id)
);
CREATE INDEX IF NOT EXISTS idx_reviews_provider ON public.reviews(reviewee_provider_id, status, created_at DESC);

CREATE TABLE IF NOT EXISTS public.review_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    review_id UUID NOT NULL REFERENCES public.reviews(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (char_length(body) <= 1000),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE (review_id)
);

CREATE TABLE IF NOT EXISTS public.disputes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
    opened_by UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    reason TEXT NOT NULL CHECK (char_length(reason) <= 2000),
    status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'under_review', 'resolved', 'rejected')),
    resolution TEXT,
    resolved_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
DROP TRIGGER IF EXISTS trg_disputes_updated_at ON public.disputes;
CREATE TRIGGER trg_disputes_updated_at BEFORE UPDATE ON public.disputes
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();
-- Una disputa abierta por contrato a la vez
CREATE UNIQUE INDEX IF NOT EXISTS idx_disputes_one_open_per_contract ON public.disputes(contract_id) WHERE status = 'open';

CREATE TABLE IF NOT EXISTS public.dispute_messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispute_id UUID NOT NULL REFERENCES public.disputes(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (char_length(body) <= 2000),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_dispute_messages ON public.dispute_messages(dispute_id, created_at);

CREATE TABLE IF NOT EXISTS public.dispute_evidence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dispute_id UUID NOT NULL REFERENCES public.disputes(id) ON DELETE CASCADE,
    uploader_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    file_path TEXT NOT NULL,
    note TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- ===== Validación: ¿puede este usuario reseñar este contrato? =====
CREATE OR REPLACE FUNCTION public.can_review(p_contract_id UUID)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
DECLARE
    v_contract public.contracts%ROWTYPE;
BEGIN
    SELECT * INTO v_contract FROM public.contracts WHERE id = p_contract_id;
    IF NOT FOUND THEN RETURN false; END IF;
    IF v_contract.client_id <> auth.uid() THEN RETURN false; END IF;
    IF v_contract.status <> 'completed' THEN RETURN false; END IF;
    RETURN NOT EXISTS (SELECT 1 FROM public.reviews WHERE contract_id = p_contract_id AND reviewer_id = auth.uid());
END;
$$;

-- ===== RLS reviews / responses =====
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "reviews_public_read" ON public.reviews;
CREATE POLICY "reviews_public_read" ON public.reviews FOR SELECT USING (status = 'published' OR reviewer_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "reviews_client_insert" ON public.reviews;
CREATE POLICY "reviews_client_insert" ON public.reviews FOR INSERT TO authenticated
    WITH CHECK (reviewer_id = auth.uid() AND public.can_review(contract_id));
DROP POLICY IF EXISTS "reviews_admin_moderate" ON public.reviews;
CREATE POLICY "reviews_admin_moderate" ON public.reviews FOR UPDATE TO authenticated
    USING (public.is_admin()) WITH CHECK (public.is_admin());

ALTER TABLE public.review_responses ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "review_responses_public_read" ON public.review_responses;
CREATE POLICY "review_responses_public_read" ON public.review_responses FOR SELECT USING (true);
DROP POLICY IF EXISTS "review_responses_provider_insert" ON public.review_responses;
CREATE POLICY "review_responses_provider_insert" ON public.review_responses FOR INSERT TO authenticated
    WITH CHECK (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));

-- Mantener rating y contador del proveedor actualizados
CREATE OR REPLACE FUNCTION public.maintain_provider_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.providers p SET
        rating = COALESCE((SELECT ROUND(AVG(r.rating)::numeric, 2) FROM public.reviews r
                           WHERE r.reviewee_provider_id = p.id AND r.status = 'published'), 0),
        reviews_count = (SELECT COUNT(*) FROM public.reviews r
                         WHERE r.reviewee_provider_id = p.id AND r.status = 'published')
    WHERE p.id = COALESCE(NEW.reviewee_provider_id, OLD.reviewee_provider_id);
    RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_reviews_rating ON public.reviews;
CREATE TRIGGER trg_reviews_rating AFTER INSERT OR UPDATE OR DELETE ON public.reviews
    FOR EACH ROW EXECUTE FUNCTION public.maintain_provider_rating();

-- ===== RLS disputes =====
ALTER TABLE public.disputes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "disputes_participants_read" ON public.disputes;
CREATE POLICY "disputes_participants_read" ON public.disputes FOR SELECT TO authenticated
    USING (public.is_admin() OR opened_by = auth.uid()
           OR EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = contract_id AND c.client_id = auth.uid())
           OR EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = contract_id
                      AND c.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())));
DROP POLICY IF EXISTS "disputes_participants_insert" ON public.disputes;
CREATE POLICY "disputes_participants_insert" ON public.disputes FOR INSERT TO authenticated
    WITH CHECK (opened_by = auth.uid()
                AND EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = contract_id
                            AND (c.client_id = auth.uid() OR c.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))));

ALTER TABLE public.dispute_messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "dispute_messages_read" ON public.dispute_messages;
CREATE POLICY "dispute_messages_read" ON public.dispute_messages FOR SELECT TO authenticated
    USING (public.is_admin() OR sender_id = auth.uid()
           OR EXISTS (SELECT 1 FROM public.disputes d WHERE d.id = dispute_id
                      AND (d.opened_by = auth.uid()
                           OR EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = d.contract_id
                                      AND (c.client_id = auth.uid() OR c.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))))));
DROP POLICY IF EXISTS "dispute_messages_insert" ON public.dispute_messages;
CREATE POLICY "dispute_messages_insert" ON public.dispute_messages FOR INSERT TO authenticated
    WITH CHECK (sender_id = auth.uid()
                AND EXISTS (SELECT 1 FROM public.disputes d WHERE d.id = dispute_id
                            AND (public.is_admin() OR d.opened_by = auth.uid()
                                 OR EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = d.contract_id
                                            AND (c.client_id = auth.uid() OR c.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))))));

ALTER TABLE public.dispute_evidence ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "dispute_evidence_rw" ON public.dispute_evidence;
CREATE POLICY "dispute_evidence_rw" ON public.dispute_evidence
    FOR ALL TO authenticated
    USING (public.is_admin() OR uploader_id = auth.uid()
           OR EXISTS (SELECT 1 FROM public.disputes d WHERE d.id = dispute_id
                      AND (d.opened_by = auth.uid()
                           OR EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = d.contract_id
                                      AND (c.client_id = auth.uid() OR c.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))))))
    WITH CHECK (uploader_id = auth.uid()
                AND EXISTS (SELECT 1 FROM public.disputes d WHERE d.id = dispute_id
                            AND (public.is_admin() OR d.opened_by = auth.uid()
                                 OR EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = d.contract_id
                                            AND (c.client_id = auth.uid() OR c.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))))));

-- ===== RPCs de flujo =====
CREATE OR REPLACE FUNCTION public.complete_contract(p_contract_id UUID)
RETURNS public.contracts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_contract public.contracts%ROWTYPE;
    v_provider_user UUID;
BEGIN
    SELECT * INTO v_contract FROM public.contracts WHERE id = p_contract_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Contrato no encontrado'; END IF;
    IF v_contract.client_id <> auth.uid() THEN RAISE EXCEPTION 'Solo el cliente puede marcar como completado'; END IF;
    IF v_contract.status <> 'active' THEN RAISE EXCEPTION 'El contrato no está activo'; END IF;

    UPDATE public.contracts SET status = 'completed' WHERE id = p_contract_id RETURNING * INTO v_contract;
    UPDATE public.events SET status = 'completed' WHERE id = v_contract.event_id AND status = 'in_progress';

    SELECT user_id INTO v_provider_user FROM public.providers WHERE id = v_contract.provider_id;
    IF v_provider_user IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, type, title, body, link)
        VALUES (v_provider_user, 'contract', 'Servicio completado',
                'El cliente marcó como completado el contrato ' || v_contract.number || '. Ya puedes recibir reseñas.', '/proveedor/panel');
    END IF;
    RETURN v_contract;
END;
$$;

CREATE OR REPLACE FUNCTION public.open_dispute(p_contract_id UUID, p_reason TEXT)
RETURNS public.disputes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_contract public.contracts%ROWTYPE;
    v_dispute public.disputes%ROWTYPE;
BEGIN
    SELECT * INTO v_contract FROM public.contracts WHERE id = p_contract_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Contrato no encontrado'; END IF;
    IF v_contract.status = 'cancelled' THEN RAISE EXCEPTION 'El contrato está cancelado'; END IF;
    IF NOT (v_contract.client_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.providers WHERE id = v_contract.provider_id AND user_id = auth.uid())) THEN
        RAISE EXCEPTION 'No eres parte de este contrato';
    END IF;
    IF EXISTS (SELECT 1 FROM public.disputes WHERE contract_id = p_contract_id AND status = 'open') THEN
        RAISE EXCEPTION 'Ya hay una disputa abierta para este contrato';
    END IF;

    INSERT INTO public.disputes (contract_id, opened_by, reason)
    VALUES (p_contract_id, auth.uid(), p_reason) RETURNING * INTO v_dispute;

    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES ((SELECT id FROM auth.users WHERE id = (SELECT user_id FROM public.providers WHERE id = v_contract.provider_id)),
            'dispute', 'Disputa abierta', 'Se abrió una disputa en el contrato ' || v_contract.number || '. El equipo EVNTA la revisará.', NULL);
    RETURN v_dispute;
END;
$$;

CREATE OR REPLACE FUNCTION public.resolve_dispute(p_dispute_id UUID, p_status TEXT, p_resolution TEXT)
RETURNS public.disputes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_dispute public.disputes%ROWTYPE;
BEGIN
    IF NOT public.is_admin() THEN RAISE EXCEPTION 'Solo el equipo EVNTA puede resolver disputas'; END IF;
    IF p_status NOT IN ('under_review', 'resolved', 'rejected') THEN RAISE EXCEPTION 'Estado inválido'; END IF;
    UPDATE public.disputes SET status = p_status, resolution = p_resolution, resolved_by = auth.uid()
    WHERE id = p_dispute_id RETURNING * INTO v_dispute;
    IF NOT FOUND THEN RAISE EXCEPTION 'Disputa no encontrada'; END IF;
    RETURN v_dispute;
END;
$$;
