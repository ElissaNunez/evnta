import { useEffect, useState } from 'react'
import {
  Users, Store, CalendarDays, BadgeCheck, RefreshCw, DollarSign, Percent,
  Clock, RotateCcw, Search, ToggleLeft, ToggleRight, Save, ShieldAlert,
} from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/contexts/AuthContext'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import {
  adminListProviders, adminUpdateProvider, adminUpdateCategory, adminUpdateSubcategory,
  adminCreateSubcategory, adminUpdatePlan,
} from '@/services/admin'
import { getCategories, getSubcategories, getEventTypes } from '@/services/catalogs'
import { getSubscriptionPlans } from '@/services/subscriptions'
import { getAllDisputes, resolveDispute } from '@/services/disputes'
import { initials, formatDate, formatMXN } from '@/lib/utils'
import type { AdminProviderRow, Category, Subcategory, EventType, SubscriptionPlanRow, DisputeRow, FinancialSummary } from '@/types'
import { getFinancialSummary } from '@/services/payments'

interface Metrics {
  totalUsers: number; clients: number; providers: number; totalProviders: number
  verifiedProviders: number; totalEvents: number; publishedEvents: number
  recentUsers: { id: string; name: string; role: string; created_at: string }[]
}

const DST = (s: string) => s === 'open' ? { label: 'Abierta', cls: 'bg-red-50 text-red-600' }
  : s === 'under_review' ? { label: 'En revisión', cls: 'bg-amber-50 text-amber-700' }
  : s === 'resolved' ? { label: 'Resuelta', cls: 'bg-green-50 text-green-700' }
  : { label: 'Rechazada', cls: 'bg-slate-100 text-slate-600' }

