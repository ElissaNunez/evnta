import { supabase } from '@/lib/supabase'
import type { PaymentRow, FinancialSummary } from '@/types'

// Crea (o reutiliza, idempotente) el PaymentIntent del anticipo vía Edge Function.
// Las claves secretas jamás pasan por el navegador.
export async function createAdvancePayment(contractId: string): Promise<{ client_secret: string; payment_id: string }> {
  const { data, error } = await supabase.functions.invoke('create-payment-intent', {
    body: { contract_id: contractId },
  })
  if (error) throw new Error(error.message ?? 'No se pudo iniciar el pago')
  if (data?.error) throw new Error(data.error)
  return data as { client_secret: string; payment_id: string }
}

export async function getContractAdvancePayment(contractId: string): Promise<PaymentRow | null> {
  const { data, error } = await supabase
    .from('payments')
    .select('id, contract_id, payer_id, payee_provider_id, kind, amount, currency, status, fee_amount, net_amount, stripe_payment_intent_id, paid_at, created_at')
    .eq('contract_id', contractId)
    .eq('kind', 'advance')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data as PaymentRow | null
}

export async function getMyPayments(): Promise<PaymentRow[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('id, contract_id, payer_id, payee_provider_id, kind, amount, currency, status, fee_amount, net_amount, stripe_payment_intent_id, paid_at, created_at, contract:contracts(id, number, title)')
    .order('created_at', { ascending: false })
    .limit(50)
  if (error) throw error
  return data as PaymentRow[]
}

// Resumen financiero real (admin)
export async function getFinancialSummary(): Promise<FinancialSummary> {
  const { data, error } = await supabase
    .from('payments')
    .select('amount, fee_amount, status')
  if (error) throw error
  const rows = (data ?? []) as { amount: number; fee_amount: number; status: string }[]
  const succ = rows.filter(r => r.status === 'succeeded')
  return {
    totalSucceeded: succ.length,
    totalVolume: succ.reduce((a, r) => a + Number(r.amount), 0),
    totalFees: succ.reduce((a, r) => a + Number(r.fee_amount), 0),
    pendingCount: rows.filter(r => r.status === 'pending').length,
    succeededCount: succ.length,
    refundedCount: rows.filter(r => r.status === 'refunded').length,
  }
}
