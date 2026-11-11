// ============================================================
// EVNTA - Pruebas E2E (Playwright)
// Ejecutar en tu entorno:  npx playwright install chromium && npm run test:e2e
// Requiere: app en localhost:5173 + proyecto Supabase con migraciones 001-013
// y DESARROLLO con "Confirm email" desactivado (o flujo de confirmación por API).
// Las credenciales de prueba se generan únicas por corrida.
// ============================================================
import { test, expect } from '@playwright/test'

const stamp = Date.now()
const CLIENT = { name: 'Cliente E2E', email: `e2e.cliente.${stamp}@evnta.test`, password: 'E2eHola1234' }
const PROVIDER = { name: 'Proveedor E2E', business: 'Banquete E2E MX', email: `e2e.proveedor.${stamp}@evnta.test`, password: 'E2eHola1234' }

test.describe('EVNTA - flujo completo cliente/proveedor', () => {
  test('registro, evento, cotización, contrato, firma y reseña', async ({ browser }) => {
    // ---- 1. Registro proveedor ----
    const pCtx = await browser.newContext()
    const pPage = await pCtx.newPage()
    await pPage.goto('/registro-proveedor')
    await pPage.getByLabel('Nombre comercial').fill(PROVIDER.business)
    await pPage.getByLabel('Tu nombre').fill(PROVIDER.name)
    await pPage.getByLabel('Correo electrónico').fill(PROVIDER.email)
    await pPage.getByLabel('Contraseña').fill(PROVIDER.password)
    await pPage.getByRole('button', { name: 'Crear cuenta de proveedor' }).click()
    await expect(pPage.getByText('Casi listo')).toBeVisible()
    await pPage.goto('/login')
    await pPage.getByLabel('Correo electrónico').fill(PROVIDER.email)
    await pPage.getByLabel('Contraseña').fill(PROVIDER.password)
    await pPage.getByRole('button', { name: 'Entrar' }).click()
    await expect(pPage).toHaveURL(/proveedor\/panel/)
    // Perfil comercial mínimo
    await pPage.goto('/proveedor/perfil')
    await pPage.getByLabel('Descripción').fill('Banquete de prueba E2E')
    await pPage.getByLabel('Ciudad').fill('CDMX')
    await pPage.getByLabel('Estado').selectOption('Ciudad de México')
    await pPage.getByRole('button', { name: 'Guardar cambios' }).click()
    await expect(pPage.getByText('Perfil comercial guardado')).toBeVisible()

    // ---- 2. Registro cliente y evento ----
    const cCtx = await browser.newContext()
    const cPage = await cCtx.newPage()
    await cPage.goto('/registro')
    await cPage.getByLabel('Tu nombre').fill(CLIENT.name)
    await cPage.getByLabel('Correo electrónico').fill(CLIENT.email)
    await cPage.getByLabel('Contraseña').fill(CLIENT.password)
    await cPage.getByRole('button', { name: 'Crear cuenta gratis' }).click()
    await expect(cPage.getByText('Revisa tu correo')).toBeVisible()
    await cPage.goto('/login')
    await cPage.getByLabel('Correo electrónico').fill(CLIENT.email)
    await cPage.getByLabel('Contraseña').fill(CLIENT.password)
    await cPage.getByRole('button', { name: 'Entrar' }).click()
    await expect(cPage).toHaveURL(/\/panel/)

    await cPage.goto('/crear-evento')
    await cPage.getByLabel('Nombre del evento').fill('Evento E2E')
    await cPage.getByLabel('Tipo de evento').selectOption('boda')
    await cPage.getByLabel('Fecha').fill('2027-01-15')
    await cPage.getByLabel('Ciudad').fill('CDMX')
    await cPage.getByLabel('Estado').selectOption('Ciudad de México')
    await cPage.getByLabel('Número de invitados').fill('100')
    await cPage.getByLabel(/Presupuesto estimado/).fill('50000')
    await cPage.getByRole('button', { name: 'Guardar y publicar' }).click()
    await expect(cPage).toHaveURL(/\/panel/)

    // ---- 3. Solicitud de cotización ----
    await cPage.goto('/explorar?q=Banquete')
    await cPage.getByText(PROVIDER.business).click()
    await cPage.getByRole('button', { name: 'Solicitar cotización' }).click()
    await cPage.locator('select#ev').selectOption({ index: 1 })
    await cPage.getByRole('button', { name: 'Enviar solicitud' }).click()

    // ---- 4. Proveedor cotiza ----
    await pPage.goto('/proveedor/solicitudes')
    await expect(pPage.getByText('Evento E2E')).toBeVisible()
    await pPage.getByRole('link', { name: 'Cotizar' }).first().click()
    await pPage.getByLabel('Título de la propuesta').fill('Paquete E2E')
    await pPage.getByPlaceholder('Servicio o producto').fill('Menú completo 100 pax')
    await pPage.locator('input').nth(3).fill('100')      // cantidad
    await pPage.locator('input').nth(4).fill('300')      // precio unitario
    await pPage.getByRole('button', { name: 'Enviar cotización' }).click()
    await expect(pPage).toHaveURL(/proveedor\/solicitudes/)

    // ---- 5. Cliente acepta -> contrato; ambos firman ----
    await cPage.goto('/panel')
    await cPage.getByRole('button', { name: 'Cotizaciones' }).first().click()
    await cPage.getByRole('button', { name: 'Aceptar y generar contrato' }).click()
    await expect(cPage).toHaveURL(/\/contrato\//)
    await cPage.getByRole('button', { name: 'Firmar contrato' }).click()
    await expect(cPage.getByText('tu firma ya está registrada', { exact: false })).toBeVisible()
    await pPage.goto('/contratos')
    await pPage.getByRole('link').first().click()
    await pPage.getByRole('button', { name: 'Firmar contrato' }).click()
    await expect(pPage.getByText('contrato activo', { exact: false }).first()).toBeVisible()

    // ---- 6. Completar y reseñar ----
    await cPage.getByRole('button', { name: 'Marcar como completado' }).click()
    await cPage.getByRole('button', { name: 'Dejar reseña' }).click()
    await cPage.getByRole('button', { name: '4 estrellas' }).click()
    await cPage.getByRole('button', { name: 'Publicar reseña' }).click()
    await expect(cPage.getByText('Gracias', { exact: false })).toBeVisible()

    await cCtx.close()
    await pCtx.close()
  })
})
