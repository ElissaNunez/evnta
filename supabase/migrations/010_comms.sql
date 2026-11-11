-- ============================================================
-- EVNTA 010 - Mensajería interna y notificaciones
-- La conversación nace de una solicitud de cotización (quote_request).
-- Las notificaciones se generan por triggers en BD (fuente real).
-- La ENTREGA por email (Resend/SendGrid) se hace vía Edge Function
-- "send-notifications" (supabase/functions/send-notifications) que requiere
-- el secreto RESEND_API_KEY; sin él, las notificaciones solo existen en la app.
-- ============================================================

CREATE TABLE IF NOT EXISTS public.conversations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    quote_request_id UUID UNIQUE REFERENCES public.quote_requests(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    last_message_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_conversations_client ON public.conversations(client_id);
CREATE INDEX IF NOT EXISTS idx_conversations_provider_user ON public.conversations(provider_user_id);

CREATE TABLE IF NOT EXISTS public.messages (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
    sender_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    body TEXT NOT NULL CHECK (char_length(body) <= 4000),
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_messages_conversation ON public.messages(conversation_id, created_at);

CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL,
    title TEXT NOT NULL,
    body TEXT,
    link TEXT,
    read_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON public.notifications(user_id, created_at DESC);

-- ===== RLS =====
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "conv_participants" ON public.conversations;
CREATE POLICY "conv_participants" ON public.conversations
    FOR ALL TO authenticated
    USING (client_id = auth.uid() OR provider_user_id = auth.uid() OR public.is_admin())
    WITH CHECK (client_id = auth.uid() OR provider_user_id = auth.uid() OR public.is_admin());

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "messages_participants_read" ON public.messages;
CREATE POLICY "messages_participants_read" ON public.messages FOR SELECT TO authenticated
    USING (EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id
                   AND (c.client_id = auth.uid() OR c.provider_user_id = auth.uid() OR public.is_admin())));
DROP POLICY IF EXISTS "messages_participants_insert" ON public.messages;
CREATE POLICY "messages_participants_insert" ON public.messages FOR INSERT TO authenticated
    WITH CHECK (sender_id = auth.uid()
                AND EXISTS (SELECT 1 FROM public.conversations c WHERE c.id = conversation_id
                            AND (c.client_id = auth.uid() OR c.provider_user_id = auth.uid())));

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "notif_own" ON public.notifications;
CREATE POLICY "notif_own" ON public.notifications
    FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ===== Triggers: conversación al solicitar cotización + notificaciones =====
CREATE OR REPLACE FUNCTION public.on_quote_request_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_provider_user UUID;
BEGIN
    SELECT user_id INTO v_provider_user FROM public.providers WHERE id = NEW.provider_id;

    INSERT INTO public.conversations (quote_request_id, client_id, provider_user_id)
    VALUES (NEW.id, NEW.client_id, v_provider_user)
    ON CONFLICT (quote_request_id) DO NOTHING;

    IF v_provider_user IS NOT NULL THEN
        INSERT INTO public.notifications (user_id, type, title, body, link)
        VALUES (v_provider_user, 'quote_request', 'Nueva solicitud de cotización',
                'Recibiste una solicitud para uno de tus servicios.', '/proveedor/solicitudes');
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_qreq_created ON public.quote_requests;
CREATE TRIGGER trg_qreq_created AFTER INSERT ON public.quote_requests
    FOR EACH ROW EXECUTE FUNCTION public.on_quote_request_created();

-- Notificación al cliente cuando el proveedor emite una cotización
CREATE OR REPLACE FUNCTION public.on_quote_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    UPDATE public.quote_requests SET status = 'quoted' WHERE id = NEW.quote_request_id AND status = 'pending';
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (NEW.client_id, 'quote', 'Recibiste una cotización',
            NEW.title || ' · Total: $' || to_char(NEW.amount, 'FM999,999,999.00'),
            '/evento/' || NEW.event_id || '/cotizaciones');
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_quote_created ON public.quotes;
CREATE TRIGGER trg_quote_created AFTER INSERT ON public.quotes
    FOR EACH ROW EXECUTE FUNCTION public.on_quote_created();

-- Notificación al firmar (segunda firma = contrato activo)
CREATE OR REPLACE FUNCTION public.on_contract_signed_notify()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_provider_user UUID;
BEGIN
    SELECT user_id INTO v_provider_user FROM public.providers WHERE id = NEW.provider_id;
    IF NEW.status = 'active' AND OLD.status IS DISTINCT FROM 'active' THEN
        INSERT INTO public.notifications (user_id, type, title, body, link)
        VALUES (NEW.client_id, 'contract', 'Contrato firmado', 'El contrato ' || NEW.number || ' quedó activo.', '/contrato/' || NEW.id);
        IF v_provider_user IS NOT NULL THEN
            INSERT INTO public.notifications (user_id, type, title, body, link)
            VALUES (v_provider_user, 'contract', 'Contrato firmado', 'El contrato ' || NEW.number || ' quedó activo. Fecha bloqueada en tu agenda.', '/contrato/' || NEW.id);
        END IF;
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_contract_notify ON public.contracts;
CREATE TRIGGER trg_contract_notify AFTER UPDATE ON public.contracts
    FOR EACH ROW EXECUTE FUNCTION public.on_contract_signed_notify();

-- Mensaje: actualiza conversación y notifica al receptor
CREATE OR REPLACE FUNCTION public.on_message_created()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_conv public.conversations%ROWTYPE;
    v_recipient UUID;
BEGIN
    SELECT * INTO v_conv FROM public.conversations WHERE id = NEW.conversation_id;
    UPDATE public.conversations SET last_message_at = NOW() WHERE id = NEW.conversation_id;
    v_recipient := CASE WHEN NEW.sender_id = v_conv.client_id THEN v_conv.provider_user_id ELSE v_conv.client_id END;
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (v_recipient, 'message', 'Nuevo mensaje', left(NEW.body, 120), '/mensajes?c=' || NEW.conversation_id);
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_message_created ON public.messages;
CREATE TRIGGER trg_message_created AFTER INSERT ON public.messages
    FOR EACH ROW EXECUTE FUNCTION public.on_message_created();
