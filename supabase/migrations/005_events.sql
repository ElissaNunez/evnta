-- ============================================================
-- EVNTA 005 - Eventos del cliente
-- Flujo: draft -> published -> in_progress -> completed | cancelled
-- Correcciones: FK a catálogos (sin texto libre), horario, zona geográfica,
-- presupuesto con CHECK, requisitos normalizados contra subcategorías.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    event_name TEXT NOT NULL,
    event_type_id TEXT REFERENCES public.event_types(id) ON UPDATE CASCADE ON DELETE SET NULL,
    event_date DATE NOT NULL,
    start_time TIME,
    end_time TIME,
    city TEXT NOT NULL,
    state TEXT NOT NULL,
    venue_name TEXT,
    guest_count INTEGER CHECK (guest_count > 0),
    budget NUMERIC(14,2) CHECK (budget >= 0),
    style_id TEXT REFERENCES public.event_styles(id) ON UPDATE CASCADE ON DELETE SET NULL,
    status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'in_progress', 'completed', 'cancelled')),
    special_requests TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

DROP TRIGGER IF EXISTS trg_events_updated_at ON public.events;
CREATE TRIGGER trg_events_updated_at BEFORE UPDATE ON public.events
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "events_select_own" ON public.events;
CREATE POLICY "events_select_own" ON public.events FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "events_insert_own" ON public.events;
CREATE POLICY "events_insert_own" ON public.events FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid());
DROP POLICY IF EXISTS "events_update_own" ON public.events;
CREATE POLICY "events_update_own" ON public.events FOR UPDATE TO authenticated USING (user_id = auth.uid() OR public.is_admin());
DROP POLICY IF EXISTS "events_delete_own" ON public.events;
CREATE POLICY "events_delete_own" ON public.events FOR DELETE TO authenticated USING (user_id = auth.uid());

-- Requisitos de servicios (subcategorías necesarias para el evento)
CREATE TABLE IF NOT EXISTS public.event_requirements (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    subcategory_id TEXT NOT NULL REFERENCES public.subcategories(id) ON UPDATE CASCADE ON DELETE CASCADE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    UNIQUE (event_id, subcategory_id)
);
ALTER TABLE public.event_requirements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "ereq_owner_rw" ON public.event_requirements;
CREATE POLICY "ereq_owner_rw" ON public.event_requirements
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.user_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.user_id = auth.uid()));

-- Lista de tareas del evento (organizador digital)
CREATE TABLE IF NOT EXISTS public.event_tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    due_date DATE,
    is_done BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
ALTER TABLE public.event_tasks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "etasks_owner_rw" ON public.event_tasks;
CREATE POLICY "etasks_owner_rw" ON public.event_tasks
    FOR ALL TO authenticated
    USING (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.user_id = auth.uid()))
    WITH CHECK (EXISTS (SELECT 1 FROM public.events e WHERE e.id = event_id AND e.user_id = auth.uid()));

-- Favoritos del cliente
CREATE TABLE IF NOT EXISTS public.favorites (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    provider_id UUID NOT NULL REFERENCES public.providers(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL,
    PRIMARY KEY (user_id, provider_id)
);
ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "fav_own_rw" ON public.favorites;
CREATE POLICY "fav_own_rw" ON public.favorites
    FOR ALL TO authenticated USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

CREATE INDEX IF NOT EXISTS idx_events_user_status ON public.events(user_id, status);
CREATE INDEX IF NOT EXISTS idx_events_date ON public.events(event_date);
CREATE INDEX IF NOT EXISTS idx_ereq_event ON public.event_requirements(event_id);
CREATE INDEX IF NOT EXISTS idx_etasks_event ON public.event_tasks(event_id);
