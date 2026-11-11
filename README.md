# EVNTA — Todo para tu evento en un solo lugar

Marketplace de planificación de eventos para México. Clientes organizan eventos y contratan proveedores verificados; proveedores reciben solicitudes de cotización y gestionan su agenda y pagos en un solo lugar.

**Stack:** React 18.3 + TypeScript + Vite 5 + Tailwind 3.4 + shadcn/ui · Supabase (Auth/Postgres/Storage/Edge Functions) · Vercel

---

## 1. Configuración del entorno

```bash
npm install
cp .env.example .env.local
# Completa VITE_SUPABASE_URL y VITE_SUPABASE_ANON_KEY con tu proyecto Supabase
npm run dev
```

> Sin credenciales de Supabase la app no inicia (fallo explícito, sin datos simulados).

## 2. Base de datos (Supabase)

En el **SQL Editor** de tu proyecto Supabase, ejecuta **en orden** las migraciones de `supabase/migrations/`:

```
001_extensions.sql
002_auth_core.sql   ← incluye el trigger de registro EXCEPTION-safe
003_catalogs.sql    ← seed idempotente: 10 categorías / 91 subcategorías / 18 tipos de evento
004_providers.sql
005_events.sql
006_storage.sql
007_availability.sql  ← agenda del proveedor + bloqueo automático por contrato
008_quotes.sql        ← solicitudes y cotizaciones + RPC accept_quote transaccional
009_contracts.sql     ← contratos con firma por RPC (evidencia SHA-256) y folio automático
010_comms.sql         ← conversaciones, mensajería y notificaciones por triggers
011_payments.sql      ← pagos, comisiones por plan, reembolsos, webhooks (idempotencia)
012_subscriptions.sql ← planes administrables + historial de suscripciones
013_reputation_disputes.sql ← reseñas (solo contrato completado) + disputas con evidencia
```

Después, en **Authentication → Providers**, habilita Email (y desactiva "Confirm email" solo en desarrollo si quieres probar sin correo).

**Promover un admin** (SQL Editor):

```sql
UPDATE profiles SET role = 'admin' WHERE email = 'tu-correo@dominio.com';
```

## 3. Reglas de arquitectura

- El frontend **jamás** inserta perfiles ni proveedores: el trigger `handle_new_user` (002) es la única fuente, con respaldo EXCEPTION-safe en `audit_logs`.
- Roles: `cliente | proveedor | admin` (español). Nunca se auto-asigna `admin` (`guard_role_change`).
- Teléfono/email de proveedores solo públicos si el proveedor lo consiente (`show_contact_publicly` + RPC `get_provider_contact`).
- Catálogos viven en la BD: el código no hardcodea categorías.
- Pagos (Fase 4): webhooks firmados + idempotencia; el estado de pago solo lo muta el servidor.

## 4. Despliegue

**Vercel:** importar repo → framework Vite → build `npm run build` → output `dist`. `vercel.json` ya incluye rewrites SPA.

**Supabase producción:** proyecto Pro, habilitar confirmación de correo, configurar plantillas de email, revisión de límites de rate-limit en Authentication.

## 5. Roadmap de fases

- ✅ **Fase 2 (este entregable):** núcleo — auth unificado, registro cliente/proveedor, perfiles, eventos con borradores, catálogos en BD, directorio con búsqueda paginada, paneles base, landing oficial, legales.
- ⏳ **Fase 3:** cotizaciones, agenda/disponibilidad, contratos con versiones, mensajería, notificaciones por email.
- ⏳ **Fase 4:** suscripciones administrables, pagos (Stripe Connect elegido; adaptador Mercado Pago), comisiones por reglas, reembolsos.
- ⏳ **Fase 5:** panel admin completo (verificación de proveedores, gestión de catálogos, disputas, auditoría), reseñas validadas por contrato.
- ⏳ **Fase 6:** suite de pruebas E2E (registro/confirmación, RLS entre usuarios) y hardening final.

## 6. Validación

```bash
npm run build   # tsc --noEmit + vite build
npm run lint
npm test        # vitest
```

**Pruebas manuales mínimas tras desplegar Supabase:**
1. Registro cliente → confirmar correo → login → panel.
2. Registro proveedor → confirmar → onboarding → aparece en `/explorar`.
3. Crear evento como borrador → publicar → editar → eliminar.
4. Buscar en directorio por categoría, ciudad y texto.
5. Abrir perfil público de proveedor: sin teléfono/email salvo consentimiento.

## 7. Integraciones externas (credenciales fuera del repo)

| Servicio | Dónde | Estado |
|---|---|---|
| Supabase | `VITE_SUPABASE_*` | Obligatorio |
| Stripe Connect (elegido) / Mercado Pago | Solo Edge Functions/secretos | Fase 4 |
| Firma electrónica (p. ej. Mifiel) | Solo servidor | Fase 3/5 |
| Resend/SendGrid (email) | Solo servidor | Fase 3 |
| WhatsApp Business API | Solo servidor | Post-Fase 4 |


---

## FASE 4 - Configuración de pagos (Stripe)

