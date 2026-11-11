import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { updateMyProfile, uploadAvatar } from '@/services/profiles'
import { clientProfileSchema, type ClientProfileInput } from '@/lib/validations'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Logo } from '@/components/shared/Logo'
import { initials } from '@/lib/utils'

const STATES = ['Aguascalientes','Baja California','Baja California Sur','Campeche','Chiapas','Chihuahua','Ciudad de México','Coahuila','Colima','Durango','Estado de México','Guanajuato','Guerrero','Hidalgo','Jalisco','Michoacán','Morelos','Nayarit','Nuevo León','Oaxaca','Puebla','Querétaro','Quintana Roo','San Luis Potosí','Sinaloa','Sonora','Tabasco','Tamaulipas','Tlaxcala','Veracruz','Yucatán','Zacatecas']

export function OnboardingClientPage() {
  const { user, refreshProfile } = useAuth()
  const navigate = useNavigate()
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<ClientProfileInput>({
    resolver: zodResolver(clientProfileSchema),
    values: { name: user?.name ?? '', phone: user?.phone ?? '', city: user?.city ?? '', state: user?.state ?? '' },
  })

  useEffect(() => { setAvatarUrl(user?.avatar_url ?? null) }, [user])

  const onAvatar = async (file: File) => {
    if (!user) return
    setUploading(true)
    try { setAvatarUrl(await uploadAvatar(user.id, file)); toast.success('Foto actualizada') }
    catch (e) { toast.error((e as Error).message) }
    finally { setUploading(false) }
  }

  const onSubmit = async (values: ClientProfileInput) => {
    try {
      await updateMyProfile(values)
      await refreshProfile()
      toast.success('Perfil completado')
      navigate('/panel')
    } catch (e) { toast.error((e as Error).message) }
  }

  return (
    <div className="mx-auto max-w-lg px-4 py-14">
      <div className="mb-6 flex flex-col items-center">
        <Logo className="h-10" />
        <h1 className="mt-4 text-2xl font-bold">Completa tu perfil</h1>
        <p className="text-sm text-muted-foreground">Esto ayuda a los proveedores a darte mejores cotizaciones</p>
      </div>
      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Datos personales</CardTitle>
          <CardDescription>Tu correo no se muestra públicamente</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="flex items-center gap-4">
              <Avatar className="h-16 w-16">
                {avatarUrl && <AvatarImage src={avatarUrl} alt="Foto de perfil" />}
                <AvatarFallback className="bg-evnta-100 text-evnta-700">{initials(user?.name ?? 'E')}</AvatarFallback>
              </Avatar>
              <div>
                <Label htmlFor="avatar" className="cursor-pointer text-sm font-medium text-evnta-600 hover:underline">
                  {uploading ? 'Subiendo…' : 'Cambiar foto'}
                </Label>
                <Input id="avatar" type="file" accept="image/*" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) onAvatar(f) }} />
                <p className="text-xs text-muted-foreground">JPG o PNG, máx. 5 MB</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="name">Nombre completo</Label>
              <Input id="name" {...register('name')} />
              {errors.name && <p className="text-xs text-destructive">{errors.name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="phone">Teléfono (10 dígitos)</Label>
              <Input id="phone" inputMode="tel" placeholder="55 1234 5678" {...register('phone')} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="city">Ciudad</Label>
                <Input id="city" placeholder="CDMX" {...register('city')} />
                {errors.city && <p className="text-xs text-destructive">{errors.city.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="state">Estado</Label>
                <select id="state" {...register('state')} className="h-10 w-full rounded-md border bg-white px-3 text-sm">
                  <option value="">Selecciona…</option>
                  {STATES.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
                {errors.state && <p className="text-xs text-destructive">{errors.state.message}</p>}
              </div>
            </div>
            <Button type="submit" disabled={isSubmitting || uploading} className="w-full evnta-gradient-bg border-0 text-white hover:opacity-90">
              {isSubmitting ? 'Guardando…' : 'Guardar y continuar'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
