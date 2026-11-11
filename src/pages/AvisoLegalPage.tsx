import { LegalPage } from '@/components/shared/LegalPage'

export function AvisoLegalPage() {
  return <LegalPage title="Aviso legal" updatedAt="2026-10-26" sections={[
    { heading: '1. Titular del sitio', body: [
      'El sitio www.evnta.mx y la plataforma EVNTA son operados por EVNTA, con domicilio en la Ciudad de México, México. Contacto: hola@evnta.mx.'] },
    { heading: '2. Propiedad intelectual', body: [
      'La marca EVNTA, su logotipo, el diseño de la plataforma, el patrón gráfico y el código son propiedad de su titular. Queda prohibida su reproducción total o parcial sin autorización expresa.',
      'Los contenidos publicados por Proveedores en sus perfiles conservan la titularidad de sus autores, quienes otorgan a EVNTA licencia de exhibición dentro del directorio.'] },
    { heading: '3. Responsabilidad sobre contenidos de terceros', body: [
      'Las imágenes, textos y precios publicados por los Proveedores son de su exclusiva responsabilidad. EVNTA retira contenido que viole derechos de terceros conforme a las leyes aplicables, a petición del titular o de oficio.'] },
    { heading: '4. Legislación aplicable y jurisdicción', body: [
      'El acceso y uso del sitio se rige por las leyes de los Estados Unidos Mexicanos. Para cualquier controversia serán competentes los tribunales de la Ciudad de México, salvo fuero distinto imperativo.'] },
  ]} />
}
