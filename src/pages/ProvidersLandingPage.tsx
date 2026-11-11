import { Link } from 'react-router-dom'
import { TrendingUp, CalendarDays, ShieldCheck, Megaphone, ArrowRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'

export function ProvidersLandingPage() {
  const benefits = [
    { icon: Megaphone, title: 'Llega a clientes activos', text: 'Personas que están organizando eventos ahora buscan exactamente lo que tú ofreces.' },
    { icon: CalendarDays, title: 'Agenda sin choques', text: 'Gestiona tu disponibilidad y confirma fechas con bloqueo automático al contratar.' },
    { icon: TrendingUp, title: 'Crece por etapas', text: 'Comienza gratis con el plan Free y escala a Professional o Enterprise cuando lo necesites.' },
    { icon: ShieldCheck, title: 'Cobra con seguridad', text: 'Contratos digitales, anticipos protegidos y pagos confirmados por plataforma — sin perseguir clientes.' },
  ]

  return (
    <div>
      <section className="mx-auto max-w-4xl px-4 py-20 text-center">
        <h1 className="text-4xl font-extrabold sm:text-5xl">
          Haz crecer tu negocio de <span className="evnta-gradient-text">eventos</span>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
          Únete al directorio de EVNTA y recibe solicitudes de cotización de clientes que están planeando bodas, XV años, cumpleaños y eventos corporativos en tu ciudad.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button size="lg" asChild className="evnta-gradient-bg border-0 text-white hover:opacity-90">
            <Link to="/registro-proveedor">Registrarme gratis <ArrowRight className="ml-2 h-4 w-4" /></Link>
          </Button>
          <Button size="lg" variant="outline" asChild><Link to="/explorar">Ver el directorio</Link></Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Registro gratuito · Perfil público incluido · Sin tarjeta</p>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {benefits.map(b => (
            <Card key={b.title} className="bg-white/90">
              <CardContent className="p-6">
                <div className="mb-4 rounded-2xl evnta-gradient-bg w-fit p-3 text-white"><b.icon className="h-6 w-6" /></div>
                <h3 className="font-semibold">{b.title}</h3>
                <p className="mt-2 text-sm text-muted-foreground">{b.text}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section className="border-t bg-white/70 py-16">
        <div className="mx-auto max-w-3xl px-4 text-center sm:px-6">
          <h2 className="text-2xl font-bold">Planes pensados para cada etapa</h2>
          <div className="mt-8 grid gap-5 sm:grid-cols-3">
            {[
              { name: 'Free', price: '$0', features: ['Perfil público', '1 categoría de servicios', 'Solicitudes de cotización'] },
              { name: 'Professional', price: '$499', features: ['Todo lo de Free', 'Categorías ilimitadas', 'Destacado en búsquedas', 'Comisión reducida'] },
              { name: 'Enterprise', price: '$1,499', features: ['Todo lo de Professional', 'Multiusuario', 'Soporte prioritario', 'Comisión mínima'] },
            ].map(p => (
              <Card key={p.name} className={p.name === 'Professional' ? 'border-evnta-300 bg-white shadow-lg shadow-evnta-100' : 'bg-white'}>
                <CardContent className="p-6 text-left">
                  <p className="font-semibold">{p.name}</p>
                  <p className="mt-1 text-2xl font-bold">{p.price}<span className="text-sm font-normal text-muted-foreground">/mes</span></p>
                  <ul className="mt-4 space-y-2 text-sm text-muted-foreground">
                    {p.features.map(f => <li key={f} className="flex gap-2"><span className="text-evnta-600">✓</span>{f}</li>)}
                  </ul>
                </CardContent>
              </Card>
            ))}
          </div>
          <p className="mt-6 text-xs text-muted-foreground">Los precios de planes se confirman al activar el módulo de suscripciones (Fase 4). Este módulo no cobra nada por sí mismo.</p>
        </div>
      </section>
    </div>
  )
}
