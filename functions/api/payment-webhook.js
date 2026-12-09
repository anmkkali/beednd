import { jsonResponse, sendResendEmail } from './_resend.js';
import { ensureHiveTables } from './_hive_db.js';
import { hivePaymentReceiptTemplate } from './_templates.js';

async function verifyHmacSha256(secret, rawBody, signatureHex) {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const expected = Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return expected === String(signatureHex || '').toLowerCase();
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.LEMONSQUEEZY_WEBHOOK_SECRET) {
      return jsonResponse({ error: 'Webhook secret not configured yet.' }, 503);
    }
    const rawBody = await request.text();
    const signature = request.headers.get('X-Signature') || '';
    const valid = await verifyHmacSha256(env.LEMONSQUEEZY_WEBHOOK_SECRET, rawBody, signature);
    if (!valid) return jsonResponse({ error: 'Invalid webhook signature.' }, 401);

    const payload = JSON.parse(rawBody);
    const eventName = payload?.meta?.event_name || '';
    const custom = payload?.meta?.custom_data || {};
    const email = String(custom.email || payload?.data?.attributes?.user_email || '').trim().toLowerCase();
    const planTier = ['starter', 'standard', 'swarm'].includes(custom.plan_tier) ? custom.plan_tier : 'standard';
    const orderRef = String(payload?.data?.id || Date.now());
    const amount = payload?.data?.attributes?.total_formatted || '$0.00';

    if (env.DB && email && (eventName === 'order_created' || eventName === 'subscription_payment_success')) {
      await ensureHiveTables(env.DB);
      await env.DB.prepare(
        "UPDATE brand_accounts SET plan_tier = ?1, plan_status = 'paid', auto_renew = 1 WHERE email = ?2"
      )
        .bind(planTier, email)
        .run();

      const acc = await env.DB.prepare('SELECT brand_name FROM brand_accounts WHERE email = ?1 LIMIT 1').bind(email).first();
      await sendResendEmail(env.RESEND_API_KEY, {
        from: 'BeeDND Hive <nectar@beednd.com>',
        to: email,
        replyTo: 'nectar@beednd.com',
        subject: `Payment Receipt — BeeDND Hive (${planTier})`,
        html: hivePaymentReceiptTemplate({
          brandName: acc?.brand_name || email,
          planName: planTier.toUpperCase(),
          amountText: amount,
          orderRef,
          validUntil: 'Active Subscription',
        }),
      });
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Webhook error.' }, 500);
  }
}
