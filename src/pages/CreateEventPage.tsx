import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useEvents } from '@/hooks/useEvents'
import { EventForm } from '@/components/events/EventForm'
import type { EventFormInput } from '@/lib/validations'
import { useState } from 'react'

export function CreateEventPage() {
  const { create } = useEvents()
  const navigate = useNavigate()
  const [isSubmitting, setIsSubmitting] = useState(false)

  const onSubmit = async (values: EventFormInput) => {
    setIsSubmitting(true)
    try {
      await create({
        ...values,
        start_time: values.start_time || null,
        end_time: values.end_time || null,
        venue_name: values.venue_name || null,
        guest_count: values.guest_count || null,
        budget: values.budget || null,
        style_id: values.style_id || null,
        special_requests: values.special_requests || null,
        requirement_ids: values.requirement_ids,
      })
      toast.success(values.status === 'published' ? 'Evento publicado' : 'Borrador guardado')
      navigate('/panel')
    } catch (e) {
      toast.error((e as Error).message)
    } finally { setIsSubmitting(false) }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Crear evento</h1>
      <p className="mb-8 text-muted-foreground">Puedes guardar como borrador y continuar después.</p>
      <EventForm onSubmit={onSubmit} isSubmitting={isSubmitting} />
    </div>
  )
}
