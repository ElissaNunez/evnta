import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, FileText, Check, Star, BadgeCheck } from 'lucide-react'
import { toast } from 'sonner'
import { useEventQuoteRequests } from '@/hooks/useQuotes'
import { acceptQuote } from '@/services/quotes'
import { useEvent } from '@/hooks/useEventDetail'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatMXN, formatDate } from '@/lib/utils'
import type { QuoteRow } from '@/types'

const QSTATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pendiente', cls: 'bg-slate-100 text-slate-600' },
  accepted: { label: 'Aceptada', cls: 'bg-green-50 text-green-700' },
  rejected: { label: 'Rechazada', cls: 'bg-red-50 text-red-600' },
  expired: { label: 'Expirada', cls: 'bg-amber-50 text-amber-700' },
}

export function EventQuotesPage() {
  const { id } = useParams<{ id: string }>()
  const { event, isLoading: eventLoading } = useEvent(id)
  const { requests, isLoading, refresh } = useEventQuoteRequests(id)
  const [accepting, setAccepting] = useState<string | null>(null)

  const onAccept = async (quote: QuoteRow) => {
    setAccepting(quote.id)
    try {
      const contractId = await acceptQuote(quote.id)
      toast.success('Cotización aceptada. Se generó tu contrato.')
      window.location.href = `/contrato/${contractId}`
    } catch (e) { toast.error((e as Error).message) }
    finally { setAccepting(null); refresh() }
  }

  if (eventLoading || isLoading) return <LoadingScreen />

  const pendingQuotes = requests.flatMap(r => (r.quotes ?? []).filter(q => q.status === 'pending'))

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <Link to="/panel" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-evnta-600">
        <ArrowLeft className="h-4 w-4" /> Volver a mis eventos
      </Link>
      <h1 className="text-3xl font-bold">Cotizaciones</h1>
      <p className="mt-1 text-muted-foreground">{event?.event_name} · {event ? formatDate(event.event_date) : ''}</p>

      {requests.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={FileText} title="Sin solicitudes todavía"
            description="Explora el directorio y solicita cotizaciones a los proveedores que te interesen." />
        </div>
      ) : (
        <div className="mt-8 space-y-6">
          {requests.map(r => (
            <Card key={r.id} className="bg-white/90">
              <CardContent className="p-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {r.provider && (
                      <>
                        <span className="font-semibold">{r.provider.business_name}</span>
                        {r.provider.city && <span className="text-sm text-muted-foreground">{r.provider.city}, {r.provider.state}</span>}
                      </>
                    )}
                  </div>
                  <Badge className={QSTATUS[r.status]?.cls ?? 'bg-slate-100'}>
                    {r.status === 'pending' ? 'Esperando cotización'
                      : r.status === 'quoted' ? 'Cotización recibida'
                      : r.status === 'accepted' ? 'Aceptada' : r.status}
                  </Badge>
                </div>

                {(r.quotes ?? []).map(q => (
                  <div key={q.id} className="mt-4 rounded-xl border bg-white p-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="font-semibold">{q.title}</p>
                        {q.notes && <p className="mt-1 text-sm text-muted-foreground">{q.notes}</p>}
                      </div>
                      <div className="text-right">
                        <p className="text-xl font-bold">{formatMXN(q.amount)}</p>
                        <p className="text-xs text-muted-foreground">
                          Anticipo {q.advance_percent}% · {formatMXN(q.amount * q.advance_percent / 100)}
                          {q.valid_until ? ` · Válida hasta ${formatDate(q.valid_until)}` : ''}
                        </p>
                      </div>
                    </div>
                    {(q.items?.length ?? 0) > 0 && (
                      <table className="mt-3 w-full text-sm">
                        <thead>
                          <tr className="border-b text-left text-xs text-muted-foreground">
                            <th className="py-1.5 font-medium">Concepto</th>
                            <th className="py-1.5 text-right font-medium">Cant.</th>
                            <th className="py-1.5 text-right font-medium">P. unitario</th>
                            <th className="py-1.5 text-right font-medium">Importe</th>
                          </tr>
                        </thead>
                        <tbody>
                          {q.items!.map(i => (
                            <tr key={i.id} className="border-b last:border-0">
                              <td className="py-1.5">{i.description}</td>
                              <td className="py-1.5 text-right">{i.quantity}</td>
                              <td className="py-1.5 text-right">{formatMXN(i.unit_price)}</td>
                              <td className="py-1.5 text-right font-medium">{formatMXN(i.quantity * i.unit_price)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    <div className="mt-3 flex items-center justify-end">
                      {q.status === 'pending' && r.status !== 'accepted' ? (
                        <Button size="sm" disabled={accepting === q.id} onClick={() => onAccept(q)}
                          className="evnta-gradient-bg border-0 text-white hover:opacity-90">
                          <Check className="mr-1.5 h-4 w-4" /> {accepting === q.id ? 'Aceptando…' : 'Aceptar y generar contrato'}
                        </Button>
                      ) : (
                        <Badge className={QSTATUS[q.status]?.cls ?? 'bg-slate-100'}>{QSTATUS[q.status]?.label ?? q.status}</Badge>
                      )}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
          {pendingQuotes.length > 1 && (
            <p className="text-center text-xs text-muted-foreground">
              <Star className="mr-1 inline h-3.5 w-3.5 text-amber-500" />
              Compara el total, el anticipo y la vigencia. Al aceptar una cotización, las demás se rechazan automáticamente y se genera el contrato.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
