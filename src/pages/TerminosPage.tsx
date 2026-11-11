import { LegalPage } from '@/components/shared/LegalPage'

export function TerminosPage() {
  return <LegalPage title="Términos y condiciones de uso" updatedAt="2026-10-26" sections={[
    { heading: '1. Objeto', body: [
      'EVNTA (www.evnta.mx) es una plataforma digital que conecta a personas u organizaciones que desean realizar un evento (“Clientes”) con personas o empresas que ofrecen servicios para eventos (“Proveedores”).',
      'Estos Términos regulan el acceso, navegación y uso de la plataforma. Al crear una cuenta, el usuario declara haber leído y aceptado estos Términos.'] },
    { heading: '2. Naturaleza del servicio', body: [
      'EVNTA actúa como intermediario tecnológico: facilita el contacto, la solicitud de cotizaciones, la formalización de contratos y, cuando el módulo está activo, el procesamiento de pagos. Salvo disposición expresa en contrario, los servicios contratados se prestan directamente por el Proveedor, siendo éste el único responsable de su ejecución.'] },
    { heading: '3. Cuentas y registro', body: [
      'El usuario debe proporcionar información veraz y mantenerla actualizada. Cada cuenta es personal e intransferible. El usuario es responsable de la confidencialidad de sus credenciales.',
      'EVNTA puede suspender cuentas que incumplan estos Términos o que presenten actividad fraudulenta.'] },
    { heading: '4. Obligaciones del Cliente', body: [
      'El Cliente se compromete a describir con veracidad las necesidades de su evento, a pagar los montos acordados en los contratos celebrados a través de la plataforma y a utilizar los datos de contacto de los Proveedores únicamente para fines relacionados con su evento.'] },
    { heading: '5. Obligaciones del Proveedor', body: [
      'El Proveedor se compromete a ofrecer información veraz sobre sus servicios, a responder las solicitudes de cotización de buena fe, a cumplir los contratos celebrados y a contar con los permisos y registros exigidos por la legislación aplicable a su actividad.'] },
    { heading: '6. Contratos entre partes', body: [
      'Los contratos se celebran directamente entre Cliente y Proveedor a través de los formatos disponibles en la plataforma. EVNTA conserva la evidencia de las versiones y aceptaciones con fines de acreditación. La validez legal de la firma electrónica dependerá del proveedor de firma configurado en la plataforma.'] },
    { heading: '7. Pagos y comisiones', body: [
      'Los pagos se procesan a través de pasarelas certificadas. EVNTA puede retener una comisión sobre las contrataciones gestionadas a través de la plataforma, conforme al plan del Proveedor y las reglas de comisión vigentes.',
      'Los reembolsos se sujetan a la política de cancelaciones y a lo pactado en cada contrato.'] },
    { heading: '8. Propiedad intelectual', body: [
      'El contenido de la plataforma (marca, diseño, software) es propiedad de EVNTA. Las imágenes y textos publicados por los Proveedores en sus perfiles son responsabilidad de quien los publica, otorgando a EVNTA una licencia para exhibirlos en el directorio.'] },
    { heading: '9. Limitación de responsabilidad', body: [
      'EVNTA no garantiza la disponibilidad ininterrumpida de la plataforma ni la calidad de los servicios prestados por los Proveedores, salvo en los casos y hasta los límites previstos por la legislación aplicable. La verificación de perfiles es un proceso de revisión documental, no una garantía de resultado.'] },
    { heading: '10. Legislación aplicable', body: [
      'Estos Términos se rigen por las leyes de los Estados Unidos Mexicanos. Cualquier controversia será competencia de los tribunales de la Ciudad de México, salvo fuero distinto imperativo.'] },
  ]} />
}
