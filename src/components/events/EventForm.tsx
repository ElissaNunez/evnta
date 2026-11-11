import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { eventSchema, type EventFormInput } from '@/lib/validations'
import { useState } from 'react'
import { useCatalogs, useSubcategories } from '@/hooks/useCatalogs'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'

const STATES = ['Aguascalientes','Baja California','Baja California Sur','Campeche','Chiapas','Chihuahua','Ciudad de México','Coahuila','Colima','Durango','Estado de México','Guanajuato','Guerrero','Hidalgo','Jalisco','Michoacán','Morelos','Nayarit','Nuevo León','Oaxaca','Puebla','Querétaro','Quintana Roo','San Luis Potosí','Sinaloa','Sonora','Tabasco','Tamaulipas','Tlaxcala','Veracruz','Yucatán','Zacatecas']

export function EventForm({ defaultValues, onSubmit, isSubmitting }: {
  defaultValues?: Partial<EventFormInput>
  onSubmit: (values: EventFormInput, publish: boolean) => Promise<void>
  isSubmitting: boolean
}) {
  const { eventTypes, styles, categories, isLoading: catalogsLoading } = useCatalogs()
  const [selectedCategory, setSelectedCategory] = useState<string>('')
  const { subcategories, isLoading: subsLoading } = useSubcategories(selectedCategory || undefined)

  const { register, control, handleSubmit, watch, setValue, formState: { errors } } = useForm<EventFormInput>({
    resolver: zodResolver(eventSchema),
    defaultValues: {
      event_name: '', event_type_id: '', event_date: '', start_time: '', end_time: '',
      city: '', state: '', venue_name: '', guest_count: undefined, budget: undefined,
      style_id: '', special_requests: '', status: 'draft', requirement_ids: [],
      ...defaultValues,
    },
  })

  const requirementIds = watch('requirement_ids') ?? []

  const toggleRequirement = (id: string) => {
    const next = requirementIds.includes(id) ? requirementIds.filter(r => r !== id) : [...requirementIds, id]
    setValue('requirement_ids', next, { shouldDirty: true })
  }

  const submit = (publish: boolean) => handleSubmit(async values => {
    await onSubmit({ ...values, status: publish ? 'published' : 'draft' }, publish)
  })()

  return (
    <div className="space-y-6">
      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle>Información general</CardTitle>
          <CardDescription>Los datos básicos de tu evento</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="event_name">Nombre del evento</Label>
            <Input id="event_name" placeholder="Boda de María y Juan" {...register('event_name')} />
            {errors.event_name && <p className="text-xs text-destructive">{errors.event_name.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="event_type_id">Tipo de evento</Label>
            <select id="event_type_id" {...register('event_type_id')} className="h-10 w-full rounded-md border bg-white px-3 text-sm">
              <option value="">{catalogsLoading ? 'Cargando…' : 'Selecciona…'}</option>
              {eventTypes.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {errors.event_type_id && <p className="text-xs text-destructive">{errors.event_type_id.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="event_date">Fecha</Label>
            <Input id="event_date" type="date" {...register('event_date')} />
            {errors.event_date && <p className="text-xs text-destructive">{errors.event_date.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="start_time">Hora de inicio</Label>
            <Input id="start_time" type="time" {...register('start_time')} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="end_time">Hora de término</Label>
            <Input id="end_time" type="time" {...register('end_time')} />
          </div>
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
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="venue_name">Ubicación / salón / jardín (opcional)</Label>
            <Input id="venue_name" placeholder="Jardín San Ángel" {...register('venue_name')} />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle>Detalles y presupuesto</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label htmlFor="guest_count">Número de invitados</Label>
            <Input id="guest_count" type="number" min="1" inputMode="numeric" {...register('guest_count')} />
            {errors.guest_count && <p className="text-xs text-destructive">{errors.guest_count.message}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="budget">Presupuesto estimado (MXN)</Label>
            <Input id="budget" type="number" min="0" step="1000" inputMode="numeric" {...register('budget')} />
            {errors.budget && <p className="text-xs text-destructive">{errors.budget.message}</p>}
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="style_id">Estilo o temática</Label>
            <select id="style_id" {...register('style_id')} className="h-10 w-full rounded-md border bg-white px-3 text-sm">
              <option value="">Selecciona…</option>
              {styles.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label htmlFor="special_requests">Necesidades especiales (opcional)</Label>
            <textarea id="special_requests" rows={3} {...register('special_requests')}
              className="w-full rounded-md border bg-white px-3 py-2 text-sm"
              placeholder="Accesibilidad, menús especiales, montaje particular…" />
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle>Servicios que necesitas</CardTitle>
          <CardDescription>Selecciona las categorías y servicios específicos que buscas</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="mb-4 flex flex-wrap gap-2">
            <Badge variant="secondary" className="cursor-pointer"
              onClick={() => setSelectedCategory('')}>Todas</Badge>
            {categories.map(c => (
              <Badge key={c.id} variant={selectedCategory === c.id ? 'default' : 'outline'}
                className={selectedCategory === c.id ? 'evnta-gradient-bg cursor-pointer border-0' : 'cursor-pointer'}
                onClick={() => setSelectedCategory(c.id === selectedCategory ? '' : c.id)}>
                {c.name}
              </Badge>
            ))}
          </div>
          {subsLoading ? <p className="text-sm text-muted-foreground">Cargando servicios…</p> : (
            <div className="flex flex-wrap gap-2">
              {subcategories.map(s => (
                <button key={s.id} type="button" onClick={() => toggleRequirement(s.id)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                    requirementIds.includes(s.id)
                      ? 'evnta-gradient-bg border-0 text-white'
                      : 'bg-white hover:border-evnta-400'}`}>
                  {s.name}
                </button>
              ))}
              {!subcategories.length && <p className="text-sm text-muted-foreground">Elige una categoría para ver sus servicios.</p>}
            </div>
          )}
          {requirementIds.length > 0 && (
            <p className="mt-4 text-xs text-muted-foreground">{requirementIds.length} servicio(s) seleccionado(s)</p>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        <Button type="button" variant="outline" disabled={isSubmitting} onClick={() => submit(false)}>
          Guardar borrador
        </Button>
        <Button type="button" disabled={isSubmitting} onClick={() => submit(true)} className="evnta-gradient-bg border-0 text-white hover:opacity-90">
          {isSubmitting ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Guardando…</> : 'Guardar y publicar'}
        </Button>
      </div>
    </div>
  )
}
