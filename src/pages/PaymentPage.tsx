import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { loadStripe } from '@stripe/stripe-js'
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js'
import { ArrowLeft, ShieldCheck, CreditCard } from 'lucide-react'
import { toast } from 'sonner'
import { createAdvancePayment, getContractAdvancePayment } from '@/services/payments'
import { useContract } from '@/hooks/useContracts'
import { useAuth } from '@/contexts/AuthContext'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatMXN } from '@/lib/utils'
import type { PaymentRow } from '@/types'

const stripePromise = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY as string)
  : Promise.resolve(null)

function PayForm({ clientSecret, contractId, amount }: { clientSecret: string; contractId: string; amount: number }) {
  const stripe = useStripe()
  const elements = useElements()
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState<'idle' | 'processing' | 'done' | 'error'>('idle')

  const onPay = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!stripe || !elements) return
    setBusy(true); setStatus('processing')
    const { error } = await stripe.confirmPayment({
      elements,
      redirect: 'if_required',
    })
    if (error) {
      setStatus('error')
      toast.error(error.message ?? 'No se pudo procesar el pago')
      setBusy(false)
    } else {
      // La fuente de verdad es la fila payments actualizada por el webhook.
      // Esperamos su confirmación consultando el estado real (máx. ~20 s).
      for (let i = 0; i < 10; i++) {
        await new Promise(r => setTimeout(r, 2000))
        const p = await getContractAdvancePayment(contractId)
        if (p?.status === 'succeeded') { setStatus('done'); setBusy(false); return }
        if (p?.status === 'failed') { setStatus('error'); setBusy(false); return }
      }
      setStatus('idle'); setBusy(false)
      toast.info('Pago enviado. Lo confirmaremos en unos segundos; revisa el contrato.')
    }
  }

  if (status === 'done') {
    return (
      <div className="py-8 text-center">
        <ShieldCheck className="mx-auto mb-3 h-12 w-12 text-green-600" />
        <h2 className="text-xl font-bold">Anticipo confirmado</h2>
        <p className="mt-2 text-sm text-muted-foreground">Tu pago fue verificado por la plataforma. El proveedor recibió la confirmación.</p>
        <Button asChild className="mt-6 evnta-gradient-bg border-0 text-white hover:opacity-90"><Link to={`/contrato/${contractId}`}>Volver al contrato</Link></Button>
      </div>
    )
  }

  return (
    <form onSubmit={onPay} className="space-y-5">
      <PaymentElement options={{ layout: 'tabs' }} />
      <Button type="submit" disabled={!stripe || busy} className="w-full evnta-gradient-bg border-0 py-6 text-base text-white hover:opacity-90">
        <CreditCard className="mr-2 h-5 w-5" />
        {busy ? 'Procesando…' : `Pagar ${formatMXN(amount)}`}
      </Button>
      {status === 'error' && <p className="text-sm text-destructive">El pago no se procesó. Intenta con otra tarjeta.</p>}
      <p className="flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-evnta-600" />
        Procesado por Stripe. EVNTA nunca ve ni almacena los datos de tu tarjeta. El anticipo queda protegido conforme al contrato.
      </p>
    </form>
  )
}

export function PaymentPage() {
  const { contractId } = useParams<{ contractId: string }>()
  const { user } = useAuth()
  const { contract, isLoading } = useContract(contractId)
  const [intent, setIntent] = useState<{ client_secret: string; payment_id: string } | null>(null)
  const [payment, setPayment] = useState<PaymentRow | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!contractId || !user || !contract) return
    if (contract.client_id !== user.id) { setError('Solo el cliente puede pagar este anticipo.'); return }
    getContractAdvancePayment(contractId).then(async p => {
      setPayment(p)
      if (p?.status === 'succeeded') return // ya pagado; no creamos otro
      try { setIntent(await createAdvancePayment(contractId)) }
      catch (e) { setError((e as Error).message) }
    }).catch(e => setError(e.message))
  }, [contractId, user, contract])

  const ready = useMemo(() => stripePromise && intent, [intent])

  if (isLoading) return <LoadingScreen />
  if (error) return (
    <div className="mx-auto max-w-md px-4 py-20 text-center">
      <p className="text-destructive">{error}</p>
      <Button asChild variant="outline" className="mt-4"><Link to={contract ? `/contrato/${contract.id}` : '/contratos'}>Volver</Link></Button>
    </div>
  )
  if (!contract) return null

  if (payment?.status === 'succeeded') {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <ShieldCheck className="mx-auto mb-3 h-12 w-12 text-green-600" />
        <h1 className="text-2xl font-bold">Anticipo ya pagado</h1>
        <p className="mt-2 text-muted-foreground">{formatMXN(payment.amount)} · {formatMXN(payment.amount)} confirmados el {new Date(payment.paid_at!).toLocaleDateString('es-MX')}</p>
        <Button asChild className="mt-6 evnta-gradient-bg border-0 text-white hover:opacity-90"><Link to={`/contrato/${contract.id}`}>Ver contrato</Link></Button>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <Link to={`/contrato/${contract.id}`} className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-evnta-600">
        <ArrowLeft className="h-4 w-4" /> Volver al contrato {contract.number}
      </Link>
      <Card className="bg-white/95">
        <CardContent className="p-6">
          <h1 className="text-2xl font-bold">Pagar anticipo</h1>
          <p className="mt-1 text-sm text-muted-foreground">{contract.title}</p>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-evnta-50 px-4 py-3">
            <span className="text-sm font-medium">Anticipo del contrato</span>
            <span className="text-xl font-bold">{formatMXN(contract.advance_amount)}</span>
          </div>
          {!import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY ? (
            <p className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-700">
              Pasarela de pago no configurada: agrega VITE_STRIPE_PUBLISHABLE_KEY a tu .env.local (ver README).
            </p>
          ) : ready ? (
            <div className="mt-6">
              <Elements stripe={stripePromise} options={{ clientSecret: intent!.client_secret }}>
                <PayForm clientSecret={intent!.client_secret} contractId={contract.id} amount={contract.advance_amount} />
              </Elements>
            </div>
          ) : (
            <LoadingScreen />
          )}
        </CardContent>
      </Card>
    </div>
  )
}
