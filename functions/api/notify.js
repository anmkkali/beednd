import { jsonResponse, sendResendEmail } from './_resend.js';
import { welcomeTemplate } from './_templates.js';

async function getRelatedDeals(brand) {
  try {
    const res = await fetch('https://beednd.com/email-deals-index.json');
    if (!res.ok) return [];
    const all = await res.json();
    const target = brand.toLowerCase();

    if (!target || target === 'any') {
      return all.slice(0, 3);
    }

    const exact = all.filter((d) => d.bi.toLowerCase() === target || d.bn.toLowerCase() === target);
    const cat = exact[0]?.c || '';
    const sameCat = cat
      ? all.filter((d) => d.c === cat && d.bi.toLowerCase() !== target && d.bn.toLowerCase() !== target)
      : all.filter((d) => d.bi.toLowerCase() !== target);

    // Put exact brand's live deals first, then up to 3 related brand deals in the same category
    const picked = [...exact.slice(0, 2)];
    const seenBrands = new Set(picked.map((d) => d.bi));
    for (const d of sameCat) {
      if (picked.length >= 4) break;
      if (!seenBrands.has(d.bi)) {
        seenBrands.add(d.bi);
        picked.push(d);
      }
    }
    return picked;
  } catch {
    return [];
  }
}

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
    const relatedDeals = await getRelatedDeals(brand);

    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Drops <drops@beednd.com>',
      to: email,
      replyTo: 'hey@beednd.com',
      subject: `You're subscribed to BeeDND deal alerts (${brandLabel})`,
      html: welcomeTemplate({ name, brandLabel, relatedDeals }),
    });

    return jsonResponse({ ok: true, brand: brandLabel, related_count: relatedDeals.length });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to subscribe.' }, 500);
  }
}
