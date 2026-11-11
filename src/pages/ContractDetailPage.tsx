import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, PenLine, XCircle, FileSignature, ShieldCheck, CreditCard, CheckCircle2, Star, ShieldAlert } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { useContract } from '@/hooks/useContracts'
import { signContract, cancelContract, completeContract } from '@/services/contracts'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Textarea } from '@/components/ui/textarea'
import { formatMXN, formatDate } from '@/lib/utils'
import { getContractAdvancePayment } from '@/services/payments'
import { createReview, getMyReviewForContract } from '@/services/reviews'
import { openDispute, getContractDispute } from '@/services/disputes'
import type { ReviewRow, DisputeRow } from '@/types'
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
} from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import type { PaymentRow } from '@/types'

const CSTATUS: Record<string, { label: string; cls: string }> = {
  sent: { label: 'Pendiente de firma', cls: 'bg-amber-50 text-amber-700' },
  partially_signed: { label: 'Firmado por una parte', cls: 'bg-blue-50 text-blue-700' },
  active: { label: 'Activo', cls: 'bg-green-50 text-green-700' },
  completed: { label: 'Completado', cls: 'bg-slate-100 text-slate-600' },
  cancelled: { label: 'Cancelado', cls: 'bg-red-50 text-red-600' },
  draft: { label: 'Borrador', cls: 'bg-slate-100 text-slate-600' },
}

