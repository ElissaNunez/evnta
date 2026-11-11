-- ============================================================
-- EVNTA 009 - Contratos con evidencia de firma
-- Flujo: sent -> partially_signed -> active (ambas partes) -> completed | cancelled
-- La firma es una RPC SECURITY DEFINER que guarda evidencia (rol, IP, UA, fecha).
-- Al activarse: bloquea la fecha del evento en la agenda del proveedor (transacción).
-- La integración con proveedor de firma electrónica de terceros (p. ej. Mifiel)
-- queda documentada: su evidencia se almacena igualmente en contract_signatures.
-- ============================================================
CREATE SEQUENCE IF NOT EXISTS contract_number_seq START 1;

CREATE TABLE IF NOT EXISTS public.contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    number TEXT UNIQUE,
    quote_id UUID UNIQUE REFERENCES public.quotes(id) ON DELETE SET NULL,
    quote_request_id UUID REFERENCES public.quote_requests(id) ON DELETE SET NULL,
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    terms TEXT,
    amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
    advance_amount NUMERIC(14,2) NOT NULL DEFAULT 0 CHECK (advance_amount >= 0),
    status TEXT NOT NULL DEFAULT 'sent' CHECK (status IN ('draft', 'sent', 'partially_signed', 'active', 'completed', 'cancelled')),
    client_signed_at TIMESTAMPTZ,
    provider_signed_at TIMESTAMPTZ,
    event_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

-- Folio legible por humanos: EVNTA-2026-000001
CREATE OR REPLACE FUNCTION public.assign_contract_number()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
    IF NEW.number IS NULL THEN
        NEW.number := 'EVNTA-' || to_char(NOW(), 'YYYY') || '-' || lpad(nextval('contract_number_seq')::text, 6, '0');
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_contracts_number ON public.contracts;
CREATE TRIGGER trg_contracts_number BEFORE INSERT ON public.contracts
    FOR EACH ROW EXECUTE FUNCTION public.assign_contract_number();

DROP TRIGGER IF EXISTS trg_contracts_updated_at ON public.contracts;
CREATE TRIGGER trg_contracts_updated_at BEFORE UPDATE ON public.contracts
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- Copia de términos en cada cambio (historial de versiones)
CREATE TABLE IF NOT EXISTS public.contract_versions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
    version INTEGER NOT NULL,
    terms TEXT,
    amount NUMERIC(14,2),
    changed_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_contract_versions_contract ON public.contract_versions(contract_id);

-- Evidencia de firma: hash del documento + contexto de la aceptación
CREATE TABLE IF NOT EXISTS public.contract_signatures (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_id UUID NOT NULL REFERENCES public.contracts(id) ON DELETE CASCADE,
    signer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    signer_role TEXT NOT NULL CHECK (signer_role IN ('cliente', 'proveedor')),
    document_hash TEXT NOT NULL,
    evidence JSONB NOT NULL DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE (contract_id, signer_id)
);
CREATE INDEX IF NOT EXISTS idx_contract_signatures_contract ON public.contract_signatures(contract_id);

-- ===== RLS =====
ALTER TABLE public.contracts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "contracts_participants_read" ON public.contracts;
CREATE POLICY "contracts_participants_read" ON public.contracts FOR SELECT TO authenticated
    USING (client_id = auth.uid() OR public.is_admin()
           OR provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "contracts_no_client_mutate" ON public.contracts;
-- El cliente y el proveedor NO actualizan contratos directamente:
-- toda mutación pasa por RPCs (sign_contract, cancel_contract) con reglas del negocio.
-- Se permite UPDATE solo a service_role (sin política para authenticated).

ALTER TABLE public.contract_versions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "cversions_participants_read" ON public.contract_versions;
CREATE POLICY "cversions_participants_read" ON public.contract_versions FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = contract_id
                   AND (c.client_id = auth.uid() OR public.is_admin()
                        OR c.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))));

ALTER TABLE public.contract_signatures ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "csign_participants_read" ON public.contract_signatures;
CREATE POLICY "csign_participants_read" ON public.contract_signatures FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.contracts c WHERE c.id = contract_id
                   AND (c.client_id = auth.uid() OR public.is_admin()
                        OR c.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))));

-- ===== RPC: firmar contrato (evidencia + activación + bloqueo de agenda) =====
CREATE OR REPLACE FUNCTION public.sign_contract(p_contract_id UUID)
RETURNS public.contracts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_contract public.contracts%ROWTYPE;
    v_role TEXT;
    v_hash TEXT;
    v_evidence JSONB;
