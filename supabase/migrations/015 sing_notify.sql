CREATE OR REPLACE FUNCTION public.sign_contract(p_contract_id uuid)
 RETURNS contracts
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
    v_contract public.contracts%ROWTYPE;
    v_role TEXT;
    v_hash TEXT;
    v_evidence JSONB;
    v_provider_user_id UUID;
    v_contract_label TEXT;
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

    SELECT user_id INTO v_provider_user_id FROM public.providers WHERE id = v_contract.provider_id;
    v_contract_label := COALESCE(v_contract.number, '') || ' (' || COALESCE(v_contract.title, 'Servicio') || ')';

    IF v_contract.client_signed_at IS NOT NULL AND v_contract.provider_signed_at IS NOT NULL THEN
        UPDATE public.contracts SET status = 'active' WHERE id = p_contract_id RETURNING * INTO v_contract;
        -- Bloqueo transaccional de la fecha del evento en la agenda del proveedor
        IF v_contract.event_date IS NOT NULL THEN
            PERFORM public.block_provider_date(v_contract.provider_id, v_contract.event_date, 'Contrato ' || v_contract.number);
        END IF;
        -- El evento pasa a "en curso"
        UPDATE public.events SET status = 'in_progress' WHERE id = v_contract.event_id AND status = 'published';

        -- Notificar a ambos que el contrato ya está activo
        INSERT INTO public.notifications (user_id, type, title, body, link)
        VALUES (
            v_contract.client_id,
            'contract',
            'Contrato activo · Listo para anticipo',
            'Ambas partes firmaron el contrato ' || v_contract_label || '. Ya puedes realizar el pago del anticipo.',
            '/contrato/' || v_contract.id
        );

        IF v_provider_user_id IS NOT NULL THEN
            INSERT INTO public.notifications (user_id, type, title, body, link)
            VALUES (
                v_provider_user_id,
                'contract',
                'Contrato activo',
                'Ambas partes firmaron el contrato ' || v_contract_label || '. La fecha quedó bloqueada en tu agenda.',
                '/contrato/' || v_contract.id
            );
        END IF;
    ELSE
        UPDATE public.contracts SET status = 'partially_signed' WHERE id = p_contract_id RETURNING * INTO v_contract;

        -- Notificar a la otra parte que falta su firma
        IF v_role = 'cliente' AND v_provider_user_id IS NOT NULL THEN
            INSERT INTO public.notifications (user_id, type, title, body, link)
            VALUES (
                v_provider_user_id,
                'contract',
                'Contrato firmado por el cliente',
                'El cliente ya firmó el contrato ' || v_contract_label || '. Ingresa para registrar tu firma.',
                '/contrato/' || v_contract.id
            );
        ELSIF v_role = 'proveedor' THEN
            INSERT INTO public.notifications (user_id, type, title, body, link)
            VALUES (
                v_contract.client_id,
                'contract',
                'Contrato firmado por el proveedor',
                'El proveedor ya firmó el contrato ' || v_contract_label || '. Ingresa para registrar tu firma.',
                '/contrato/' || v_contract.id
            );
        END IF;
    END IF;

    RETURN v_contract;
END;
$function$;

-- 1. Rellenar event_date en contratos existentes y bloquear los contratos activos actuales
UPDATE public.contracts c
SET event_date = e.event_date
FROM public.events e
WHERE c.event_id = e.id
  AND c.event_date IS NULL
  AND e.event_date IS NOT NULL;

INSERT INTO public.availability (provider_id, date, status, reason)
SELECT c.provider_id, c.event_date, 'blocked', 'Contrato ' || c.number
FROM public.contracts c
WHERE c.status = 'active'
  AND c.event_date IS NOT NULL
ON CONFLICT (provider_id, date) DO UPDATE SET status = 'blocked', reason = EXCLUDED.reason;

