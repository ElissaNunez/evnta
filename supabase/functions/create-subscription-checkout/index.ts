// ============================================================
// EVNTA Edge Function: create-subscription-checkout
// El proveedor elige un plan -> Stripe Checkout Session (modo suscripción).
// El webhook confirma y actualiza providers.plan + subscriptions.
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
    const { plan_code, success_url, cancel_url } = await req.json()
    if (!plan_code || !success_url || !cancel_url) return json({ error: 'plan_code, success_url y cancel_url requeridos' }, 400)

    const userClient = getUserClient(req.headers.get('Authorization'))
    const { data: { user }, error: authError } = await userClient.auth.getUser()
    if (authError || !user) return json({ error: 'Sesión no válida' }, 401)

    const supabase = getServiceClient()
    const { data: provider } = await supabase.from('providers').select('id, stripe_account_id, plan').eq('user_id', user.id).single()
    if (!provider) return json({ error: 'Perfil de proveedor no encontrado' }, 404)

    const { data: plan } = await supabase.from('subscription_plans').select('*').eq('code', plan_code).eq('is_active', true).single()
    if (!plan) return json({ error: 'Plan no disponible' }, 404)

    const stripe = getStripe()
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      success_url,
      cancel_url,
      customer_email: user.email ?? undefined,
      line_items: [{
        quantity: 1,
        price_data: {
          currency: 'mxn',
          unit_amount: Math.round(Number(plan.price_monthly) * 100),
          recurring: { interval: 'month' },
          product_data: { name: `EVNTA ${plan.name}`, description: plan.description ?? undefined },
        },
      }],
      metadata: { provider_id: provider.id, plan_code: plan.code },
      subscription_data: { metadata: { provider_id: provider.id, plan_code: plan.code } },
    })

    return json({ url: session.url })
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