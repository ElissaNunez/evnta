import { Link } from 'react-router-dom'
import { ShieldCheck, Wallet, CalendarCheck, ArrowRight, Star, BadgeCheck, Search } from 'lucide-react'
import { useCatalogs } from '@/hooks/useCatalogs'
import { useProviderDirectory } from '@/hooks/useProviders'
import { CategoryIcon } from '@/components/shared/CategoryIcon'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { editorialTestimonials, editorialFaqs } from '@/content/landing'
import { HeroSection } from '@/sections/HeroSection'
import { formatMXN, initials } from '@/lib/utils'
import {
  Accordion, AccordionContent, AccordionItem, AccordionTrigger,
} from '@/components/ui/accordion'

export function LandingPage() {
  const { categories, isLoading } = useCatalogs()
  const { providers: featured } = useProviderDirectory({ page: 1, minRating: 4.5 })


  return (
    <div>
      <HeroSection />

      {/* CATEGORÍAS (datos reales de BD) */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="mb-8 text-center">
          <h2 className="text-3xl font-bold">Explora por categoría</h2>
          <p className="mt-2 text-muted-foreground">{isLoading ? 'Cargando categorías…' : `${categories.length} categorías de servicios para eventos`}</p>
        </div>
        {isLoading ? (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {Array.from({ length: 10 }).map((_, i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-white/70" />)}
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map(c => (
              <Link key={c.id} to={`/explorar?categoria=${c.id}`}>
                <Card className="h-full transition-all hover:-translate-y-1 hover:border-evnta-300 hover:shadow-lg hover:shadow-evnta-100">
                  <CardContent className="flex flex-col items-center gap-3 p-5 text-center">
                    <div className="rounded-2xl bg-evnta-50 p-3"><CategoryIcon icon={c.icon} className="h-7 w-7 text-evnta-600" /></div>
                    <span className="text-sm font-semibold leading-tight">{c.name}</span>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* CÓMO FUNCIONA */}
      <section className="border-y bg-white/70 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="mb-10 text-center text-3xl font-bold">Cómo funciona</h2>
          <div className="grid gap-8 md:grid-cols-3">
            {[
              { icon: CalendarCheck, title: '1. Crea tu evento', text: 'Define fecha, lugar, invitados y presupuesto. Guarda borradores y continúa cuando quieras.' },
              { icon: Search, title: '2. Compara proveedores', text: 'Busca por categoría, ciudad y calificación. Solicita cotizaciones y compara propuestas en un solo panel.' },
              { icon: ShieldCheck, title: '3. Contrata con seguridad', text: 'Firma contrato digital, paga con anticipo protegido y da seguimiento hasta el día del evento.' },
            ].map(s => (
              <div key={s.title} className="flex flex-col items-center text-center">
                <div className="mb-4 rounded-2xl evnta-gradient-bg p-4 text-white"><s.icon className="h-8 w-8" /></div>
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 max-w-xs text-sm text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* PROVEEDORES DESTACADOS (datos reales) */}
      {featured.length > 0 && (
        <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
          <div className="mb-8 flex items-end justify-between">
            <div>
              <h2 className="text-3xl font-bold">Proveedores destacados</h2>
              <p className="mt-2 text-muted-foreground">Los mejor evaluados de nuestro directorio</p>
            </div>
            <Button variant="outline" asChild><Link to="/explorar">Ver todos</Link></Button>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {featured.slice(0, 6).map(p => (
              <Link key={p.id} to={`/proveedor/${p.id}`}>
                <Card className="h-full transition-all hover:-translate-y-1 hover:shadow-lg hover:shadow-evnta-100">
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
                          <span className="text-muted-foreground">({p.reviews_count})</span>
                        </div>
                      </div>
                    </div>
                    <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">{p.description}</p>
                    <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
                      <span>{[p.city, p.state].filter(Boolean).join(', ') || 'México'}</span>
                      {p.is_verified && <Badge className="bg-evnta-50 text-evnta-700">Verificado</Badge>}
                    </div>
                  </CardContent>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* BENEFICIOS */}
      <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="grid gap-6 lg:grid-cols-2">
          <Card className="border-evnta-200 bg-white/80">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold">Para quien organiza</h3>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {['Un solo panel para todos tus eventos', 'Presupuesto claro: disponible, comprometido y pagado', 'Cotizaciones comparables de proveedores reales', 'Contratos digitales y pagos protegidos'].map(t => (
                  <li key={t} className="flex gap-2"><BadgeCheck className="h-5 w-5 shrink-0 text-evnta-600" /> {t}</li>
                ))}
              </ul>
              <Button className="mt-6 evnta-gradient-bg border-0 text-white hover:opacity-90" asChild>
                <Link to="/registro-cliente">Crear mi evento</Link>
              </Button>
            </CardContent>
          </Card>
          <Card className="bg-white/80">
            <CardContent className="p-8">
              <h3 className="text-2xl font-bold">Para proveedores</h3>
              <ul className="mt-4 space-y-3 text-sm text-muted-foreground">
                {['Página pública profesional con tu portafolio', 'Recibe solicitudes de clientes con eventos reales', 'Agenda y disponibilidad sin choques de fechas', 'Planes que crecen contigo: Free, Professional y Enterprise'].map(t => (
                  <li key={t} className="flex gap-2"><BadgeCheck className="h-5 w-5 shrink-0 text-evnta-600" /> {t}</li>
                ))}
              </ul>
              <Button variant="outline" className="mt-6" asChild>
                <Link to="/registro-proveedor">Registrarme como proveedor</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </section>

      {/* TESTIMONIOS (contenido editorial) */}
      <section className="border-y bg-white/70 py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          <h2 className="mb-10 text-center text-3xl font-bold">Lo que dicen nuestros usuarios</h2>
          <div className="grid gap-6 md:grid-cols-3">
            {editorialTestimonials.map(t => (
              <Card key={t.id} className="bg-white">
                <CardContent className="p-6">
                  <div className="flex gap-0.5 text-amber-500">
                    {Array.from({ length: t.rating }).map((_, i) => <Star key={i} className="h-4 w-4 fill-current" />)}
                  </div>
                  <p className="mt-3 text-sm text-foreground/90">“{t.quote}”</p>
                  <div className="mt-4 flex items-center gap-3">
                    <Avatar className="h-9 w-9"><AvatarFallback className="bg-evnta-100 text-evnta-700 text-xs">{initials(t.name)}</AvatarFallback></Avatar>
                    <div>
                      <p className="text-sm font-semibold">{t.name}</p>
                      <p className="text-xs text-muted-foreground">{t.role}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <h2 className="mb-8 text-center text-3xl font-bold">Preguntas frecuentes</h2>
        <Accordion type="single" collapsible className="space-y-2">
          {editorialFaqs.map((f, i) => (
            <AccordionItem key={i} value={`faq-${i}`} className="rounded-xl border bg-white/80 px-4">
              <AccordionTrigger className="text-left font-semibold">{f.q}</AccordionTrigger>
              <AccordionContent className="text-sm text-muted-foreground">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* CTA FINAL */}
      <section className="mx-auto max-w-7xl px-4 pb-6 sm:px-6">
        <div className="rounded-3xl evnta-gradient-bg px-6 py-14 text-center text-white sm:px-12">
          <Wallet className="mx-auto mb-4 h-10 w-10 opacity-90" />
          <h2 className="text-3xl font-bold">Tu próximo evento empieza aquí</h2>
          <p className="mx-auto mt-3 max-w-lg text-white/90">
            Crea tu cuenta gratis, arma tu evento y recibe cotizaciones de proveedores profesionales de tu ciudad.
          </p>
          <Button size="lg" variant="secondary" className="mt-6" asChild>
            <Link to="/registro">Comenzar ahora <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
        </div>
      </section>
    </div>
  )
}
