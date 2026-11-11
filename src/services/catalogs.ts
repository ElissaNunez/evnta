import { supabase } from '@/lib/supabase'
import type { Category, Subcategory, EventType, EventStyle } from '@/types'

export async function getCategories(): Promise<Category[]> {
  const { data, error } = await supabase
    .from('categories')
    .select('id, name, description, icon, display_order, is_active')
    .eq('is_active', true)
    .order('display_order')
  if (error) throw error
  return data as Category[]
}

export async function getSubcategories(categoryId?: string): Promise<Subcategory[]> {
  let query = supabase
    .from('subcategories')
    .select('id, category_id, name, display_order, is_active')
    .eq('is_active', true)
    .order('display_order')
  if (categoryId) query = query.eq('category_id', categoryId)
  const { data, error } = await query
  if (error) throw error
  return data as Subcategory[]
}

export async function getEventTypes(): Promise<EventType[]> {
  const { data, error } = await supabase
    .from('event_types')
    .select('id, name, description, is_active')
    .eq('is_active', true)
    .order('name')
  if (error) throw error
  return data as EventType[]
}

export async function getEventStyles(): Promise<EventStyle[]> {
  const { data, error } = await supabase
    .from('event_styles')
    .select('id, name, description, is_active')
    .eq('is_active', true)
    .order('name')
  if (error) throw error
  return data as EventStyle[]
}
