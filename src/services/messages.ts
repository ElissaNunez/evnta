import { supabase } from '@/lib/supabase'
import type { ConversationRow, MessageRow } from '@/types'

const convSelect = `
  id, quote_request_id, client_id, provider_user_id, last_message_at, created_at,
  quote_request:quote_requests(event:events(event_name))
`

export async function getMyConversations(): Promise<ConversationRow[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { data, error } = await supabase
    .from('conversations')
    .select(convSelect)
    .or(`client_id.eq.${user.id},provider_user_id.eq.${user.id}`)
    .order('last_message_at', { ascending: false })
  if (error) throw error

  const conversations = data as ConversationRow[]
  // Datos del otro participante (vista pública limitada: sin PII)
  const others = conversations.map(c => c.client_id === user.id ? c.provider_user_id : c.client_id)
  const { data: profiles } = others.length
    ? await supabase.from('public_profiles').select('id, name, avatar_url').in('id', others)
    : { data: [] as { id: string; name: string; avatar_url: string | null }[] }
  const profileMap = new Map((profiles ?? []).map((p: { id: string; name: string; avatar_url: string | null }) => [p.id, p]))

  // No leídos
  const { data: unread } = await supabase
    .from('messages')
    .select('conversation_id, id')
    .in('conversation_id', conversations.map(c => c.id))
    .is('read_at', null)
    .neq('sender_id', user.id)
  const unreadMap = new Map<string, number>()
  for (const m of unread ?? []) {
    unreadMap.set((m as { conversation_id: string }).conversation_id, (unreadMap.get((m as { conversation_id: string }).conversation_id) ?? 0) + 1)
  }

  return conversations.map(c => ({
    ...c,
    other_user: profileMap.get(c.client_id === user.id ? c.provider_user_id : c.client_id) ?? null,
    unread_count: unreadMap.get(c.id) ?? 0,
  }))
}

export async function getMessages(conversationId: string): Promise<MessageRow[]> {
  const { data, error } = await supabase
    .from('messages')
    .select('id, conversation_id, sender_id, body, read_at, created_at')
    .eq('conversation_id', conversationId)
    .order('created_at', { ascending: true })
  if (error) throw error
  // Marcar como leídos los mensajes entrantes
  const { data: { user } } = await supabase.auth.getUser()
  if (user) {
    await supabase.from('messages')
      .update({ read_at: new Date().toISOString() })
      .eq('conversation_id', conversationId)
      .is('read_at', null)
      .neq('sender_id', user.id)
  }
  return data as MessageRow[]
}

export async function sendMessage(conversationId: string, body: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { error } = await supabase.from('messages').insert({ conversation_id: conversationId, sender_id: user.id, body })
  if (error) throw error
}
