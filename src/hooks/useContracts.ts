import { useCallback, useEffect, useState } from 'react'
import { getMyContracts, getContract } from '@/services/contracts'
import type { ContractRow } from '@/types'

export function useContracts() {
  const [contracts, setContracts] = useState<ContractRow[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setIsLoading(true); setError(null)
    try { setContracts(await getMyContracts()) }
    catch (e) { setError((e as Error).message) }
    finally { setIsLoading(false) }
  }, [])

  useEffect(() => { refresh() }, [refresh])
  return { contracts, isLoading, error, refresh }
}

export function useContract(id: string | undefined) {
  const [contract, setContract] = useState<ContractRow | null>(null)
  const [isLoading, setIsLoading] = useState(!!id)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    if (!id) return
    setIsLoading(true); setError(null)
    try { setContract(await getContract(id)) }
    catch (e) { setError((e as Error).message) }
    finally { setIsLoading(false) }
  }, [id])

  useEffect(() => { refresh() }, [refresh])
  return { contract, isLoading, error, refresh }
}
