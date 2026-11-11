-- ============================================================
-- EVNTA 008 - Cotizaciones
-- Flujo: quote_requests (cliente solicita) -> quotes (proveedor cotiza,
-- con partidas quote_items) -> cliente acepta UNA -> contrato (009).
-- La aceptación es una RPC SECURITY DEFINER: solo el dueño del evento
-- puede aceptar, y se ejecuta en una sola transacción.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.quote_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    message TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'quoted', 'accepted', 'declined', 'cancelled')),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE (event_id, provider_id)
);

DROP TRIGGER IF EXISTS trg_qreq_updated_at ON public.quote_requests;
CREATE TRIGGER trg_qreq_updated_at BEFORE UPDATE ON public.quote_requests
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TABLE IF NOT EXISTS public.quotes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_request_id UUID NOT NULL REFERENCES public.quote_requests(id) ON DELETE CASCADE,
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    notes TEXT,
    amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
    advance_percent NUMERIC(5,2) NOT NULL DEFAULT 30 CHECK (advance_percent >= 0 AND advance_percent <= 100),
    valid_until DATE,
    status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected', 'expired')),
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

DROP TRIGGER IF EXISTS trg_quotes_updated_at ON public.quotes;
CREATE TRIGGER trg_quotes_updated_at BEFORE UPDATE ON public.quotes
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

CREATE TABLE IF NOT EXISTS public.quote_items (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_id UUID NOT NULL REFERENCES public.quotes(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    quantity NUMERIC(10,2) NOT NULL DEFAULT 1 CHECK (quantity > 0),
    unit_price NUMERIC(14,2) NOT NULL CHECK (unit_price >= 0),
    display_order INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_quote_items_quote ON public.quote_items(quote_id);

-- ===== RLS =====
ALTER TABLE public.quote_requests ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "qreq_participants_read" ON public.quote_requests;
CREATE POLICY "qreq_participants_read" ON public.quote_requests FOR SELECT TO authenticated
    USING (client_id = auth.uid() OR public.is_admin()
           OR provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "qreq_client_insert" ON public.quote_requests;
CREATE POLICY "qreq_client_insert" ON public.quote_requests FOR INSERT TO authenticated
    WITH CHECK (client_id = auth.uid()
                AND EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.user_id = auth.uid()));
DROP POLICY IF EXISTS "qreq_participants_update" ON public.quote_requests;
CREATE POLICY "qreq_participants_update" ON public.quote_requests FOR UPDATE TO authenticated
    USING (client_id = auth.uid() OR provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()) OR public.is_admin());

ALTER TABLE public.quotes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "quotes_participants_read" ON public.quotes;
CREATE POLICY "quotes_participants_read" ON public.quotes FOR SELECT TO authenticated
    USING (client_id = auth.uid() OR public.is_admin()
           OR provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "quotes_provider_insert" ON public.quotes;
CREATE POLICY "quotes_provider_insert" ON public.quotes FOR INSERT TO authenticated
    WITH CHECK (provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()));
DROP POLICY IF EXISTS "quotes_participants_update" ON public.quotes;
CREATE POLICY "quotes_participants_update" ON public.quotes FOR UPDATE TO authenticated
    USING (client_id = auth.uid() OR provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()) OR public.is_admin());

ALTER TABLE public.quote_items ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "qitems_participants_read" ON public.quote_items;
CREATE POLICY "qitems_participants_read" ON public.quote_items FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = quote_id
                   AND (q.client_id = auth.uid() OR public.is_admin()
                        OR q.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid()))));
DROP POLICY IF EXISTS "qitems_provider_write" ON public.quote_items;
CREATE POLICY "qitems_provider_write" ON public.quote_items FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = quote_id
                   AND q.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())))
    WITH CHECK (EXISTS (SELECT 1 FROM public.quotes q WHERE q.id = quote_id
                        AND q.provider_id IN (SELECT id FROM public.providers WHERE user_id = auth.uid())));

-- ===== RPC: aceptar cotización (transaccional, solo el dueño del evento) =====
CREATE OR REPLACE FUNCTION public.accept_quote(p_quote_id UUID)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_quote public.quotes%ROWTYPE;
    v_event public.events%ROWTYPE;
    v_contract_id UUID;
BEGIN
    SELECT * INTO v_quote FROM public.quotes WHERE id = p_quote_id FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Cotización no encontrada'; END IF;
    IF v_quote.status <> 'pending' THEN RAISE EXCEPTION 'La cotización ya fue procesada'; END IF;

    SELECT * INTO v_event FROM public.events WHERE id = v_quote.event_id;
    IF v_event.user_id <> auth.uid() THEN RAISE EXCEPTION 'Solo el dueño del evento puede aceptar'; END IF;

    UPDATE public.quotes SET status = 'accepted' WHERE id = p_quote_id;
    UPDATE public.quotes SET status = 'rejected' WHERE quote_request_id = v_quote.quote_request_id AND id <> p_quote_id;
    UPDATE public.quote_requests SET status = 'accepted' WHERE id = v_quote.quote_request_id;

    INSERT INTO public.contracts (quote_id, quote_request_id, event_id, provider_id, client_id, title, amount, advance_amount, status)
    VALUES (p_quote_id, v_quote.quote_request_id, v_quote.event_id, v_quote.provider_id, v_quote.client_id,
            v_quote.title, v_quote.amount, ROUND(v_quote.amount * v_quote.advance_percent / 100, 2), 'sent')
    RETURNING id INTO v_contract_id;

    RETURN v_contract_id;
END;
$$;
