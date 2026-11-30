import { supabase } from '@/lib/supabase'
import type { QuoteRequestRow, QuoteRow } from '@/types'

const qreqSelect = `
  id, event_id, provider_id, client_id, message, status, created_at, updated_at,
  event:events(id, event_name, event_date, city, state),
  provider:providers(id, business_name, logo_url, city, state)
`

const quoteSelect = `
  id, quote_request_id, event_id, provider_id, client_id, title, notes, amount,
  advance_percent, valid_until, status, created_at, updated_at,
  items:quote_items(id, quote_id, description, quantity, unit_price, display_order),
  provider:providers(business_name, logo_url, is_verified)
`

const quoteNestedSelect = quoteSelect.replace(/,\s*provider:providers\([^)]*\)/, '')

export async function requestQuote(input: { event_id: string; provider_id: string; message?: string }): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { error } = await supabase
    .from('quote_requests')
    .insert({ ...input, client_id: user.id, message: input.message || null })
  if (error) throw error
}

export async function getEventQuoteRequests(eventId: string): Promise<QuoteRequestRow[]> {
  const { data, error } = await supabase
    .from('quote_requests')
    .select(`${qreqSelect}, quotes(${quoteNestedSelect})`)
    .eq('event_id', eventId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as unknown as QuoteRequestRow[]
}

export async function getMyQuoteRequestsAsProvider(): Promise<QuoteRequestRow[]> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')
  const { data: provider } = await supabase.from('providers').select('id').eq('user_id', user.id).single()
  if (!provider) return []
  const { data, error } = await supabase
    .from('quote_requests')
    .select(`${qreqSelect}, quotes(${quoteNestedSelect})`)
    .eq('provider_id', provider.id)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data as unknown as QuoteRequestRow[]
}

export async function createQuote(input: {
  quote_request_id: string
  title: string
  notes?: string
  advance_percent: number
  valid_until?: string
  items: { description: string; quantity: number; unit_price: number }[]
}): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Sesión no disponible')

    const { data: qreq } = await supabase
  .from('quote_requests')
  .select('id, event_id, provider_id, client_id, status')
  .eq('id', input.quote_request_id)
  .single()

  if (!qreq) throw new Error('Solicitud no encontrada')
  if (qreq.status !== 'pending' && qreq.status !== 'quoted') throw new Error('La solicitud ya fue respondida')

  const amount = input.items.reduce((acc, i) => acc + i.quantity * i.unit_price, 0)

  const { data: quote, error } = await supabase
    .from('quotes')
    .insert({
      quote_request_id: input.quote_request_id,
      event_id: qreq.event_id,
      provider_id: qreq.provider_id,
      client_id: qreq.client_id,
      title: input.title,
      notes: input.notes || null,
      amount,
      advance_percent: input.advance_percent,
      valid_until: input.valid_until || null,
    })
    .select('id')
    .single()
  if (error) throw error

  const { error: itemsError } = await supabase
    .from('quote_items')
    .insert(input.items.map((i, idx) => ({ quote_id: quote.id, description: i.description, quantity: i.quantity, unit_price: i.unit_price, display_order: idx })))
  if (itemsError) throw itemsError

  return quote.id as string
}

export async function acceptQuote(quoteId: string): Promise<string> {
  const { data, error } = await supabase.rpc('accept_quote', { p_quote_id: quoteId })
  if (error) throw error
  return data as string
}

export async function getQuote(quoteId: string): Promise<QuoteRow> {
  const { data, error } = await supabase.from('quotes').select(quoteSelect).eq('id', quoteId).single()
  if (error) throw error
  return data as QuoteRow
}