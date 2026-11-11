import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import { getMyProviderProfile, updateMyProviderProfile } from '@/services/providers'
import { providerProfileSchema, type ProviderProfileInput } from '@/lib/validations'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Logo } from '@/components/shared/Logo'

const STATES = ['Aguascalientes','Baja California','Baja California Sur','Campeche','Chiapas','Chihuahua','Ciudad de México','Coahuila','Colima','Durango','Estado de México','Guanajuato','Guerrero','Hidalgo','Jalisco','Michoacán','Morelos','Nayarit','Nuevo León','Oaxaca','Puebla','Querétaro','Quintana Roo','San Luis Potosí','Sinaloa','Sonora','Tabasco','Tamaulipas','Tlaxcala','Veracruz','Yucatán','Zacatecas']

export function OnboardingProviderPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [loaded, setLoaded] = useState(false)

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ProviderProfileInput>({
    resolver: zodResolver(providerProfileSchema),
    defaultValues: { business_name: '', description: '', category: '', city: '', state: '', address: '', phone: '', website: '', instagram: '', show_contact_publicly: false },
  })

  useEffect(() => {
    getMyProviderProfile().then(p => {
      if (p) reset({
        business_name: p.business_name, description: p.description ?? '', category: p.category ?? '',
        city: p.city ?? '', state: p.state ?? '', address: p.address ?? '', phone: p.phone ?? '',
        website: p.website ?? '', instagram: p.instagram ?? '', show_contact_publicly: p.show_contact_publicly,
      })
      setLoaded(true)
    }).catch(() => setLoaded(true))
  }, [reset])

  const onSubmit = async (values: ProviderProfileInput) => {
    try {
      await updateMyProviderProfile(values)
      toast.success('Perfil comercial guardado')
      navigate('/proveedor/panel')
    } catch (e) { toast.error((e as Error).message) }
  }

  if (!loaded) return null

  return (
    <div className="mx-auto max-w-xl px-4 py-14">
      <div className="mb-6 flex flex-col items-center">
        <Logo className="h-10" />
        <h1 className="mt-4 text-2xl font-bold">Tu perfil comercial</h1>
        <p className="text-sm text-muted-foreground">Así te verán los clientes en el directorio</p>
      </div>
      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Información del negocio</CardTitle>
          <CardDescription>Cuenta: {user?.email}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <Label htmlFor="business_name">Nombre comercial</Label>
              <Input id="business_name" {...register('business_name')} />
              {errors.business_name && <p className="text-xs text-destructive">{errors.business_name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Descripción</Label>
              <textarea id="description" rows={3} {...register('description')}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm" placeholder="Cuéntale a los clientes qué haces y qué te hace diferente…" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="city">Ciudad</Label>
                <Input id="city" {...register('city')} />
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
            <div className="space-y-1.5">
              <Label htmlFor="phone">Teléfono de contacto</Label>
              <Input id="phone" inputMode="tel" {...register('phone')} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
              <label className="flex items-center gap-2 text-xs text-muted-foreground">
                <input type="checkbox" {...register('show_contact_publicly')} className="h-4 w-4 accent-evnta-600" />
                Mostrar mi teléfono y correo públicamente en mi perfil
              </label>
            </div>
            <Button type="submit" disabled={isSubmitting} className="w-full evnta-gradient-bg border-0 text-white hover:opacity-90">
              {isSubmitting ? 'Guardando…' : 'Guardar y continuar'}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  )
}
