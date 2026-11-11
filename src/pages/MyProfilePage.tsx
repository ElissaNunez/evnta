import { useAuth } from '@/contexts/AuthContext'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { initials, formatDate } from '@/lib/utils'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export function MyProfilePage() {
  const { user } = useAuth()
  if (!user) return null
  return (
    <div className="mx-auto max-w-lg px-4 py-12">
      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-xl">Mi perfil</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16">
              {user.avatar_url && <AvatarImage src={user.avatar_url} alt={user.name} />}
              <AvatarFallback className="bg-evnta-100 text-evnta-700">{initials(user.name)}</AvatarFallback>
            </Avatar>
            <div>
              <p className="text-lg font-semibold">{user.name}</p>
              <Badge variant="secondary" className="mt-1 capitalize">{user.role}</Badge>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <p><span className="font-medium">Correo:</span> {user.email}</p>
            <p><span className="font-medium">Teléfono:</span> {user.phone ?? '—'}</p>
            <p><span className="font-medium">Ubicación:</span> {[user.city, user.state].filter(Boolean).join(', ') || '—'}</p>
            <p><span className="font-medium">Miembro desde:</span> {formatDate(user.created_at)}</p>
          </div>
          <Button variant="outline" asChild className="w-full">
            <Link to={user.role === 'proveedor' ? '/proveedor/perfil' : '/onboarding-cliente'}>Editar información</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
