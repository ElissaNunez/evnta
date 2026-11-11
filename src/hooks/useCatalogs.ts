import { useEffect, useState } from 'react'
import { getCategories, getSubcategories, getEventTypes, getEventStyles } from '@/services/catalogs'
import type { Category, Subcategory, EventType, EventStyle } from '@/types'

export function useCatalogs() {
  const [categories, setCategories] = useState<Category[]>([])
  const [eventTypes, setEventTypes] = useState<EventType[]>([])
  const [styles, setStyles] = useState<EventStyle[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    Promise.all([getCategories(), getEventTypes(), getEventStyles()])
      .then(([c, t, s]) => { setCategories(c); setEventTypes(t); setStyles(s) })
      .catch(e => setError(e.message))
      .finally(() => setIsLoading(false))
  }, [])

  return { categories, eventTypes, styles, isLoading, error }
}

export function useSubcategories(categoryId?: string) {
  const [subcategories, setSubcategories] = useState<Subcategory[]>([])
  const [isLoading, setIsLoading] = useState(!!categoryId)

  useEffect(() => {
    if (!categoryId) { setSubcategories([]); return }
    setIsLoading(true)
    getSubcategories(categoryId)
      .then(setSubcategories)
      .catch(() => setSubcategories([]))
      .finally(() => setIsLoading(false))
  }, [categoryId])

  return { subcategories, isLoading }
}
