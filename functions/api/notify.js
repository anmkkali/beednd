import { jsonResponse, sendResendEmail } from './_resend.js';
import { welcomeTemplate } from './_templates.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
    const brand = String(body.brand || 'any').trim().slice(0, 120);
    const page = String(body.page || '').trim().slice(0, 400);

    if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
      return jsonResponse({ error: 'Valid name and email are required.' }, 400);
    }

    const now = new Date().toISOString();
    if (env.DB) {
      await env.DB.prepare(
        `INSERT INTO subscribers (name, email, brand, page, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5)
         ON CONFLICT(email, brand) DO UPDATE SET name = excluded.name, page = excluded.page`
      )
        .bind(name, email, brand, page, now)
        .run();
    }

    const brandLabel = brand === 'any' || !brand ? 'all top brands' : brand;
    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Drops <drops@beednd.com>',
      to: email,
      replyTo: 'hey@beednd.com',
      subject: `You're subscribed to BeeDND deal alerts (${brandLabel})`,
      html: welcomeTemplate({ name, brandLabel }),
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to subscribe.' }, 500);
  }
}
