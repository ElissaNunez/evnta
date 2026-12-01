import { useEffect, useState } from 'react'
import { useNavigate, Link, useParams } from 'react-router-dom'
import { Star, BadgeCheck, MapPin, Globe, Instagram, Phone, Mail, Heart, FileText, MessageSquareReply } from 'lucide-react'
import { toast } from 'sonner'
import { getProviderPublic, getProviderSubcategories, getProviderContact } from '@/services/providers'
import { useAuth } from '@/contexts/AuthContext'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { supabase } from '@/lib/supabase'
import { requestQuote } from '@/services/quotes'
import { getProviderReviews, respondToReview } from '@/services/reviews'
import type { ReviewRow, ProviderPublic } from '@/types'
import { Textarea } from '@/components/ui/textarea'
import { formatDate, initials } from '@/lib/utils'
import { getMyEvents } from '@/services/events'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'

export function ProviderProfilePage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const [provider, setProvider] = useState<ProviderPublic | null | undefined>(undefined)
  const [subcats, setSubcats] = useState<{ id: string; name: string; category_id: string }[]>([])
  const [contact, setContact] = useState<{ phone: string | null; email: string | null } | null>(null)
  const [isFavorite, setIsFavorite] = useState(false)
  const [myEvents, setMyEvents] = useState<{ id: string; event_name: string; event_date: string; status: string }[]>([])
  const [selectedEvent, setSelectedEvent] = useState('')
  const [isDateBlocked, setIsDateBlocked] = useState(false)
  const [quoteMessage, setQuoteMessage] = useState('')
  const [quoteDialogOpen, setQuoteDialogOpen] = useState(false)
  const [sending, setSending] = useState(false)
  const [reviews, setReviews] = useState<ReviewRow[]>([])
  const [responses, setResponses] = useState<Record<string, string>>({})

  useEffect(() => {
    if (provider) getProviderReviews(provider.id).then(setReviews).catch(() => setReviews([]))
  }, [provider])
  const navigate = useNavigate()

  useEffect(() => {
    if (user?.role === 'cliente') {
      getMyEvents().then(evs => setMyEvents(evs.filter(e => e.status === 'published' || e.status === 'draft')))
    }
  }, [user])

  useEffect(() => {
    if (!provider || !selectedEvent) {
      setIsDateBlocked(false)
      return
    }
    const ev = myEvents.find(e => e.id === selectedEvent)
    if (!ev?.event_date) {
      setIsDateBlocked(false)
      return
    }
    supabase
      .from('availability')
      .select('status')
      .eq('provider_id', provider.id)
      .eq('date', ev.event_date)
      .eq('status', 'blocked')
      .maybeSingle()
      .then(({ data }) => setIsDateBlocked(!!data))
  }, [provider, selectedEvent, myEvents])

  useEffect(() => {
    if (!id) return
    getProviderPublic(id).then(async p => {
      setProvider(p)
      if (p) {
        setSubcats(await getProviderSubcategories(p.id))
        try { setContact(await getProviderContact(p.id)) } catch { setContact(null) }
      }
    }).catch(() => setProvider(null))
  }, [id])

  useEffect(() => {
    if (!user || !id) return
    supabase.from('favorites').select('provider_id').eq('user_id', user.id).eq('provider_id', id)
      .then(({ data }) => setIsFavorite(!!data?.length))
  }, [user, id])

  if (provider === undefined) return <LoadingScreen />
  if (!provider) return (
    <div className="mx-auto max-w-2xl px-4 py-20">
      <EmptyState title="Proveedor no encontrado" description="Es posible que el perfil ya no esté activo."
        action={<Button asChild variant="outline"><Link to="/explorar">Volver al directorio</Link></Button>} />
    </div>
  )

  const toggleFavorite = async () => {
    if (!user) { toast.info('Inicia sesión para guardar favoritos'); return }
    try {
      if (isFavorite) {
        await supabase.from('favorites').delete().eq('user_id', user.id).eq('provider_id', provider.id)
        setIsFavorite(false); toast.success('Quitado de favoritos')
      } else {
        await supabase.from('favorites').insert({ user_id: user.id, provider_id: provider.id })
        setIsFavorite(true); toast.success('Guardado en favoritos')
      }
    } catch (e) { toast.error((e as Error).message) }
  }

  const onRequestQuote = async () => {
    if (!provider || isDateBlocked) return
    setSending(true)
    try {
      await requestQuote({ event_id: selectedEvent, provider_id: provider.id, message: quoteMessage || undefined })
      toast.success('Solicitud enviada. El proveedor te responderá con una cotización.')
      setQuoteDialogOpen(false)
      navigate(`/evento/${selectedEvent}/cotizaciones`)
    } catch (e) {
      const err = e as { code?: string; message?: string }
      if (err.code === '23505' || err.message?.includes('quote_requests_active_unique_idx') || err.message?.includes('duplicate key')) {
        toast.success('Ya tienes una cotización activa con este proveedor para este evento.')
        setQuoteDialogOpen(false)
        navigate(`/evento/${selectedEvent}/cotizaciones`)
      } else {
        toast.error(err.message || 'No se pudo enviar la solicitud')
      }
    } finally {
      setSending(false)
    }
  }

  const quoteButton = user?.role === 'cliente' && provider && (
    myEvents.length > 0 ? (
      <Dialog open={quoteDialogOpen} onOpenChange={setQuoteDialogOpen}>
        <DialogTrigger asChild>
          <Button className="evnta-gradient-bg border-0 text-white hover:opacity-90"><FileText className="mr-2 h-4 w-4" /> Solicitar cotización</Button>
        </DialogTrigger>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Solicitar cotización a {provider.business_name}</DialogTitle>
            <DialogDescription>El proveedor verá los datos de tu evento y te responderá con una propuesta desglosada.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ev">Tu evento</Label>
              <select id="ev" value={selectedEvent} onChange={e => setSelectedEvent(e.target.value)}
                className="h-10 w-full rounded-md border bg-white px-3 text-sm">
                <option value="">Selecciona un evento…</option>
                {myEvents.map(e => <option key={e.id} value={e.id}>{e.event_name}</option>)}
              </select>
              {isDateBlocked && (
                <p className="rounded-md bg-red-50 px-3 py-2 text-xs text-red-600">
                  Este proveedor no tiene disponibilidad para la fecha de este evento.
                </p>
              )}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="msg">Mensaje (opcional)</Label>
              <textarea id="msg" rows={3} value={quoteMessage} onChange={e => setQuoteMessage(e.target.value)}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                placeholder="Cuéntale detalles: horarios, cantidades, referencias…" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQuoteDialogOpen(false)}>Cancelar</Button>
            <Button disabled={sending || !selectedEvent || isDateBlocked} onClick={onRequestQuote} className="evnta-gradient-bg border-0 text-white hover:opacity-90">
              {sending ? 'Enviando…' : 'Enviar solicitud'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    ) : (
      <Button asChild className="evnta-gradient-bg border-0 text-white hover:opacity-90">
        <Link to="/crear-evento"><FileText className="mr-2 h-4 w-4" /> Crea un evento para cotizar</Link>
      </Button>
    )
  )

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      {/* Portada */}
      <div className="relative overflow-hidden rounded-3xl bg-white/90 shadow-sm">
        {provider.cover_image_url
          ? <img src={provider.cover_image_url} alt="" className="h-44 w-full object-cover" />
          : <div className="h-44 w-full evnta-gradient-bg opacity-90" />}
        <div className="p-6">
          <div className="-mt-16 flex flex-wrap items-end gap-4">
            <Avatar className="h-24 w-24 border-4 border-white shadow-lg">
              {provider.logo_url && <AvatarImage src={provider.logo_url} alt={provider.business_name} />}
              <AvatarFallback className="bg-evnta-100 text-2xl text-evnta-700">{initials(provider.business_name)}</AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1 pb-1">
              <div className="flex items-center gap-2">
                <h1 className="truncate text-2xl font-bold">{provider.business_name}</h1>
                {provider.is_verified && <BadgeCheck className="h-6 w-6 shrink-0 text-evnta-600" />}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                <span className="flex items-center gap-1 text-amber-500">
                  <Star className="h-4 w-4 fill-current" /> {Number(provider.rating).toFixed(1)}
                  <span className="text-muted-foreground">({provider.reviews_count} reseñas)</span>
                </span>
                <span className="flex items-center gap-1"><MapPin className="h-4 w-4" />{[provider.city, provider.state].filter(Boolean).join(', ') || 'México'}</span>
              </div>
            </div>
            <div className="flex gap-2 pb-1">
              {quoteButton}
              <Button variant={isFavorite ? 'default' : 'outline'} onClick={toggleFavorite}
                className={isFavorite ? 'evnta-gradient-bg border-0 text-white' : ''}>
                <Heart className={`mr-2 h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
                {isFavorite ? 'En favoritos' : 'Guardar'}
              </Button>
            </div>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {provider.description && (
            <section className="rounded-2xl bg-white/90 p-6">
              <h2 className="mb-2 text-lg font-semibold">Acerca de</h2>
              <p className="text-sm leading-relaxed text-muted-foreground">{provider.description}</p>
            </section>
          )}
          {reviews.length > 0 && (
            <section className="rounded-2xl bg-white/90 p-6">
              <h2 className="mb-4 text-lg font-semibold">Reseñas ({reviews.length})</h2>
              <div className="space-y-4">
                {reviews.map(r => (
                  <div key={r.id} className="rounded-xl border bg-white p-4">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm font-semibold">{r.reviewer?.name ?? 'Cliente verificado'}</p>
                      <div className="flex items-center gap-0.5 text-amber-500">
                        {Array.from({ length: r.rating }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                      </div>
                    </div>
                    {r.comment && <p className="mt-2 text-sm text-muted-foreground">{r.comment}</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{formatDate(r.created_at)}</p>
                    {r.response ? (
                      <div className="mt-3 rounded-lg bg-evnta-50 px-3 py-2 text-sm">
                        <p className="flex items-center gap-1 text-xs font-semibold text-evnta-700"><MessageSquareReply className="h-3.5 w-3.5" /> Respuesta del proveedor</p>
                        <p className="mt-1 text-muted-foreground">{r.response.body}</p>
                      </div>
                    ) : user && provider && provider.user_id === user.id ? (
                      <div className="mt-3 space-y-2">
                        <Textarea rows={2} value={responses[r.id] ?? ''} onChange={e => setResponses({ ...responses, [r.id]: e.target.value })}
                          placeholder="Responde públicamente a esta reseña" className="text-sm" />
                        <Button size="sm" variant="outline" disabled={!responses[r.id]?.trim()}
                          onClick={async () => { await respondToReview(r.id, responses[r.id]); toast.success('Respuesta publicada'); setReviews(await getProviderReviews(provider.id)) }}>
                          Responder
                        </Button>
                      </div>
                    ) : null}
                  </div>
                ))}
              </div>
            </section>
          )}
          {subcats.length > 0 && (
            <section className="rounded-2xl bg-white/90 p-6">
              <h2 className="mb-3 text-lg font-semibold">Servicios</h2>
              <div className="flex flex-wrap gap-2">
                {subcats.map(s => <Badge key={s.id} variant="secondary" className="bg-evnta-50 text-evnta-700">{s.name}</Badge>)}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-6">
          <section className="rounded-2xl bg-white/90 p-6">
            <h2 className="mb-3 text-lg font-semibold">Contacto</h2>
            {contact?.phone && (
              <p className="flex items-center gap-2 text-sm"><Phone className="h-4 w-4 text-evnta-600" /> {contact.phone}</p>
            )}
            {contact?.email && (
              <p className="mt-2 flex items-center gap-2 text-sm"><Mail className="h-4 w-4 text-evnta-600" /> {contact.email}</p>
            )}
            {provider.website && (
              <a href={provider.website} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-2 text-sm text-evnta-600 hover:underline">
                <Globe className="h-4 w-4" /> Sitio web
              </a>
            )}
            {provider.instagram && (
              <a href={`https://instagram.com{provider.instagram.replace('@', '')}`} target="_blank" rel="noreferrer" className="mt-2 flex items-center gap-2 text-sm text-evnta-600 hover:underline">
                <Instagram className="h-4 w-4" /> {provider.instagram}
              </a>
            )}
            {!contact?.phone && !contact?.email && !provider.website && !provider.instagram && (
              <p className="text-sm text-muted-foreground">Este proveedor no ha publicado datos de contacto.</p>
            )}
          </section>
          <section className="rounded-2xl bg-white/90 p-6 text-sm text-muted-foreground">
            {provider.is_verified
              ? 'Perfil verificado por EVNTA: identidad y actividad comercial revisadas.'
              : 'Perfil en proceso de verificación.'}
          </section>
        </aside>
      </div>
    </div>
  )
}
