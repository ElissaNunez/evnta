import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MessageSquare, Send } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { useConversations, useMessages } from '@/hooks/useMessages'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { cn, initials, formatDate } from '@/lib/utils'

function Thread({ conversationId, otherName }: { conversationId: string; otherName: string }) {
  const { user } = useAuth()
  const { messages, isLoading, send } = useMessages(conversationId)
  const [draft, setDraft] = useState('')
  const [sending, setSending] = useState(false)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }) }, [messages.length])

  const onSend = async (e: React.FormEvent) => {
    e.preventDefault()
    const body = draft.trim()
    if (!body) return
    setSending(true)
    try { await send(body); setDraft('') }
    catch (err) { toast.error((err as Error).message) }
    finally { setSending(false) }
  }

  if (isLoading) return <LoadingScreen />

  return (
    <div className="flex h-full flex-col">
      <div className="border-b bg-white/80 px-4 py-3">
        <p className="text-sm font-semibold">{otherName}</p>
        <p className="text-xs text-muted-foreground">Conversación vinculada a una solicitud de cotización</p>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto p-4">
        {messages.map(m => {
          const mine = m.sender_id === user?.id
          return (
            <div key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[75%] rounded-2xl px-4 py-2.5 text-sm shadow-sm',
                mine ? 'evnta-gradient-bg text-white' : 'bg-white')}>
                <p className="whitespace-pre-wrap">{m.body}</p>
                <p className={cn('mt-1 text-[10px]', mine ? 'text-white/70' : 'text-muted-foreground')}>
                  {new Date(m.created_at).toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          )
        })}
        {!messages.length && <p className="py-10 text-center text-sm text-muted-foreground">Envía el primer mensaje para acordar detalles.</p>}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={onSend} className="flex items-center gap-2 border-t bg-white/80 p-3">
        <Input value={draft} onChange={e => setDraft(e.target.value)} placeholder="Escribe un mensaje…" maxLength={4000} />
        <Button type="submit" disabled={sending || !draft.trim()} size="icon" className="evnta-gradient-bg border-0 text-white hover:opacity-90" aria-label="Enviar">
          <Send className="h-4 w-4" />
        </Button>
      </form>
    </div>
  )
}

export function MessagesPage() {
  const [params, setParams] = useSearchParams()
  const { conversations, isLoading, refresh } = useConversations()
  const activeId = params.get('c') ?? conversations[0]?.id ?? null

  useEffect(() => { const t = setInterval(refresh, 20000); return () => clearInterval(t) }, [refresh])

  if (isLoading) return <LoadingScreen />

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="mb-6 text-3xl font-bold">Mensajes</h1>
      {conversations.length === 0 ? (
        <EmptyState icon={MessageSquare} title="Sin conversaciones"
          description="Las conversaciones se crean automáticamente cuando solicitas o recibes una cotización." />
      ) : (
        <div className="grid overflow-hidden rounded-2xl border bg-white/70 shadow-sm md:grid-cols-[18rem_1fr]" style={{ height: '32rem' }}>
          <aside className="overflow-y-auto border-r bg-white/60 max-md:max-h-40">
            {conversations.map(c => (
              <button key={c.id} onClick={() => setParams({ c: c.id })}
                className={cn('flex w-full items-center gap-3 px-4 py-3 text-left transition-colors',
                  c.id === activeId ? 'bg-evnta-50' : 'hover:bg-secondary')}>
                <Avatar className="h-10 w-10">
                  {c.other_user?.avatar_url && <AvatarImage src={c.other_user.avatar_url} alt={c.other_user.name} />}
                  <AvatarFallback className="bg-evnta-100 text-evnta-700">{initials(c.other_user?.name ?? '?')}</AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium">{c.other_user?.name ?? 'Usuario'}</p>
                    <span className="text-[10px] text-muted-foreground">{formatDate(c.last_message_at)}</span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{c.quote_request?.event?.event_name ?? 'Evento'}</p>
                </div>
                {(c.unread_count ?? 0) > 0 && (
                  <Badge className="evnta-gradient-bg border-0 px-1.5 text-[10px] text-white">{c.unread_count}</Badge>
                )}
              </button>
            ))}
          </aside>
          <section className="max-md:h-96">
            {activeId ? (
              <Thread conversationId={activeId} otherName={conversations.find(c => c.id === activeId)?.other_user?.name ?? ''} />
            ) : (
              <div className="flex h-full items-center justify-center p-8 text-sm text-muted-foreground">Selecciona una conversación.</div>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
