import { jsonResponse, sendResendEmail } from './_resend.js';
import { welcomeTemplate } from './_templates.js';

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

async function resolveBrandMeta(brand) {
  if (!brand || brand === 'any') return { brandName: 'all top brands', category: '' };
  try {
    const res = await fetch('https://beednd.com/email-deals-index.json');
    if (!res.ok) return { brandName: brand, category: '' };
    const data = await res.json();
    const info = data?.brands?.[brand];
    if (info) return { brandName: info.n || brand, category: info.c || '' };
  } catch {}
  return { brandName: brand, category: '' };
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

    const { brandName, category } = await resolveBrandMeta(brand);
    const now = new Date().toISOString();

    if (env.DB) {
      await env.DB.prepare(
        `INSERT INTO subscribers (name, email, brand, category, page, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6)
         ON CONFLICT(email, brand) DO UPDATE SET name = excluded.name, category = excluded.category, page = excluded.page`
      )
        .bind(name, email, brand, category, page, now)
        .run();
    }

    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Drops <drops@beednd.com>',
      to: email,
      replyTo: 'hey@beednd.com',
      subject: `You're subscribed to BeeDND deal alerts (${brandName})`,
      html: welcomeTemplate({
        name,
        brandLabel: brandName,
        categoryLabel: CAT_LABELS[category] || '',
      }),
    });

    return jsonResponse({ ok: true, brand: brandName, category });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to subscribe.' }, 500);
  }
}
