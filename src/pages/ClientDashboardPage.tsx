import { Link, useNavigate } from 'react-router-dom'
import { Plus, CalendarDays, MapPin, Users, Pencil, Trash2, Eye, EyeOff, Wallet, FileText } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { useEvents } from '@/hooks/useEvents'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { formatMXN, formatDate } from '@/lib/utils'
import type { EventStatus } from '@/types'

const STATUS_LABEL: Record<EventStatus, string> = {
  draft: 'Borrador', published: 'Publicado', in_progress: 'En curso', completed: 'Completado', cancelled: 'Cancelado',
}

const STATUS_STYLE: Record<EventStatus, string> = {
  draft: 'bg-slate-100 text-slate-600',
  published: 'bg-evnta-50 text-evnta-700',
  in_progress: 'bg-blue-50 text-blue-700',
  completed: 'bg-green-50 text-green-700',
  cancelled: 'bg-red-50 text-red-600',
}

export function ClientDashboardPage() {
  const { user } = useAuth()
  const { events, isLoading, update, remove } = useEvents()
  const navigate = useNavigate()

  const totalBudget = events
    .filter(e => e.status !== 'cancelled' && e.status !== 'draft')
    .reduce((acc, e) => acc + (e.budget ?? 0), 0)

  const togglePublish = async (id: string, status: EventStatus) => {
    try {
      await update(id, { status: status === 'draft' ? 'published' : 'draft' })
      toast.success(status === 'draft' ? 'Evento publicado' : 'Evento en borrador')
    } catch (e) { toast.error((e as Error).message) }
  }

  const onDelete = async (id: string) => {
    try { await remove(id); toast.success('Evento eliminado') }
    catch (e) { toast.error((e as Error).message) }
  }

  if (isLoading) return <LoadingScreen />

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Hola, {user?.name?.split(' ')[0]}</h1>
          <p className="mt-1 text-muted-foreground">Administra tus eventos desde aquí</p>
        </div>
        <Button asChild className="evnta-gradient-bg border-0 text-white hover:opacity-90">
          <Link to="/crear-evento"><Plus className="mr-2 h-4 w-4" /> Nuevo evento</Link>
        </Button>
      </div>

      <Card className="mt-6 bg-white/90">
        <CardContent className="flex items-center gap-4 p-5">
          <div className="rounded-2xl bg-evnta-50 p-3"><Wallet className="h-6 w-6 text-evnta-600" /></div>
          <div>
            <p className="text-sm text-muted-foreground">Presupuesto total activo</p>
            <p className="text-2xl font-bold">{formatMXN(totalBudget)}</p>
            <p className="text-xs text-muted-foreground">Los montos comprometidos y pagados aparecen al contratar (Fase 3).</p>
          </div>
        </CardContent>
      </Card>

      <div className="mt-8">
        {events.length === 0 ? (
          <EmptyState
            icon={CalendarDays}
            title="Aún no tienes eventos"
            description="Crea tu primer evento y recibe cotizaciones de proveedores profesionales de tu ciudad."
            action={<Button asChild className="evnta-gradient-bg border-0 text-white hover:opacity-90"><Link to="/crear-evento">Crear mi primer evento</Link></Button>}
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            {events.map(ev => (
              <Card key={ev.id} className="bg-white/90 transition-shadow hover:shadow-lg hover:shadow-evnta-100">
                <CardContent className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-semibold">{ev.event_name}</h3>
                      <p className="text-sm text-muted-foreground">{ev.event_type?.name ?? 'Evento'}</p>
                    </div>
                    <Badge className={STATUS_STYLE[ev.status]}>{STATUS_LABEL[ev.status]}</Badge>
                  </div>
                  <div className="mt-3 space-y-1.5 text-sm text-muted-foreground">
                    <p className="flex items-center gap-2"><CalendarDays className="h-4 w-4 shrink-0" /> {formatDate(ev.event_date)}</p>
                    <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" /> {ev.city}, {ev.state}</p>
                    {ev.guest_count && <p className="flex items-center gap-2"><Users className="h-4 w-4 shrink-0" /> {ev.guest_count} invitados</p>}
                  </div>
                  {ev.budget != null && <p className="mt-2 text-sm font-semibold">Presupuesto: {formatMXN(ev.budget)}</p>}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button size="sm" variant="outline" onClick={() => navigate(`/evento/${ev.id}/editar`)}>
                      <Pencil className="mr-1.5 h-3.5 w-3.5" /> Editar
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => navigate(`/evento/${ev.id}/cotizaciones`)}>
                      <FileText className="mr-1.5 h-3.5 w-3.5" /> Cotizaciones
                    </Button>
                    {ev.status === 'draft' || ev.status === 'published' ? (
                      <Button size="sm" variant="outline" onClick={() => togglePublish(ev.id, ev.status)}>
                        {ev.status === 'draft' ? <><Eye className="mr-1.5 h-3.5 w-3.5" /> Publicar</> : <><EyeOff className="mr-1.5 h-3.5 w-3.5" /> Despublicar</>}
                      </Button>
                    ) : null}
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button size="sm" variant="outline" className="text-destructive hover:text-destructive"><Trash2 className="mr-1.5 h-3.5 w-3.5" /> Eliminar</Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Eliminar este evento</AlertDialogTitle>
                          <AlertDialogDescription>Se borrará “{ev.event_name}” con sus requisitos y tareas. Esta acción no se puede deshacer.</AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Cancelar</AlertDialogCancel>
                          <AlertDialogAction onClick={() => onDelete(ev.id)} className="bg-destructive hover:bg-destructive/90">Eliminar</AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
