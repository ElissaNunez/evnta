import Stripe from 'npm:stripe@17'

export function getStripe(): Stripe {
  const key = Deno.env.get('STRIPE_SECRET_KEY')
  if (!key) throw new Error('STRIPE_SECRET_KEY no configurado en secretos de Supabase')
  return new Stripe(key, { apiVersion: '2024-11-20.acacia' as never })
}
