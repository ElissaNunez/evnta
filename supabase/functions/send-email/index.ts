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

const LOGO_URL = 'https://vjniwcvjulljbqbdnhuj.supabase.co/storage/v1/object/public/public-assets/logo-evnta-new.png'
const APP_URL = 'https://evnta.mx'

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

Deno.serve(async (req) => {
  const resendKey = Deno.env.get('RESEND_API_KEY')
  const from = Deno.env.get('EMAIL_FROM') ?? 'EVNTA <notificaciones@evnta.mx>'

  try {
    const payload = await req.json()
    const record = payload?.record ?? payload
    const { user_id, type, title, body, link } = record ?? {}
    if (!user_id || !title) return new Response('ok')

    if (!resendKey) {
      console.log(`[send-email] Sin RESEND_API_KEY; correo omitido para ${user_id}: ${title}`)
      return new Response(JSON.stringify({ sent: false, reason: 'no-configured' }), { headers: { 'Content-Type': 'application/json' } })
    }

    const supabase = getServiceClient()
    const { data: profile } = await supabase
      .from('profiles').select('email, name').eq('id', user_id).single()
    if (!profile?.email) return new Response('ok')

    const safeTitle = escapeHtml(String(title))
    const safeBody = body ? escapeHtml(String(body)) : ''
    const greeting = profile.name ? `<p style="font-size:15px;color:#3f3f46;margin:0 0 8px;">Hola <strong>${escapeHtml(String(profile.name))}</strong>,</p>` : ''
    const actionUrl = typeof link === 'string' && link.startsWith('/') ? `${APP_URL}${link}` : APP_URL

    const html = `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:480px;margin:0 auto;padding:24px;color:#18181b;">
        <div style="text-align:center;margin-bottom:24px;">
          <img src="${LOGO_URL}" alt="EVNTA" width="64" style="display:block;margin:0 auto;width:64px;height:auto;border:0;" />
        </div>

        <h2 style="font-size:20px;margin:0 0 12px;color:#18181b;">${safeTitle}</h2>

        ${greeting}

        ${safeBody ? `<p style="font-size:15px;line-height:1.5;color:#3f3f46;margin:0 0 24px;">${safeBody}</p>` : ''}

        <div style="text-align:center;margin:28px 0;">
          <a href="${actionUrl}" style="background-color:#18181b;color:#ffffff;text-decoration:none;padding:12px 24px;border-radius:8px;font-weight:600;font-size:15px;display:inline-block;">
            Ver en EVNTA
          </a>
        </div>

        <hr style="border:none;border-top:1px solid #e4e4e7;margin:24px 0 16px;" />

        <p style="font-size:12px;color:#71717a;text-align:center;margin:0;">
          EVNTA · <a href="${APP_URL}" style="color:#71717a;text-decoration:none;">www.evnta.mx</a> · No respondas a este correo.
        </p>
      </div>
    `

    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${resendKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from,
        to: profile.email,
        subject: `${title} · EVNTA`,
        html,
      }),
    })
    if (!res.ok) throw new Error(`Resend ${res.status}: ${await res.text()}`)
    return new Response(JSON.stringify({ sent: true, type }), { headers: { 'Content-Type': 'application/json' } })
  } catch (e) {
    return new Response(JSON.stringify({ error: (e as Error).message }), { status: 500, headers: { 'Content-Type': 'application/json' } })
  }
})