function ProvidersTab() {
  const [rows, setRows] = useState<AdminProviderRow[] | null>(null)
  const [filter, setFilter] = useState('')

  const load = () => adminListProviders().then(setRows).catch(e => toast.error(e.message))
  useEffect(() => { load() }, [])

  if (!rows) return <LoadingScreen />
  const shown = rows.filter(r => !filter || r.business_name.toLowerCase().includes(filter.toLowerCase()))

  const toggle = async (r: AdminProviderRow, field: 'is_verified' | 'is_active') => {
    try { await adminUpdateProvider(r.id, { [field]: !r[field] }); toast.success('Actualizado'); load() }
    catch (e) { toast.error((e as Error).message) }
  }
  const saveStripe = async (r: AdminProviderRow, value: string) => {
    try { await adminUpdateProvider(r.id, { stripe_account_id: value || null }); toast.success(`Cuenta Stripe de ${r.business_name} guardada`) }
    catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <Input value={filter} onChange={e => setFilter(e.target.value)} placeholder="Buscar proveedor…" className="max-w-xs" />
        <span className="text-sm text-muted-foreground">{shown.length} de {rows.length}</span>
      </div>
      {shown.length === 0 ? <EmptyState icon={Search} title="Sin resultados" /> : (
        <div className="space-y-2">
          {shown.map(r => (
            <Card key={r.id} className="bg-white/95">
              <CardContent className="grid gap-3 p-4 lg:grid-cols-[1fr_auto_auto_auto] lg:items-center">
                <div>
                  <p className="font-semibold">{r.business_name}</p>
                  <p className="text-xs text-muted-foreground">{[r.city, r.state].filter(Boolean).join(', ')} · plan {r.plan} · ★ {Number(r.rating).toFixed(1)} ({r.reviews_count})</p>
                  <div className="mt-2 flex max-w-sm items-center gap-2">
                    <Input defaultValue={r.stripe_account_id ?? ''} placeholder="stripe_account_id (Connect)"
                      className="h-8 text-xs" onBlur={e => { if (e.target.value !== (r.stripe_account_id ?? '')) saveStripe(r, e.target.value) }} />
                  </div>
                </div>
                <button onClick={() => toggle(r, 'is_verified')} className="flex items-center gap-1.5 text-sm">
                  {r.is_verified ? <ToggleRight className="h-6 w-6 text-green-600" /> : <ToggleLeft className="h-6 w-6 text-slate-400" />}
                  {r.is_verified ? 'Verificado' : 'Verificar'}
                </button>
                <button onClick={() => toggle(r, 'is_active')} className="flex items-center gap-1.5 text-sm">
                  {r.is_active ? <ToggleRight className="h-6 w-6 text-green-600" /> : <ToggleLeft className="h-6 w-6 text-slate-400" />}
                  {r.is_active ? 'Activo' : 'Inactivo'}
                </button>
                <Badge variant="secondary">{formatDate(r.created_at)}</Badge>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}

function CatalogsTab() {
  const [categories, setCategories] = useState<Category[]>([])
  const [subs, setSubs] = useState<Subcategory[]>([])
  const [eventTypes, setEventTypes] = useState<EventType[]>([])
  const [plans, setPlans] = useState<SubscriptionPlanRow[]>([])
  const [activeCat, setActiveCat] = useState<string>('')
  const [newSub, setNewSub] = useState('')

  const reload = () => Promise.all([getCategories(), getSubcategories(), getEventTypes(), getSubscriptionPlans()])
    .then(([c, s, e, p]) => { setCategories(c); setSubs(s); setEventTypes(e); setPlans(p) })
    .catch(err => toast.error(err.message))
  useEffect(() => { reload() }, [])

  const toggleCat = async (c: Category) => {
    await adminUpdateCategory(c.id, { is_active: !c.is_active }); toast.success(`${c.name} ${c.is_active ? 'desactivada' : 'activada'}`); reload()
  }
  const toggleSub = async (s: Subcategory) => {
    await adminUpdateSubcategory(s.id, { is_active: !s.is_active }); reload()
  }
  const toggleType = async (e: EventType) => {
    await adminUpdateEventType(e.id, { is_active: !e.is_active }); reload()
  }
  const addSub = async () => {
    if (!activeCat || !newSub.trim()) return
    const id = newSub.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    try { await adminCreateSubcategory({ id, category_id: activeCat, name: newSub.trim() }); setNewSub(''); toast.success('Subcategoría agregada'); reload() }
    catch (e) { toast.error((e as Error).message) }
  }
  const savePlan = async (p: SubscriptionPlanRow, field: 'price_monthly' | 'commission_percent', value: string) => {
    try { await adminUpdatePlan(p.code, { [field]: Number(value) }); toast.success('Plan actualizado') }
    catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="space-y-6">
      <Card className="bg-white/95"><CardContent className="p-5">
        <h3 className="mb-3 font-semibold">Categorías ({categories.length})</h3>
        <div className="flex flex-wrap gap-2">
          {categories.map(c => (
            <button key={c.id} onClick={() => toggleCat(c)} title="Activar/desactivar"
              className={`rounded-full border px-3 py-1.5 text-xs font-medium ${c.is_active ? 'evnta-gradient-bg border-0 text-white' : 'bg-white text-slate-400 line-through'}`}>
              {c.name}
            </button>
          ))}
        </div>
      </CardContent></Card>

      <Card className="bg-white/95"><CardContent className="p-5">
        <h3 className="mb-3 font-semibold">Subcategorías</h3>
        <div className="mb-3 flex flex-wrap gap-2">
          <button onClick={() => setActiveCat('')} className={`rounded-full border px-3 py-1 text-xs ${!activeCat ? 'evnta-gradient-bg border-0 text-white' : 'bg-white'}`}>Todas</button>
          {categories.map(c => (
            <button key={c.id} onClick={() => setActiveCat(c.id)} className={`rounded-full border px-3 py-1 text-xs ${activeCat === c.id ? 'evnta-gradient-bg border-0 text-white' : 'bg-white'}`}>{c.name}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {subs.filter(s => !activeCat || s.category_id === activeCat).map(s => (
            <button key={s.id} onClick={() => toggleSub(s)}
              className={`rounded-full border px-3 py-1 text-xs ${s.is_active ? 'bg-evnta-50 text-evnta-700' : 'bg-white text-slate-400 line-through'}`}>{s.name}</button>
          ))}
        </div>
        <div className="mt-4 flex max-w-md gap-2">
          <Input value={newSub} onChange={e => setNewSub(e.target.value)} placeholder="Nueva subcategoría en la categoría seleccionada" />
          <Button onClick={addSub} disabled={!activeCat || !newSub.trim()} size="sm" className="evnta-gradient-bg border-0 text-white">Agregar</Button>
        </div>
      </CardContent></Card>

      <Card className="bg-white/95"><CardContent className="p-5">
        <h3 className="mb-3 font-semibold">Tipos de evento ({eventTypes.length})</h3>
        <div className="flex flex-wrap gap-2">
          {eventTypes.map(e => (
            <button key={e.id} onClick={() => toggleType(e)}
              className={`rounded-full border px-3 py-1 text-xs ${e.is_active ? 'bg-white' : 'bg-white text-slate-400 line-through'}`}>{e.name}</button>
          ))}
        </div>
      </CardContent></Card>

      <Card className="bg-white/95"><CardContent className="p-5">
        <h3 className="mb-3 font-semibold">Planes y comisiones</h3>
        <div className="grid gap-3 sm:grid-cols-3">
          {plans.map(p => (
            <div key={p.code} className="rounded-xl border bg-white p-4">
              <p className="font-semibold">{p.name}</p>
              <div className="mt-3 space-y-2 text-xs text-muted-foreground">
                <label className="flex items-center justify-between">Precio/mes
                  <Input type="number" defaultValue={p.price_monthly} className="h-7 w-24 text-right"
                    onBlur={e => savePlan(p, 'price_monthly', e.target.value)} /></label>
                <label className="flex items-center justify-between">Comisión %
                  <Input type="number" defaultValue={p.commission_percent} className="h-7 w-24 text-right"
                    onBlur={e => savePlan(p, 'commission_percent', e.target.value)} /></label>
              </div>
            </div>
          ))}
        </div>
      </CardContent></Card>
    </div>
  )
}

function DisputesTab() {
  const [rows, setRows] = useState<DisputeRow[] | null>(null)
  const [resolutions, setResolutions] = useState<Record<string, string>>({})

  const load = () => getAllDisputes().then(setRows).catch(e => toast.error(e.message))
  useEffect(() => { load() }, [])

  if (!rows) return <LoadingScreen />
  if (!rows.length) return <EmptyState icon={ShieldAlert} title="Sin disputas" description="Las disputas abiertas aparecerán aquí para resolución del equipo EVNTA." />

  return (
    <div className="space-y-2">
      {rows.map(d => {
        const st = DST(d.status)
        return (
          <Card key={d.id} className="bg-white/95">
            <CardContent className="p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold">{d.contract?.number} · {d.contract?.title}</p>
                  <p className="text-xs text-muted-foreground">{d.contract?.provider?.business_name} · abierta {formatDate(d.created_at)}</p>
                </div>
                <Badge className={st.cls}>{st.label}</Badge>
              </div>
              <p className="mt-2 rounded-lg bg-secondary/50 px-3 py-2 text-sm">{d.reason}</p>
              {d.status !== 'resolved' && d.status !== 'rejected' && (
                <div className="mt-3 flex flex-wrap gap-2">
                  <Input value={resolutions[d.id] ?? ''} onChange={e => setResolutions({ ...resolutions, [d.id]: e.target.value })}
                    placeholder="Resolución (lo que decidió EVNTA)" className="max-w-md" />
                  <Button size="sm" onClick={async () => { await resolveDispute(d.id, 'under_review', resolutions[d.id]); toast.success('Marcada en revisión'); load() }} variant="outline">En revisión</Button>
                  <Button size="sm" onClick={async () => { await resolveDispute(d.id, 'resolved', resolutions[d.id]); toast.success('Disputa resuelta'); load() }} className="evnta-gradient-bg border-0 text-white">Resolver</Button>
                  <Button size="sm" variant="outline" className="text-destructive" onClick={async () => { await resolveDispute(d.id, 'rejected', resolutions[d.id]); toast.success('Disputa rechazada'); load() }}>Rechazar</Button>
                </div>
              )}
              {d.resolution && <p className="mt-2 text-sm text-muted-foreground">Resolución: {d.resolution}</p>}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}

export function AdminDashboardPage() {
  const { user } = useAuth()
  const [metrics, setMetrics] = useState<Metrics | null>(null)
  const [finance, setFinance] = useState<FinancialSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = async () => {
    setError(null)
    try {
      const [usersRes, eventsRes, providersRes, verifiedRes, publishedRes, recentRes, clientsRes, providersRoleRes, financeData] = await Promise.all([
        supabase.from('profiles').select('id', { count: 'exact', head: true }),
        supabase.from('events').select('id', { count: 'exact', head: true }),
        supabase.from('providers').select('id', { count: 'exact', head: true }),
        supabase.from('providers').select('id', { count: 'exact', head: true }).eq('is_verified', true),
        supabase.from('events').select('id', { count: 'exact', head: true }).eq('status', 'published'),
        supabase.from('profiles').select('id, name, role, created_at').order('created_at', { ascending: false }).limit(8),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'cliente'),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'proveedor'),
        getFinancialSummary(),
      ])
      if (usersRes.error) throw usersRes.error
      setFinance(financeData)
      setMetrics({
        totalUsers: usersRes.count ?? 0, clients: clientsRes.count ?? 0, providers: providersRoleRes.count ?? 0,
        totalProviders: providersRes.count ?? 0, verifiedProviders: verifiedRes.count ?? 0,
        totalEvents: eventsRes.count ?? 0, publishedEvents: publishedRes.count ?? 0,
        recentUsers: (recentRes.data ?? []) as Metrics['recentUsers'],
      })
    } catch (e) { setError((e as Error).message) }
  }
  useEffect(() => { load() }, [])

  if (error) return (
    <div className="mx-auto max-w-2xl px-4 py-20 text-center">
      <p className="text-destructive">{error}</p>
      <Button variant="outline" className="mt-4" onClick={load}><RefreshCw className="mr-2 h-4 w-4" /> Reintentar</Button>
    </div>
  )
  if (!metrics) return <LoadingScreen />

  const cards = [
    { icon: Users, label: 'Usuarios totales', value: metrics.totalUsers, sub: `${metrics.clients} clientes · ${metrics.providers} proveedores` },
    { icon: Store, label: 'Proveedores', value: metrics.totalProviders, sub: `${metrics.verifiedProviders} verificados` },
    { icon: CalendarDays, label: 'Eventos', value: metrics.totalEvents, sub: `${metrics.publishedEvents} publicados` },
    { icon: BadgeCheck, label: 'Por verificar', value: metrics.totalProviders - metrics.verifiedProviders, sub: 'Desde la pestaña Proveedores' },
  ]

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-3xl font-bold">Panel de administración</h1>
          <p className="mt-1 text-muted-foreground">Sesión: {user?.email}</p>
        </div>
        <Button variant="outline" onClick={load}><RefreshCw className="mr-2 h-4 w-4" /> Actualizar</Button>
      </div>

      <Tabs defaultValue="resumen" className="mt-6">
        <TabsList>
          <TabsTrigger value="resumen">Resumen</TabsTrigger>
          <TabsTrigger value="proveedores">Proveedores</TabsTrigger>
          <TabsTrigger value="catalogos">Catálogos</TabsTrigger>
          <TabsTrigger value="disputas">Disputas</TabsTrigger>
        </TabsList>

        <TabsContent value="resumen" className="mt-6 space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {cards.map(c => (
              <Card key={c.label} className="bg-white/90"><CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <div className="rounded-2xl bg-evnta-50 p-3"><c.icon className="h-5 w-5 text-evnta-600" /></div>
                  <div><p className="text-xs text-muted-foreground">{c.label}</p><p className="text-2xl font-bold">{c.value}</p></div>
                </div>
                <p className="mt-3 text-xs text-muted-foreground">{c.sub}</p>
              </CardContent></Card>
            ))}
          </div>

          {finance && (
            <>
              <h2 className="text-lg font-semibold">Finanzas (datos reales)</h2>
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card className="bg-white/90"><CardContent className="p-5"><div className="flex items-center gap-3"><div className="rounded-2xl bg-green-50 p-3"><DollarSign className="h-5 w-5 text-green-600" /></div><div><p className="text-xs text-muted-foreground">Volumen cobrado</p><p className="text-xl font-bold">{formatMXN(finance.totalVolume)}</p></div></div></CardContent></Card>
                <Card className="bg-white/90"><CardContent className="p-5"><div className="flex items-center gap-3"><div className="rounded-2xl bg-evnta-50 p-3"><Percent className="h-5 w-5 text-evnta-600" /></div><div><p className="text-xs text-muted-foreground">Comisiones EVNTA</p><p className="text-xl font-bold">{formatMXN(finance.totalFees)}</p></div></div></CardContent></Card>
                <Card className="bg-white/90"><CardContent className="p-5"><div className="flex items-center gap-3"><div className="rounded-2xl bg-amber-50 p-3"><Clock className="h-5 w-5 text-amber-600" /></div><div><p className="text-xs text-muted-foreground">Pagos pendientes</p><p className="text-xl font-bold">{finance.pendingCount}</p></div></div></CardContent></Card>
                <Card className="bg-white/90"><CardContent className="p-5"><div className="flex items-center gap-3"><div className="rounded-2xl bg-slate-100 p-3"><RotateCcw className="h-5 w-5 text-slate-600" /></div><div><p className="text-xs text-muted-foreground">Reembolsos</p><p className="text-xl font-bold">{finance.refundedCount}</p></div></div></CardContent></Card>
              </div>
            </>
          )}

          <Card className="bg-white/90"><CardContent className="p-6">
            <h2 className="mb-4 font-semibold">Usuarios recientes</h2>
            <div className="divide-y">
              {metrics.recentUsers.map(u => (
                <div key={u.id} className="flex items-center gap-3 py-3">
                  <Avatar className="h-9 w-9"><AvatarFallback className="bg-evnta-100 text-evnta-700 text-xs">{initials(u.name)}</AvatarFallback></Avatar>
                  <div className="flex-1"><p className="text-sm font-medium">{u.name}</p><p className="text-xs text-muted-foreground">{formatDate(u.created_at)}</p></div>
                  <Badge variant="secondary" className="capitalize">{u.role}</Badge>
                </div>
              ))}
              {!metrics.recentUsers.length && <p className="py-4 text-sm text-muted-foreground">Sin usuarios todavía.</p>}
            </div>
          </CardContent></Card>
        </TabsContent>

        <TabsContent value="proveedores" className="mt-6"><ProvidersTab /></TabsContent>
        <TabsContent value="catalogos" className="mt-6"><CatalogsTab /></TabsContent>
        <TabsContent value="disputas" className="mt-6"><DisputesTab /></TabsContent>
      </Tabs>
    </div>
  )
}
