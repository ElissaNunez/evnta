// ============================================================
// EVNTA Edge Function: send-email
// Envío de notificaciones por correo (Resend).
// Se dispara con un DATABASE WEBHOOK sobre INSERT en public.notifications
// (configuración en el dashboard de Supabase: Database → Webhooks →
//  crear webhook "notifications-email" sobre la tabla notifications,
//  evento INSERT, apuntando a esta función).
// Sin RESEND_API_KEY, registra y omite el envío (nunca finge entregas).
// ============================================================
import { getServiceClient } from '../_shared/supabase.ts'

Deno.serve(async (req) => {
  const resendKey = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('EMAIL_FROM') ?? 'EVNTA <notificaciones@evnta.mx>'

  try {
    const payload = await req.json()
    const record = payload?.record ?? payload
    const { user_id, type, title, body } = record ?? {}
    if (!user_id || !title) return new Response('ok')

    if (!resendKey) {
      console.log(`[send-email] Sin RESEND_API_KEY; correo omitido para ${user_id}: ${title}`)
      return new Response(JSON.stringify({ sent: false, reason: 'no-configured' }), { headers: { 'Content-Type': 'application/json' } })
    }

    const supabase = getServiceClient()
    const { data: profile } = await supabase
      .from('profiles').select('email, name').eq('id', user_id).single()
    if (!profile?.email) return new Response('ok')

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: profile.email,
        subject: `${title} · EVNTA`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;padding:24px">
          <h2 style="color:#be185d;margin:0 0 12px">${title}</h2>
          <p style="color:#444;line-height:1.6">${body ?? ''}</p>
          <hr style="border:none;border-top:1px solid #eee;margin:20px 0" />
          <p style="color:#999;font-size:12px">EVNTA · www.evnta.mx · No respondas a este correo.</p>
        </div>`,
      }),
    })
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`)
    return new Response(JSON.stringify({ sent: true, type }), { headers: { 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { 'Content-Type': 'application/json' } })
  }
})
