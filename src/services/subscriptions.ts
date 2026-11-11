import { supabase } from '@/lib/supabase'
import type { SubscriptionPlanRow, SubscriptionRow } from '@/types'

export async function getSubscriptionPlans(): Promise<SubscriptionPlanRow[]> {
  const { data, error } = await supabase
    .from('subscription_plans')
    .select('*')
    .eq('is_active', true)
    .order('display_order')
  if (error) throw error
  return data as SubscriptionPlanRow[]
}

export async function getMySubscription(): Promise<SubscriptionRow | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data: provider } = await supabase.from('providers').select('id').eq('user_id', user.id).maybeSingle()
  if (!provider) return null
  const { data, error } = await supabase
    .from('subscriptions')
    .select('id, provider_id, plan_code, status, current_period_end, created_at')
    .eq('provider_id', provider.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data as SubscriptionRow | null
}

// Redirige a Stripe Checkout para cambiar de plan (el webhook confirma el cambio).
export async function startPlanCheckout(planCode: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke('create-subscription-checkout', {
    body: {
      plan_code: planCode,
      success_url: `${window.location.origin}/proveedor/planes?exito=1`,
      cancel_url: `${window.location.origin}/proveedor/planes?cancelado=1`,
    },
  })
  if (error) throw new Error(error.message ?? 'No se pudo iniciar el cambio de plan')
  if (data?.error) throw new Error(data.error)
  return data.url as string
}
