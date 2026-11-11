import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { CreditCard, ArrowRight } from 'lucide-react'
import { getMyPayments } from '@/services/payments'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatMXN, formatDate } from '@/lib/utils'
import type { PaymentRow } from '@/types'

const PSTATUS: Record<string, { label: string; cls: string }> = {
  pending: { label: 'Pendiente', cls: 'bg-amber-50 text-amber-700' },
  succeeded: { label: 'Pagado', cls: 'bg-green-50 text-green-700' },
  failed: { label: 'Fallido', cls: 'bg-red-50 text-red-600' },
  refunded: { label: 'Reembolsado', cls: 'bg-slate-100 text-slate-600' },
}

export function MyPaymentsPage() {
  const [payments, setPayments] = useState<PaymentRow[] | null>(null)

  useEffect(() => { getMyPayments().then(setPayments).catch(() => setPayments([])) }, [])

  if (payments === null) return <LoadingScreen />

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Mis pagos y cobros</h1>
      <p className="mt-1 text-muted-foreground">Anticipos de contratos y suscripciones asociadas a tu cuenta.</p>

      {payments.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={CreditCard} title="Sin movimientos" description="Aquí aparecerán los pagos de anticipos y cobros de tus contratos." />
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {payments.map(p => (
            <Card key={p.id} className="bg-white/95">
              <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <p className="text-sm font-semibold">{p.kind === 'advance' ? 'Anticipo de contrato' : p.kind === 'subscription' ? 'Suscripción' : 'Pago'} {p.contract?.number ? `· ${p.contract.number}` : ''}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.contract?.title ?? ''} · {formatDate(p.created_at)}
                    {p.paid_at ? ` · pagado ${formatDate(p.paid_at)}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="font-bold">{formatMXN(p.amount)}</p>
                  <Badge className={PSTATUS[p.status]?.cls}>{PSTATUS[p.status]?.label}</Badge>
                  {p.contract_id && <Link to={`/contrato/${p.contract_id}`} className="text-muted-foreground hover:text-evnta-600"><ArrowRight className="h-4 w-4" /></Link>}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
