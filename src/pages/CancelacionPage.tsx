import { LegalPage } from '@/components/shared/LegalPage'

export function CancelacionPage() {
  return <LegalPage title="Política de cancelaciones y reembolsos" updatedAt="2026-10-26" sections={[
    { heading: '1. Cancelaciones de contratos', body: [
      'La cancelación de una contratación se rige primero por lo pactado en el contrato celebrado entre Cliente y Proveedor a través de la plataforma.',
      'En ausencia de pacto, el anticipo dejará de ser reembolsable cuando la cancelación ocurra a menos de 30 días naturales de la fecha del evento.'] },
    { heading: '2. Reembolsos', body: [
      'Cuando corresponda un reembolso, éste se procesará a través de la misma pasarela de pago con la que se realizó el cargo, en un plazo de 5 a 10 días hábiles posterior a su aprobación.',
      'La comisión de la plataforma por contrataciones efectivamente realizadas no es reembolsable.'] },
    { heading: '3. Incumplimiento del proveedor', body: [
      'Si el Proveedor incumple el contrato, el Cliente podrá abrir una disputa desde su panel. EVNTA revisará la evidencia documental (contrato, mensajes, comprobantes) y determinará la devolución proporcional correspondiente conforme al contrato.'] },
    { heading: '4. Fuerza mayor', body: [
      'Ninguna de las partes será responsable por incumplimientos causados por eventos de fuerza mayor. En tales casos las partes acordarán reprogramación o reembolso conforme a lo pactado en el contrato.'] },
  ]} />
}
