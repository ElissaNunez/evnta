import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Check, Crown, Rocket, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { getSubscriptionPlans, getMySubscription, startPlanCheckout } from '@/services/subscriptions'
import { getMyProviderProfile } from '@/services/providers'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { formatMXN } from '@/lib/utils'
import type { SubscriptionPlanRow, SubscriptionRow } from '@/types'

const ICONS: Record<string, typeof Sparkles> = { free: Sparkles, professional: Rocket, enterprise: Crown }

export function ProviderPlansPage() {
  const { user } = useAuth()
  const [params] = useSearchParams()
  const [plans, setPlans] = useState<SubscriptionPlanRow[]>([])
  const [subscription, setSubscription] = useState<SubscriptionRow | null>(null)
  const [currentPlan, setCurrentPlan] = useState<string>('free')
  const [busy, setBusy] = useState<string | null>(null)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    Promise.all([getSubscriptionPlans(), getMySubscription(), getMyProviderProfile()])
      .then(([p, s, prov]) => { setPlans(p); setSubscription(s); setCurrentPlan(prov?.plan ?? 'free'); setLoaded(true) })
      .catch(e => toast.error(e.message))
  }, [])

  useEffect(() => {
    if (params.get('exito')) toast.success('Suscripción actualizada. El cambio quedó registrado.')
    if (params.get('cancelado')) toast.info('Cambio de plan cancelado. Tu plan actual sigue activo.')
  }, [params])

  if (!loaded) return <LoadingScreen />

  const onChoose = async (plan: SubscriptionPlanRow) => {
    if (plan.code === currentPlan) return
    setBusy(plan.code)
    try {
      if (plan.price_monthly === 0) {
        toast.info('Para volver al plan Free contacta a EVNTA (evita cargos inesperados).')
      } else {
        const url = await startPlanCheckout(plan.code)
        window.location.href = url // Stripe Checkout (el webhook confirma el cambio)
      }
    } catch (e) { toast.error((e as Error).message) }
    finally { setBusy(null) }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <h1 className="text-3xl font-bold">Planes para proveedores</h1>
      <p className="mt-1 text-muted-foreground">
        Tu plan actual: <Badge className="evnta-gradient-bg ml-1 border-0 capitalize text-white">{currentPlan}</Badge>
        {subscription?.current_period_end && <span className="ml-2 text-sm">renueva el {new Date(subscription.current_period_end).toLocaleDateString('es-MX')}</span>}
      </p>

      <div className="mt-8 grid gap-6 md:grid-cols-3">
        {plans.map(plan => {
          const Icon = ICONS[plan.code] ?? Sparkles
          const isCurrent = plan.code === currentPlan
          return (
            <Card key={plan.id} className={`bg-white/95 ${plan.code === 'professional' ? 'border-evnta-300 shadow-xl shadow-evnta-100' : ''}`}>
              <CardContent className="flex h-full flex-col p-6">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-evnta-50 p-3"><Icon className="h-6 w-6 text-evnta-600" /></div>
                  <div>
                    <p className="font-semibold">{plan.name}</p>
                    {isCurrent && <Badge className="mt-0.5 bg-green-50 text-green-700">Plan actual</Badge>}
                  </div>
                </div>
                <p className="mt-4 text-3xl font-bold">
                  {plan.price_monthly === 0 ? 'Gratis' : formatMXN(plan.price_monthly)}
                  {plan.price_monthly > 0 && <span className="text-sm font-normal text-muted-foreground">/mes</span>}
                </p>
                <p className="mt-1 text-sm text-muted-foreground">{plan.description}</p>
                <ul className="mt-4 flex-1 space-y-2 text-sm text-muted-foreground">
                  <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-evnta-600" /> Comisión del {plan.commission_percent}% sobre anticipos</li>
                  {plan.max_categories ? (
                    <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-evnta-600" /> {plan.max_categories} categoría de servicios</li>
                  ) : (
                    <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-evnta-600" /> Categorías ilimitadas</li>
                  )}
                  {plan.featured_in_search && <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-evnta-600" /> Destacado en búsquedas</li>}
                  {plan.priority_support && <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-evnta-600" /> Soporte prioritario</li>}
                  <li className="flex gap-2"><Check className="h-4 w-4 shrink-0 text-evnta-600" /> {plan.trial_days} días de prueba</li>
                </ul>
                <Button disabled={isCurrent || busy === plan.code} onClick={() => onChoose(plan)} variant={isCurrent ? 'secondary' : 'default'}
                  className={!isCurrent ? 'evnta-gradient-bg mt-4 border-0 text-white hover:opacity-90' : 'mt-4'}>
                  {isCurrent ? 'Tu plan actual' : busy === plan.code ? 'Redirigiendo…' : plan.price_monthly === 0 ? 'Plan actual' : `Elegir ${plan.name}`}
                </Button>
              </CardContent>
            </Card>
          )
        })}
      </div>
      <p className="mt-6 text-center text-xs text-muted-foreground">
        Los pagos de suscripción se procesan con Stripe Checkout. El cambio de plan se confirma automáticamente por la plataforma.
      </p>
    </div>
  )
}
