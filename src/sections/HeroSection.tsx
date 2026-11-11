import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Star, Users, MapPin, Search } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Logo } from '@/components/shared/Logo'
import { getHeroSlides, getPlatformStats } from '@/services/landing'

const SLIDE_DURATION = 5000

export function HeroSection() {
  const contentRef = useRef<HTMLDivElement>(null)
  const [slides, setSlides] = useState<Awaited<ReturnType<typeof getHeroSlides>>>([])
  const [stats, setStats] = useState<Awaited<ReturnType<typeof getPlatformStats>> | null>(null)
  const [currentSlide, setCurrentSlide] = useState(0)
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Fotos dinámicas reales + estadísticas reales
  useEffect(() => {
    getHeroSlides().then(s => { setSlides(s); setCurrentSlide(0) }).catch(() => setSlides([]))
    getPlatformStats().then(setStats).catch(() => setStats(null))
  }, [])

  // Animaciones de aparición al hacer scroll
  useEffect(() => {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('animate-in') })
    }, { threshold: 0.1, rootMargin: '0px 0px -10% 0px' })
    contentRef.current?.querySelectorAll('.reveal').forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [])

  // Rotación automática del carrusel
  useEffect(() => {
    if (slides.length < 2) return
    intervalRef.current = setInterval(() => setCurrentSlide(i => (i + 1) % slides.length), SLIDE_DURATION)
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [slides.length, currentSlide])

  const goTo = (i: number) => {
    if (intervalRef.current) clearInterval(intervalRef.current)
    setCurrentSlide(i)
    intervalRef.current = setInterval(() => setCurrentSlide(c => (c + 1) % slides.length), SLIDE_DURATION)
  }

  const onSearch = (e: React.FormEvent) => {
    e.preventDefault()
    navigate(q.trim() ? `/explorar?q=${encodeURIComponent(q.trim())}` : '/explorar')
  }

  const hasStats = stats && (stats.totalProviders > 0 || stats.totalEvents > 0)

  return (
    <section className="relative flex min-h-[92vh] items-center overflow-hidden">
      {/* Velo cálido sobre el tapiz perla para legibilidad */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/70 via-white/50 to-evnta-50/60" />

      <div className="relative mx-auto w-full max-w-7xl px-4 pb-16 pt-12 sm:px-6 lg:px-8">
        <div ref={contentRef} className="grid items-center gap-12 lg:grid-cols-2">
          {/* Columna izquierda: marca + mensaje + acciones */}
          <div className="space-y-7">
            <div className="reveal">
              <Logo className="h-24 w-auto sm:h-32 lg:h-40" />
            </div>

            <Badge className="reveal border-evnta-200 bg-evnta-50 px-4 py-1.5 text-sm text-evnta-700" style={{ transitionDelay: '100ms' }}>
              <Star className="mr-1 h-4 w-4 fill-amber-400 text-amber-400" />
              Marketplace de eventos en México
            </Badge>

            <h1 className="reveal text-3xl font-bold leading-tight text-ink sm:text-4xl lg:text-5xl" style={{ transitionDelay: '200ms' }}>
              Tu evento perfecto,{' '}
              <span className="evnta-gradient-text">armado en minutos</span>
            </h1>

            <p className="reveal max-w-xl text-lg text-ink/70" style={{ transitionDelay: '300ms' }}>
              Conectamos con los mejores proveedores locales. Cotiza, compara y contrata todo para tu evento en un solo lugar.
            </p>

            <form onSubmit={onSearch} className="reveal flex max-w-lg items-center gap-2 rounded-2xl border bg-white/90 p-2 shadow-lg shadow-evnta-100" style={{ transitionDelay: '350ms' }}>
              <Search className="ml-2 h-5 w-5 shrink-0 text-muted-foreground" />
              <input value={q} onChange={e => setQ(e.target.value)}
                placeholder="¿Qué necesitas? Ej. DJ, banquete, fotógrafo…"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              <Button type="submit" className="evnta-gradient-bg shrink-0 border-0 text-white hover:opacity-90">Buscar</Button>
            </form>

            <div className="reveal flex flex-wrap gap-4" style={{ transitionDelay: '400ms' }}>
              <Button size="lg" asChild className="evnta-gradient-bg border-0 text-white shadow-xl transition-transform hover:scale-105 hover:opacity-90">
                <Link to="/registro">Crear mi evento <ArrowRight className="ml-2 h-5 w-5" /></Link>
              </Button>
              <Button size="lg" variant="outline" asChild className="border-evnta-300 bg-white/70 font-semibold backdrop-blur-sm hover:bg-evnta-50">
                <Link to="/explorar">Ver proveedores</Link>
              </Button>
            </div>

            {/* Indicadores de confianza: datos reales calculados desde la BD */}
            {hasStats && (
              <div className="reveal flex flex-wrap gap-6 pt-2" style={{ transitionDelay: '500ms' }}>
                {stats!.totalEvents > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-evnta-100"><Users className="h-5 w-5 text-evnta-600" /></div>
                    <div><p className="font-bold text-ink">{stats!.totalEvents}</p><p className="text-sm text-ink/60">eventos activos</p></div>
                  </div>
                )}
                {stats!.totalProviders > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100"><MapPin className="h-5 w-5 text-purple-600" /></div>
                    <div><p className="font-bold text-ink">{stats!.totalProviders}</p><p className="text-sm text-ink/60">proveedores{stats!.statesCovered > 1 ? ` en ${stats!.statesCovered} estados` : ''}</p></div>
                  </div>
                )}
                {stats!.averageRating > 0 && (
                  <div className="flex items-center gap-2">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-amber-100"><Star className="h-5 w-5 fill-amber-500 text-amber-500" /></div>
                    <div><p className="font-bold text-ink">{stats!.averageRating}/5</p><p className="text-sm text-ink/60">valoración media</p></div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Columna derecha: carrusel con fotos reales de proveedores */}
          {slides.length > 0 && (
            <div className="reveal hidden lg:block" style={{ transitionDelay: '300ms' }}>
              <div className="relative">
                <div className="relative z-10 overflow-hidden rounded-3xl border-4 border-white/50 bg-gray-100 shadow-2xl">
                  {slides.map((s, i) => (
                    <div key={s.provider_id}
                      className={`transition-opacity duration-700 ${i === currentSlide ? 'relative opacity-100' : 'absolute inset-0 opacity-0'}`}>
                      <img src={s.image} alt={s.title} className="aspect-[4/3] w-full object-cover" />
                      <div className="absolute inset-0 bg-gradient-to-t from-purple-900/60 via-transparent to-transparent" />
                      <div className="absolute bottom-0 left-0 right-0 p-6">
                        <Badge className="mb-2 border-0 bg-white/90 text-xs font-semibold text-evnta-700 backdrop-blur-sm">{s.title}</Badge>
                        <p className="mb-3 text-sm text-white/90">{s.subtitle}</p>
                        <Link to={s.link}>
                          <Button size="sm" variant="outline" className="border-white/50 bg-white/10 text-xs text-white backdrop-blur-sm hover:bg-white/20">
                            {s.cta} <ArrowRight className="ml-1 h-3 w-3" />
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Tarjeta flotante: valoración media REAL */}
                {stats && stats.averageRating > 0 && (
                  <div className="absolute -bottom-4 -right-4 z-20 animate-bounce rounded-2xl bg-white/90 p-4 shadow-xl backdrop-blur-md" style={{ animationDuration: '3s', animationDelay: '1.5s' }}>
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100">
                        <Star className="h-5 w-5 fill-purple-600 text-purple-600" />
                      </div>
                      <div>
                        <p className="font-semibold text-ink">{stats.averageRating}</p>
                        <p className="text-xs text-ink/60">valoración media</p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Indicadores de punto */}
                {slides.length > 1 && (
                  <div className="mt-4 flex justify-center gap-2">
                    {slides.map((s, i) => (
                      <button key={s.provider_id} onClick={() => goTo(i)} title={s.title}
                        className={`h-2 rounded-full transition-all duration-300 ${i === currentSlide ? 'evnta-gradient-bg w-8' : 'w-2 bg-gray-300 hover:bg-gray-400'}`}
                        aria-label={`Ir a ${s.title}`} />
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
