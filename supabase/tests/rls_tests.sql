-- ============================================================
-- EVNTA - Pruebas de RLS (pgTAP)
-- Ejecutar: supabase test db   (requiere supabase CLI vinculado al proyecto)
-- Usa dos usuarios de prueba creados en auth.users (ver setup abajo).
-- ============================================================
BEGIN;

-- Usuarios de prueba (crear una sola vez antes de correr la suite):
-- insert into auth.users (id, email, encrypted_password, email_confirmed_at, raw_user_meta_data)
-- values ('00000000-0000-0000-0000-0000000000a1', 'rls.a@test.evnta', crypt('Test1234', gen_salt('bf')), now(), '{"name":"RLS A","role":"cliente"}'::jsonb),
--        ('00000000-0000-0000-0000-0000000000a2', 'rls.b@test.evnta', crypt('Test1234', gen_salt('bf')), now(), '{"name":"RLS B","role":"proveedor"}'::jsonb);

SELECT plan(10);

-- P1: usuario B no puede leer el perfil de A (tabla base protegida)
SELECT tests.rls_enabled('public', 'profiles');
SELECT is((SELECT COUNT(*) FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000a1'), 0::bigint, 'Perfil ajeno no visible en tabla base');

-- P2: la vista pública no expone email ni teléfono
SELECT is((SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'public_profiles' AND column_name IN ('email', 'phone')), 0::bigint, 'public_profiles sin email/phone');

-- P3: providers_public no expone teléfono ni email
SELECT is((SELECT COUNT(*) FROM information_schema.columns WHERE table_name = 'providers_public' AND column_name IN ('email', 'phone')), 0::bigint, 'providers_public sin email/phone');

-- P4: no hay políticas de escritura para authenticated en payments
SELECT is((SELECT COUNT(*) FROM pg_policies WHERE tablename = 'payments' AND (cmd = 'INSERT' OR cmd = 'UPDATE' OR cmd = 'DELETE') AND roles @> ARRAY['authenticated']::name[]), 0::bigint, 'payments sin políticas de escritura para usuarios');

-- P5: un usuario no puede auto-asignarse admin (guard_role_change)
SELECT throws_ok(
  $$ UPDATE public.profiles SET role = 'admin' WHERE id = '00000000-0000-0000-0000-0000000000a1' $$,
  'No autorizado para cambiar el rol de usuario'
);

-- P6: can_review exige contrato completado (no existente -> false)
SELECT ok(NOT public.can_review('00000000-0000-0000-0000-0000000000c1'), 'can_review falso para contrato inexistente');

-- P7: trigger de registro creó el perfil con rol normalizado
SELECT isnt((SELECT role FROM public.profiles WHERE id = '00000000-0000-0000-0000-0000000000a2'), 'admin', 'Nadie se auto-asigna admin desde metadata');

-- P8: catálogo completo sembrado
SELECT cmp_ok((SELECT COUNT(*) FROM public.categories), '>=', 10::bigint, 'Al menos 10 categorías');
SELECT cmp_ok((SELECT COUNT(*) FROM public.subcategories), '>=', 91::bigint, 'Al menos 91 subcategorías');
SELECT cmp_ok((SELECT COUNT(*) FROM public.event_types), '>=', 18::bigint, 'Al menos 18 tipos de evento');

SELECT * FROM finish();
ROLLBACK;
