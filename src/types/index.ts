// Tipos de EVNTA - espejo del esquema Supabase (migraciones 001-006)
// Roles normalizados: español único ('cliente' | 'proveedor' | 'admin')

export type Role = 'cliente' | 'proveedor' | 'admin'

export interface Profile {
  id: string
  email: string
  name: string
  phone: string | null
  city: string | null
  state: string | null
  avatar_url: string | null
  role: Role
  created_at: string
  updated_at: string
}

export interface PublicProfile {
  id: string
  name: string
  avatar_url: string | null
  city: string | null
  state: string | null
}

export interface Category {
  id: string
  name: string
  description: string | null
  icon: string | null
  display_order: number
  is_active: boolean
}

export interface Subcategory {
  id: string
  category_id: string
  name: string
  display_order: number
  is_active: boolean
}

export interface EventType {
  id: string
  name: string
  description: string | null
  is_active: boolean
}

export interface EventStyle {
  id: string
  name: string
  description: string | null
  is_active: boolean
}

export interface ProviderPublic {
  id: string
  user_id: string
  business_name: string
  description: string | null
  category: string | null
  city: string | null
  state: string | null
  website: string | null
  instagram: string | null
  logo_url: string | null
  cover_image_url: string | null
  rating: number
  reviews_count: number
  is_verified: boolean
  plan: 'free' | 'professional' | 'enterprise'
  created_at: string
  subcategories?: { id: string; name: string; category_id: string }[]
}

export interface ProviderRow extends Omit<ProviderPublic, 'subcategories'> {
  address: string | null
  phone: string | null
  email: string | null
  show_contact_publicly: boolean
  commission_rate: number
  trial_active: boolean
  trial_ends_at: string | null
  is_active: boolean
  updated_at: string
}

export type EventStatus = 'draft' | 'published' | 'in_progress' | 'completed' | 'cancelled'

export interface EventRow {
  id: string
  user_id: string
  event_name: string
  event_type_id: string | null
  event_date: string
  start_time: string | null
  end_time: string | null
  city: string
  state: string
  venue_name: string | null
  guest_count: number | null
  budget: number | null
  style_id: string | null
  status: EventStatus
  special_requests: string | null
  created_at: string
  updated_at: string
  event_type?: { id: string; name: string } | null
  style?: { id: string; name: string } | null
  requirements?: { id: string; subcategory_id: string; notes: string | null; subcategory: { id: string; name: string; category_id: string } | null }[]
}

export interface EventInput {
  event_name: string
  event_type_id: string
  event_date: string
  start_time?: string
  end_time?: string
  city: string
  state: string
  venue_name?: string
  guest_count?: number
  budget?: number
  style_id?: string
  special_requests?: string
  status?: EventStatus
  requirement_ids?: string[]
}

export interface DirectoryFilters {
  category?: string
  subcategory?: string
  city?: string
  state?: string
  minRating?: number
  verifiedOnly?: boolean
  search?: string
  page: number
  pageSize: number
}

export interface DirectoryResult {
  providers: ProviderPublic[]
  total: number
  page: number
  pageSize: number
}


// ============================================================
// FASE 3 - Operación comercial
// ============================================================

export type QuoteRequestStatus = 'pending' | 'quoted' | 'accepted' | 'declined' | 'cancelled'
export type QuoteStatus = 'pending' | 'accepted' | 'rejected' | 'expired'
export type ContractStatus = 'draft' | 'sent' | 'partially_signed' | 'active' | 'completed' | 'cancelled'
export type AvailabilityStatus = 'available' | 'blocked'

export interface QuoteRequestRow {
  id: string
  event_id: string
  provider_id: string
  client_id: string
  message: string | null
  status: QuoteRequestStatus
  created_at: string
  updated_at: string
  event?: { id: string; event_name: string; event_date: string; city: string; state: string } | null
  provider?: { id: string; business_name: string; logo_url: string | null; city: string | null; state: string | null } | null
  quotes?: QuoteRow[]
}

export interface QuoteRow {
  id: string
  quote_request_id: string
  event_id: string
  provider_id: string
  client_id: string
  title: string
  notes: string | null
  amount: number
  advance_percent: number
  valid_until: string | null
  status: QuoteStatus
  created_at: string
  updated_at: string
  items?: QuoteItemRow[]
  provider?: { business_name: string; logo_url: string | null; is_verified: boolean } | null
}

export interface QuoteItemRow {
  id: string
  quote_id: string
  description: string
  quantity: number
  unit_price: number
  display_order: number
}

