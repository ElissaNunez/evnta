import { useState } from 'react'
import { Link } from 'react-router-dom'
import { FileText, CalendarDays, MapPin, ArrowRight } from 'lucide-react'
import { useProviderQuoteRequests } from '@/hooks/useQuotes'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'

const HSTATUS: Record<string, { label: string; cls: string }> = {
  accepted: { label: 'Aceptada', cls: 'bg-green-50 text-green-700' },
  rejected: { label: 'Rechazada', cls: 'bg-red-50 text-red-600' },
  cancelled: { label: 'Cancelada', cls: 'bg-slate-100 text-slate-600' },
  expired: { label: 'Expirada', cls: 'bg-slate-100 text-slate-600' },
}

export function ProviderQuoteRequestsPage() {
  const { requests, isLoading } = useProviderQuoteRequests()
  const [showHistory, setShowHistory] = useState(false)

  if (isLoading) return <LoadingScreen />

  const pending = requests.filter(r => r.status === 'pending' || r.status === 'quoted')
  const history = requests.filter(r => r.status !== 'pending' && r.status !== 'quoted')

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold">Solicitudes de cotización</h1>
      <p className="mt-1 text-muted-foreground">Respondes con una propuesta detallada; el cliente compara y acepta.</p>

      {requests.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={FileText} title="Sin solicitudes todavía"
            description="Completa tu perfil comercial con servicios y descripción para aparecer en más búsquedas." />
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {pending.map(r => (
            <Card key={r.id} className="bg-white/90">
              <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div>
                  <p className="font-semibold">{r.event?.event_name ?? 'Evento'}</p>
                  <div className="mt-1.5 flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" /> {r.event ? formatDate(r.event.event_date) : ''}</span>
                    <span className="flex items-center gap-1"><MapPin className="h-4 w-4" /> {[r.event?.city, r.event?.state].filter(Boolean).join(', ')}</span>
                  </div>
                  {r.message && <p className="mt-2 text-sm italic text-muted-foreground">“{r.message}”</p>}
                </div>
                <div className="flex items-center gap-3">
                  {r.quotes?.length ? (
                    <Badge className="bg-blue-50 text-blue-700">Cotización enviada</Badge>
                  ) : (
                    <Badge className="bg-amber-50 text-amber-700">Por responder</Badge>
                  )}
                  {!r.quotes?.length && (
                    <Button asChild size="sm" className="evnta-gradient-bg border-0 text-white hover:opacity-90">
                      <Link to={`/proveedor/solicitud/${r.id}/cotizar`}>Cotizar <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Link>
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}

          {history.length > 0 && (
            <div className="pt-2">
              <div className="text-center">
                <Button variant="ghost" size="sm" onClick={() => setShowHistory(v => !v)} className="text-xs text-muted-foreground">
                  {showHistory
                    ? 'Ocultar historial'
                    : `Ver ${history.length} solicitud(es) histórica(s)`}
                </Button>
              </div>

              {showHistory && (
                <div className="mt-4 space-y-3">
                  {history.map(r => {
                    const st = HSTATUS[r.status] ?? { label: r.status, cls: 'bg-slate-100 text-slate-600' }
                    return (
                      <Card key={r.id} className="bg-white/70">
                        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                          <div>
                            <p className="font-semibold text-muted-foreground">{r.event?.event_name ?? 'Evento'}</p>
                            <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                              {r.event?.event_date && (
                                <span className="flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {formatDate(r.event.event_date)}</span>
                              )}
                              <span>Solicitada el {formatDate(r.created_at)}</span>
                            </div>
                            {r.message && <p className="mt-1.5 text-xs italic text-muted-foreground">“{r.message}”</p>}
                          </div>
                          <Badge className={st.cls}>{st.label}</Badge>
                        </CardContent>
                      </Card>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
