import { useCallback, useEffect, useState } from 'react'
import { getMyEvents, createEvent, updateEvent, deleteEvent } from '@/services/events'
import type { EventRow, EventInput } from '@/types'

export function useEvents() {
  const [events, setEvents] = useState<EventRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    try {
      setError(null)
      setEvents(await getMyEvents())
    } catch (e) { setError((e as Error).message) }
    finally { setIsLoading(false) }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const create = async (input: EventInput) => { const ev = await createEvent(input); await refresh(); return ev }
  const update = async (id: string, input: Partial<EventInput>) => { const ev = await updateEvent(id, input); await refresh(); return ev }
  const remove = async (id: string) => { await deleteEvent(id); await refresh() }

  return { events, isLoading, error, refresh, create, update, remove }
}
