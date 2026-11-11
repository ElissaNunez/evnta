import { useCallback, useEffect, useState } from 'react'
import { getMyConversations, getMessages, sendMessage } from '@/services/messages'
import type { ConversationRow, MessageRow } from '@/types'

export function useConversations() {
  const [conversations, setConversations] = useState<ConversationRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setIsLoading(true); setError(null)
    try { setConversations(await getMyConversations()) }
    catch (e) { setError((e as Error).message) }
    finally { setIsLoading(false) }
  }, [])

  useEffect(() => {
    refresh()
    const interval = setInterval(refresh, 20000) // sondeo ligero de nuevos mensajes
    return () => clearInterval(interval)
  }, [refresh])

  return { conversations, isLoading, error, refresh }
}

export function useMessages(conversationId: string | undefined) {
  const [messages, setMessages] = useState<MessageRow[]>([])
  const [isLoading, setIsLoading] = useState(!!conversationId)

  const refresh = useCallback(async () => {
    if (!conversationId) return
    setIsLoading(true)
    try { setMessages(await getMessages(conversationId)) }
    catch { /* conversación sin acceso */ }
    finally { setIsLoading(false) }
  }, [conversationId])

  useEffect(() => { refresh() }, [refresh])

  const send = async (body: string) => {
    if (!conversationId) return
    await sendMessage(conversationId, body)
    await refresh()
  }

  return { messages, isLoading, send, refresh }
}
