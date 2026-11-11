import { supabase } from '@/lib/supabase'
import type { AvailabilityRow } from '@/types'

export async function getMyAvailability(monthsAhead = 3): Promise<AvailabilityRow[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { data: provider } = await supabase.from('providers').select('id').eq('user_id', user.id).single()
  if (!provider) return []
  const from = new Date().toISOString().slice(0, 10)
  const to = new Date(Date.now() + monthsAhead * 30 * 24 * 3600 * 1000).toISOString().slice(0, 10)
  const { data, error } = await supabase
    .from('availability')
    .select('provider_id, date, status, reason')
    .eq('provider_id', provider.id)
    .gte('date', from)
    .lte('date', to)
    .order('date')
  if (error) throw error
  return data as AvailabilityRow[]
}

export async function blockDate(date: string, reason?: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { data: provider } = await supabase.from('providers').select('id').eq('user_id', user.id).single()
  if (!provider) throw new Error('Perfil de proveedor no encontrado')
  const { error } = await supabase
    .from('availability')
    .upsert({ provider_id: provider.id, date, status: 'blocked', reason: reason ?? null }, { onConflict: 'provider_id,date' })
  if (error) throw error
}

export async function unblockDate(date: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { data: provider } = await supabase.from('providers').select('id').eq('user_id', user.id).single()
  if (!provider) throw new Error('Perfil de proveedor no encontrado')
  const { error } = await supabase
    .from('availability')
    .upsert({ provider_id: provider.id, date, status: 'available', reason: null }, { onConflict: 'provider_id,date' })
  if (error) throw error
}

export async function getProviderAvailability(providerId: string, from: string, to: string): Promise<AvailabilityRow[]> {
  const { data, error } = await supabase
    .from('availability')
    .select('provider_id, date, status, reason')
    .eq('provider_id', providerId)
    .gte('date', from)
    .lte('date', to)
  if (error) throw error
  return data as AvailabilityRow[]
}
