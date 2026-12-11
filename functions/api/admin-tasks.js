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
    // Sends relevant deals ONLY after 6+ hours of subscribing, matched by ALL subscribed brands, category, and country
    const idxRes = await fetch('https://beednd.com/email-deals-index.json');
    if (!idxRes.ok) return jsonResponse({ error: 'Could not load email-deals-index.json' }, 500);
    const idx = await idxRes.json();
    const deals = idx?.deals || [];
    const brands = idx?.brands || {};

    const subs = await env.DB.prepare(
      "SELECT name, email, brand, category, interests FROM subscribers WHERE email NOT LIKE 'wa:%' AND datetime(created_at) <= datetime('now', '-6 hours') LIMIT 500"
    ).all();

    // Group all subscribed brands/categories/country per email
    const byEmail = new Map();
    for (const sub of subs.results || []) {
      const emailKey = String(sub.email || '').trim().toLowerCase();
      if (!emailKey) continue;
      if (!byEmail.has(emailKey)) {
        const cm = String(sub.interests || '').match(/country:([A-Z]{2})/);
        byEmail.set(emailKey, {
          name: sub.name,
          brands: new Set(),
          categories: new Set(),
          country: cm ? cm[1] : '',
        });
      }
      const g = byEmail.get(emailKey);
      if (sub.brand && sub.brand !== 'any') {
        g.brands.add(sub.brand);
        const bi = brands[sub.brand];
        if (bi?.c) g.categories.add(bi.c);
        if (!g.country && bi?.co && bi.co !== 'GLOBAL') g.country = bi.co;
      }
      if (sub.category && sub.category !== 'all') g.categories.add(sub.category);
    }

    let sent = 0;
    for (const [emailKey, g] of byEmail.entries()) {
      const brandList = Array.from(g.brands);
      const exactDeals = brandList.length ? deals.filter((d) => g.brands.has(d.bi)) : [];

      if (exactDeals.length > 0) {
        const uniqueExact = [];
        const seen = new Set();
        for (const d of exactDeals) {
          if (uniqueExact.length >= 3) break;
          if (!seen.has(d.bi)) {
            seen.add(d.bi);
            uniqueExact.push(d);
          }
        }
        if (uniqueExact.length === 1) {
          const d = uniqueExact[0];
          await sendResendEmail(env.RESEND_API_KEY, {
            from: 'BeeDND Drops <drops@beednd.com>',
            to: emailKey,
            replyTo: 'hey@beednd.com',
            subject: `${d.bn}: ${d.t} (${d.bg || 'LIVE DEAL'})`,
            html: dealAlertTemplate({
              name: g.name,
              brandName: d.bn,
              logoUrl: d.lg,
              title: d.t,
              badgeText: d.bg,
              code: d.cd,
              dealUrl: `https://beednd.com/deals/${d.s}/`,
              expiresText: d.ex ? `Ends ${d.ex}` : '',
            }),
          });
        } else {
          const cat = Array.from(g.categories)[0] || uniqueExact[0]?.c || '';
          const catLabel = CAT_LABELS[cat] || 'Subscribed Brands';
          const primaryName = brands[brandList[0]]?.n || brandList[0];
          await sendResendEmail(env.RESEND_API_KEY, {
            from: 'BeeDND Drops <drops@beednd.com>',
            to: emailKey,
            replyTo: 'hey@beednd.com',
            subject: `Live deals on your watched brands (${primaryName}${brandList.length > 1 ? ` + ${brandList.length - 1} more` : ''})`,
            html: relatedDealsDigestTemplate({
              name: g.name,
              subscribedBrand: brandList.map((id) => brands[id]?.n || id).join(', '),
              categoryLabel: catLabel,
              deals: uniqueExact,
            }),
          });
        }
        sent++;
        continue;
      }

      // Otherwise filter strictly by subscribed category + country (never send unrelated Pet/US deals to Fashion/PK users)
      const cats = Array.from(g.categories);
      if (cats.length === 0) continue;
      let pool = deals.filter((d) => cats.includes(d.c) && !g.brands.has(d.bi));
      if (g.country && g.country !== 'ALL') {
        const countryPool = pool.filter((d) => d.co === g.country || d.co === 'GLOBAL');
        if (countryPool.length > 0) pool = countryPool;
      }
      const unique = [];
      const seen = new Set();
      for (const d of pool) {
        if (unique.length >= 3) break;
        if (!seen.has(d.bi)) {
          seen.add(d.bi);
          unique.push(d);
        }
      }
      if (unique.length === 0) continue;

      const subBrandName = brandList.length ? brandList.map((id) => brands[id]?.n || id).join(', ') : 'All Big Brands';
      const catLabel = CAT_LABELS[cats[0]] || 'Top Verified';
      await sendResendEmail(env.RESEND_API_KEY, {
        from: 'BeeDND Drops <drops@beednd.com>',
        to: emailKey,
        replyTo: 'hey@beednd.com',
        subject:
          brandList.length > 0
            ? `Live ${catLabel} deals related to ${brands[brandList[0]]?.n || brandList[0]}`
            : `Today's top ${catLabel} deals on BeeDND`,
        html: relatedDealsDigestTemplate({
          name: g.name,
          subscribedBrand: subBrandName,
          categoryLabel: catLabel,
          deals: unique,
        }),
      });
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
