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
  'health-labs': 'Health & Labs',
  'travel-lifestyle': 'Travel & Hotels',
  pets: 'Pets',
  'groceries-essentials': 'Groceries',
};

async function fetchDealsIndex() {
  try {
    const res = await fetch('https://beednd.com/email-deals-index.json');
    if (res.ok) return await res.json();
  } catch {}
  return null;
}

function resolveBrandFromIndex(indexData, brand) {
  if (!brand || brand === 'any') return { id: 'any', brandName: 'all top brands', category: '' };
  const info = indexData?.brands?.[brand];
  if (info) return { id: brand, brandName: info.n || brand, category: info.c || '' };
  return { id: brand, brandName: brand, category: '' };
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim().slice(0, 120);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
    const page = String(body.page || '').trim().slice(0, 400);

    if (!name || !/^\S+@\S+\.\S+$/.test(email)) {
      return jsonResponse({ error: 'Valid name and email are required.' }, 400);
    }

    const rawBrands = Array.isArray(body.brands) && body.brands.length
      ? body.brands
      : [body.brand || 'any'];
    const brandIds = Array.from(
      new Set(
        rawBrands
          .map((b) => String(b || '').trim().slice(0, 120))
          .filter(Boolean)
      )
    ).slice(0, 6);
    if (!brandIds.length) brandIds.push('any');

    const indexData = brandIds.some((id) => id !== 'any') ? await fetchDealsIndex() : null;
    const resolved = brandIds.map((id) => resolveBrandFromIndex(indexData, id));
    const now = new Date().toISOString();

    if (env.DB) {
      for (const item of resolved) {
        await env.DB.prepare(
          `INSERT INTO subscribers (name, email, brand, category, page, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6)
           ON CONFLICT(email, brand) DO UPDATE SET name = excluded.name, category = excluded.category, page = excluded.page`
        )
          .bind(name, email, item.id, item.category, page, now)
          .run();
      }
    }

    const brandNames = resolved.map((r) => r.brandName);
    const categoryLabels = Array.from(
      new Set(resolved.map((r) => CAT_LABELS[r.category]).filter(Boolean))
    );
    const subjectBrand =
      brandNames.length === 1
        ? brandNames[0]
        : `${brandNames[0]} + ${brandNames.length - 1} more`;

    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Drops <drops@beednd.com>',
      to: email,
      replyTo: 'hey@beednd.com',
      subject: `You're subscribed to BeeDND deal alerts (${subjectBrand})`,
      html: welcomeTemplate({
        name,
        brandLabel: brandNames.join(', '),
        brandNames: resolved[0]?.id === 'any' ? [] : brandNames,
        categoryLabel: categoryLabels.join(', '),
      }),
    });

    return jsonResponse({ ok: true, brands: brandNames, count: brandNames.length });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to subscribe.' }, 500);
  }
}
