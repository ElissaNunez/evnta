import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types'

export async function updateMyProfile(input: Partial<Pick<Profile, 'name' | 'phone' | 'city' | 'state'>>): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { error } = await supabase.from('profiles').update(input).eq('id', user.id)
  if (error) throw error
}

export async function uploadAvatar(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg'
  const path = `${userId}/avatar.${ext}`
  const { error } = await supabase.storage.from('avatars').upload(path, file, { upsert: true, cacheControl: '3600' })
  if (error) throw error
  const { data } = supabase.storage.from('avatars').getPublicUrl(path)
  await supabase.from('profiles').update({ avatar_url: data.publicUrl }).eq('id', userId)
  return data.publicUrl
}

export async function uploadLogo(userId: string, file: File): Promise<string> {
  const ext = file.name.split('.').pop() ?? 'jpg'
  const path = `${userId}/logo.${ext}`
  const { error } = await supabase.storage.from('portfolios').upload(path, file, { upsert: true, cacheControl: '3600' })
  if (error) throw error
  const { data } = supabase.storage.from('portfolios').getPublicUrl(path)
  return data.publicUrl
}
