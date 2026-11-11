import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search, Star, BadgeCheck, MapPin, ChevronLeft, ChevronRight, SlidersHorizontal } from 'lucide-react'
import { useProviderDirectory } from '@/hooks/useProviders'
import { useCatalogs, useSubcategories } from '@/hooks/useCatalogs'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { EmptyState } from '@/components/shared/EmptyState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { initials } from '@/lib/utils'

export function ExplorePage() {
  const [params, setParams] = useSearchParams()
  const [searchInput, setSearchInput] = useState(params.get('q') ?? '')
  const page = Number(params.get('page') ?? '1') || 1

  const filters = useMemo(() => ({
    page,
    search: params.get('q') || undefined,
    category: params.get('categoria') || undefined,
    subcategory: params.get('subcategoria') || undefined,
    city: params.get('ciudad') || undefined,
    state: params.get('estado') || undefined,
    verifiedOnly: params.get('verificados') === '1' || undefined,
  }), [params])

  const { providers, total, isLoading, error } = useProviderDirectory(filters)
  const { categories } = useCatalogs()
  const { subcategories } = useSubcategories(filters.category)

  const totalPages = Math.max(1, Math.ceil(total / 12))

  const updateParams = (patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(params)
    Object.entries(patch).forEach(([k, v]) => { v ? next.set(k, v) : next.delete(k) })
    if (!('page' in patch)) next.delete('page')
    setParams(next, { replace: false })
  }

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    updateParams({ q: searchInput.trim() || undefined })
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold">Explora proveedores</h1>
      <p className="mt-1 text-muted-foreground">{total} proveedor(es) en el directorio</p>

      <Card className="mt-6 bg-white/90">
        <CardContent className="p-4">
          <form onSubmit={onSearch} className="flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input value={searchInput} onChange={e => setSearchInput(e.target.value)}
                placeholder="Buscar por nombre o servicio…" className="pl-9" />
            </div>
            <select value={filters.category ?? ''} onChange={e => updateParams({ categoria: e.target.value || undefined, subcategoria: undefined })}
              className="h-10 rounded-md border bg-white px-3 text-sm">
              <option value="">Todas las categorías</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={filters.subcategory ?? ''} onChange={e => updateParams({ subcategoria: e.target.value || undefined })}
              className="h-10 rounded-md border bg-white px-3 text-sm" disabled={!filters.category}>
              <option value="">Todos los servicios</option>
              {subcategories.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
            <Input value={filters.city ?? ''} onChange={e => updateParams({ ciudad: e.target.value || undefined })}
              placeholder="Ciudad" className="lg:w-36" />
            <Input value={filters.state ?? ''} onChange={e => updateParams({ estado: e.target.value || undefined })}
              placeholder="Estado" className="lg:w-36" />
            <label className="flex items-center gap-2 whitespace-nowrap text-sm">
              <input type="checkbox" checked={!!filters.verifiedOnly}
                onChange={e => updateParams({ verificados: e.target.checked ? '1' : undefined })}
                className="h-4 w-4 accent-evnta-600" />
              Solo verificados
            </label>
            <Button type="submit" className="evnta-gradient-bg border-0 text-white hover:opacity-90">
              <SlidersHorizontal className="mr-2 h-4 w-4" /> Filtrar
            </Button>
          </form>
        </CardContent>
      </Card>

      <div className="mt-8">
        {isLoading ? <LoadingScreen /> : error ? (
          <EmptyState icon={Search} title="No pudimos cargar el directorio" description={error} />
        ) : providers.length === 0 ? (
          <EmptyState icon={Search} title="Sin resultados" description="Prueba con otros filtros o términos de búsqueda." />
        ) : (
          <>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {providers.map(p => (
                <Link key={p.id} to={`/proveedor/${p.id}`}>
                  <Card className="h-full bg-white/90 transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-evnta-100">
                    <CardContent className="p-5">
                      <div className="flex items-start gap-3">
                        <Avatar className="h-12 w-12">
                          {p.logo_url && <img src={p.logo_url} alt={p.business_name} className="h-full w-full object-cover" />}
                          <AvatarFallback className="bg-evnta-100 text-evnta-700">{initials(p.business_name)}</AvatarFallback>
                        </Avatar>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="truncate font-semibold">{p.business_name}</span>
                            {p.is_verified && <BadgeCheck className="h-4 w-4 shrink-0 text-evnta-600" />}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1 text-sm text-amber-500">
                            <Star className="h-4 w-4 fill-current" /> {Number(p.rating).toFixed(1)}
                            <span className="text-muted-foreground">({p.reviews_count} reseñas)</span>
                          </div>
                        </div>
                      </div>
                      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{p.description ?? 'Proveedor de servicios para eventos.'}</p>
                      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                        <span className="flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{[p.city, p.state].filter(Boolean).join(', ') || 'México'}</span>
                        {p.is_verified && <Badge className="bg-evnta-50 text-evnta-700">Verificado</Badge>}
                      </div>
                    </CardContent>
                  </Card>
                </Link>
              ))}
            </div>

            {totalPages > 1 && (
              <div className="mt-8 flex items-center justify-center gap-3">
                <Button variant="outline" size="sm" disabled={page <= 1}
                  onClick={() => updateParams({ page: String(page - 1) })}>
                  <ChevronLeft className="mr-1 h-4 w-4" /> Anterior
                </Button>
                <span className="text-sm text-muted-foreground">Página {page} de {totalPages}</span>
                <Button variant="outline" size="sm" disabled={page >= totalPages}
                  onClick={() => updateParams({ page: String(page + 1) })}>
                  Siguiente <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
