import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useFieldArray, useForm } from 'react-hook-form'
import { z } from 'zod'
import { zodResolver } from '@hookform/resolvers/zod'
import { toast } from 'sonner'
import { Plus, Trash2 } from 'lucide-react'
import { createQuote } from '@/services/quotes'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { formatMXN } from '@/lib/utils'

const itemSchema = z.object({
  description: z.string().min(2, 'Describe el concepto'),
  quantity: z.coerce.number().positive('Mayor a 0'),
  unit_price: z.coerce.number().min(0, 'No negativo'),
})

const quoteFormSchema = z.object({
  title: z.string().min(3, 'Título de la propuesta'),
  notes: z.string().max(2000).optional().or(z.literal('')),
  advance_percent: z.coerce.number().min(0).max(100),
  valid_until: z.string().optional().or(z.literal('')),
  items: z.array(itemSchema).min(1, 'Agrega al menos un concepto'),
})
type QuoteFormValues = z.infer<typeof quoteFormSchema>

export function QuoteCreatePage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { register, control, handleSubmit, watch, formState: { errors } } = useForm<QuoteFormValues>({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: {
      title: '', notes: '', advance_percent: 30, valid_until: '',
      items: [{ description: '', quantity: 1, unit_price: 0 }],
    },
  })

  const { fields, append, remove } = useFieldArray({ control, name: 'items' })
  const items = watch('items')
  const advancePercent = watch('advance_percent')
  const total = items.reduce((acc, i) => acc + (Number(i?.quantity) || 0) * (Number(i?.unit_price) || 0), 0)

  const onSubmit = async (values: QuoteFormValues) => {
    if (!id) return
    setIsSubmitting(true)
    try {
      await createQuote({
        quote_request_id: id,
        title: values.title,
        notes: values.notes || undefined,
        advance_percent: values.advance_percent,
        valid_until: values.valid_until || undefined,
        items: values.items.map(i => ({ description: i.description, quantity: i.quantity, unit_price: i.unit_price })),
      })
      toast.success('Cotización enviada. El cliente la verá en su panel.')
      navigate('/proveedor/solicitudes')
    } catch (e) { toast.error((e as Error).message) }
    finally { setIsSubmitting(false) }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-bold">Enviar cotización</h1>
      <p className="mb-8 text-muted-foreground">Desglose en conceptos, anticipo y vigencia. El total se calcula solo.</p>

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6" noValidate>
        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle>Propuesta</CardTitle>
            <CardDescription>Presenta tu propuesta al cliente</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="title">Título de la propuesta</Label>
              <Input id="title" placeholder="Paquete boda completo · 150 invitados" {...register('title')} />
              {errors.title && <p className="text-xs text-destructive">{errors.title.message}</p>}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notas (opcional)</Label>
              <textarea id="notes" rows={3} {...register('notes')} className="w-full rounded-md border bg-white px-3 py-2 text-sm"
                placeholder="Incluye tiempos de entrega, condiciones, exclusiones…" />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="advance_percent">Anticipo (%)</Label>
                <Input id="advance_percent" type="number" min="0" max="100" {...register('advance_percent')} />
                {errors.advance_percent && <p className="text-xs text-destructive">{errors.advance_percent.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="valid_until">Vigencia de la cotización</Label>
                <Input id="valid_until" type="date" {...register('valid_until')} />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-white/90">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Conceptos</CardTitle>
              <Button type="button" variant="outline" size="sm" onClick={() => append({ description: '', quantity: 1, unit_price: 0 })}>
                <Plus className="mr-1.5 h-3.5 w-3.5" /> Agregar
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {fields.map((field, idx) => (
              <div key={field.id} className="grid grid-cols-[1fr_5rem_7rem_2.5rem] items-end gap-2">
                <div>
                  {idx === 0 && <Label>Concepto</Label>}
                  <Input placeholder="Servicio o producto" {...register(`items.${idx}.description`)} />
                </div>
                <div>
                  {idx === 0 && <Label>Cant.</Label>}
                  <Input type="number" min="0" step="0.5" {...register(`items.${idx}.quantity`)} />
                </div>
                <div>
                  {idx === 0 && <Label>P. unitario</Label>}
                  <Input type="number" min="0" {...register(`items.${idx}.unit_price`)} />
                </div>
                <Button type="button" variant="ghost" size="icon" onClick={() => remove(idx)} disabled={fields.length === 1}
                  aria-label="Quitar concepto"><Trash2 className="h-4 w-4 text-destructive" /></Button>
              </div>
            ))}
            {errors.items?.root && <p className="text-xs text-destructive">{errors.items.root.message}</p>}
            <div className="flex justify-end gap-6 border-t pt-3 text-sm">
              <span className="text-muted-foreground">Anticipo sugerido ({advancePercent}%): <strong>{formatMXN(total * advancePercent / 100)}</strong></span>
              <span>Total: <strong className="text-lg">{formatMXN(total)}</strong></span>
            </div>
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3">
          <Button type="button" variant="outline" onClick={() => navigate('/proveedor/solicitudes')}>Cancelar</Button>
          <Button type="submit" disabled={isSubmitting} className="evnta-gradient-bg border-0 text-white hover:opacity-90">
            {isSubmitting ? 'Enviando…' : 'Enviar cotización'}
          </Button>
        </div>
      </form>
    </div>
  )
}
