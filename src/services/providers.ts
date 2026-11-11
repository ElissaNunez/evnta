import { supabase } from '@/lib/supabase'
import type { DirectoryFilters, DirectoryResult, ProviderPublic, ProviderRow } from '@/types'

export async function searchProviders(f: DirectoryFilters): Promise<DirectoryResult> {
  const from = (f.page - 1) * f.pageSize
  const to = from + f.pageSize - 1

  let query = supabase
    .from('providers_public')
    .select('id, user_id, business_name, description, category, city, state, website, instagram, logo_url, cover_image_url, rating, reviews_count, is_verified, plan, created_at', { count: 'exact' })

  if (f.category) query = query.eq('category', f.category)
  if (f.city) query = query.ilike('city', `%${f.city}%`)
  if (f.state) query = query.ilike('state', `%${f.state}%`)
  if (f.minRating) query = query.gte('rating', f.minRating)
  if (f.verifiedOnly) query = query.eq('is_verified', true)
  if (f.search) {
    // pg_trgm habilitado (001): búsqueda tolerante en nombre comercial y descripción
    query = query.or(`business_name.ilike.%${f.search}%,description.ilike.%${f.search}%`)
  }

  if (f.subcategory) {
    // Filtrar por la tabla puente normalizada
    const { data: linked } = await supabase
      .from('provider_subcategories')
      .select('provider_id')
      .eq('subcategory_id', f.subcategory)
    const ids = (linked ?? []).map((r: { provider_id: string }) => r.provider_id)
    query = ids.length ? query.in('id', ids) : query.in('id', ['00000000-0000-0000-0000-000000000000'])
  }

  const { data, error, count } = await query
    .order('rating', { ascending: false })
    .order('reviews_count', { ascending: false })
    .range(from, to)
  if (error) throw error
  return { providers: (data ?? []) as ProviderPublic[], total: count ?? 0, page: f.page, pageSize: f.pageSize }
}

export async function getProviderPublic(id: string): Promise<ProviderPublic | null> {
  const { data, error } = await supabase
    .from('providers_public')
    .select('id, user_id, business_name, description, category, city, state, website, instagram, logo_url, cover_image_url, rating, reviews_count, is_verified, plan, created_at')
    .eq('id', id)
    .maybeSingle()
  if (error) throw error
  return data as ProviderPublic | null
}

export async function getProviderSubcategories(providerId: string) {
  const { data, error } = await supabase
    .from('provider_subcategories')
    .select('subcategory:subcategories(id, name, category_id)')
    .eq('provider_id', providerId)
  if (error) throw error
  return (data ?? []).map((r: { subcategory: unknown }) => r.subcategory as { id: string; name: string; category_id: string })
}

export async function getProviderContact(providerId: string): Promise<{ phone: string | null; email: string | null } | null> {
  const { data, error } = await supabase.rpc('get_provider_contact', { p_provider_id: providerId })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return row ?? null
}

export async function getMyProviderProfile(): Promise<ProviderRow | null> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  const { data, error } = await supabase
    .from('providers')
    .select('*')
    .eq('user_id', user.id)
    .maybeSingle()
  if (error) throw error
  return data as ProviderRow | null
}

export async function updateMyProviderProfile(input: Partial<ProviderRow>): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { error } = await supabase.from('providers').update(input).eq('user_id', user.id)
  if (error) throw error
}

export async function setMyProviderSubcategories(subcategoryIds: string[]): Promise<void> {
  const profile = await getMyProviderProfile()
  if (!profile) throw new Error('Perfil de proveedor no encontrado')
  await supabase.from('provider_subcategories').delete().eq('provider_id', profile.id)
  if (subcategoryIds.length) {
    const { error } = await supabase
      .from('provider_subcategories')
      .insert(subcategoryIds.map(subcategory_id => ({ provider_id: profile.id, subcategory_id })))
    if (error) throw error
  }
}

export async function getMyProviderSubcategoryIds(): Promise<string[]> {
  const profile = await getMyProviderProfile()
  if (!profile) return []
  const { data, error } = await supabase
    .from('provider_subcategories')
    .select('subcategory_id')
    .eq('provider_id', profile.id)
  if (error) throw error
  return (data ?? []).map((r: { subcategory_id: string }) => r.subcategory_id)
}
