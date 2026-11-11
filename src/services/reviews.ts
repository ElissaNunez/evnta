import { supabase } from '@/lib/supabase'
import type { ReviewRow } from '@/types'

const reviewSelect = `
  id, contract_id, reviewer_id, reviewee_provider_id, rating, comment, status, created_at,
  reviewer:public_profiles!reviews_reviewer_id_fkey(name, avatar_url)
`

export async function getProviderReviews(providerId: string): Promise<ReviewRow[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select(reviewSelect)
    .eq('reviewee_provider_id', providerId)
    .eq('status', 'published')
    .order('created_at', { ascending: false })
  if (error) throw error
  const reviews = data as ReviewRow[]
  if (!reviews.length) return []
  const { data: responses } = await supabase
    .from('review_responses')
    .select('id, review_id, body, created_at')
    .in('review_id', reviews.map(r => r.id))
  const respMap = new Map(((responses ?? []) as { review_id: string; id: string; body: string; created_at: string }[]).map(r => [r.review_id, { id: r.id, body: r.body, created_at: r.created_at }]))
  return reviews.map(r => ({ ...r, response: respMap.get(r.id) ?? null }))
}

export async function createReview(input: { contract_id: string; rating: number; comment?: string }): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { data: contract } = await supabase.from('contracts').select('provider_id').eq('id', input.contract_id).single()
  if (!contract) throw new Error('Contrato no encontrado')
  const { error } = await supabase.from('reviews').insert({
    contract_id: input.contract_id,
    reviewer_id: user.id,
    reviewee_provider_id: contract.provider_id,
    rating: input.rating,
    comment: input.comment || null,
  })
  if (error) throw error
}

export async function respondToReview(reviewId: string, body: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { data: provider } = await supabase.from('providers').select('id').eq('user_id', user.id).single()
  if (!provider) throw new Error('Perfil de proveedor no encontrado')
  const { error } = await supabase.from('review_responses').insert({ review_id: reviewId, provider_id: provider.id, body })
  if (error) throw error
}

export async function getMyReviewForContract(contractId: string): Promise<ReviewRow | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await supabase
    .from('reviews')
    .select('id, contract_id, reviewer_id, reviewee_provider_id, rating, comment, status, created_at')
    .eq('contract_id', contractId)
    .eq('reviewer_id', user.id)
    .maybeSingle()
  if (error) throw error
  return data as ReviewRow | null
}
