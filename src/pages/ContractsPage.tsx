import { Link } from 'react-router-dom'
import { FileSignature, ArrowRight } from 'lucide-react'
import { useContracts } from '@/hooks/useContracts'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatMXN, formatDate } from '@/lib/utils'

const CSTATUS: Record<string, { label: string; cls: string }> = {
  sent: { label: 'Pendiente de firma', cls: 'bg-amber-50 text-amber-700' },
  partially_signed: { label: 'Firmado por una parte', cls: 'bg-blue-50 text-blue-700' },
  active: { label: 'Activo', cls: 'bg-green-50 text-green-700' },
  completed: { label: 'Completado', cls: 'bg-slate-100 text-slate-600' },
  cancelled: { label: 'Cancelado', cls: 'bg-red-50 text-red-600' },
  draft: { label: 'Borrador', cls: 'bg-slate-100 text-slate-600' },
}

export function ContractsPage() {
  const { contracts, isLoading } = useContracts()

  if (isLoading) return <LoadingScreen />

  return (
    <div className="mx-auto max-w-4xl px-4 py-10">
      <h1 className="text-3xl font-bold">Contratos</h1>
      <p className="mt-1 text-muted-foreground">Formaliza tus contrataciones con evidencia de firma de ambas partes.</p>

      {contracts.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={FileSignature} title="Sin contratos todavía"
            description="Acepta una cotización desde el panel de tu evento para generar el contrato." />
        </div>
      ) : (
        <div className="mt-8 space-y-4">
          {contracts.map(c => (
            <Link key={c.id} to={`/contrato/${c.id}`}>
              <Card className="bg-white/90 transition-shadow hover:shadow-lg hover:shadow-evnta-100">
                <CardContent className="flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="font-semibold">{c.title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {c.number} · {c.event?.event_name ?? ''} · {c.event_date ? formatDate(c.event_date) : ''}
                    </p>
                    <p className="mt-0.5 text-sm text-muted-foreground">{c.provider?.business_name}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="font-bold">{formatMXN(c.amount)}</p>
                      <p className="text-xs text-muted-foreground">Anticipo {formatMXN(c.advance_amount)}</p>
                    </div>
                    <Badge className={CSTATUS[c.status]?.cls}>{CSTATUS[c.status]?.label ?? c.status}</Badge>
                    <ArrowRight className="h-4 w-4 text-muted-foreground" />
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
