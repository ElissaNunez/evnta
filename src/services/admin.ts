import { supabase } from '@/lib/supabase'
import type { AdminProviderRow, Category, Subcategory, EventType, SubscriptionPlanRow } from '@/types'

// ===== Proveedores (admin) =====
export async function adminListProviders(): Promise<AdminProviderRow[]> {
  const { data, error } = await supabase
    .from('providers')
    .select('id, user_id, business_name, city, state, is_verified, is_active, plan, stripe_account_id, rating, reviews_count, created_at')
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as AdminProviderRow[]
}

export async function adminUpdateProvider(id: string, patch: Partial<Pick<AdminProviderRow, 'is_verified' | 'is_active' | 'stripe_account_id' | 'plan'>>): Promise<void> {
  const { error } = await supabase.from('providers').update(patch).eq('id', id)
  if (error) throw error
}

// ===== Catálogos (admin) =====
export async function adminCreateCategory(input: { id: string; name: string; description?: string; display_order?: number }): Promise<void> {
  const { error } = await supabase.from('categories').insert({ ...input, icon: 'PartyPopper' })
  if (error) throw error
}
export async function adminUpdateCategory(id: string, patch: Partial<Category>): Promise<void> {
  const { error } = await supabase.from('categories').update(patch).eq('id', id)
  if (error) throw error
}
export async function adminCreateSubcategory(input: { id: string; category_id: string; name: string }): Promise<void> {
  const { error } = await supabase.from('subcategories').insert(input)
  if (error) throw error
}
export async function adminUpdateSubcategory(id: string, patch: Partial<Subcategory>): Promise<void> {
  const { error } = await supabase.from('subcategories').update(patch).eq('id', id)
  if (error) throw error
}
export async function adminUpdateEventType(id: string, patch: Partial<EventType>): Promise<void> {
  const { error } = await supabase.from('event_types').update(patch).eq('id', id)
  if (error) throw error
}
export async function adminUpdatePlan(code: string, patch: Partial<SubscriptionPlanRow>): Promise<void> {
  const { error } = await supabase.from('subscription_plans').update(patch).eq('code', code)
  if (error) throw error
}
