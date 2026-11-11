import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Menu, X, LayoutDashboard, LogOut, UserRound, MessageSquare, Bell, FileSignature, CreditCard } from 'lucide-react'
import { useState } from 'react'
import { useAuth } from '@/contexts/AuthContext'
import { Logo } from './Logo'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet'
import { initials } from '@/lib/utils'
import { useNotifications } from '@/hooks/useNotifications'

export function Navbar() {
  const { isAuthenticated, user, signOut } = useAuth()
  const { unread } = useNotifications()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)

  const dashboardPath = user?.role === 'proveedor' ? '/proveedor/panel' : user?.role === 'admin' ? '/admin' : '/panel'

  const links = [
    { to: '/explorar', label: 'Explorar proveedores' },
    ...(isAuthenticated && user?.role === 'cliente' ? [{ to: '/panel', label: 'Mis eventos' }] : []),
  ]

  const handleSignOut = async () => { await signOut(); navigate('/') }

  return (
    <header className="sticky top-0 z-40 border-b bg-white/85 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link to="/" aria-label="EVNTA - Inicio"><Logo className="h-9" /></Link>

        <nav className="hidden items-center gap-6 md:flex">
          {links.map(l => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) =>
              `text-sm font-medium transition-colors ${isActive ? 'text-evnta-600' : 'text-foreground/70 hover:text-evnta-600'}`}>
              {l.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          {isAuthenticated && user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 transition-colors hover:bg-secondary">
                  <Avatar className="h-8 w-8">
                    {user.avatar_url && <AvatarImage src={user.avatar_url} alt={user.name} />}
                    <AvatarFallback className="bg-evnta-100 text-evnta-700">{initials(user.name)}</AvatarFallback>
                  </Avatar>
                  <span className="max-w-[10rem] truncate text-sm font-medium">{user.name}</span>
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem onClick={() => navigate(dashboardPath)}>
                  <LayoutDashboard className="mr-2 h-4 w-4" /> Mi panel
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/mensajes')}>
                  <MessageSquare className="mr-2 h-4 w-4" /> Mensajes
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/notificaciones')}>
                  <Bell className="mr-2 h-4 w-4" /> Notificaciones
                  {unread > 0 && <span className="ml-auto rounded-full evnta-gradient-bg px-2 text-[10px] font-bold text-white">{unread}</span>}
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/contratos')}>
                  <FileSignature className="mr-2 h-4 w-4" /> Contratos
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate('/pagos')}>
                  <CreditCard className="mr-2 h-4 w-4" /> Mis pagos
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => navigate(user.role === 'proveedor' ? '/proveedor/perfil' : '/perfil')}>
                  <UserRound className="mr-2 h-4 w-4" /> Mi perfil
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={handleSignOut} className="text-destructive focus:text-destructive">
                  <LogOut className="mr-2 h-4 w-4" /> Cerrar sesión
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <>
              <Button variant="ghost" asChild><Link to="/login">Iniciar sesión</Link></Button>
              <Button asChild className="evnta-gradient-bg border-0 text-white hover:opacity-90">
                <Link to="/registro">Crear cuenta</Link>
              </Button>
            </>
          )}
        </div>

        {/* Navegación móvil */}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild className="md:hidden">
            <Button variant="ghost" size="icon" aria-label="Abrir menú"><Menu className="h-5 w-5" /></Button>
          </SheetTrigger>
          <SheetContent side="right" className="w-72">
            <div className="mb-6 flex items-center justify-between">
              <Logo className="h-8" />
              <Button variant="ghost" size="icon" onClick={() => setOpen(false)} aria-label="Cerrar menú"><X className="h-5 w-5" /></Button>
            </div>
            <nav className="flex flex-col gap-1">
              {links.map(l => (
                <Link key={l.to} to={l.to} onClick={() => setOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-secondary">{l.label}</Link>
              ))}
              {isAuthenticated && user ? (
                <>
                  <Link to={dashboardPath} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-secondary">Mi panel</Link>
                  <Link to="/mensajes" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-secondary">Mensajes</Link>
                  <Link to="/contratos" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-secondary">Contratos</Link>
                  <button onClick={() => { setOpen(false); handleSignOut() }} className="rounded-lg px-3 py-2 text-left text-sm font-medium text-destructive hover:bg-secondary">
                    Cerrar sesión
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 text-sm font-medium hover:bg-secondary">Iniciar sesión</Link>
                  <Link to="/registro" onClick={() => setOpen(false)} className="mt-2 rounded-lg bg-evnta-600 px-3 py-2 text-center text-sm font-semibold text-white">Crear cuenta</Link>
                </>
              )}
            </nav>
          </SheetContent>
        </Sheet>
      </div>
    </header>
  )
}
