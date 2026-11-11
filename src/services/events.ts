import { supabase } from '@/lib/supabase'
import type { EventRow, EventInput } from '@/types'

const eventSelect = `
  id, user_id, event_name, event_type_id, event_date, start_time, end_time,
  city, state, venue_name, guest_count, budget, style_id, status, special_requests,
  created_at, updated_at,
  event_type:event_types(id, name),
  style:event_styles(id, name),
  requirements:event_requirements(id, subcategory_id, notes,
    subcategory:subcategories(id, name, category_id))
`

export async function getMyEvents(): Promise<EventRow[]> {
  const { data, error } = await supabase
    .from('events')
    .select(eventSelect)
    .order('event_date', { ascending: false })
  if (error) throw error
  return data as EventRow[]
}

export async function getEvent(id: string): Promise<EventRow> {
  const { data, error } = await supabase.from('events').select(eventSelect).eq('id', id).single()
  if (error) throw error
  return data as EventRow
}

export async function createEvent(input: EventInput): Promise<EventRow> {
  const { requirement_ids, ...event } = input
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { data: eventData, error } = await supabase
    .from('events')
    .insert({ ...event, user_id: user.id })
    .select('id')
    .single()
  if (error) throw error
  if (requirement_ids?.length) {
    const { error: reqError } = await supabase
      .from('event_requirements')
      .insert(requirement_ids.map(subcategory_id => ({ event_id: eventData.id, subcategory_id })))
    if (reqError) throw reqError
  }
  return getEvent(eventData.id)
}

export async function updateEvent(id: string, input: Partial<EventInput>): Promise<EventRow> {
  const { requirement_ids, ...event } = input
  const { error } = await supabase.from('events').update(event).eq('id', id)
  if (error) throw error
  if (requirement_ids) {
    await supabase.from('event_requirements').delete().eq('event_id', id)
    if (requirement_ids.length) {
      const { error: reqError } = await supabase
        .from('event_requirements')
        .insert(requirement_ids.map(subcategory_id => ({ event_id: id, subcategory_id })))
      if (reqError) throw reqError
    }
  }
  return getEvent(id)
}

export async function deleteEvent(id: string): Promise<void> {
  const { error } = await supabase.from('events').delete().eq('id', id)
  if (error) throw error
}
