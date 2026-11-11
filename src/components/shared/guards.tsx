import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/contexts/AuthContext'
import type { Role } from '@/types'
import { LoadingScreen } from './LoadingScreen'

export function RequireAuth({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading } = useAuth()
  const location = useLocation()
  if (isLoading) return <LoadingScreen />
  if (!isAuthenticated) return <Navigate to="/login" state={{ from: location.pathname }} replace />
  return <>{children}</>
}

export function RequireRole({ roles, children }: { roles: Role[]; children: React.ReactNode }) {
  const { user, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  // El rol proviene del perfil en servidor (RLS); el guard solo lo enruta.
  if (!roles.includes(user.role)) return <Navigate to={user.role === 'proveedor' ? '/proveedor/panel' : user.role === 'admin' ? '/admin' : '/panel'} replace />
  return <>{children}</>
}

export function RedirectByRole() {
  const { user, isLoading } = useAuth()
  if (isLoading) return <LoadingScreen />
  if (!user) return <Navigate to="/login" replace />
  if (user.role === 'admin') return <Navigate to="/admin" replace />
  if (user.role === 'proveedor') return <Navigate to="/proveedor/panel" replace />
  return <Navigate to="/panel" replace />
}
