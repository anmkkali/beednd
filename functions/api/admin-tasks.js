import { jsonResponse, sendResendEmail } from './_resend.js';
import { dealAlertTemplate, heyAutoReplyTemplate, relatedDealsDigestTemplate } from './_templates.js';

const CAT_LABELS = {
  'clothing-fashion': 'Clothing & Fashion',
  footwear: 'Footwear',
  'kids-baby': 'Kids & Baby',
  'ai-tools': 'AI Tools',
  'tech-electronics': 'Tech & Electronics',
  'beauty-wellness': 'Beauty & Wellness',
  'food-dining': 'Food & Dining',
  'travel-lifestyle': 'Travel & Hotels',
  pets: 'Pets',
  'groceries-essentials': 'Groceries',
};

function authorized(request, env) {
  const auth = request.headers.get('Authorization') || '';
  return Boolean(env.ADMIN_SECRET && auth === `Bearer ${env.ADMIN_SECRET}`);
}

export async function onRequestGet({ request, env }) {
  if (!authorized(request, env)) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env.DB) return jsonResponse({ error: 'DB not bound' }, 500);

  const url = new URL(request.url);
  const type = url.searchParams.get('type');

  if (type === 'pending-deals') {
    const res = await env.DB.prepare(
      "SELECT id, title, details, claim_url, source_url, email, token, created_at FROM deal_submissions WHERE status = 'pending' ORDER BY id ASC LIMIT 50"
    ).all();
    return jsonResponse({ deals: res.results || [] });
  }

  if (type === 'due-hey') {
    const now = new Date().toISOString();
    const res = await env.DB.prepare(
      "SELECT id, from_email, from_name, subject, body_text, send_after, created_at FROM hey_queue WHERE status = 'queued' AND send_after <= ?1 ORDER BY id ASC LIMIT 50"
    )
      .bind(now)
      .all();
    return jsonResponse({ emails: res.results || [] });
  }

  return jsonResponse({ error: 'Unknown type' }, 400);
}

