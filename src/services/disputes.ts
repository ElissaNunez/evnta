import { supabase } from '@/lib/supabase'
import type { DisputeRow, DisputeMessageRow, DisputeEvidenceRow } from '@/types'

const disputeSelect = `
  id, contract_id, opened_by, reason, status, resolution, resolved_by, created_at, updated_at,
  contract:contracts(id, number, title, client_id, provider:providers(business_name))
`

export async function getContractDispute(contractId: string): Promise<DisputeRow | null> {
  const { data, error } = await supabase
    .from('disputes')
    .select(disputeSelect)
    .eq('contract_id', contractId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle()
  if (error) throw error
  return data as DisputeRow | null
}

export async function getDispute(id: string): Promise<DisputeRow> {
  const { data, error } = await supabase.from('disputes').select(disputeSelect).eq('id', id).single()
  if (error) throw error
  return data as DisputeRow
}

export async function getDisputeMessages(disputeId: string): Promise<DisputeMessageRow[]> {
  const { data, error } = await supabase
    .from('dispute_messages')
    .select('id, dispute_id, sender_id, body, created_at, sender:public_profiles!dispute_messages_sender_id_fkey(name, avatar_url)')
    .eq('dispute_id', disputeId)
    .order('created_at')
  if (error) throw error
  return data as DisputeMessageRow[]
}

export async function sendDisputeMessage(disputeId: string, body: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { error } = await supabase.from('dispute_messages').insert({ dispute_id: disputeId, sender_id: user.id, body })
  if (error) throw error
}

export async function getDisputeEvidence(disputeId: string): Promise<DisputeEvidenceRow[]> {
  const { data, error } = await supabase
    .from('dispute_evidence')
    .select('id, dispute_id, uploader_id, file_path, note, created_at')
    .eq('dispute_id', disputeId)
    .order('created_at')
  if (error) throw error
  return data as DisputeEvidenceRow[]
}

export async function uploadDisputeEvidence(disputeId: string, file: File, note?: string): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const path = `${user.id}/${disputeId}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '_')}`
  const { error: upError } = await supabase.storage.from('evidence').upload(path, file)
  if (upError) throw upError
  const { error } = await supabase.from('dispute_evidence').insert({ dispute_id: disputeId, uploader_id: user.id, file_path: path, note: note || null })
  if (error) throw error
}

export async function openDispute(contractId: string, reason: string): Promise<string> {
  const { data, error } = await supabase.rpc('open_dispute', { p_contract_id: contractId, p_reason: reason })
  if (error) throw error
  return (data as { id: string }).id
}

export async function resolveDispute(disputeId: string, status: 'under_review' | 'resolved' | 'rejected', resolution?: string): Promise<void> {
  const { error } = await supabase.rpc('resolve_dispute', { p_dispute_id: disputeId, p_status: status, p_resolution: resolution ?? null })
  if (error) throw error
}

export async function getAllDisputes(): Promise<DisputeRow[]> {
  const { data, error } = await supabase
    .from('disputes')
    .select(disputeSelect)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as DisputeRow[]
}
