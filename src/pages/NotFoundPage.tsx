import { Link } from 'react-router-dom'
import { PartyPopper } from 'lucide-react'
import { Button } from '@/components/ui/button'

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <PartyPopper className="mx-auto mb-4 h-12 w-12 text-evnta-400" />
      <p className="text-6xl font-extrabold evnta-gradient-text">404</p>
      <h1 className="mt-4 text-2xl font-bold">Esta página no existe</h1>
      <p className="mt-2 text-muted-foreground">El enlace pudo cambiar o el contenido ya no está disponible.</p>
      <Button asChild className="mt-6 evnta-gradient-bg border-0 text-white hover:opacity-90">
        <Link to="/">Volver al inicio</Link>
      </Button>
    </div>
  )
}
