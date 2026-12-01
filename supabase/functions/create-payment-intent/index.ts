// ============================================================
// EVNTA Edge Function: create-payment-intent
// Crea (o reutiliza, idempotente) el PaymentIntent del anticipo de un contrato.
// Reglas:
//   * Solo el cliente del contrato puede pagar.
//   * El contrato debe estar activo (ambas firmas).
//   * Comisión = commission_rules del plan del proveedor (application_fee).
//   * Split: transfer_data.destination = stripe_account_id del proveedor (Connect).
//   * Idempotencia: una sola fila payments por contrato+kind; si ya existe
//     pendiente, se devuelve su client_secret sin crear otro cargo.
// ============================================================
import { getServiceClient, getUserClient } from '../_shared/supabase.ts'
import { getStripe } from '../_shared/stripe.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405, headers: corsHeaders })

  try {
    const { contract_id } = await req.json()
    if (!contract_id) return json({ error: 'contract_id requerido' }, 400)

    const authHeader = req.headers.get('Authorization')
    const userClient = getUserClient(authHeader)
    const { data: { user }, error: authError } = await userClient.auth.getUser()
    if (authError || !user) return json({ error: 'Sesión no válida' }, 401)

    const supabase = getServiceClient()

    const { data: contract } = await supabase
      .from('contracts').select('id, client_id, provider_id, number, advance_amount, amount, status, event_date')
      .eq('id', contract_id).single()
    if (!contract) return json({ error: 'Contrato no encontrado' }, 404)
    if (contract.client_id !== user.id) return json({ error: 'Solo el cliente puede pagar este anticipo' }, 403)
    if (contract.status !== 'active') return json({ error: 'El contrato aún no está activo (faltan firmas)' }, 409)

    // Idempotencia: si ya existe un pago de anticipo para este contrato, lo reutilizamos
    const { data: existing } = await supabase
      .from('payments').select('id, status, stripe_payment_intent_id')
      .eq('contract_id', contract_id).eq('kind', 'advance').maybeSingle()
    if (existing && existing.status !== 'failed') {
      if (existing.status === 'succeeded') return json({ error: 'El anticipo ya fue pagado' }, 409)
      const stripe = getStripe()
      const pi = await stripe.paymentIntents.retrieve(existing.stripe_payment_intent_id)
      return json({ client_secret: pi.client_secret, payment_id: existing.id, reused: true })
    }

    const { data: provider } = await supabase
      .from('providers').select('id, stripe_account_id, plan, user_id').eq('id', contract.provider_id).single()
    if (!provider) return json({ error: 'Proveedor no encontrado' }, 404)
    if (!provider.stripe_account_id) {
      return json({ error: 'El proveedor aún no tiene cuenta de pagos conectada. Contacta a EVNTA.' }, 409)
    }

    const { data: rule } = await supabase
      .from('commission_rules').select('rate_percent').eq('plan', provider.plan).eq('is_active', true).single()
    const rate = Number(rule?.rate_percent ?? 10)
    const amount = Number(contract.advance_amount)

    const idempotencyKey = `advance:${contract_id}`
    const stripe = getStripe()
    const pi = await stripe.paymentIntents.create({
      amount: Math.round(amount * 100),
      currency: 'mxn',
      application_fee_amount: Math.round(amount * 100 * rate / 100),
      transfer_data: { destination: provider.stripe_account_id },
      metadata: { contract_id, contract_number: contract.number ?? '', kind: 'advance' },
    }, { idempotencyKey })

    const { data: payment, error: payError } = await supabase
      .from('payments')
      .insert({
        contract_id,
        payer_id: user.id,
        payee_provider_id: provider.id,
        kind: 'advance',
        amount,
        fee_amount: Math.round(amount * rate) / 100,
        net_amount: Math.round(amount * (100 - rate)) / 100,
        stripe_payment_intent_id: pi.id,
        idempotency_key: idempotencyKey,
      })
      .select('id')
      .single()
    if (payError) return json({ error: payError.message }, 500)

    return json({ client_secret: pi.client_secret, payment_id: payment.id })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  })
}