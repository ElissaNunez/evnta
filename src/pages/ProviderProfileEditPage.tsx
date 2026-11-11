import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm, Controller } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { useAuth } from '@/contexts/AuthContext'
import {
  getMyProviderProfile, updateMyProviderProfile, setMyProviderSubcategories, getMyProviderSubcategoryIds,
} from '@/services/providers'
import { uploadLogo } from '@/services/profiles'
import { providerProfileSchema, type ProviderProfileInput } from '@/lib/validations'
import { useCatalogs, useSubcategories } from '@/hooks/useCatalogs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import { initials } from '@/lib/utils'
import type { ProviderRow } from '@/types'

const STATES = ['Aguascalientes','Baja California','Baja California Sur','Campeche','Chiapas','Chihuahua','Ciudad de México','Coahuila','Colima','Durango','Estado de México','Guanajuato','Guerrero','Hidalgo','Jalisco','Michoacán','Morelos','Nayarit','Nuevo León','Oaxaca','Puebla','Querétaro','Quintana Roo','San Luis Potosí','Sinaloa','Sonora','Tabasco','Tamaulipas','Tlaxcala','Veracruz','Yucatán','Zacatecas']

export function ProviderProfileEditPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [provider, setProvider] = useState<ProviderRow | null | undefined>(undefined)
  const [selectedCategory, setSelectedCategory] = useState('')
  const [selectedSubcats, setSelectedSubcats] = useState<string[]>([])
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const { categories } = useCatalogs()
  const { subcategories } = useSubcategories(selectedCategory || undefined)

  const { register, control, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ProviderProfileInput>({
    resolver: zodResolver(providerProfileSchema),
    defaultValues: {
      business_name: '', description: '', category: '', city: '', state: '', address: '',
      phone: '', website: '', instagram: '', show_contact_publicly: false,
    },
  })

  useEffect(() => {
    getMyProviderProfile().then(async p => {
      setProvider(p)
      if (p) {
        setLogoUrl(p.logo_url)
        reset({
          business_name: p.business_name, description: p.description ?? '', category: p.category ?? '',
          city: p.city ?? '', state: p.state ?? '', address: p.address ?? '', phone: p.phone ?? '',
          website: p.website ?? '', instagram: p.instagram ?? '', show_contact_publicly: p.show_contact_publicly,
        } as never)
        setSelectedSubcats(await getMyProviderSubcategoryIds())
      }
    }).catch(() => setProvider(null))
  }, [reset])

  const onLogo = async (file: File) => {
    if (!user) return
    setUploading(true)
    try {
      const url = await uploadLogo(user.id, file)
      setLogoUrl(url)
      await updateMyProviderProfile({ logo_url: url })
      toast.success('Logo actualizado')
    } catch (e) { toast.error((e as Error).message) }
    finally { setUploading(false) }
  }

  const toggleSubcat = (id: string) =>
    setSelectedSubcats(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id])

  const onSubmit = async (values: ProviderProfileInput) => {
    try {
      await updateMyProviderProfile(values)
      await setMyProviderSubcategories(selectedSubcats)
      toast.success('Perfil comercial guardado')
      navigate('/proveedor/panel')
    } catch (e) { toast.error((e as Error).message) }
  }

  if (provider === undefined) return <LoadingScreen />

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Perfil comercial</h1>
      <p className="mb-8 text-muted-foreground">Esta es la información pública que ven los clientes en el directorio.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle>Identidad</CardTitle>
            <CardDescription>Nombre, logo y descripción</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center gap-4">
              <Avatar className="h-20 w-20">
                {logoUrl && <AvatarImage src={logoUrl} alt="Logo" />}
                <AvatarFallback className="bg-evnta-100 text-evnta-700">{initials(provider?.business_name ?? 'EV')}</AvatarFallback>
              </Avatar>
              <div>
                <Label htmlFor="logo" className="cursor-pointer text-sm font-medium text-evnta-600 hover:underline">
                  {uploading ? 'Subiendo…' : 'Subir logo'}
                </Label>
                <Input id="logo" type="file" accept="image/*" className="hidden"
                  onChange={e => { const f = e.target.files?.[0]; if (f) onLogo(f) }} />
                <p className="text-xs text-muted-foreground">JPG o PNG, máx. 5 MB. Se guarda en tu carpeta privada de portafolio.</p>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="business_name">Nombre comercial</Label>
              <Input id="business_name" {...register('business_name')} />
              {errors.business_name && <p className="text-xs text-destructive">{errors.business_name.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="description">Descripción</Label>
              <textarea id="description" rows={4} {...register('description')}
                className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                placeholder="Cuéntale a los clientes qué haces, tu experiencia y qué te hace diferente…" />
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
              <Label htmlFor="address">Dirección (opcional)</Label>
              <Input id="address" {...register('address')} />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle>Servicios que ofreces</CardTitle>
            <CardDescription>Aparecerás en el directorio cuando un cliente busque estos servicios</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="mb-4 flex flex-wrap gap-2">
              <Badge variant="secondary" className="cursor-pointer" onClick={() => setSelectedCategory('')}>Todas</Badge>
              {categories.map(c => (
                <Badge key={c.id} variant={selectedCategory === c.id ? 'default' : 'outline'}
                  className={selectedCategory === c.id ? 'evnta-gradient-bg cursor-pointer border-0' : 'cursor-pointer'}
                  onClick={() => setSelectedCategory(c.id === selectedCategory ? '' : c.id)}>
                  {c.name}
                </Badge>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {subcategories.map(s => (
                <button key={s.id} type="button" onClick={() => toggleSubcat(s.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedSubcats.includes(s.id) ? 'evnta-gradient-bg border-0 text-white' : 'bg-white hover:border-evnta-400'}`}>
                  {s.name}
                </button>
              ))}
              {!subcategories.length && <p className="text-sm text-muted-foreground">Elige una categoría para ver sus servicios.</p>}
            </div>
            {selectedSubcats.length > 0 && <p className="mt-4 text-xs text-muted-foreground">{selectedSubcats.length} servicio(s) seleccionado(s)</p>}
          </CardContent>
        </Card>

        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle>Contacto y redes</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="phone">Teléfono</Label>
              <Input id="phone" inputMode="tel" {...register('phone')} />
              {errors.phone && <p className="text-xs text-destructive">{errors.phone.message}</p>}
              <Controller control={control} name="show_contact_publicly" render={({ field }) => (
                <label className="flex items-center gap-2 text-xs text-muted-foreground">
                  <input type="checkbox" checked={field.value} onChange={field.onChange} className="h-4 w-4 accent-evnta-600" />
                  Mostrar mi teléfono y correo públicamente en mi perfil
                </label>
              )} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="website">Sitio web (opcional)</Label>
              <Input id="website" placeholder="https://…" {...register('website')} />
              {errors.website && <p className="text-xs text-destructive">{errors.website.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="instagram">Instagram (opcional)</Label>
              <Input id="instagram" placeholder="@tunegocio" {...register('instagram')} />
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/proveedor/panel')}>Cancelar</Button>
          <Button type="submit" disabled={isSubmitting || uploading} className="evnta-gradient-bg border-0 text-white hover:opacity-90">
            {isSubmitting ? 'Guardando…' : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </div>
  )
}