export async function onRequestPost({ request, env }) {
  if (!authorized(request, env)) return jsonResponse({ error: 'Unauthorized' }, 401);
  if (!env.DB) return jsonResponse({ error: 'DB not bound' }, 500);

  const body = await request.json();
  const action = body.action;

  if (action === 'send-alerts') {
    const brandId = String(body.brand_id || '').trim().toLowerCase();
    const brandName = String(body.brand_name || brandId || 'BeeDND').trim();
    const logoUrl = String(body.logo_url || '').trim();
    const title = String(body.title || '').trim();
    const badgeText = String(body.badge_text || 'NEW DEAL').trim();
    const code = String(body.code || '').trim();
    const dealUrl = String(body.deal_url || 'https://beednd.com/').trim();
    const expiresText = String(body.expires_text || '').trim();

    if (!brandId || !title) return jsonResponse({ error: 'brand_id and title required' }, 400);

    const subs = await env.DB.prepare(
      'SELECT name, email FROM subscribers WHERE lower(brand) = ?1 OR lower(brand) = ?2 LIMIT 200'
    )
      .bind(brandId, brandName.toLowerCase())
      .all();

    let sent = 0;
    for (const sub of subs.results || []) {
      await sendResendEmail(env.RESEND_API_KEY, {
        from: 'BeeDND Drops <drops@beednd.com>',
        to: sub.email,
        replyTo: 'hey@beednd.com',
        subject: `${brandName}: ${title} (${badgeText})`,
        html: dealAlertTemplate({ name: sub.name, brandName, logoUrl, title, badgeText, code, dealUrl, expiresText }),
      });
      sent++;
    }
    return jsonResponse({ ok: true, sent });
  }

  if (action === 'send-related-digest') {
    // Sends live category-matched or top verified brand deals to all email subscribers
    const idxRes = await fetch('https://beednd.com/email-deals-index.json');
    if (!idxRes.ok) return jsonResponse({ error: 'Could not load email-deals-index.json' }, 500);
    const idx = await idxRes.json();
    const deals = idx?.deals || [];
    const brands = idx?.brands || {};

    const subs = await env.DB.prepare(
      "SELECT name, email, brand, category FROM subscribers WHERE email NOT LIKE 'wa:%' LIMIT 200"
    ).all();
    let sent = 0;
    const sentEmails = new Set();

    for (const sub of subs.results || []) {
      const emailKey = String(sub.email || '').trim().toLowerCase();
      if (!emailKey || sentEmails.has(emailKey)) continue;

      const brandInfo = sub.brand && sub.brand !== 'any' ? brands[sub.brand] : null;
      const exactDeals = sub.brand && sub.brand !== 'any' ? deals.filter((d) => d.bi === sub.brand) : [];

      if (exactDeals.length > 0) {
        const d = exactDeals[0];
        await sendResendEmail(env.RESEND_API_KEY, {
          from: 'BeeDND Drops <drops@beednd.com>',
          to: emailKey,
          replyTo: 'hey@beednd.com',
          subject: `${d.bn}: ${d.t} (${d.bg || 'LIVE DEAL'})`,
          html: dealAlertTemplate({
            name: sub.name,
            brandName: d.bn,
            logoUrl: d.lg,
            title: d.t,
            badgeText: d.bg,
            code: d.cd,
            dealUrl: `https://beednd.com/deals/${d.s}/`,
            expiresText: d.ex ? `Ends ${d.ex}` : '',
          }),
        });
        sentEmails.add(emailKey);
        sent++;
        continue;
      }

      const cat = (sub.category || brandInfo?.c || '').trim();
      const pool = cat ? deals.filter((d) => d.c === cat && d.bi !== sub.brand) : deals;
      const fallbackPool = pool.length ? pool : deals;
      const unique = [];
      const seen = new Set();
      for (const d of fallbackPool) {
        if (unique.length >= 3) break;
        if (!seen.has(d.bi)) {
          seen.add(d.bi);
          unique.push(d);
        }
      }
      if (unique.length === 0) continue;

      const subBrandName = sub.brand && sub.brand !== 'any' ? brandInfo?.n || sub.brand : 'All Big Brands';
      const catLabel = CAT_LABELS[cat] || 'Top Verified';
      await sendResendEmail(env.RESEND_API_KEY, {
        from: 'BeeDND Drops <drops@beednd.com>',
        to: emailKey,
        replyTo: 'hey@beednd.com',
        subject:
          sub.brand && sub.brand !== 'any'
            ? `Live ${catLabel} deals related to ${subBrandName}`
            : `Today's top ${catLabel} deals on BeeDND`,
        html: relatedDealsDigestTemplate({
          name: sub.name,
          subscribedBrand: subBrandName,
          categoryLabel: catLabel,
          deals: unique,
        }),
      });
      sentEmails.add(emailKey);
      sent++;
    }
    return jsonResponse({ ok: true, sent });
  }

  if (action === 'queue-hey') {
    const fromEmail = String(body.from_email || '').trim().toLowerCase();
    const fromName = String(body.from_name || '').trim();
    const subject = String(body.subject || '').trim();
    const bodyText = String(body.body_text || '').trim().slice(0, 4000);
    const messageId = String(body.message_id || '').trim();
    const sendAfter = new Date(Date.now() + 12 * 3600 * 1000).toISOString();
    const now = new Date().toISOString();

    await env.DB.prepare(
      `INSERT INTO hey_queue (from_email, from_name, subject, body_text, message_id, status, send_after, created_at)
       VALUES (?1, ?2, ?3, ?4, ?5, 'queued', ?6, ?7)`
    )
      .bind(fromEmail, fromName, subject, bodyText, messageId, sendAfter, now)
      .run();

    return jsonResponse({ ok: true, send_after: sendAfter });
  }

  if (action === 'send-hey-reply') {
    const id = Number(body.id || 0);
    const replyMessage = String(body.reply_message || '').trim();
    const row = await env.DB.prepare('SELECT id, from_email, from_name, subject, status FROM hey_queue WHERE id = ?1').bind(id).first();
    if (!row || row.status !== 'queued') return jsonResponse({ ok: true, skipped: true });

    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Support <hey@beednd.com>',
      to: row.from_email,
      replyTo: 'hey@beednd.com',
      subject: row.subject ? `Re: ${row.subject}` : 'Re: Your message to BeeDND',
      html: heyAutoReplyTemplate({
        senderName: row.from_name,
        originalSubject: row.subject,
        replyMessage,
      }),
    });

    await env.DB.prepare("UPDATE hey_queue SET status = 'sent' WHERE id = ?1").bind(id).run();
    return jsonResponse({ ok: true, sent_to: row.from_email });
  }

  return jsonResponse({ error: 'Unknown action' }, 400);
}
