import { Link } from 'react-router-dom'
import { Bell, CheckCheck } from 'lucide-react'
import { useNotifications } from '@/hooks/useNotifications'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { formatDate, cn } from '@/lib/utils'

export function NotificationsPage() {
  const { notifications, isLoading, markRead } = useNotifications()

  if (isLoading) return <LoadingScreen />

  return (
    <div className="mx-auto max-w-2xl px-4 py-10">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Notificaciones</h1>
        <Button variant="outline" size="sm" onClick={markRead}><CheckCheck className="mr-2 h-4 w-4" /> Marcar leídas</Button>
      </div>

      {notifications.length === 0 ? (
        <div className="mt-8">
          <EmptyState icon={Bell} title="Sin notificaciones" description="Aquí verás solicitudes, cotizaciones, contratos y mensajes." />
        </div>
      ) : (
        <div className="mt-6 space-y-2">
          {notifications.map(n => (
            <Link key={n.id} to={n.link ?? '#'} onClick={markRead}>
              <div className={cn('rounded-xl border bg-white/90 p-4 transition-shadow hover:shadow-md',
                n.read_at ? 'opacity-70' : 'border-evnta-200')}>
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold">{n.title}</p>
                  <span className="shrink-0 text-xs text-muted-foreground">{formatDate(n.created_at)}</span>
                </div>
                {n.body && <p className="mt-1 text-sm text-muted-foreground">{n.body}</p>}
                {!n.read_at && <span className="mt-2 inline-block h-2 w-2 rounded-full evnta-gradient-bg" />}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  )
}
