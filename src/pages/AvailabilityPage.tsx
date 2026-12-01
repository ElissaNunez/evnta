import { useState } from 'react'
import { CalendarOff, CalendarPlus, Info } from 'lucide-react'
import { toast } from 'sonner'
import { useMyAvailability } from '@/hooks/useAvailability'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatDate } from '@/lib/utils'

export function AvailabilityPage() {
  const { days, isLoading, block, unblock } = useMyAvailability()
  const [date, setDate] = useState('')
  const [reason, setReason] = useState('')
  const [busy, setBusy] = useState(false)

  const blocked = days.filter(d => d.status === 'blocked')

  const onBlock = async () => {
    if (!date) { toast.error('Selecciona una fecha'); return }
    setBusy(true)
    try {
      await block(date, reason || undefined)
      toast.success(`Fecha ${formatDate(date)} bloqueada`)
      setDate(''); setReason('')
    } catch (e) { toast.error((e as Error).message) }
    finally { setBusy(false) }
  }

  if (isLoading) return <LoadingScreen />

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Mi agenda</h1>
      <p className="mt-1 text-muted-foreground">Bloquea las fechas en las que no puedes trabajar.</p>

      <Card className="mt-6 bg-white/90">
        <CardContent className="p-5">
          <div className="grid gap-3 sm:grid-cols-[10rem_1fr_auto]">
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Fecha</label>
              <Input type="date" value={date} onChange={e => setDate(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-muted-foreground">Motivo (opcional)</label>
              <Input value={reason} onChange={e => setReason(e.target.value)} placeholder="Vacaciones, evento fuera de EVNTA…" />
            </div>
            <div className="flex items-end">
              <Button onClick={onBlock} disabled={busy} className="evnta-gradient-bg border-0 text-white hover:opacity-90">
                <CalendarPlus className="mr-2 h-4 w-4" /> Bloquear
              </Button>
            </div>
          </div>
          <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
            <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            Cuando un contrato se firma por ambas partes, la fecha del evento se bloquea aquí automáticamente. Al cancelarse, se libera.
          </p>
        </CardContent>
      </Card>

      <div className="mt-8">
        {blocked.length === 0 ? (
          <EmptyState icon={CalendarOff} title="Sin fechas bloqueadas"
            description="Tu agenda está completamente disponible para nuevos contratos." />
        ) : (
          <div className="space-y-2">
            {blocked.map(d => {
              const isContractLock = d.reason?.startsWith('Contrato ')
              return (
                <Card key={d.date} className="bg-white/90">
                  <CardContent className="flex items-center justify-between gap-3 p-4">
                    <div>
                      <p className="font-medium">{formatDate(d.date)}</p>
                      {d.reason && <p className="text-xs text-muted-foreground">{d.reason}</p>}
                    </div>
                    <div className="flex items-center gap-3">
                      <Badge variant="secondary" className="bg-red-50 text-red-600">No disponible</Badge>
                      {isContractLock ? (
                        <span className="text-xs text-muted-foreground">Reservado por contrato</span>
                      ) : (
                        <Button size="sm" variant="outline" onClick={async () => { await unblock(d.date); toast.success('Fecha liberada') }}>
                          Liberar
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}