import { LegalPage } from '@/components/shared/LegalPage'

export function PrivacidadPage() {
  return <LegalPage title="Aviso de privacidad" updatedAt="2026-10-26" sections={[
    { heading: '1. Responsable del tratamiento', body: [
      'EVNTA, con domicilio en la Ciudad de México, es el responsable del tratamiento de tus datos personales conforme a la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP).'] },
    { heading: '2. Datos que recabamos', body: [
      'Identificación: nombre y correo electrónico. Contacto: teléfono y ubicación (ciudad/estado). Comerciales: información de perfiles de proveedores y datos de eventos.',
      'No almacenamos datos de tarjetas bancarias: los pagos se procesan directamente en la pasarela certificada configurada en la plataforma.'] },
    { heading: '3. Finalidades', body: [
      'A. Obligatorias: creación y administración de tu cuenta, operación de la plataforma, formalización y evidencia de contratos, atención de disputas.',
      'B. Adicionales (que podrás oponerte en cualquier momento): envío de promociones, boletines y mejoras de producto.'] },
    { heading: '4. Transferencias', body: [
      'Tus datos de contacto se comparten con el Proveedor o Cliente contraparte únicamente cuando celebras una contratación a través de la plataforma, o cuando un Proveedor activa la opción de mostrar sus datos públicamente en su perfil.',
      'No transferimos datos a terceros ajenos a la operación sin tu consentimiento, salvo requerimiento de autoridad competente.'] },
    { heading: '5. Medios para ejercer tus derechos (ARCO)', body: [
      'Puedes ejercer tus derechos de Acceso, Rectificación, Cancelación y Oposición enviando una solicitud a hola@evnta.mx. Respondemos conforme a los plazos de la LFPDPPP.'] },
    { heading: '6. Medios para revocar el consentimiento', body: [
      'En cualquier momento puedes revocar el consentimiento que has otorgado para el tratamiento de tus datos, sin que se leguen efectos retroactivos, mediante solicitud a hola@evnta.mx.'] },
    { heading: '7. Cambios al aviso', body: [
      'Cualquier cambio a este aviso se publicará en www.evnta.mx/aviso-privacidad. El uso continuo de la plataforma implica la aceptación de la versión vigente.'] },
  ]} />
}
