import { useCallback, useEffect, useState } from 'react'
import { getMyAvailability, blockDate, unblockDate } from '@/services/availability'
import type { AvailabilityRow } from '@/types'

export function useMyAvailability() {
  const [days, setDays] = useState<AvailabilityRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setIsLoading(true); setError(null)
    try { setDays(await getMyAvailability()) }
    catch (e) { setError((e as Error).message) }
    finally { setIsLoading(false) }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  const block = async (date: string, reason?: string) => { await blockDate(date, reason); await refresh() }
  const unblock = async (date: string) => { await unblockDate(date); await refresh() }

  return { days, isLoading, error, block, unblock, refresh }
}
