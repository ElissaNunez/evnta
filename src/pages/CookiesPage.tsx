import { LegalPage } from '@/components/shared/LegalPage'

export function CookiesPage() {
  return <LegalPage title="Política de cookies" updatedAt="2026-10-26" sections={[
    { heading: '1. ¿Qué son las cookies?', body: [
      'Las cookies son pequeños archivos que los sitios web almacenan en tu dispositivo para recordar información sobre tu visita o mantener tu sesión activa.'] },
    { heading: '2. Cookies que utilizamos', body: [
      'Estrictamente necesarias: autenticación de sesión (Supabase Auth) y seguridad. Estas no se pueden desactivar sin perder funcionalidad esencial.',
      'De preferencia: configuraciones de interfaz que mejoran tu experiencia.'] },
    { heading: '3. Cookies de terceros', body: [
      'La plataforma puede integrar servicios de terceros (pasarelas de pago, analítica) que establecen sus propias cookies. Te recomendamos consultar las políticas de privacidad de dichos servicios.'] },
    { heading: '4. Gestión de cookies', body: [
      'Puedes eliminar o bloquear las cookies desde la configuración de tu navegador. Bloquear las cookies necesarias puede impedir el inicio de sesión y el uso de funciones de la plataforma.'] },
  ]} />
}
