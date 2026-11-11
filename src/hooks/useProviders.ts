import { useCallback, useEffect, useState } from 'react'
import { searchProviders } from '@/services/providers'
import type { DirectoryFilters, DirectoryResult } from '@/types'

const initial: DirectoryResult = { providers: [], total: 0, page: 1, pageSize: 12 }

export function useProviderDirectory(filters: Omit<DirectoryFilters, 'page' | 'pageSize'> & { page: number }) {
  const [result, setResult] = useState<DirectoryResult>(initial)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async () => {
    setIsLoading(true)
    setError(null)
    try {
      setResult(await searchProviders({ ...filters, pageSize: 12 }))
    } catch (e) { setError((e as Error).message) }
    finally { setIsLoading(false) }
  }, [JSON.stringify(filters)]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => { load() }, [load])

  return { ...result, isLoading, error, reload: load }
}
