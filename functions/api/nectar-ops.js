import { jsonResponse } from './_resend.js';
import { ensureHiveTables, slugifyBrand } from './_hive_db.js';

const COOKIE_NAME = 'beednd_ops_session';

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  const maxLen = Math.max(a.length, b.length);
  let diff = a.length ^ b.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  }
  return diff === 0;
}

async function signToken(secret, expMs) {
  const payload = `ops.${expMs}`;
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuf = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(payload));
  const sigHex = Array.from(new Uint8Array(sigBuf))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
  return `${payload}.${sigHex}`;
}

async function verifyCookie(request, secret) {
  if (!secret) return false;
  const cookieHeader = request.headers.get('Cookie') || '';
  const match = cookieHeader.match(new RegExp(`(?:^|;\\s*)${COOKIE_NAME}=([^;]+)`));
  if (!match) return false;
  const raw = decodeURIComponent(match[1]);
  const parts = raw.split('.');
  if (parts.length !== 3 || parts[0] !== 'ops') return false;
  const expMs = Number(parts[1]);
  if (!Number.isFinite(expMs) || Date.now() > expMs) return false;
  const expected = await signToken(secret, expMs);
  return safeEqual(raw, expected);
}

async function isAuthorized(request, env) {
  const opsSecret = env.OPS_ACCESS_KEY || env.ADMIN_SECRET;
  if (!opsSecret) return false;
  const auth = request.headers.get('Authorization') || '';
  if (auth.startsWith('Bearer ') && safeEqual(auth.slice(7).trim(), opsSecret)) {
    return true;
  }
  return verifyCookie(request, opsSecret);
}

function cookieHeader(value, maxAgeSeconds) {
  return `${COOKIE_NAME}=${encodeURIComponent(value)}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${maxAgeSeconds}`;
}

export async function onRequestPost({ request, env }) {
  try {
    const opsSecret = env.OPS_ACCESS_KEY || env.ADMIN_SECRET;
    if (!opsSecret) {
      return jsonResponse({ error: 'OPS_ACCESS_KEY is not configured on Cloudflare Pages.' }, 500);
    }
    const body = await request.json().catch(() => ({}));
    if (body.action === 'logout') {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Set-Cookie': cookieHeader('', 0),
        },
      });
    }

    const secret = String(body.secret || '').trim();
    if (!safeEqual(secret, opsSecret)) {
      return jsonResponse({ error: 'Invalid access key.' }, 401);
    }

    const expMs = Date.now() + 7 * 24 * 60 * 60 * 1000;
    const token = await signToken(opsSecret, expMs);
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Set-Cookie': cookieHeader(token, 7 * 24 * 60 * 60),
      },
    });
  } catch {
    return jsonResponse({ error: 'Auth failed.' }, 500);
  }
}

export async function onRequestGet({ request, env }) {
  try {
    if (!(await isAuthorized(request, env))) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }
    if (!env.DB) return jsonResponse({ error: 'Database not bound.' }, 500);
    await ensureHiveTables(env.DB);

    const [accountsRes, dealsRes, submissionsRes, analyticsBrandRes, analyticsSlugRes] = await Promise.all([
      env.DB.prepare(
        `SELECT id, email, brand_name, brand_domain, website_url, designation, country, plan_tier, plan_status, created_at, last_login_at
         FROM brand_accounts
         ORDER BY id DESC
         LIMIT 250`
      ).all(),
      env.DB.prepare(
        `SELECT h.id, h.account_id, h.submission_id, h.brand_id, h.deal_slug, h.title, h.badge_text, h.code,
                h.claim_url, h.country, h.status, h.created_at, h.updated_at,
                a.brand_name, a.email AS brand_email,
                s.status AS review_status
         FROM hive_deals h
         LEFT JOIN brand_accounts a ON a.id = h.account_id
         LEFT JOIN deal_submissions s ON s.id = h.submission_id
         ORDER BY h.id DESC
         LIMIT 300`
      ).all(),
      env.DB.prepare(
        `SELECT id, title, claim_url, email, status, created_at
         FROM deal_submissions
         ORDER BY id DESC
         LIMIT 150`
      ).all(),
      env.DB.prepare(
        `SELECT brand_id, event_type, COUNT(*) AS cnt
         FROM deal_analytics
         WHERE brand_id != ''
         GROUP BY brand_id, event_type`
      ).all(),
      env.DB.prepare(
        `SELECT deal_slug, event_type, COUNT(*) AS cnt
         FROM deal_analytics
         WHERE deal_slug != ''
         GROUP BY deal_slug, event_type`
      ).all(),
    ]);

    const brandStats = {};
    for (const r of analyticsBrandRes.results || []) {
      const k = r.brand_id;
      if (!brandStats[k]) brandStats[k] = { view: 0, banner_click: 0, code_copy: 0, outbound_click: 0 };
      if (r.event_type in brandStats[k]) brandStats[k][r.event_type] += Number(r.cnt || 0);
    }

    const slugStats = {};
    for (const r of analyticsSlugRes.results || []) {
      const k = r.deal_slug;
      if (!slugStats[k]) slugStats[k] = { view: 0, banner_click: 0, code_copy: 0, outbound_click: 0 };
      if (r.event_type in slugStats[k]) slugStats[k][r.event_type] += Number(r.cnt || 0);
    }

    const deals = (dealsRes.results || []).map((d) => {
      const effective_status =
        d.status === 'paused'
          ? 'paused'
          : d.review_status === 'live' || d.review_status === 'approved'
            ? 'live'
            : d.review_status === 'rejected'
              ? 'rejected'
              : d.status || 'pending';
      const stats = slugStats[d.deal_slug] || { view: 0, banner_click: 0, code_copy: 0, outbound_click: 0 };
      return { ...d, effective_status, stats };
    });

    const dealCountByAccount = {};
    for (const d of deals) {
      dealCountByAccount[d.account_id] = (dealCountByAccount[d.account_id] || 0) + 1;
    }

    const accounts = (accountsRes.results || []).map((a) => {
      const bSlug = slugifyBrand(a.brand_name);
      const stats = brandStats[bSlug] || { view: 0, banner_click: 0, code_copy: 0, outbound_click: 0 };
      return {
        ...a,
        brand_slug: bSlug,
        deal_count: dealCountByAccount[a.id] || 0,
        stats,
      };
    });

    const totals = {
      brands: accounts.length,
      deals: deals.length,
      live: deals.filter((d) => d.effective_status === 'live').length,
      pending: deals.filter((d) => d.effective_status === 'pending').length,
      paused: deals.filter((d) => d.effective_status === 'paused').length,
      rejected: deals.filter((d) => d.effective_status === 'rejected').length,
      views: Object.values(brandStats).reduce((s, x) => s + x.view, 0),
      banner_clicks: Object.values(brandStats).reduce((s, x) => s + x.banner_click, 0),
      code_copies: Object.values(brandStats).reduce((s, x) => s + x.code_copy, 0),
      outbound_clicks: Object.values(brandStats).reduce((s, x) => s + x.outbound_click, 0),
    };

    return jsonResponse({
      totals,
      accounts,
      deals,
      submissions: submissionsRes.results || [],
    });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Could not load ops data.' }, 500);
  }
}