**1. Secretos en Supabase** (Dashboard → Edge Functions → Secrets) — jamás en el repo:
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
```
**2. Variable pública** en `.env.local` y en Vercel:
```
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
```
**3. Desplegar las Edge Functions:**
```bash
supabase functions deploy create-payment-intent
supabase functions deploy create-subscription-checkout
supabase functions deploy stripe-webhook
```
**4. Webhook en el dashboard de Stripe** (desarrollo con `stripe listen --forward-to .../stripe-webhook`):
- Eventos: `payment_intent.succeeded`, `payment_intent.payment_failed`, `checkout.session.completed`, `charge.refunded`

**5. Cuenta conectada del proveedor** (split de pagos): en Stripe Connect, genera la cuenta del proveedor y guarda su `stripe_account_id` en `providers.stripe_account_id` (lo asigna el admin tras el onboarding Connect). Sin cuenta conectada, el pago muestra un aviso claro; no se finge el cobro.

**6. Tarjetas de prueba (sandbox):** `4242 4242 4242 4242`, cualquier fecha futura, cualquier CVC/CZIP.

**Comisiones por plan** (`commission_rules`, editable por SQL/admin): Free 10% · Professional 6% · Enterprise 3% sobre el anticipo.

**Flujo de pago del anticipo:** contrato activo → cliente "Pagar anticipo" → Edge Function idempotente crea el PaymentIntent (fee + transfer al proveedor) → Stripe Elements cobra → **webhook firmado** marca `succeeded` y notifica a ambas partes → la página confirma leyendo el estado real de la base de datos (nunca confía en el retorno del navegador).


---

## FASE 5 - Correos transaccionales (Resend)

1. Secreto en Supabase: `RESEND_API_KEY` (y opcional `EMAIL_FROM=EVNTA <notificaciones@tu-dominio.com>`; verifica el dominio en Resend).
2. Despliega: `supabase functions deploy send-email`
3. Database Webhook (dashboard de Supabase → Database → Webhooks): tabla `notifications`, evento `INSERT`, tipo HTTP POST hacia la función `send-email`. Sin `RESEND_API_KEY`, la función omite el envío y lo registra (nunca finge entregas).

## Flujo de reputación
1. Contrato activo → servicio prestado → cliente "Marcar como completado".
2. Cliente "Dejar reseña" (1–5 estrellas, validado por `can_review` en SQL; una sola por contrato).
3. El trigger `maintain_provider_rating` recalcula `providers.rating` y `reviews_count`.
4. El proveedor responde públicamente desde su perfil.
5. Admin puede ocultar reseñas (moderación, política `reviews_admin_moderate`).

## Flujo de disputas
1. Cualquiera de las partes abre disputa desde el contrato (máx. una abierta por contrato).
2. Ambas partes intercambian mensajes y suben evidencia (bucket privado `evidence`, signed URLs).
3. Admin resuelve desde la pestaña Disputas (en revisión / resuelta / rechazada con resolución escrita).


---

## FASE 6 - Validación final (ejecutar en tu entorno)

```bash
npm install
npm run build        # tsc --noEmit + vite build
npm run lint
npm test             # vitest: utils + validaciones
npm run test:e2e     # requiere la app + Supabase en desarrollo (ver e2e/flows.spec.ts)
supabase test db     # pruebas RLS pgTAP (supabase/tests/rls_tests.sql)
```

**Checklist de aceptación funcional (contra proyecto Supabase real):**
1. Registro cliente → correo de confirmación → login → `/panel`.
2. Registro proveedor → onboarding → aparece en `/explorar` con subcategorías.
3. Crear evento (borrador) → publicar → editar → eliminar.
4. Solicitar cotización → proveedor cotiza con partidas → cliente acepta → contrato con folio.
5. Ambos firman → contrato activo → **fecha bloqueada en agenda** del proveedor.
6. Cliente paga anticipo (Stripe sandbox `4242 4242 4242 4242`) → webhook marca `succeeded` → notificación a ambos.
7. Cliente marca completado → deja reseña → rating del proveedor se actualiza.
8. Admin: verifica proveedor, edita comisión de plan, resuelve disputa.
9. RLS: usuario B no lee datos de A (cuberto por `supabase test db`).

**Hardening aplicado:** RLS en 100% de tablas con datos, vistas públicas sin PII, mutaciones de dinero/estado solo por RPC/Edge Functions, webhooks firmados + idempotencia, guardia de rol admin, buckets privados con políticas por carpeta, headers de seguridad en Vercel, sin secretos en el repo.

## Runbook de despliegue a producción
1. **Supabase (plan Pro):** crear proyecto → SQL Editor: ejecutar `supabase/migrations/001…013` en orden → Authentication: habilitar Email con confirmación + plantillas en español + rate limits → Storage: buckets creados por migración 006 → Edge Functions: `supabase functions deploy create-payment-intent create-subscription-checkout stripe-webhook send-email` + secretos (`STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`, `RESEND_API_KEY`) → Database Webhooks: `notifications` INSERT → `send-email`.
2. **Stripe (modo live):** activar cuenta, crear webhook con los 4 eventos hacia la función, completar onboarding Connect de cada proveedor y pegar su `stripe_account_id` desde el admin.
3. **Vercel:** importar repo de GitHub → env vars `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_STRIPE_PUBLISHABLE_KEY` → deploy (`vercel.json` ya incluye rewrites SPA y headers).
4. **Post-despliegue:** promover tu usuario a admin (`UPDATE profiles SET role='admin'…`), verificar flujo E2E con tarjeta de prueba live baja, activar monitoreo (Supabase + Sentry opcional).
