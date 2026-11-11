import { describe, it, expect } from 'vitest'
import { formatMXN, initials } from '@/lib/utils'

describe('formatMXN', () => {
  it('formatea pesos mexicanos', () => {
    expect(formatMXN(50000)).toContain('50,000')
    expect(formatMXN(0)).toContain('0')
  })
  it('maneja nulos', () => {
    expect(formatMXN(null)).toBe('—')
  })
})

describe('initials', () => {
  it('obtiene iniciales', () => {
    expect(initials('María González')).toBe('MG')
    expect(initials('EVNTA')).toBe('E')
  })
})
