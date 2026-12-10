import { jsonResponse, sendResendEmail } from './_resend.js';
import { ensureHiveTables } from './_hive_db.js';
import { hivePaymentReceiptTemplate } from './_templates.js';

const PRODUCT_TO_TIER = {
  'c301b3a7-9b2b-409f-a102-edb9ea50fe0e': 'starter',
  '7cda1629-304e-407c-ba4c-bc89e9ebcfea': 'standard',
  '0f6382a8-ae2c-42eb-aa84-df124c478afd': 'swarm',
};

async function verifyPolarSignature(secret, webhookId, webhookTimestamp, rawBody, signatureHeader) {
  if (!secret || !webhookId || !webhookTimestamp || !signatureHeader) return false;
  const signedPayload = `${webhookId}.${webhookTimestamp}.${rawBody}`;
  const rawSecret = secret.startsWith('whsec_')
    ? Uint8Array.from(atob(secret.slice(6)), (c) => c.charCodeAt(0))
    : new TextEncoder().encode(secret);

  const key = await crypto.subtle.importKey('raw', rawSecret, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(signedPayload));
  const expectedB64 = btoa(String.fromCharCode(...new Uint8Array(sigBuf)));

  const parts = String(signatureHeader).split(/\s+/);
  return parts.some((p) => p === `v1,${expectedB64}` || p.replace(/^v1,/, '') === expectedB64);
}

export async function onRequestPost({ request, env }) {
  try {
    const secret = env.POLAR_WEBHOOK_SECRET;
    if (!secret) return jsonResponse({ error: 'POLAR_WEBHOOK_SECRET not configured.' }, 503);

    const rawBody = await request.text();
    const webhookId = request.headers.get('webhook-id') || '';
    const webhookTimestamp = request.headers.get('webhook-timestamp') || '';
    const webhookSig = request.headers.get('webhook-signature') || '';

    const valid = await verifyPolarSignature(secret, webhookId, webhookTimestamp, rawBody, webhookSig);
    if (!valid) return jsonResponse({ error: 'Invalid Polar webhook signature.' }, 401);

    const event = JSON.parse(rawBody);
    const type = event?.type || '';
    const data = event?.data || {};
    const productId = data?.product_id || data?.product?.id || '';
    const metadata = data?.metadata || {};
    const email = String(metadata.email || data?.customer?.email || data?.user?.email || '').trim().toLowerCase();
    const planTier = PRODUCT_TO_TIER[productId] || metadata.plan_tier || 'standard';

    if (env.DB && email) {
      await ensureHiveTables(env.DB);
      if (type === 'order.paid' || type === 'subscription.active') {
        await env.DB.prepare(
          "UPDATE brand_accounts SET plan_tier = ?1, plan_status = 'paid', auto_renew = ?2 WHERE email = ?3"
        )
          .bind(planTier, type === 'subscription.active' ? 1 : 0, email)
          .run();

        const acc = await env.DB.prepare('SELECT brand_name FROM brand_accounts WHERE email = ?1 LIMIT 1').bind(email).first();
        const cents = Number(data?.total_amount ?? data?.amount ?? 0);
        const currency = String(data?.currency || 'usd').toUpperCase();
        const amountText = cents ? `${currency} ${(cents / 100).toFixed(2)}` : 'Paid';

        await sendResendEmail(env.RESEND_API_KEY, {
          from: 'BeeDND Hive <nectar@beednd.com>',
          to: email,
          replyTo: 'nectar@beednd.com',
          subject: `Payment Receipt — BeeDND Hive (${planTier.toUpperCase()})`,
          html: hivePaymentReceiptTemplate({
            brandName: acc?.brand_name || email,
            planName: planTier.toUpperCase(),
            amountText,
            orderRef: String(data?.id || webhookId),
            validUntil: type === 'subscription.active' ? 'Active Monthly Subscription' : 'Active Campaign Pass',
          }),
        });
      } else if (type === 'subscription.canceled' || type === 'subscription.revoked') {
        await env.DB.prepare("UPDATE brand_accounts SET plan_status = 'cancelled', auto_renew = 0 WHERE email = ?1")
          .bind(email)
          .run();
      }
    }

    return jsonResponse({ ok: true });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Webhook error.' }, 500);
  }
}
