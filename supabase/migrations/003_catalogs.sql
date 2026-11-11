-- ============================================================
-- EVNTA 003 - Catálogos administrables (fuente única de verdad)
-- categories: 10 | subcategories: 91 | event_types: 18 | event_styles: 7
-- Normalizados desde el código fuente; ninguna categoría fue inventada.
-- El administrador los gestiona desde el panel; el código nunca los hardcodea.
-- ============================================================
CREATE TABLE IF NOT EXISTS public.categories (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    icon TEXT,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.subcategories (
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES public.categories(id) ON UPDATE CASCADE ON DELETE CASCADE,
    name TEXT NOT NULL,
    display_order INTEGER NOT NULL DEFAULT 0,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_subcategories_category ON public.subcategories(category_id);

CREATE TABLE IF NOT EXISTS public.event_types (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.event_styles (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT true
);

-- Catálogos: lectura pública (son datos de catálogo, no PII)
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subcategories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_types ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.event_styles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "catalogs_public_read" ON public.categories;
CREATE POLICY "catalogs_public_read" ON public.categories FOR SELECT USING (true);
DROP POLICY IF EXISTS "catalogs_public_read" ON public.subcategories;
CREATE POLICY "catalogs_public_read" ON public.subcategories FOR SELECT USING (true);
DROP POLICY IF EXISTS "catalogs_public_read" ON public.event_types;
CREATE POLICY "catalogs_public_read" ON public.event_types FOR SELECT USING (true);
DROP POLICY IF EXISTS "catalogs_public_read" ON public.event_styles;
CREATE POLICY "catalogs_public_read" ON public.event_styles FOR SELECT USING (true);

-- Gestión administrable: solo admins escriben catálogos
DROP POLICY IF EXISTS "catalogs_admin_write" ON public.categories;
CREATE POLICY "catalogs_admin_write" ON public.categories FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "catalogs_admin_write" ON public.subcategories;
CREATE POLICY "catalogs_admin_write" ON public.subcategories FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "catalogs_admin_write" ON public.event_types;
CREATE POLICY "catalogs_admin_write" ON public.event_types FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());
DROP POLICY IF EXISTS "catalogs_admin_write" ON public.event_styles;
CREATE POLICY "catalogs_admin_write" ON public.event_styles FOR ALL TO authenticated USING (public.is_admin()) WITH CHECK (public.is_admin());

-- Catálogo verificado desde el código fuente (OKComputer repo): 10 categorías / 91 subcategorías / 18 tipos de evento (sin fusionar, normalizados).
INSERT INTO public.categories (id, name, description, icon, display_order) VALUES
('produccion', 'Producción y Montaje', 'Iluminación, audio, escenarios, efectos especiales', 'Lightbulb', 1),
('alimentos-bebidas', 'Alimentos y Bebidas', 'Bartenders, catering, food trucks, mesas de postres', 'Wine', 2),
('decoracion-experiencia', 'Decoración y Experiencia', 'Floristas, backdrops, wedding planners, neon signs', 'Palette', 3),
('foto-video', 'Foto y Video', 'Drones, fotomatón, videografía, sesiones pre evento', 'Camera', 4),
('moda-belleza', 'Moda y Belleza', 'Vestidos, maquillistas, barbería, styling', 'Sparkles', 5),
('infantiles', 'Infantiles', 'Shows, inflables, mini feria, personajes, talleres', 'Baby', 6),
('logistica', 'Logística', 'Seguridad, valet parking, transporte, sanitarios', 'Truck', 7),
('ceremonias', 'Ceremonias', 'Iglesias, jueces, música en vivo, mariachi', 'Church', 8),
('eventos-corporativos', 'Eventos Corporativos', 'Conferencistas, team building, hostess, branding', 'Building2', 9),
('experiencias-premium', 'Experiencias Premium', 'Chef privado, eventos de lujo, concierge, VIP', 'Crown', 10)
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description, icon = EXCLUDED.icon, display_order = EXCLUDED.display_order;

INSERT INTO public.subcategories (id, category_id, name, display_order) VALUES
('iluminacion', 'produccion', 'Iluminación', 1),
('audio-profesional', 'produccion', 'Audio profesional', 2),
('pantallas-led', 'produccion', 'Pantallas LED', 3),
('escenarios', 'produccion', 'Escenarios', 4),
('dj', 'produccion', 'DJ', 5),
('animacion', 'produccion', 'Animación', 6),
('produccion-audiovisual', 'produccion', 'Producción audiovisual', 7),
('streaming-vivo', 'produccion', 'Streaming en vivo', 8),
('cabina-360', 'produccion', 'Cabina 360', 9),
('karaoke', 'produccion', 'Karaoke', 10),
('efectos-especiales', 'produccion', 'Efectos especiales', 11),
('fuegos-artificiales', 'produccion', 'Fuegos artificiales', 12),
('mapping', 'produccion', 'Mapping', 13),
('robots-led', 'produccion', 'Robots LED', 14),
('bartenders', 'alimentos-bebidas', 'Bartenders', 1),
('mixologia', 'alimentos-bebidas', 'Mixología', 2),
('coffee-bar', 'alimentos-bebidas', 'Coffee bar', 3),
('candy-bar', 'alimentos-bebidas', 'Candy bar', 4),
('mesa-postres', 'alimentos-bebidas', 'Mesa de postres', 5),
('food-trucks', 'alimentos-bebidas', 'Food trucks', 6),
('taquizas', 'alimentos-bebidas', 'Taquizas', 7),
('sushi-bar', 'alimentos-bebidas', 'Sushi bar', 8),
('mariscos', 'alimentos-bebidas', 'Mariscos', 9),
('catering-gourmet', 'alimentos-bebidas', 'Catering gourmet', 10),
('carreta-snacks', 'alimentos-bebidas', 'Carreta de snacks', 11),
('fuente-chocolate', 'alimentos-bebidas', 'Fuente de chocolate', 12),
('barra-bebidas', 'alimentos-bebidas', 'Barra de bebidas', 13),
('banquetes-infantiles', 'alimentos-bebidas', 'Banquetes infantiles', 14),
('floristas', 'decoracion-experiencia', 'Floristas', 1),
('decoracion-tematica', 'decoracion-experiencia', 'Decoración temática', 2),
('globos', 'decoracion-experiencia', 'Globos', 3),
('backdrops', 'decoracion-experiencia', 'Backdrops', 4),
('centros-mesa', 'decoracion-experiencia', 'Centros de mesa', 5),
('letras-gigantes', 'decoracion-experiencia', 'Letras gigantes', 6),
('neon-signs', 'decoracion-experiencia', 'Neon signs', 7),
('wedding-planners', 'decoracion-experiencia', 'Wedding planners', 8),
('coordinadores', 'decoracion-experiencia', 'Coordinadores de eventos', 9),
('diseno-experiencias', 'decoracion-experiencia', 'Diseño de experiencias', 10),
('video-drone', 'foto-video', 'Video drone', 1),
('fotografia-aerea', 'foto-video', 'Fotografía aérea', 2),
('fotomaon', 'foto-video', 'Fotomatón', 3),
('videografia', 'foto-video', 'Videografía', 4),
('edicion-video', 'foto-video', 'Edición de video', 5),
('sesiones-pre-evento', 'foto-video', 'Sesiones pre evento', 6),
('cabina-fotos', 'foto-video', 'Cabina de fotos', 7),
('albumes', 'foto-video', 'Álbumes', 8),
('vestidos', 'moda-belleza', 'Vestidos', 1),
('smoking', 'moda-belleza', 'Smoking', 2),
('sastreria', 'moda-belleza', 'Sastrería', 3),
('maquillistas', 'moda-belleza', 'Maquillistas', 4),
('peinado', 'moda-belleza', 'Peinado', 5),
('barberia', 'moda-belleza', 'Barbería', 6),
('accesorios', 'moda-belleza', 'Accesorios', 7),
('joyeria', 'moda-belleza', 'Joyería', 8),
('styling', 'moda-belleza', 'Styling', 9),
('shows-infantiles', 'infantiles', 'Shows infantiles', 1),
('inflables', 'infantiles', 'Inflables', 2),
('mini-feria', 'infantiles', 'Mini feria', 3),
('personajes', 'infantiles', 'Personajes', 4),
('botargas', 'infantiles', 'Botargas', 5),
('magos', 'infantiles', 'Magos', 6),
('shows-interactivos', 'infantiles', 'Shows interactivos', 7),
('talleres-infantiles', 'infantiles', 'Talleres infantiles', 8),
('seguridad-privada', 'logistica', 'Seguridad privada', 1),
('valet-parking', 'logistica', 'Valet parking', 2),
('transporte', 'logistica', 'Transporte', 3),
('renta-autos', 'logistica', 'Renta de autos', 4),
('sanitarios-moviles', 'logistica', 'Sanitarios móviles', 5),
('generadores', 'logistica', 'Generadores eléctricos', 6),
('limpieza-post-evento', 'logistica', 'Limpieza post evento', 7),
('iglesias', 'ceremonias', 'Iglesias', 1),
('jueces', 'ceremonias', 'Jueces', 2),
('musica-vivo', 'ceremonias', 'Música en vivo', 3),
('mariachi', 'ceremonias', 'Mariachi', 4),
('grupo-norteno', 'ceremonias', 'Grupo norteño', 5),
('banda', 'ceremonias', 'Banda', 6),
('saxofonista', 'ceremonias', 'Saxofonista', 7),
('violinistas', 'ceremonias', 'Violinistas', 8),
('coros', 'ceremonias', 'Coros', 9),
('conferencistas', 'eventos-corporativos', 'Conferencistas', 1),
('team-building', 'eventos-corporativos', 'Team building', 2),
('hostess', 'eventos-corporativos', 'Hostess', 3),
('traduccion-simultanea', 'eventos-corporativos', 'Traducción simultánea', 4),
('branding-corporativo', 'eventos-corporativos', 'Branding corporativo', 5),
('activaciones', 'eventos-corporativos', 'Activaciones', 6),
('produccion-empresarial', 'eventos-corporativos', 'Producción empresarial', 7),
('chef-privado', 'experiencias-premium', 'Chef privado', 1),
('eventos-lujo', 'experiencias-premium', 'Eventos de lujo', 2),
('planeacion-integral', 'experiencias-premium', 'Planeación integral', 3),
('concierge', 'experiencias-premium', 'Concierge', 4),
('experiencias-vip', 'experiencias-premium', 'Experiencias VIP', 5)
ON CONFLICT (id) DO UPDATE SET category_id = EXCLUDED.category_id, name = EXCLUDED.name, display_order = EXCLUDED.display_order;

INSERT INTO public.event_types (id, name, description) VALUES
('boda', 'Boda', 'Ceremonia y celebración nupcial'),
('cumpleanos', 'Cumpleaños', 'Festejo de cumpleaños para cualquier edad'),
('xv', 'XV Años', 'Celebración de quince años'),
('corporativo', 'Corporativo', 'Eventos internos de empresa: posadas, team-building, convenciones'),
('empresarial', 'Empresarial', 'Eventos de negocio hacia afuera: lanzamientos, conferencias, presentaciones de producto'),
('baby-shower', 'Baby Shower', 'Celebración de la llegada de un bebé'),
('gender-reveal', 'Gender Reveal', 'Revelación de género del bebé'),
('graduacion', 'Graduación', 'Ceremonias y fiestas de graduación'),
('bautizo', 'Bautizo', 'Ceremonia religiosa de bautizo'),
('infantil', 'Evento Infantil', 'Fiestas y eventos dirigidos a niños'),
('inauguracion', 'Inauguración', 'Apertura de local o negocio'),
('festival', 'Festival', 'Eventos de gran formato y múltiples asistentes'),
('concierto', 'Concierto', 'Presentaciones musicales en vivo'),
('brunch', 'Brunch', 'Reunión social de mediodía'),
('networking', 'Networking', 'Eventos de contactos profesionales'),
('despedida', 'Despedida', 'Despedidas de soltero/a o de fin de etapa'),
('experiencia-privada', 'Experiencia Privada', 'Evento íntimo o exclusivo a medida'),
('otro', 'Otro', 'Cualquier otro tipo de evento')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;

INSERT INTO public.event_styles (id, name, description) VALUES
('elegante', 'Elegante', 'Clásico y sofisticado'),
('casual', 'Casual', 'Relajado y divertido'),
('rustico', 'Rústico', 'Natural y campestre'),
('moderno', 'Moderno', 'Contemporáneo y minimalista'),
('vintage', 'Vintage', 'Retro y nostálgico'),
('minimalista', 'Minimalista', 'Simple y limpio'),
('tematico', 'Temático', 'Basado en un tema específico')
ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, description = EXCLUDED.description;
