// ============================================================
// EVNTA Edge Function: stripe-webhook
// ÚNICA vía legítima para marcar pagos como exitosos/fallidos.
//   * Verifica firma del webhook (STRIPE_WEBHOOK_SECRET).
//   * Idempotencia por event_id en webhook_events (reintentos de Stripe
//     o ataques de repetición no producen efectos duplicados).
//   * payment_intent.succeeded  -> payments.status = succeeded + notificaciones
//   * payment_intent.payment_failed -> payments.status = failed + notificación
//   * checkout.session.completed -> providers.plan + subscriptions (trial)
//   * charge.refunded -> payments.status = refunded + refunds
// ============================================================
import { getServiceClient } from '../_shared/supabase.ts'
import { getStripe } from '../_shared/stripe.ts'

Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('Method not allowed', { status: 405 })

  const signature = req.headers.get('stripe-signature')
  const webhookSecret = Deno.env.get('STRIPE_WEBHOOK_SECRET')
  if (!signature || !webhookSecret) return new Response('Webhook no configurado', { status: 400 })

  const payload = await req.text()
  const stripe = getStripe()

  let event: import('npm:stripe@17').Stripe.Event
  try {
    event = await stripe.webhooks.constructEventAsync(payload, signature, webhookSecret)
  } catch {
    return new Response('Firma inválida', { status: 400 })
  }

  const supabase = getServiceClient()

  // Idempotencia a nivel evento
  const { error: dupError } = await supabase
    .from('webhook_events')
    .insert({ provider: 'stripe', event_id: event.id, event_type: event.type, payload: event as never })
  if (dupError) return new Response(JSON.stringify({ received: true, duplicate: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })

  try {
    switch (event.type) {
      case 'payment_intent.succeeded': {
        const pi = event.data.object as import('npm:stripe@17').Stripe.PaymentIntent
        const { data: payment } = await supabase
          .from('payments').select('id, payer_id, payee_provider_id, amount, contract_id')
          .eq('stripe_payment_intent_id', pi.id).single()
        if (payment) {
          await supabase.from('payments')
            .update({ status: 'succeeded', paid_at: new Date().toISOString(), stripe_charge_id: pi.latest_charge as string ?? null })
            .eq('id', payment.id)
          const { data: provider } = await supabase.from('providers').select('user_id').eq('id', payment.payee_provider_id).single()
          await supabase.from('notifications').insert([
            { user_id: payment.payer_id, type: 'payment', title: 'Anticipo pagado', body: `Tu pago de $${payment.amount} fue confirmado.`, link: payment.contract_id ? `/contrato/${payment.contract_id}` : null },
            ...(provider ? [{ user_id: provider.user_id, type: 'payment', title: 'Recibiste un pago', body: `Anticipo de $${payment.amount} confirmado en tu cuenta conectada.`, link: payment.contract_id ? `/contrato/${payment.contract_id}` : null }] : []),
          ])
        }
        break
      }
      case 'payment_intent.payment_failed': {
        const pi = event.data.object as import('npm:stripe@17').Stripe.PaymentIntent
        const { data: payment } = await supabase
          .from('payments').select('id, payer_id')
          .eq('stripe_payment_intent_id', pi.id).single()
        if (payment) {
          await supabase.from('payments').update({ status: 'failed' }).eq('id', payment.id)
          await supabase.from('notifications').insert({
            user_id: payment.payer_id, type: 'payment', title: 'Pago no procesado',
            body: 'No pudimos procesar tu pago. Intenta con otra tarjeta.', link: null,
          })
        }
        break
      }
      case 'checkout.session.completed': {
        const session = event.data.object as import('npm:stripe@17').Stripe.Checkout.Session
        const providerId = session.metadata?.provider_id
        const planCode = session.metadata?.plan_code
        const subscriptionId = session.subscription as string
        if (providerId && planCode) {
          await supabase.from('providers')
            .update({ plan: planCode, trial_active: false })
            .eq('id', providerId)
          const sub = await stripe.subscriptions.retrieve(subscriptionId)
          await supabase.from('subscriptions').upsert({
            provider_id: providerId,
            plan_code: planCode,
            status: sub.status === 'trialing' ? 'trialing' : 'active',
            stripe_subscription_id: subscriptionId,
            current_period_start: new Date((sub as { current_period_start: number }).current_period_start * 1000).toISOString(),
            current_period_end: new Date((sub as { current_period_end: number }).current_period_end * 1000).toISOString(),
          }, { onConflict: 'stripe_subscription_id' })
        }
        break
      }
      case 'charge.refunded': {
        const charge = event.data.object as import('npm:stripe@17').Stripe.Charge
        const { data: payment } = await supabase
          .from('payments').select('id, payer_id')
          .eq('stripe_charge_id', charge.id).single()
        if (payment) {
          const amount = (charge.amount_refunded ?? 0) / 100
          await supabase.from('payments').update({ status: 'refunded' }).eq('id', payment.id)
          await supabase.from('refunds').insert({ payment_id: payment.id, amount, reason: 'Reembolso Stripe', stripe_refund_id: null })
          await supabase.from('notifications').insert({
            user_id: payment.payer_id, type: 'refund', title: 'Reembolso procesado', body: `Se reembolsaron $${amount} MXN.`, link: null,
          })
        }
        break
      }
    }
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { 'Content-Type': 'application/json' } })
  }

  return new Response(JSON.stringify({ received: true }), { status: 200, headers: { 'Content-Type': 'application/json' } })
})
