import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Store, BadgeCheck, CalendarDays, Star, ArrowRight, FileText, FileSignature } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { getMyProviderProfile } from '@/services/providers'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import type { ProviderRow } from '@/types'

export function ProviderDashboardPage() {
  const { user } = useAuth()
  const [provider, setProvider] = useState<ProviderRow | null | undefined>(undefined)

  useEffect(() => {
    getMyProviderProfile().then(setProvider).catch(() => setProvider(null))
  }, [])

  if (provider === undefined) return <LoadingScreen />

  const completeness = provider ? [
    !!provider.business_name, !!provider.description, !!provider.city && !!provider.state,
    !!provider.phone, !!provider.logo_url,
  ].filter(Boolean).length / 5 : 0

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Panel de proveedor</h1>
          <p className="mt-1 text-muted-foreground">{provider?.business_name ?? user?.name}</p>
        </div>
        {provider && (
          <Button asChild variant="outline">
            <Link to="/proveedor/perfil">Editar perfil comercial <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        )}
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="bg-white/90">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-evnta-50 p-3"><Store className="h-5 w-5 text-evnta-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Plan <Link to="/proveedor/planes" className="ml-1 text-evnta-600 hover:underline">cambiar</Link></p>
                <p className="font-semibold capitalize">{provider?.plan ?? 'free'}</p>
              </div>
            </div>
            {provider?.trial_active && (
              <p className="mt-3 text-xs text-muted-foreground">
                Prueba activa hasta {provider.trial_ends_at ? new Date(provider.trial_ends_at).toLocaleDateString('es-MX') : '—'}
              </p>
            )}
          </CardContent>
        </Card>
        <Card className="bg-white/90">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-evnta-50 p-3"><Star className="h-5 w-5 text-evnta-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Calificación</p>
                <p className="font-semibold">{provider ? Number(provider.rating).toFixed(1) : '—'} ({provider?.reviews_count ?? 0})</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-white/90">
          <CardContent className="p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-2xl bg-evnta-50 p-3"><BadgeCheck className="h-5 w-5 text-evnta-600" /></div>
              <div>
                <p className="text-xs text-muted-foreground">Verificación</p>
                {provider?.is_verified
                  ? <Badge className="mt-1 bg-green-50 text-green-700">Verificado</Badge>
                  : <Badge variant="secondary" className="mt-1">En proceso</Badge>}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {provider && (
        <Card className="mt-6 bg-white/90">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <h2 className="font-semibold">Completitud de tu perfil</h2>
              <span className="text-sm font-semibold text-evnta-600">{Math.round(completeness * 100)}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-secondary">
              <div className="h-full evnta-gradient-bg transition-all" style={{ width: `${completeness * 100}%` }} />
            </div>
            <p className="mt-3 text-sm text-muted-foreground">
              Los perfiles completos reciben más solicitudes de cotización. Los perfiles verificados destacan en el directorio.
            </p>
          </CardContent>
        </Card>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        <Card className="bg-white/90">
          <CardContent className="p-5">
            <FileText className="h-7 w-7 text-evnta-500" />
            <h2 className="mt-3 font-semibold">Solicitudes de cotización</h2>
            <p className="mt-1 text-sm text-muted-foreground">Responde a los clientes que buscan tus servicios.</p>
            <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/proveedor/solicitudes">Ver solicitudes <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Link></Button>
          </CardContent>
        </Card>
        <Card className="bg-white/90">
          <CardContent className="p-5">
            <CalendarDays className="h-7 w-7 text-evnta-500" />
            <h2 className="mt-3 font-semibold">Mi agenda</h2>
            <p className="mt-1 text-sm text-muted-foreground">Bloquea fechas; los contratos firmados bloquean automáticamente.</p>
            <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/proveedor/agenda">Gestionar agenda <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Link></Button>
          </CardContent>
        </Card>
        <Card className="bg-white/90">
          <CardContent className="p-5">
            <FileSignature className="h-7 w-7 text-evnta-500" />
            <h2 className="mt-3 font-semibold">Contratos</h2>
            <p className="mt-1 text-sm text-muted-foreground">Firma y da seguimiento a tus contrataciones.</p>
            <Button asChild variant="outline" size="sm" className="mt-3"><Link to="/contratos">Ver contratos <ArrowRight className="ml-1.5 h-3.5 w-3.5" /></Link></Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