-- 2. Actualizar sign_contract para garantizar bloqueo de fecha
CREATE OR REPLACE FUNCTION public.sign_contract(p_contract_id uuid)
 RETURNS contracts
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
DECLARE
    v_contract public.contracts%ROWTYPE;
    v_role TEXT;
    v_hash TEXT;
    v_evidence JSONB;
    v_provider_user_id UUID;
    v_contract_label TEXT;
    v_target_date DATE;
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

    SELECT user_id INTO v_provider_user_id FROM public.providers WHERE id = v_contract.provider_id;
    v_contract_label := COALESCE(v_contract.number, '') || ' (' || COALESCE(v_contract.title, 'Servicio') || ')';

    IF v_contract.client_signed_at IS NOT NULL AND v_contract.provider_signed_at IS NOT NULL THEN
        SELECT COALESCE(v_contract.event_date, e.event_date) INTO v_target_date
        FROM public.events e WHERE e.id = v_contract.event_id;

        UPDATE public.contracts
        SET status = 'active',
            event_date = COALESCE(event_date, v_target_date)
        WHERE id = p_contract_id
        RETURNING * INTO v_contract;

        IF v_target_date IS NOT NULL THEN
            PERFORM public.block_provider_date(v_contract.provider_id, v_target_date, 'Contrato ' || v_contract.number);
        END IF;

        UPDATE public.events SET status = 'in_progress' WHERE id = v_contract.event_id AND status = 'published';

        INSERT INTO public.notifications (user_id, type, title, body, link)
        VALUES (
            v_contract.client_id,
            'contract',
            'Contrato activo · Listo para anticipo',
            'Ambas partes firmaron el contrato ' || v_contract_label || '. Ya puedes realizar el pago del anticipo.',
            '/contrato/' || v_contract.id
        );

        IF v_provider_user_id IS NOT NULL THEN
            INSERT INTO public.notifications (user_id, type, title, body, link)
            VALUES (
                v_provider_user_id,
                'contract',
                'Contrato activo',
                'Ambas partes firmaron el contrato ' || v_contract_label || '. La fecha quedó bloqueada en tu agenda.',
                '/contrato/' || v_contract.id
            );
        END IF;
    ELSE
        UPDATE public.contracts SET status = 'partially_signed' WHERE id = p_contract_id RETURNING * INTO v_contract;

        IF v_role = 'cliente' AND v_provider_user_id IS NOT NULL THEN
            INSERT INTO public.notifications (user_id, type, title, body, link)
            VALUES (
                v_provider_user_id,
                'contract',
                'Contrato firmado por el cliente',
                'El cliente ya firmó el contrato ' || v_contract_label || '. Ingresa para registrar tu firma.',
                '/contrato/' || v_contract.id
            );
        ELSIF v_role = 'proveedor' THEN
            INSERT INTO public.notifications (user_id, type, title, body, link)
            VALUES (
                v_contract.client_id,
                'contract',
                'Contrato firmado por el proveedor',
                'El proveedor ya firmó el contrato ' || v_contract_label || '. Ingresa para registrar tu firma.',
                '/contrato/' || v_contract.id
            );
        END IF;
    END IF;

    RETURN v_contract;
END;
$function$;

-- 3. Actualizar cancel_contract para liberar siempre esa fecha
CREATE OR REPLACE FUNCTION public.cancel_contract(p_contract_id uuid, p_reason text DEFAULT NULL::text)
 RETURNS contracts
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  v_contract public.contracts%ROWTYPE;
  v_provider_user_id uuid;
  v_reason_text text;
  v_body text;
  v_target_date date;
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

  v_reason_text := COALESCE(NULLIF(trim(p_reason), ''), 'Sin motivo especificado');
  SELECT COALESCE(v_contract.event_date, e.event_date) INTO v_target_date
  FROM public.events e WHERE e.id = v_contract.event_id;

  UPDATE public.contracts
  SET status = 'cancelled',
      event_date = COALESCE(event_date, v_target_date),
      terms = concat(COALESCE(terms || E'\n', ''), 'Motivo de cancelación: ', v_reason_text)
  WHERE id = p_contract_id
  RETURNING * INTO v_contract;

  IF v_target_date IS NOT NULL THEN
    INSERT INTO public.availability (provider_id, date, status, reason)
    VALUES (v_contract.provider_id, v_target_date, 'available', 'Cancelación de contrato ' || v_contract.number)
    ON CONFLICT (provider_id, date) DO UPDATE SET status = 'available', reason = EXCLUDED.reason;
  END IF;

  SELECT user_id INTO v_provider_user_id FROM public.providers WHERE id = v_contract.provider_id;
  v_body := 'El contrato ' || COALESCE(v_contract.number, '') || ' (' || COALESCE(v_contract.title, 'Servicio') || ') fue cancelado. Motivo: ' || v_reason_text;

  IF auth.uid() IS DISTINCT FROM v_contract.client_id THEN
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (v_contract.client_id, 'contract', 'Contrato cancelado', v_body, '/contrato/' || v_contract.id);
  END IF;

  IF v_provider_user_id IS NOT NULL AND auth.uid() IS DISTINCT FROM v_provider_user_id THEN
    INSERT INTO public.notifications (user_id, type, title, body, link)
    VALUES (v_provider_user_id, 'contract', 'Contrato cancelado', v_body, '/contrato/' || v_contract.id);
  END IF;

  RETURN v_contract;
END;
$function$;

