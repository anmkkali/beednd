import { jsonResponse, sendResendEmail } from './_resend.js';
import { dealAlertTemplate, relatedDealsDigestTemplate, welcomeTemplate } from './_templates.js';

const CAT_LABELS = {
  'clothing-fashion': 'Fashion',
  footwear: 'Footwear',
  'kids-baby': 'Kids & Baby',
  'ai-tools': 'AI Tools',
  'tech-electronics': 'Tech & Electronics',
  'beauty-wellness': 'Beauty & Wellness',
  'food-dining': 'Food & Dining',
  'health-labs': 'Health',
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

function resolveBrandFromIndex(indexData, brand, detailMap) {
  if (!brand || brand === 'any') return { id: 'any', brandName: 'all top brands', category: '', country: '' };
  const detail = detailMap?.get(brand);
  const info = indexData?.brands?.[brand];
  return {
    id: brand,
    brandName: detail?.name || info?.n || brand,
    category: detail?.category || info?.c || '',
    country: detail?.country || info?.co || '',
  };
}

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const name = String(body.name || '').trim().slice(0, 120);
    const rawEmail = String(body.email || '').trim().toLowerCase().slice(0, 180);
    const whatsapp = String(body.whatsapp || '').replace(/[^\d+]/g, '').slice(0, 20);
    const selectedCategory = String(body.category || '').trim().slice(0, 60);
    const cleanSelectedCategory = selectedCategory && selectedCategory !== 'all' ? selectedCategory : '';
    const subscriberCountry = String(body.country || '').trim().toUpperCase().slice(0, 10);
    const rawInterests = String(body.interests || '').trim().slice(0, 260);
    const interests = subscriberCountry ? `country:${subscriberCountry}${rawInterests ? `, ${rawInterests}` : ''}` : rawInterests;
    const page = String(body.page || '').trim().slice(0, 400);

    const hasValidEmail = /^\S+@\S+\.\S+$/.test(rawEmail);
    const hasValidWhatsapp = /^\+?\d{8,15}$/.test(whatsapp);

    if (!name || (!hasValidEmail && !hasValidWhatsapp)) {
      return jsonResponse({ error: 'Valid name and at least an email or WhatsApp number are required.' }, 400);
    }

    const dbEmailKey = hasValidEmail ? rawEmail : `wa:${whatsapp}`;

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

    const detailMap = new Map();
    if (Array.isArray(body.brandDetails)) {
      for (const item of body.brandDetails) {
        if (item?.id) {
          detailMap.set(String(item.id).trim(), {
            name: String(item.name || '').trim(),
            category: String(item.category || '').trim(),
            country: String(item.country || '').trim().toUpperCase(),
          });
        }
      }
    }

    const indexData = await fetchDealsIndex();
    const resolved = brandIds.map((id) => resolveBrandFromIndex(indexData, id, detailMap));
    const now = new Date().toISOString();

    if (env.DB) {
      for (const item of resolved) {
        const effectiveCategory = item.category || cleanSelectedCategory;
        await env.DB.prepare(
          `INSERT INTO subscribers (name, email, whatsapp, brand, category, interests, page, created_at)
           VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
           ON CONFLICT(email, brand) DO UPDATE SET
             name = excluded.name,
             whatsapp = COALESCE(NULLIF(excluded.whatsapp, ''), subscribers.whatsapp),
             category = COALESCE(NULLIF(excluded.category, ''), subscribers.category),
             interests = COALESCE(NULLIF(excluded.interests, ''), subscribers.interests),
             page = excluded.page`
        )
          .bind(name, dbEmailKey, whatsapp, item.id, effectiveCategory, interests, page, now)
          .run();
      }
    }

    const brandNames = resolved.map((r) => r.brandName);
    const categoryLabels = Array.from(
      new Set(resolved.map((r) => CAT_LABELS[r.category || cleanSelectedCategory]).filter(Boolean))
    );
    const subjectBrand =
      brandNames.length === 1
        ? brandNames[0]
        : `${brandNames[0]} + ${brandNames.length - 1} more`;

    if (hasValidEmail) {
      await sendResendEmail(env.RESEND_API_KEY, {
        from: 'BeeDND Drops <drops@beednd.com>',
        to: rawEmail,
        replyTo: 'hey@beednd.com',
        subject: `You're subscribed to BeeDND deal alerts (${subjectBrand})`,
        html: welcomeTemplate({
          name,
          brandLabel: brandNames.join(', '),
          brandNames: resolved[0]?.id === 'any' ? [] : brandNames,
          categoryLabel: categoryLabels.join(', '),
        }),
      });
      // Relevant follow-up deals (matching subscribed brands / category / country) are sent 6-7 hours later by admin-tasks digest.
    }

    if (hasValidWhatsapp && env.WHATSAPP_TOKEN && env.WHATSAPP_PHONE_NUMBER_ID) {
      try {
        const toWa = whatsapp.replace(/^\+/, '');
        await fetch(`https://graph.facebook.com/v21.0/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${env.WHATSAPP_TOKEN}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            to: toWa,
            type: 'template',
            template: {
              name: env.WHATSAPP_TEMPLATE_NAME || 'hello_world',
              language: { code: 'en_US' },
            },
          }),
        });
      } catch {}
    }

    return jsonResponse({ ok: true, brands: brandNames, count: brandNames.length, hasEmail: hasValidEmail, hasWhatsapp: hasValidWhatsapp });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to subscribe.' }, 500);
  }
}