BEGIN
    SELECT * INTO v_contract FROM public.contracts WHERE id = p_contract_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Contrato no encontrado'; END IF;
    IF v_contract.status IN ('active', 'completed', 'cancelled') THEN
        RAISE EXCEPTION 'El contrato ya está %', v_contract.status;
    END IF;

    IF v_contract.client_id = auth.uid() THEN
        v_role := 'cliente';
    ELSIF EXISTS (SELECT 1 FROM public.providers WHERE id = v_contract.provider_id AND user_id = auth.uid()) THEN
        v_role := 'proveedor';
    ELSE
        RAISE EXCEPTION 'No eres parte de este contrato';
    END IF;

    IF EXISTS (SELECT 1 FROM public.contract_signatures WHERE contract_id = p_contract_id AND signer_id = auth.uid()) THEN
        RAISE EXCEPTION 'Ya firmaste este contrato';
    END IF;

    -- Hash de evidencia sobre el contenido contractual + firmante + instante
    v_hash := encode(digest(concat_ws('|', v_contract.id, v_contract.number, v_contract.amount, v_contract.terms,
                                      auth.uid()::text, extract(epoch FROM NOW())::text), 'sha256'), 'hex');
    v_evidence := jsonb_build_object(
        'ip', coalesce((current_setting('request.headers', true)::jsonb ->> 'x-forwarded-for'), 'no-disponible'),
        'user_agent', coalesce((current_setting('request.headers', true)::jsonb ->> 'user-agent'), 'no-disponible'),
        'signed_at', NOW()
    );

    INSERT INTO public.contract_signatures (contract_id, signer_id, signer_role, document_hash, evidence)
    VALUES (p_contract_id, auth.uid(), v_role, v_hash, v_evidence);

    IF v_role = 'cliente' THEN
        UPDATE public.contracts SET client_signed_at = NOW() WHERE id = p_contract_id RETURNING * INTO v_contract;
    ELSE
        UPDATE public.contracts SET provider_signed_at = NOW() WHERE id = p_contract_id RETURNING * INTO v_contract;
    END IF;

    IF v_contract.client_signed_at IS NOT NULL AND v_contract.provider_signed_at IS NOT NULL THEN
        UPDATE public.contracts SET status = 'active' WHERE id = p_contract_id RETURNING * INTO v_contract;
        -- Bloqueo transaccional de la fecha del evento en la agenda del proveedor
        IF v_contract.event_date IS NOT NULL THEN
            PERFORM public.block_provider_date(v_contract.provider_id, v_contract.event_date, 'Contrato ' || v_contract.number);
        END IF;
        -- El evento pasa a "en curso"
        UPDATE public.events SET status = 'in_progress' WHERE id = v_contract.event_id AND status = 'published';
    ELSE
        UPDATE public.contracts SET status = 'partially_signed' WHERE id = p_contract_id RETURNING * INTO v_contract;
    END IF;

    RETURN v_contract;
END;
$$;

-- ===== RPC: cancelar contrato (ambas partes pueden cancelar antes de activo; después solo admin) =====
CREATE OR REPLACE FUNCTION public.cancel_contract(p_contract_id UUID, p_reason TEXT DEFAULT NULL)
RETURNS public.contracts
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_contract public.contracts%ROWTYPE;
BEGIN
    SELECT * INTO v_contract FROM public.contracts WHERE id = p_contract_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Contrato no encontrado'; END IF;
    IF v_contract.status IN ('active', 'completed') AND NOT public.is_admin() THEN
        RAISE EXCEPTION 'Un contrato activo solo puede cancelarse por el equipo EVNTA (disputa)';
    END IF;
    IF v_contract.status = 'completed' THEN RAISE EXCEPTION 'El contrato ya está completado'; END IF;
    IF NOT (v_contract.client_id = auth.uid()
            OR EXISTS (SELECT 1 FROM public.providers WHERE id = v_contract.provider_id AND user_id = auth.uid())
            OR public.is_admin()) THEN
        RAISE EXCEPTION 'No eres parte de este contrato';
    END IF;

    UPDATE public.contracts SET status = 'cancelled', terms = concat(coalesce(terms || E'\n', ''), 'Motivo de cancelación: ', coalesce(p_reason, 'no especificado')) WHERE id = p_contract_id RETURNING * INTO v_contract;
    -- Liberar la fecha bloqueada si aplica
    IF v_contract.event_date IS NOT NULL THEN
        INSERT INTO public.availability (provider_id, date, status, reason)
        VALUES (v_contract.provider_id, v_contract.event_date, 'available', 'Cancelación de contrato ' || v_contract.number)
        ON CONFLICT (provider_id, date) DO UPDATE SET status = 'available', reason = EXCLUDED.reason;
    END IF;
    RETURN v_contract;
END;
$$;
