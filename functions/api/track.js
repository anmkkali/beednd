import { jsonResponse } from './_resend.js';
import { ensureHiveTables } from './_hive_db.js';

const ALLOWED_EVENTS = new Set(['view', 'banner_click', 'code_copy', 'outbound_click']);

export async function onRequestGet({ request, env }) {
  try {
    if (!env.DB) return jsonResponse({ paused: [] });
    await ensureHiveTables(env.DB);
    const url = new URL(request.url);
    if (url.searchParams.get('paused') === '1') {
      const res = await env.DB.prepare("SELECT deal_slug FROM hive_deals WHERE status = 'paused' AND deal_slug != ''").all();
      return jsonResponse({ paused: (res.results || []).map((r) => r.deal_slug) });
    }
    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse({ paused: [] });
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!env.DB) return jsonResponse({ ok: true });
    await ensureHiveTables(env.DB);
    const body = await request.json();
    const eventType = String(body.event || '').trim();
    if (!ALLOWED_EVENTS.has(eventType)) return jsonResponse({ error: 'Invalid event' }, 400);

    const dealSlug = String(body.deal_slug || '').trim().slice(0, 140);
    const brandId = String(body.brand_id || '').trim().slice(0, 100);
    if (!dealSlug && !brandId) return jsonResponse({ ok: true });

    const country = String(request.cf?.country || 'XX').toUpperCase().slice(0, 8);
    const now = new Date().toISOString();

    await env.DB.prepare(
      'INSERT INTO deal_analytics (deal_slug, brand_id, event_type, country, created_at) VALUES (?1, ?2, ?3, ?4, ?5)'
    )
      .bind(dealSlug, brandId, eventType, country, now)
      .run();

    return jsonResponse({ ok: true });
  } catch {
    return jsonResponse({ ok: false }, 200);
  }
}
