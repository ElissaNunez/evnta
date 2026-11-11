import { supabase } from '@/lib/supabase'
import type { ContractRow } from '@/types'

const contractSelect = `
  id, number, quote_id, quote_request_id, event_id, provider_id, client_id, title, terms,
  amount, advance_amount, status, client_signed_at, provider_signed_at, event_date, created_at, updated_at,
  event:events(id, event_name, event_date),
  provider:providers(business_name, logo_url),
  signatures:contract_signatures(id, contract_id, signer_id, signer_role, document_hash, evidence, created_at)
`

export async function getContract(id: string): Promise<ContractRow> {
  const { data, error } = await supabase.from('contracts').select(contractSelect).eq('id', id).single()
  if (error) throw error
  return data as ContractRow
}

export async function getMyContracts(): Promise<ContractRow[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { data: provider } = await supabase.from('providers').select('id').eq('user_id', user.id).maybeSingle()
  let query = supabase.from('contracts').select(contractSelect).order('created_at', { ascending: false })
  if (provider) {
    query = query.or(`client_id.eq.${user.id},provider_id.eq.${provider.id}`)
  } else {
    query = query.eq('client_id', user.id)
  }
  const { data, error } = await query
  if (error) throw error
  return data as ContractRow[]
}

export async function signContract(id: string): Promise<ContractRow> {
  const { data, error } = await supabase.rpc('sign_contract', { p_contract_id: id })
  if (error) throw error
  return data as ContractRow
}

export async function completeContract(id: string): Promise<ContractRow> {
  const { data, error } = await supabase.rpc('complete_contract', { p_contract_id: id })
  if (error) throw error
  return data as ContractRow
}

export async function cancelContract(id: string, reason?: string): Promise<ContractRow> {
  const { data, error } = await supabase.rpc('cancel_contract', { p_contract_id: id, p_reason: reason ?? null })
  if (error) throw error
  return data as ContractRow
}
