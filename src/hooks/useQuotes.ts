import { useCallback, useEffect, useState } from 'react'
import { getEventQuoteRequests, getMyQuoteRequestsAsProvider } from '@/services/quotes'
import type { QuoteRequestRow } from '@/types'

export function useEventQuoteRequests(eventId: string | undefined) {
  const [requests, setRequests] = useState<QuoteRequestRow[]>([])
  const [isLoading, setIsLoading] = useState(!!eventId)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!eventId) return
    setIsLoading(true); setError(null)
    try { setRequests(await getEventQuoteRequests(eventId)) }
    catch (e) { setError((e as Error).message) }
    finally { setIsLoading(false) }
  }, [eventId])

  useEffect(() => { refresh() }, [refresh])
  return { requests, isLoading, error, refresh }
}

export function useProviderQuoteRequests() {
  const [requests, setRequests] = useState<QuoteRequestRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setIsLoading(true); setError(null)
    try { setRequests(await getMyQuoteRequestsAsProvider()) }
    catch (e) { setError((e as Error).message) }
    finally { setIsLoading(false) }
  }, [])

  useEffect(() => { refresh() }, [refresh])
  return { requests, isLoading, error, refresh }
}