export function ContractDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { user } = useAuth()
  const { contract, isLoading, refresh } = useContract(id)
  const [busy, setBusy] = useState(false)
  const [cancelReason, setCancelReason] = useState('')
  const [advancePayment, setAdvancePayment] = useState<PaymentRow | null | undefined>(undefined)
  const [myReview, setMyReview] = useState<ReviewRow | null | undefined>(undefined)
  const [dispute, setDispute] = useState<DisputeRow | null | undefined>(undefined)
  const [reviewRating, setReviewRating] = useState(5)
  const [reviewComment, setReviewComment] = useState('')
  const [disputeReason, setDisputeReason] = useState('')
  const [reviewOpen, setReviewOpen] = useState(false)
  const [disputeOpen, setDisputeOpen] = useState(false)

  useEffect(() => {
    if (!id) return
    getContractAdvancePayment(id).then(setAdvancePayment).catch(() => setAdvancePayment(null))
    getMyReviewForContract(id).then(setMyReview).catch(() => setMyReview(null))
    getContractDispute(id).then(setDispute).catch(() => setDispute(null))
  }, [id])

  const onComplete = async () => {
    setBusy(true)
    try { await completeContract(contract.id); toast.success('Servicio marcado como completado. Ya puedes dejar tu reseña.'); await refresh()
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  const onSubmitReview = async () => {
    setBusy(true)
    try {
      await createReview({ contract_id: contract.id, rating: reviewRating, comment: reviewComment || undefined })
      toast.success('¡Gracias! Tu reseña ya es pública.')
      setReviewOpen(false); setMyReview(undefined); await refresh()
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }
  const onOpenDispute = async () => {
    setBusy(true)
    try {
      await openDispute(contract.id, disputeReason)
      toast.success('Disputa abierta. El equipo EVNTA la revisará con la evidencia.')
      setDisputeOpen(false); setDispute(undefined)
    } catch (e) { toast.error((e as Error).message) } finally { setBusy(false) }
  }

  if (isLoading || !contract) return <LoadingScreen />

  const myRole = contract.client_id === user?.id ? 'cliente'
    : contract.provider_id ? 'proveedor' : null
  const alreadySigned = contract.signatures?.some(s => s.signer_id === user?.id)
  const canSign = myRole !== null && !alreadySigned && ['sent', 'partially_signed'].includes(contract.status)
  const canCancel = ['sent', 'partially_signed', 'draft'].includes(contract.status)

  const onSign = async () => {
    setBusy(true)
    try {
      const updated = await signContract(contract.id)
      toast.success(updated.status === 'active'
        ? 'Contrato activo. La fecha quedó bloqueada en la agenda del proveedor.'
        : 'Firma registrada. Falta la otra parte.')
      await refresh()
    } catch (e) { toast.error((e as Error).message) }
    finally { setBusy(false) }
  }

  const onCancel = async () => {
    setBusy(true)
    try {
      await cancelContract(contract.id, cancelReason || undefined)
      toast.success('Contrato cancelado')
      await refresh()
    } catch (e) { toast.error((e as Error).message) }
    finally { setBusy(false) }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link to="/contratos" className="mb-4 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-evnta-600">
        <ArrowLeft className="h-4 w-4" /> Todos los contratos
      </Link>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">{contract.title}</h1>
          <p className="mt-1 text-muted-foreground">{contract.number}</p>
        </div>
        <Badge className={CSTATUS[contract.status]?.cls}>{CSTATUS[contract.status]?.label}</Badge>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <Card className="bg-white/90">
          <CardContent className="p-5 text-sm">
            <p className="text-muted-foreground">Evento</p>
            <p className="font-semibold">{contract.event?.event_name}</p>
            <p className="text-muted-foreground">{contract.event_date ? formatDate(contract.event_date) : '—'}</p>
            <p className="mt-3 text-muted-foreground">Proveedor</p>
            <p className="font-semibold">{contract.provider?.business_name}</p>
          </CardContent>
        </Card>
        <Card className="bg-white/90">
          <CardContent className="p-5 text-sm">
            <p className="text-muted-foreground">Monto total</p>
            <p className="text-2xl font-bold">{formatMXN(contract.amount)}</p>
            <p className="mt-1 text-muted-foreground">Anticipo al firmar: <strong>{formatMXN(contract.advance_amount)}</strong></p>
            {advancePayment === undefined ? null : advancePayment?.status === 'succeeded' ? (
              <Badge className="mt-2 bg-green-50 text-green-700">Anticipo pagado ✓</Badge>
            ) : advancePayment?.status === 'pending' ? (
              <Badge className="mt-2 bg-amber-50 text-amber-700">Anticipo pendiente de confirmación</Badge>
            ) : contract.status === 'active' && myRole === 'cliente' ? (
              <Button asChild size="sm" className="mt-2 evnta-gradient-bg border-0 text-white hover:opacity-90">
                <Link to={`/pago/${contract.id}`}><CreditCard className="mr-1.5 h-3.5 w-3.5" /> Pagar anticipo</Link>
              </Button>
            ) : (
              <p className="mt-2 text-xs text-muted-foreground">El anticipo se paga cuando el contrato esté activo.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {contract.terms && (
        <Card className="mt-6 bg-white/90">
          <CardContent className="p-6">
            <h2 className="mb-2 font-semibold">Términos y condiciones pactados</h2>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground">{contract.terms}</p>
          </CardContent>
        </Card>
      )}

      <Card className="mt-6 bg-white/90">
        <CardContent className="p-6">
          <h2 className="mb-4 flex items-center gap-2 font-semibold"><ShieldCheck className="h-5 w-5 text-evnta-600" /> Firmas</h2>
          <div className="space-y-3">
            {(['cliente', 'proveedor'] as const).map(role => {
              const sig = contract.signatures?.find(s => s.signer_role === role)
              return (
                <div key={role} className="flex items-center justify-between rounded-xl border bg-white px-4 py-3">
                  <div>
                    <p className="text-sm font-medium capitalize">{role}</p>
                    {sig ? (
                      <p className="text-xs text-muted-foreground">
                        Firmado {formatDate(sig.created_at)} · evidencia SHA-256: {sig.document_hash.slice(0, 16)}…
                      </p>
                    ) : (
                      <p className="text-xs text-amber-600">Pendiente de firma</p>
                    )}
                  </div>
                  {sig
                    ? <Badge className="bg-green-50 text-green-700">Firmado</Badge>
                    : <Badge variant="secondary">Pendiente</Badge>}
                </div>
              )
            })}
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            {contract.status === 'active' && myRole === 'cliente' && (
              <Button disabled={busy} onClick={onComplete} className="bg-green-600 text-white hover:bg-green-700">
                <CheckCircle2 className="mr-2 h-4 w-4" /> Marcar como completado
              </Button>
            )}
            {contract.status === 'completed' && myRole === 'cliente' && !myReview && (
              <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
                <DialogTrigger asChild>
                  <Button className="evnta-gradient-bg border-0 text-white hover:opacity-90"><Star className="mr-2 h-4 w-4" /> Dejar reseña</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Califica a {contract.provider?.business_name}</DialogTitle>
                    <DialogDescription>Tu reseña será pública y solo se permite una por contrato completado.</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="flex justify-center gap-1">
                      {[1, 2, 3, 4, 5].map(n => (
                        <button key={n} onClick={() => setReviewRating(n)} aria-label={`${n} estrellas`}>
                          <Star className={`h-8 w-8 ${n <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                        </button>
                      ))}
                    </div>
                    <Textarea value={reviewComment} onChange={e => setReviewComment(e.target.value)} rows={4}
                      placeholder="¿Cómo estuvo el servicio? (opcional)" />
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setReviewOpen(false)}>Cancelar</Button>
                    <Button disabled={busy} onClick={onSubmitReview} className="evnta-gradient-bg border-0 text-white">Publicar reseña</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            {contract.status !== 'cancelled' && !dispute && (
              <Dialog open={disputeOpen} onOpenChange={setDisputeOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" className="text-destructive hover:text-destructive"><ShieldAlert className="mr-2 h-4 w-4" /> Abrir disputa</Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Abrir disputa</DialogTitle>
                    <DialogDescription>Describe el problema. El equipo EVNTA mediará con la evidencia del contrato, mensajes y archivos.</DialogDescription>
                  </DialogHeader>
                  <Textarea value={disputeReason} onChange={e => setDisputeReason(e.target.value)} rows={4}
                    placeholder="Ej. El servicio no se prestó conforme al contrato…" />
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setDisputeOpen(false)}>Cancelar</Button>
                    <Button disabled={busy || !disputeReason.trim()} onClick={onOpenDispute} className="bg-destructive text-white hover:bg-destructive/90">Abrir disputa</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
            {dispute && ['open', 'under_review'].includes(dispute.status) && (
              <Badge className="bg-red-50 text-red-600">Disputa {dispute.status === 'open' ? 'abierta' : 'en revisión'} · EVNTA mediará</Badge>
            )}
            {contract.status === 'active' && myRole === 'cliente' && advancePayment?.status !== 'succeeded' && (
              <Button asChild className="evnta-gradient-bg border-0 text-white hover:opacity-90">
                <Link to={`/pago/${contract.id}`}><CreditCard className="mr-2 h-4 w-4" /> Pagar anticipo {formatMXN(contract.advance_amount)}</Link>
              </Button>
            )}
            {canSign && (
              <Button disabled={busy} onClick={onSign} className="evnta-gradient-bg border-0 text-white hover:opacity-90">
                <PenLine className="mr-2 h-4 w-4" /> {busy ? 'Firmando…' : 'Firmar contrato'}
              </Button>
            )}
            {alreadySigned && ['sent', 'partially_signed'].includes(contract.status) && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground"><FileSignature className="h-4 w-4" /> Tu firma ya está registrada.</p>
            )}
            {canCancel && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="text-destructive hover:text-destructive"><XCircle className="mr-2 h-4 w-4" /> Cancelar contrato</Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Cancelar contrato {contract.number}</AlertDialogTitle>
                    <AlertDialogDescription>Indica el motivo. La fecha del evento se liberará en la agenda del proveedor.</AlertDialogDescription>
                  </AlertDialogHeader>
                  <Textarea value={cancelReason} onChange={e => setCancelReason(e.target.value)} placeholder="Motivo de cancelación (opcional)" />
                  <AlertDialogFooter>
                    <AlertDialogCancel>Volver</AlertDialogCancel>
                    <AlertDialogAction onClick={onCancel} className="bg-destructive hover:bg-destructive/90">Confirmar cancelación</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
          </div>
          {contract.status === 'active' && (
            <p className="mt-4 rounded-xl bg-green-50 px-4 py-3 text-sm text-green-700">
              Contrato activo: ambas partes firmaron y la fecha del evento está bloqueada en la agenda del proveedor.
            </p>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
