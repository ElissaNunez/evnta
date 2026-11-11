import { useCallback, useEffect, useState } from 'react'
import { getEvent } from '@/services/events'
import type { EventRow } from '@/types'

export function useEvent(id: string | undefined) {
  const [event, setEvent] = useState<EventRow | null>(null)
  const [isLoading, setIsLoading] = useState(!!id)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!id) return
    setIsLoading(true); setError(null)
    try { setEvent(await getEvent(id)) }
    catch (e) { setError((e as Error).message) }
    finally { setIsLoading(false) }
  }, [id])

  useEffect(() => { refresh() }, [refresh])
  return { event, isLoading, error, refresh }
}
