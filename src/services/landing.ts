import { supabase } from '@/lib/supabase'

export interface HeroSlide {
  provider_id: string
  image: string
  title: string       // categoría principal o nombre del negocio
  subtitle: string    // nombre + ciudad
  cta: string
  link: string
}

export interface PlatformStats {
  totalProviders: number
  totalEvents: number
  averageRating: number
  statesCovered: number
}

// Carrusel del hero: portadas REALES de proveedores destacados con cover_image_url.
// Si no hay portadas en la BD, el hero se muestra sin carrusel (jamás se finge contenido).
export async function getHeroSlides(): Promise<HeroSlide[]> {
  const { data, error } = await supabase
    .from('providers_public')
    .select('id, business_name, category, city, state, cover_image_url, rating')
    .not('cover_image_url', 'is', null)
    .order('rating', { ascending: false })
    .limit(6)
  if (error) throw error
  return ((data ?? []) as { id: string; business_name: string; category: string | null; city: string | null; state: string | null; cover_image_url: string }[]).map(p => ({
    provider_id: p.id,
    image: p.cover_image_url,
    title: p.category ?? p.business_name,
    subtitle: [p.business_name, [p.city, p.state].filter(Boolean).join(', ')].filter(Boolean).join(' · '),
    cta: 'Ver proveedor',
    link: `/proveedor/${p.id}`,
  }))
}

// Estadísticas de confianza calculadas desde las tablas reales.
export async function getPlatformStats(): Promise<PlatformStats> {
  const [{ count: providers }, { count: events }, { data: ratings }, { data: states }] = await Promise.all([
    supabase.from('providers_public').select('id', { count: 'exact', head: true }),
    supabase.from('events').select('id', { count: 'exact', head: true }).in('status', ['published', 'in_progress', 'completed']),
    supabase.from('providers_public').select('rating'),
    supabase.from('providers_public').select('state'),
  ])
  const rs = (ratings ?? []) as { rating: number }[]
  const avg = rs.length ? rs.reduce((a, r) => a + Number(r.rating), 0) / rs.length : 0
  const distinctStates = new Set(((states ?? []) as { state: string | null }[]).map(s => s.state).filter(Boolean))
  return {
    totalProviders: providers ?? 0,
    totalEvents: events ?? 0,
    averageRating: Math.round(avg * 10) / 10,
    statesCovered: distinctStates.size,
  }
}
