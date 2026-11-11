-- ============================================================
-- EVNTA 007 - Agenda y disponibilidad del proveedor
-- Una fila por (proveedor, fecha). 'available' = libre, 'blocked' = no disponible.
-- La contratación confirma fecha -> trigger bloquea automáticamente (009).
-- ============================================================
CREATE TABLE IF NOT EXISTS public.availability (
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    date DATE NOT NULL,
    status TEXT NOT NULL DEFAULT 'available' CHECK (status IN ('available', 'blocked')),
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE (provider_id, date)
);
CREATE INDEX IF NOT EXISTS idx_availability_provider_date ON public.availability(provider_id, date);

ALTER TABLE public.availability ENABLE ROW LEVEL SECURITY;
-- Lectura pública (el directorio mostrará disponibilidad) con columnas no sensibles
DROP POLICY IF EXISTS "availability_public_read" ON public.availability;
CREATE POLICY "availability_public_read" ON public.availability FOR SELECT USING (true);
-- Escritura: solo el propio proveedor sobre su agenda
DROP POLICY IF EXISTS "availability_own_write" ON public.availability;
CREATE POLICY "availability_own_write" ON public.availability
    FOR INSERT TO authenticated
    WITH CHECK (EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid()));
DROP POLICY IF EXISTS "availability_own_update" ON public.availability;
CREATE POLICY "availability_own_update" ON public.availability
    FOR UPDATE TO authenticated
    USING (EXISTS (SELECT 1 FROM public.providers p WHERE p.id = provider_id AND p.user_id = auth.uid()));

-- RPC: bloqueo programático (lo usa el trigger de contratos y el proveedor)
CREATE OR REPLACE FUNCTION public.block_provider_date(p_provider_id UUID, p_date DATE, p_reason TEXT DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.availability (provider_id, date, status, reason)
    VALUES (p_provider_id, p_date, 'blocked', p_reason)
    ON CONFLICT (provider_id, date) DO UPDATE SET status = 'blocked', reason = COALESCE(p_reason, availability.reason);
END;
$$;
