import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { getEvent } from '@/services/events'
import { useEvents } from '@/hooks/useEvents'
import { EventForm } from '@/components/events/EventForm'
import { LoadingScreen } from '@/components/shared/LoadingScreen'
import type { EventFormInput } from '@/lib/validations'

export function EditEventPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { update } = useEvents()
  const [initial, setInitial] = useState<Partial<EventFormInput> | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!id) return
    getEvent(id).then(ev => setInitial({
      event_name: ev.event_name, event_type_id: ev.event_type_id ?? '', event_date: ev.event_date,
      start_time: ev.start_time ?? '', end_time: ev.end_time ?? '', city: ev.city, state: ev.state,
      venue_name: ev.venue_name ?? '', guest_count: ev.guest_count ?? undefined,
      budget: ev.budget ?? undefined, style_id: ev.style_id ?? '', special_requests: ev.special_requests ?? '',
      status: ev.status === 'draft' ? 'draft' : 'published',
      requirement_ids: (ev.requirements ?? []).map(r => r.subcategory_id),
    })).catch(e => toast.error(e.message))
  }, [id])

  const onSubmit = async (values: EventFormInput) => {
    if (!id) return
    setIsSubmitting(true)
    try {
      await update(id, {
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
      toast.success('Evento actualizado')
      navigate('/panel')
    } catch (e) { toast.error((e as Error).message) }
    finally { setIsSubmitting(false) }
  }

  if (!initial) return <LoadingScreen />

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="mb-2 text-3xl font-bold">Editar evento</h1>
      <p className="mb-8 text-muted-foreground">Actualiza la información y vuelve a guardar.</p>
      <EventForm defaultValues={initial} onSubmit={onSubmit} isSubmitting={isSubmitting} />
    </div>
  )
}
