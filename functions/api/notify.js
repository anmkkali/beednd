import { esc, jsonResponse, sendResendEmail } from './_resend.js';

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
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111;">
          <h2 style="margin:0 0 12px;">Welcome to BeeDND Drops, ${esc(name)}!</h2>
          <p style="line-height:1.6;color:#333;">
            You're all set to receive verified deal alerts for <strong>${esc(brandLabel)}</strong>.
          </p>
          <p style="line-height:1.6;color:#333;">
            As soon as a fresh discount, promo code, or seasonal sale drops, we'll send it straight to your inbox.
          </p>
          <p style="margin-top:24px;">
            <a href="https://beednd.com/" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:10px 18px;border-radius:4px;font-weight:600;">Browse Live Deals</a>
          </p>
          <p style="margin-top:24px;font-size:12px;color:#777;">
            Questions? Reply to this email or write to hey@beednd.com.
          </p>
        </div>
      `,
    });

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to subscribe.' }, 500);
  }
}
