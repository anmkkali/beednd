import { jsonResponse, sendResendEmail } from './_resend.js';
import {
  buildSessionCookie,
  clearSessionCookie,
  ensureHiveTables,
  extractDomain,
  getSessionAccount,
  hashPassword,
  isBlockedPublicEmail,
  sha256Hex,
  verifyPassword,
} from './_hive_db.js';
import { hiveOtpTemplate, hivePaymentReceiptTemplate, hiveWelcomeTemplate } from './_templates.js';

const PLAN_LABELS = {
  starter: 'Starter Buzz (7 Days)',
  standard: 'Standard Hive (15 Days)',
  swarm: 'Full Swarm (30 Days)',
};

export async function onRequestGet({ request, env }) {
  try {
    if (!env.DB) return jsonResponse({ authenticated: false, account: null });
    const account = await getSessionAccount(request, env.DB);
    if (!account) return jsonResponse({ authenticated: false, account: null });
    return jsonResponse({ authenticated: true, account });
  } catch (err) {
    return jsonResponse({ authenticated: false, error: err?.message || 'Auth check failed.' }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB) return jsonResponse({ error: 'Database not bound.' }, 500);
    await ensureHiveTables(env.DB);
    const body = await request.json();
    const action = String(body.action || '').trim();

    if (action === 'logout') {
      const cookie = request.headers.get('Cookie') || '';
      const match = cookie.match(/(?:^|;\s*)beednd_hive_session=([^;]+)/);
      if (match) {
        await env.DB.prepare('DELETE FROM brand_sessions WHERE session_token = ?1')
          .bind(decodeURIComponent(match[1]))
          .run();
      }
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': clearSessionCookie(),
        },
      });
    }

    if (action === 'login') {
      const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
      const password = String(body.password || '');
      const rememberMe = Boolean(body.remember_me);

      if (!/^\S+@\S+\.\S+$/.test(email) || !password) {
        return jsonResponse({ error: 'Please enter your work email and password.' }, 400);
      }

      const account = await env.DB.prepare('SELECT * FROM brand_accounts WHERE email = ?1 LIMIT 1').bind(email).first();
      if (!account) {
        return jsonResponse({ error: 'No brand account found for this work email. Please sign up first.' }, 404);
      }
      if (!account.password_hash) {
        return jsonResponse({ error: 'Password not set for this account yet. Please sign up again to set a password.' }, 400);
      }

      const valid = await verifyPassword(password, account.password_hash);
      if (!valid) {
        return jsonResponse({ error: 'Incorrect email or password.' }, 401);
      }

      const now = new Date().toISOString();
      await env.DB.prepare('UPDATE brand_accounts SET last_login_at = ?1 WHERE id = ?2').bind(now, account.id).run();

      const maxAgeSeconds = rememberMe ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
      const sessionToken = crypto.randomUUID() + '-' + crypto.randomUUID();
      const sessionExp = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();
      await env.DB.prepare(
        'INSERT INTO brand_sessions (session_token, account_id, expires_at, created_at) VALUES (?1, ?2, ?3, ?4)'
      )
        .bind(sessionToken, account.id, sessionExp, now)
        .run();

      return new Response(JSON.stringify({ ok: true, account, remember_me: rememberMe }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': buildSessionCookie(sessionToken, maxAgeSeconds),
        },
      });
    }

    if (action === 'send-otp') {
      const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
      const password = String(body.password || '');
      const brandName = String(body.brand_name || '').trim().slice(0, 160);
      const websiteUrl = String(body.website_url || '').trim().slice(0, 300);
      const designation = String(body.designation || '').trim().slice(0, 120);
      const country = String(body.country || 'Global / Worldwide').trim().slice(0, 100);
      const rememberMe = Boolean(body.remember_me);

      if (!/^\S+@\S+\.\S+$/.test(email)) {
        return jsonResponse({ error: 'Please enter a valid work email address.' }, 400);
      }
      if (isBlockedPublicEmail(email)) {
        return jsonResponse(
          { error: 'Please use your official brand or company work email (Gmail, Yahoo, Outlook, and free webmail domains are blocked).' },
          400
        );
      }
      if (!brandName || !/^https?:\/\/\S+\.\S+/.test(websiteUrl)) {
        return jsonResponse({ error: 'Please enter your Brand Name and a valid Website URL (https://...).' }, 400);
      }
      if (password.length < 8) {
        return jsonResponse({ error: 'Please choose a password of at least 8 characters.' }, 400);
      }

      const existing = await env.DB.prepare('SELECT id, password_hash FROM brand_accounts WHERE email = ?1 LIMIT 1')
        .bind(email)
        .first();
      if (existing && existing.password_hash) {
        return jsonResponse({ error: 'This work email is already registered. Please log in with your password.' }, 409);
      }

      const passwordHash = await hashPassword(password);
      const digits = (crypto.getRandomValues(new Uint32Array(1))[0] % 900000) + 100000;
      const otpCode = String(digits);
      const otpHash = await sha256Hex(`${email}:${otpCode}`);
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();
      const payloadJson = JSON.stringify({
        brand_name: brandName,
        website_url: websiteUrl,
        designation,
        country,
        password_hash: passwordHash,
        remember_me: rememberMe,
      });

      await env.DB.prepare(
        'INSERT INTO auth_otps (email, otp_hash, payload_json, expires_at) VALUES (?1, ?2, ?3, ?4)'
      )
        .bind(email, otpHash, payloadJson, expiresAt)
        .run();

      await sendResendEmail(env.RESEND_API_KEY, {
        from: 'BeeDND Hive <nectar@beednd.com>',
        to: email,
        replyTo: 'nectar@beednd.com',
        subject: `${otpCode} is your BeeDND Hive signup verification code`,
        html: hiveOtpTemplate({ email, brandName, otpCode }),
      });

      return jsonResponse({ ok: true, email });
    }

    if (action === 'verify-otp') {
      const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
      const otpCode = String(body.otp || '').trim();
      if (!/^\d{6}$/.test(otpCode)) {
        return jsonResponse({ error: 'Please enter the 6-digit verification code sent to your work email.' }, 400);
      }

      const otpHash = await sha256Hex(`${email}:${otpCode}`);
      const now = new Date().toISOString();
      const otpRow = await env.DB.prepare(
        `SELECT id, payload_json, expires_at, used_at FROM auth_otps
         WHERE email = ?1 AND otp_hash = ?2
         ORDER BY id DESC LIMIT 1`
      )
        .bind(email, otpHash)
        .first();

      if (!otpRow || otpRow.used_at || otpRow.expires_at <= now) {
        return jsonResponse({ error: 'Invalid or expired verification code. Please request a new code.' }, 400);
      }

      await env.DB.prepare('UPDATE auth_otps SET used_at = ?1 WHERE id = ?2').bind(now, otpRow.id).run();

      let payload = {};
      try {
        payload = JSON.parse(otpRow.payload_json || '{}');
      } catch {}

      let account = await env.DB.prepare('SELECT * FROM brand_accounts WHERE email = ?1 LIMIT 1').bind(email).first();
      let isNew = false;

      if (!account) {
        isNew = true;
        const brandDomain = extractDomain(payload.website_url) || email.split('@')[1] || '';
        const ins = await env.DB.prepare(
          `INSERT INTO brand_accounts
           (email, brand_name, brand_domain, website_url, designation, country, password_hash, plan_tier, plan_status, is_verified, created_at, last_login_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, 'starter', 'free_launch', 1, ?8, ?8)`
        )
          .bind(
            email,
            payload.brand_name || email.split('@')[1],
            brandDomain,
            payload.website_url || '',
            payload.designation || '',
            payload.country || 'Global / Worldwide',
            payload.password_hash || '',
            now
          )
          .run();
        account = await env.DB.prepare('SELECT * FROM brand_accounts WHERE id = ?1').bind(ins.meta?.last_row_id).first();
      } else {
        await env.DB.prepare(
          'UPDATE brand_accounts SET password_hash = COALESCE(NULLIF(?1, ""), password_hash), last_login_at = ?2 WHERE id = ?3'
        )
          .bind(payload.password_hash || '', now, account.id)
          .run();
      }

      const maxAgeSeconds = payload.remember_me ? 60 * 60 * 24 * 30 : 60 * 60 * 24;
      const sessionToken = crypto.randomUUID() + '-' + crypto.randomUUID();
      const sessionExp = new Date(Date.now() + maxAgeSeconds * 1000).toISOString();
      await env.DB.prepare(
        'INSERT INTO brand_sessions (session_token, account_id, expires_at, created_at) VALUES (?1, ?2, ?3, ?4)'
      )
        .bind(sessionToken, account.id, sessionExp, now)
        .run();

      if (isNew) {
        await sendResendEmail(env.RESEND_API_KEY, {
          from: 'BeeDND Hive <nectar@beednd.com>',
          to: email,
          replyTo: 'nectar@beednd.com',
          subject: `Welcome to BeeDND Hive, ${account.brand_name}!`,
          html: hiveWelcomeTemplate({
            brandName: account.brand_name,
            email,
            planName: 'Free Launch Partner (till Jan 5, 2027)',
          }),
        });
      }

      return new Response(JSON.stringify({ ok: true, is_new: isNew, account }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': buildSessionCookie(sessionToken, maxAgeSeconds),
        },
      });
    }

    if (action === 'select-plan') {
      const account = await getSessionAccount(request, env.DB);
      if (!account) return jsonResponse({ error: 'Unauthorized. Please log in first.' }, 401);

      const planTier = ['starter', 'standard', 'swarm'].includes(body.plan_tier) ? body.plan_tier : 'standard';
      const cardBrand = String(body.card_brand || '').trim().slice(0, 30);
      const cardLast4 = String(body.card_last4 || '').replace(/\D/g, '').slice(-4);
      const autoRenew = body.auto_renew ? 1 : 0;

      await env.DB.prepare(
        `UPDATE brand_accounts
         SET plan_tier = ?1,
             plan_status = 'free_launch',
             card_brand = COALESCE(NULLIF(?2, ''), card_brand),
             card_last4 = COALESCE(NULLIF(?3, ''), card_last4),
             auto_renew = ?4
         WHERE id = ?5`
      )
        .bind(planTier, cardBrand, cardLast4, autoRenew, account.id)
        .run();

      const updated = await env.DB.prepare('SELECT * FROM brand_accounts WHERE id = ?1').bind(account.id).first();
      const orderRef = `HIVE-${account.id}-${Date.now().toString(36).toUpperCase()}`;

      await sendResendEmail(env.RESEND_API_KEY, {
        from: 'BeeDND Hive <nectar@beednd.com>',
        to: account.email,
        replyTo: 'nectar@beednd.com',
        subject: `Plan Confirmed: ${PLAN_LABELS[planTier]} ($0 Launch Offer)`,
        html: hivePaymentReceiptTemplate({
          brandName: account.brand_name,
          planName: PLAN_LABELS[planTier],
          amountText: '$0.00 (Free Launch Offer till Jan 5, 2027)',
          orderRef,
          validUntil: 'January 5, 2027 (Cancel or pause anytime)',
        }),
      });

      return jsonResponse({ ok: true, account: updated, order_ref: orderRef });
    }

    return jsonResponse({ error: 'Unknown action.' }, 400);
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Authentication error.' }, 500);
  }
}
