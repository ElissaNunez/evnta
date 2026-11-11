import { z } from 'zod'

export const passwordSchema = z.string().min(8, 'Mínimo 8 caracteres').max(72, 'Máximo 72 caracteres')
  .regex(/[A-Za-z]/, 'Debe incluir al menos una letra')
  .regex(/[0-9]/, 'Debe incluir al menos un número')

export const loginSchema = z.object({
  email: z.string().email('Correo electrónico inválido'),
  password: z.string().min(1, 'Ingresa tu contraseña'),
})
export type LoginInput = z.infer<typeof loginSchema>

export const registerClientSchema = z.object({
  name: z.string().min(2, 'Ingresa tu nombre').max(120),
  email: z.string().email('Correo electrónico inválido'),
  password: passwordSchema,
})
export type RegisterClientInput = z.infer<typeof registerClientSchema>

export const registerProviderSchema = registerClientSchema.extend({
  business_name: z.string().min(2, 'Ingresa el nombre comercial').max(160),
})
export type RegisterProviderInput = z.infer<typeof registerProviderSchema>

export const clientProfileSchema = z.object({
  name: z.string().min(2).max(120),
  phone: z.string().min(10, 'Teléfono a 10 dígitos').max(20).optional().or(z.literal('')),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
})
export type ClientProfileInput = z.infer<typeof clientProfileSchema>

export const providerProfileSchema = z.object({
  business_name: z.string().min(2).max(160),
  description: z.string().max(2000).optional().or(z.literal('')),
  category: z.string().optional().or(z.literal('')),
  city: z.string().min(2).max(80),
  state: z.string().min(2).max(80),
  address: z.string().max(200).optional().or(z.literal('')),
  phone: z.string().min(10).max(20).optional().or(z.literal('')),
  website: z.string().url('URL inválida').optional().or(z.literal('')),
  instagram: z.string().max(60).optional().or(z.literal('')),
  show_contact_publicly: z.boolean(),
})
export type ProviderProfileInput = z.infer<typeof providerProfileSchema>

export const eventSchema = z.object({
  event_name: z.string().min(3, 'Ingresa el nombre del evento').max(140),
  event_type_id: z.string().min(1, 'Selecciona el tipo de evento'),
  event_date: z.string().min(1, 'Selecciona la fecha'),
  start_time: z.string().optional().or(z.literal('')),
  end_time: z.string().optional().or(z.literal('')),
  city: z.string().min(2, 'Ingresa la ciudad').max(80),
  state: z.string().min(2, 'Ingresa el estado').max(80),
  venue_name: z.string().max(160).optional().or(z.literal('')),
  guest_count: z.coerce.number().int().positive('Debe ser mayor a 0').optional(),
  budget: z.coerce.number().min(0, 'El presupuesto no puede ser negativo').optional(),
  style_id: z.string().optional().or(z.literal('')),
  special_requests: z.string().max(3000).optional().or(z.literal('')),
  status: z.enum(['draft', 'published']).default('draft'),
  requirement_ids: z.array(z.string()).default([]),
})
export type EventFormInput = z.infer<typeof eventSchema>
