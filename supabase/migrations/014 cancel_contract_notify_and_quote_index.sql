-- 1. Permitir volver a cotizar al mismo proveedor si la solicitud anterior ya no está pendiente/cotizada
ALTER TABLE public.quote_requests
DROP CONSTRAINT IF EXISTS quote_requests_event_id_provider_id_key;

CREATE UNIQUE INDEX IF NOT EXISTS quote_requests_active_unique_idx
ON public.quote_requests (event_id, provider_id)
WHERE status IN ('pending', 'quoted');

-- 2. Notificar a la contraparte (y disparar correo) al cancelar un contrato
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

  UPDATE public.contracts
  SET status = 'cancelled',
      terms = concat(COALESCE(terms || E'\n', ''), 'Motivo de cancelación: ', v_reason_text)
  WHERE id = p_contract_id
  RETURNING * INTO v_contract;

  -- Liberar la fecha bloqueada si aplica
  IF v_contract.event_date IS NOT NULL THEN
    INSERT INTO public.availability (provider_id, date, status, reason)
    VALUES (v_contract.provider_id, v_contract.event_date, 'available', 'Cancelación de contrato ' || v_contract.number)
    ON CONFLICT (provider_id, date) DO UPDATE SET status = 'available', reason = EXCLUDED.reason;
  END IF;

  -- Notificar a la contraparte (dispara también el correo vía webhook)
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
