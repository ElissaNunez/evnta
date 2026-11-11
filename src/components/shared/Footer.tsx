import { Link } from 'react-router-dom'
import { Logo } from './Logo'

export function Footer() {
  return (
    <footer className="mt-20 border-t bg-white/85 backdrop-blur">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:grid-cols-2 sm:px-6 lg:grid-cols-4">
        <div>
          <Logo className="h-10" />
          <p className="mt-4 max-w-xs text-sm text-muted-foreground">
            Todo para tu evento en un solo lugar. Encuentra, compara y contrata proveedores profesionales en México.
          </p>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide">Plataforma</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-evnta-600" to="/explorar">Explorar proveedores</Link></li>
            <li><Link className="hover:text-evnta-600" to="/crear-evento">Crear evento</Link></li>
            <li><Link className="hover:text-evnta-600" to="/proveedores">Únete como proveedor</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide">Legal</h4>
          <ul className="space-y-2 text-sm text-muted-foreground">
            <li><Link className="hover:text-evnta-600" to="/terminos">Términos y condiciones</Link></li>
            <li><Link className="hover:text-evnta-600" to="/privacidad">Aviso de privacidad</Link></li>
            <li><Link className="hover:text-evnta-600" to="/cookies">Política de cookies</Link></li>
            <li><Link className="hover:text-evnta-600" to="/cancelacion">Política de cancelaciones</Link></li>
            <li><Link className="hover:text-evnta-600" to="/aviso-legal">Aviso legal</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="mb-3 text-sm font-semibold uppercase tracking-wide">Contacto</h4>
          <p className="text-sm text-muted-foreground">hola@evnta.mx<br />www.evnta.mx</p>
        </div>
      </div>
      <div className="border-t py-4 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} EVNTA · www.evnta.mx · Todos los derechos reservados
      </div>
    </footer>
  )
}
