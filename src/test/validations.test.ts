import { describe, it, expect } from 'vitest'
import {
  loginSchema, registerClientSchema, registerProviderSchema,
  clientProfileSchema, providerProfileSchema, eventSchema, passwordSchema,
} from '@/lib/validations'

describe('passwordSchema', () => {
  it('acepta contraseñas válidas', () => {
    expect(passwordSchema.safeParse('Hola1234').success).toBe(true)
  })
  it('rechaza cortas, sin letra o sin número', () => {
    expect(passwordSchema.safeParse('corta1').success).toBe(false)
    expect(passwordSchema.safeParse('12345678').success).toBe(false)
    expect(passwordSchema.safeParse('sinnumeros').success).toBe(false)
  })
})

describe('registerClientSchema', () => {
  const valid = { name: 'María González', email: 'maria@correo.com', password: 'Hola1234' }
  it('acepta registro cliente válido', () => {
    expect(registerClientSchema.safeParse(valid).success).toBe(true)
  })
  it('rechaza correo inválido', () => {
    expect(registerClientSchema.safeParse({ ...valid, email: 'no-es-correo' }).success).toBe(false)
  })
})

describe('registerProviderSchema', () => {
  it('exige nombre comercial', () => {
    const r = registerProviderSchema.safeParse({ name: 'Carlos', email: 'c@c.com', password: 'Hola1234', business_name: '' })
    expect(r.success).toBe(false)
  })
})

describe('clientProfileSchema', () => {
  it('exige ciudad y estado', () => {
    expect(clientProfileSchema.safeParse({ name: 'M', phone: '', city: '', state: '' }).success).toBe(false)
    expect(clientProfileSchema.safeParse({ name: 'María', phone: '5512345678', city: 'CDMX', state: 'Ciudad de México' }).success).toBe(true)
  })
})

describe('providerProfileSchema', () => {
  it('valida URL opcional', () => {
    expect(providerProfileSchema.safeParse({
      business_name: 'DJ Carlos', description: '', category: '', city: 'Guadalajara', state: 'Jalisco',
      address: '', phone: '3312345678', website: 'no-url', instagram: '', show_contact_publicly: false,
    }).success).toBe(false)
    expect(providerProfileSchema.safeParse({
      business_name: 'DJ Carlos', description: '', category: '', city: 'Guadalajara', state: 'Jalisco',
      address: '', phone: '3312345678', website: 'https://djcarlos.mx', instagram: '@djcarlos', show_contact_publicly: true,
    }).success).toBe(true)
  })
})

describe('eventSchema', () => {
  const valid = {
    event_name: 'Boda de María y Juan', event_type_id: 'boda', event_date: '2026-06-12',
    start_time: '14:00', end_time: '', city: 'CDMX', state: 'Ciudad de México', venue_name: '',
    guest_count: 150, budget: 50000, style_id: 'elegante', special_requests: '', status: 'draft', requirement_ids: [],
  }
  it('acepta evento válido', () => expect(eventSchema.safeParse(valid).success).toBe(true))
  it('rechaza invitados negativos', () => expect(eventSchema.safeParse({ ...valid, guest_count: -5 }).success).toBe(false))
  it('rechaza presupuesto negativo', () => expect(eventSchema.safeParse({ ...valid, budget: -1 }).success).toBe(false))
  it('rechaza fecha vacía', () => expect(eventSchema.safeParse({ ...valid, event_date: '' }).success).toBe(false))
})
