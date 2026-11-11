// Cliente service_role para Edge Functions (acceso total controlado por reglas de negocio).
import { createClient } from 'jsr:@supabase/supabase-js@2'

export function getServiceClient() {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!,
  )
}

// Cliente con el JWT del usuario que llamó (valida sesión real)
export function getUserClient(authHeader: string | null) {
  return createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_ANON_KEY')!,
    { global: { headers: { Authorization: authHeader ?? '' } } },
  )
}
