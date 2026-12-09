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
    const rawEmail = String(body.email || '').trim().toLowerCase().slice(0, 180);
    const whatsapp = String(body.whatsapp || '').replace(/[^\d+]/g, '').slice(0, 20);
    const selectedCategory = String(body.category || '').trim().slice(0, 60);
    const cleanSelectedCategory = selectedCategory && selectedCategory !== 'all' ? selectedCategory : '';
    const interests = String(body.interests || '').trim().slice(0, 300);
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

    const indexData = await fetchDealsIndex();
    const resolved = brandIds.map((id) => resolveBrandFromIndex(indexData, id));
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

      // Same-day instant drop: send exact brand deal if live, otherwise relevant category / top live deals
      try {
        const allDeals = indexData?.deals || [];
        const primary = resolved[0];
        const exactDeals = primary && primary.id !== 'any' ? allDeals.filter((d) => d.bi === primary.id) : [];
        if (exactDeals.length > 0) {
          const d = exactDeals[0];
          await sendResendEmail(env.RESEND_API_KEY, {
            from: 'BeeDND Drops <drops@beednd.com>',
            to: rawEmail,
            replyTo: 'hey@beednd.com',
            subject: `${d.bn}: ${d.t} (${d.bg || 'LIVE DEAL'})`,
            html: dealAlertTemplate({
              name,
              brandName: d.bn,
              logoUrl: d.lg,
              title: d.t,
              badgeText: d.bg,
              code: d.cd,
              dealUrl: `https://beednd.com/deals/${d.s}/`,
              expiresText: d.ex ? `Ends ${d.ex}` : '',
            }),
          });
        } else if (allDeals.length > 0) {
          const targetCat = primary?.category || cleanSelectedCategory;
          const pool = targetCat ? allDeals.filter((d) => d.c === targetCat && d.bi !== primary?.id) : allDeals;
          const unique = [];
          const seen = new Set();
          for (const d of pool.length ? pool : allDeals) {
            if (unique.length >= 3) break;
            if (!seen.has(d.bi)) {
              seen.add(d.bi);
              unique.push(d);
            }
          }
          if (unique.length > 0) {
            const catLabel = CAT_LABELS[targetCat] || 'Top Verified';
            const subBrand = primary && primary.id !== 'any' ? primary.brandName : 'All Big Brands';
            await sendResendEmail(env.RESEND_API_KEY, {
              from: 'BeeDND Drops <drops@beednd.com>',
              to: rawEmail,
              replyTo: 'hey@beednd.com',
              subject:
                primary && primary.id !== 'any'
                  ? `Live ${catLabel} deals while we watch ${subBrand}`
                  : `Today's top ${catLabel} deals on BeeDND`,
              html: relatedDealsDigestTemplate({
                name,
                subscribedBrand: subBrand,
                categoryLabel: catLabel,
                deals: unique,
              }),
            });
          }
        }
      } catch {}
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