export interface ContractRow {
  id: string
  number: string | null
  quote_id: string | null
  quote_request_id: string | null
  event_id: string
  provider_id: string
  client_id: string
  title: string
  terms: string | null
  amount: number
  advance_amount: number
  status: ContractStatus
  client_signed_at: string | null
  provider_signed_at: string | null
  event_date: string | null
  created_at: string
  updated_at: string
  event?: { id: string; event_name: string; event_date: string } | null
  provider?: { business_name: string; logo_url: string | null } | null
  signatures?: ContractSignatureRow[]
}

export interface ContractSignatureRow {
  id: string
  contract_id: string
  signer_id: string
  signer_role: 'cliente' | 'proveedor'
  document_hash: string
  evidence: { ip?: string; user_agent?: string; signed_at?: string }
  created_at: string
}

export interface AvailabilityRow {
  provider_id: string
  date: string
  status: AvailabilityStatus
  reason: string | null
}

export interface ConversationRow {
  id: string
  quote_request_id: string | null
  client_id: string
  provider_user_id: string
  last_message_at: string
  created_at: string
  other_user?: { name: string; avatar_url: string | null } | null
  quote_request?: { event: { event_name: string } | null } | null
  unread_count?: number
}

export interface MessageRow {
  id: string
  conversation_id: string
  sender_id: string
  body: string
  read_at: string | null
  created_at: string
}

export interface NotificationRow {
  id: string
  user_id: string
  type: string
  title: string
  body: string | null
  link: string | null
  read_at: string | null
  created_at: string
}


// ============================================================
// FASE 4 - Monetización
// ============================================================

export type PaymentStatus = 'pending' | 'succeeded' | 'failed' | 'refunded'
export type PaymentKind = 'advance' | 'balance' | 'subscription'

export interface PaymentRow {
  id: string
  contract_id: string | null
  payer_id: string
  payee_provider_id: string | null
  kind: PaymentKind
  amount: number
  currency: string
  status: PaymentStatus
  fee_amount: number
  net_amount: number
  stripe_payment_intent_id: string | null
  paid_at: string | null
  created_at: string
  contract?: { id: string; number: string | null; title: string } | null
}

export interface SubscriptionPlanRow {
  id: string
  code: 'free' | 'professional' | 'enterprise'
  name: string
  description: string | null
  price_monthly: number
  commission_percent: number
  max_categories: number | null
  featured_in_search: boolean
  priority_support: boolean
  trial_days: number
  is_active: boolean
  display_order: number
}

export interface SubscriptionRow {
  id: string
  provider_id: string
  plan_code: string
  status: 'trialing' | 'active' | 'past_due' | 'cancelled'
  current_period_end: string | null
  created_at: string
}

export interface FinancialSummary {
  totalSucceeded: number
  totalVolume: number
  totalFees: number
  pendingCount: number
  succeededCount: number
  refundedCount: number
}


// ============================================================
// FASE 5 - Reputación y disputas
// ============================================================

export interface ReviewRow {
  id: string
  contract_id: string
  reviewer_id: string
  reviewee_provider_id: string
  rating: number
  comment: string | null
  status: 'published' | 'hidden'
  created_at: string
  reviewer?: { name: string; avatar_url: string | null } | null
  response?: { id: string; body: string; created_at: string } | null
}

export type DisputeStatus = 'open' | 'under_review' | 'resolved' | 'rejected'

export interface DisputeRow {
  id: string
  contract_id: string
  opened_by: string
  reason: string
  status: DisputeStatus
  resolution: string | null
  resolved_by: string | null
  created_at: string
  updated_at: string
  contract?: { id: string; number: string | null; title: string; client_id: string; provider: { business_name: string } | null } | null
  messages?: DisputeMessageRow[]
  evidence?: DisputeEvidenceRow[]
}

export interface DisputeMessageRow {
  id: string
  dispute_id: string
  sender_id: string
  body: string
  created_at: string
  sender?: { name: string; avatar_url: string | null } | null
}

export interface DisputeEvidenceRow {
  id: string
  dispute_id: string
  uploader_id: string
  file_path: string
  note: string | null
  created_at: string
}

export interface AdminProviderRow {
  id: string
  user_id: string
  business_name: string
  city: string | null
  state: string | null
  is_verified: boolean
  is_active: boolean
  plan: string
  stripe_account_id: string | null
  rating: number
  reviews_count: number
  created_at: string
}
