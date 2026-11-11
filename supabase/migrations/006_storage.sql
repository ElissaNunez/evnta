-- ============================================================
-- EVNTA 006 - Supabase Storage
-- Públicos: avatars, portfolios (contenido de marketing)
-- Privados: contracts, evidence, documents (signed URLs de corta duración)
-- ============================================================
INSERT INTO storage.buckets (id, name, public) VALUES ('avatars', 'avatars', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('portfolios', 'portfolios', true) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('contracts', 'contracts', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('evidence', 'evidence', false) ON CONFLICT (id) DO NOTHING;
INSERT INTO storage.buckets (id, name, public) VALUES ('documents', 'documents', false) ON CONFLICT (id) DO NOTHING;

-- avatars/portfolios: lectura pública; escritura solo en carpeta propia (uid/...)
DROP POLICY IF EXISTS "avatars_public_read" ON storage.objects;
CREATE POLICY "avatars_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'avatars');
DROP POLICY IF EXISTS "avatars_own_write" ON storage.objects;
CREATE POLICY "avatars_own_write" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "avatars_own_update" ON storage.objects;
CREATE POLICY "avatars_own_update" ON storage.objects
    FOR UPDATE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "avatars_own_delete" ON storage.objects;
CREATE POLICY "avatars_own_delete" ON storage.objects
    FOR DELETE TO authenticated USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "portfolios_public_read" ON storage.objects;
CREATE POLICY "portfolios_public_read" ON storage.objects FOR SELECT USING (bucket_id = 'portfolios');
DROP POLICY IF EXISTS "portfolios_own_write" ON storage.objects;
CREATE POLICY "portfolios_own_write" ON storage.objects
    FOR INSERT TO authenticated WITH CHECK (bucket_id = 'portfolios' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "portfolios_own_update" ON storage.objects;
CREATE POLICY "portfolios_own_update" ON storage.objects
    FOR UPDATE TO authenticated USING (bucket_id = 'portfolios' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "portfolios_own_delete" ON storage.objects;
CREATE POLICY "portfolios_own_delete" ON storage.objects
    FOR DELETE TO authenticated USING (bucket_id = 'portfolios' AND (storage.foldername(name))[1] = auth.uid()::text);

-- buckets privados: solo el dueño de la carpeta lee/escribe; nada es público
DROP POLICY IF EXISTS "contracts_private" ON storage.objects;
CREATE POLICY "contracts_private" ON storage.objects
    FOR ALL TO authenticated
    USING (bucket_id = 'contracts' AND (storage.foldername(name))[1] = auth.uid()::text)
    WITH CHECK (bucket_id = 'contracts' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "evidence_private" ON storage.objects;
CREATE POLICY "evidence_private" ON storage.objects
    FOR ALL TO authenticated
    USING (bucket_id = 'evidence' AND (storage.foldername(name))[1] = auth.uid()::text)
    WITH CHECK (bucket_id = 'evidence' AND (storage.foldername(name))[1] = auth.uid()::text);

DROP POLICY IF EXISTS "documents_private" ON storage.objects;
CREATE POLICY "documents_private" ON storage.objects
    FOR ALL TO authenticated
    USING (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text)
    WITH CHECK (bucket_id = 'documents' AND (storage.foldername(name))[1] = auth.uid()::text);
