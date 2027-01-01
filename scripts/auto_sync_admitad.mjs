import fs from 'node:fs';
import path from 'node:path';

const ADMITAD_CLIENT_ID = (process.env.ADMITAD_CLIENT_ID || '').trim();
const ADMITAD_BASE64_HEADER = (process.env.ADMITAD_BASE64_HEADER || '').trim();
const WEBSITE_ID = process.env.ADMITAD_WEBSITE_ID || '3031368';

const BRAND_BY_CAMPAIGN = {
  33090: { brand_id: 'casetify', domain: 'casetify.com', category: 'tech-electronics', country: 'GLOBAL' },
  23486: { brand_id: 'parallels', domain: 'parallels.com', category: 'ai-tools', country: 'GLOBAL' },
  25001: { brand_id: 'movavi', domain: 'movavi.com', category: 'ai-tools', country: 'GLOBAL' },
  25369: { brand_id: 'vevor', domain: 'vevor.com', category: 'groceries-essentials', country: 'US' },
  15467: { brand_id: 'geekbuying', domain: 'geekbuying.com', category: 'tech-electronics', country: 'GLOBAL' },
  24118: { brand_id: 'nubia', domain: 'intl.nubia.com', category: 'tech-electronics', country: 'GB' },
  44814: { brand_id: 'global-yo', domain: 'globalyo.com', category: 'travel-lifestyle', country: 'GLOBAL' },
  17970: { brand_id: 'glasseslit', domain: 'glasseslit.com', category: 'clothing-fashion', country: 'GLOBAL' },
  24073: { brand_id: 'gshopper', domain: 'gshopper.com', category: 'tech-electronics', country: 'GLOBAL' },
  98967: { brand_id: 'openhagen', domain: 'openhagen.com', category: 'tech-electronics', country: 'GLOBAL' },
  113984: { brand_id: 'sitpack', domain: 'sitpack.com', category: 'travel-lifestyle', country: 'GLOBAL' },
  102186: { brand_id: 'drippy-custom', domain: 'drippycustom.com', category: 'footwear', country: 'US' },
  24295: { brand_id: 'stylewe', domain: 'stylewe.com', category: 'clothing-fashion', country: 'US' },
  23964: { brand_id: 'italojewelry', domain: 'italojewelry.com', category: 'clothing-fashion', country: 'US' },
  24286: { brand_id: 'justfashionnow', domain: 'justfashionnow.com', category: 'clothing-fashion', country: 'GLOBAL' },
  24287: { brand_id: 'noracora', domain: 'noracora.com', category: 'clothing-fashion', country: 'GLOBAL' },
  18336: { brand_id: 'chicme', domain: 'chicme.com', category: 'clothing-fashion', country: 'GLOBAL' },
  38910: { brand_id: 'allegra-k', domain: 'allegra-k.com', category: 'clothing-fashion', country: 'GLOBAL' },
  27495: { brand_id: 'nadula', domain: 'nadula.com', category: 'beauty-wellness', country: 'US' },
  22264: { brand_id: 'bath-and-body-works-ae', domain: 'bathandbodyworks.ae', category: 'beauty-wellness', country: 'AE' },
  20375: { brand_id: 'the-luxury-closet', domain: 'theluxurycloset.com', category: 'clothing-fashion', country: 'AE' },
  26025: { brand_id: 'g-star-raw', domain: 'g-star.com', category: 'clothing-fashion', country: 'GB' },
  26773: { brand_id: 'suunto', domain: 'suunto.com', category: 'tech-electronics', country: 'GLOBAL' },
  6115: { brand_id: 'aliexpress', domain: 'aliexpress.com', category: 'tech-electronics', country: 'GLOBAL' },
  36687: { brand_id: 'reebok', domain: 'reebok.ae', category: 'footwear', country: 'AE' },
  23157: { brand_id: 'wondershare', domain: 'wondershare.com', category: 'ai-tools', country: 'GLOBAL' },
  23441: { brand_id: 'forest-essentials', domain: 'forestessentialsindia.com', category: 'beauty-wellness', country: 'IN' },
  45941: { brand_id: 'ccleaner', domain: 'ccleaner.com', category: 'tech-electronics', country: 'GLOBAL' },
  76891: { brand_id: 'elementor', domain: 'elementor.com', category: 'ai-tools', country: 'GLOBAL' },
  24808: { brand_id: 'govee', domain: 'govee.com', category: 'tech-electronics', country: 'US' },
  25572: { brand_id: 'hacoo', domain: 'hacoo.com', category: 'clothing-fashion', country: 'GLOBAL' },
  22328: { brand_id: 'lenovo-india', domain: 'lenovo.com', category: 'tech-electronics', country: 'IN' },
  20543: { brand_id: 'redmagic', domain: 'redmagic.gg', category: 'tech-electronics', country: 'GLOBAL' },
  127037: { brand_id: 'notta-ai', domain: 'notta.ai', category: 'ai-tools', country: 'GLOBAL' },
  20881: { brand_id: 'alibaba', domain: 'alibaba.com', category: 'tech-electronics', country: 'GLOBAL' },
  23841: { brand_id: 'invideo-ai', domain: 'invideo.io', category: 'ai-tools', country: 'GLOBAL' },
  27912: { brand_id: 'clarks-ae', domain: 'clarks.ae', category: 'footwear', country: 'AE' },
};

const slugify = (s) =>
  String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 56);

async function main() {
  if (!ADMITAD_CLIENT_ID || !ADMITAD_BASE64_HEADER) {
    console.log('ADMITAD_CLIENT_ID or ADMITAD_BASE64_HEADER not set; skipping Admitad API sync.');
    return;
  }

  const tokRes = await fetch('https://api.admitad.com/token/', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${ADMITAD_BASE64_HEADER}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: ADMITAD_CLIENT_ID,
      scope: 'advcampaigns advcampaigns_for_website websites coupons coupons_for_website deeplink_generator statistics',
    }).toString(),
  });
  const tok = await tokRes.json();
  if (!tok.access_token) {
    console.error('Admitad auth failed:', tok);
    process.exit(1);
  }

  const coupRes = await fetch(`https://api.admitad.com/coupons/website/${WEBSITE_ID}/?limit=500`, {
    headers: { Authorization: `Bearer ${tok.access_token}` },
  });
  const coup = await coupRes.json();
  const dealsDir = path.join(process.cwd(), 'src/content/deals');
  const existingFiles = new Set(fs.readdirSync(dealsDir));
  const existingCodesByBrand = new Set();
  for (const f of existingFiles) {
    if (!f.endsWith('.json')) continue;
    try {
      const d = JSON.parse(fs.readFileSync(path.join(dealsDir, f), 'utf8'));
      if (d.brand_id && d.promo_code) existingCodesByBrand.add(`${d.brand_id}|${String(d.promo_code).toUpperCase()}`);
    } catch {}
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  let added = 0;

  for (const cp of coup.results || []) {
    const meta = BRAND_BY_CAMPAIGN[cp.campaign?.id];
    if (!meta || !cp.goto_link) continue;
    if (!fs.existsSync(path.join(process.cwd(), 'src/content/brands', `${meta.brand_id}.json`))) continue;

    const endMs = cp.date_end ? Date.parse(cp.date_end) : NaN;
    if (!Number.isNaN(endMs) && endMs < nowMs) continue;

    const rawCode = String(cp.promocode || '').trim();
    const code = rawCode && !/not\s*required|none/i.test(rawCode) ? rawCode : undefined;
    if (code && existingCodesByBrand.has(`${meta.brand_id}|${code.toUpperCase()}`)) continue;
    if (!code && !cp.discount) continue;

    const cleanName = String(cp.short_name || cp.name || '').replace(/\s+/g, ' ').trim();
    if (!cleanName || /\[weekly recommendation\]/i.test(cleanName)) continue;

    const slug = slugify(`${meta.brand_id}-${code || cleanName}`);
    if (!slug || existingFiles.has(`${slug}.json`)) continue;

    const pctMatch = String(cp.discount || cleanName).match(/(\d+)\s*%/);
    const pct = pctMatch ? Number(pctMatch[1]) : undefined;
    const badge = code ? `${cp.discount || 'Offer'} · ${code}` : String(cp.discount || 'Verified Offer');

    const dealDoc = {
      id: slug,
      slug,
      title: `${meta.brand_id.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}: ${cleanName}${code ? ` (Code ${code})` : ''}`,
      short_description: `${cleanName} — verified Admitad offer${code ? ` using promo code ${code}` : ''}.`,
      brand_id: meta.brand_id,
      country: meta.country,
      cities: [],
      areas: [],
      branch_info: [],
      category: meta.category,
      deal_type: code ? 'promo-code' : 'store-sale',
      channels: ['online'],
      discount_type: 'percentage',
      discount_value: badge.toUpperCase().slice(0, 28),
      badge_text: badge.slice(0, 28),
      ...(pct ? { numeric_discount_percent: pct } : {}),
      ...(code ? { promo_code: code } : {}),
      terms_and_conditions: [
        'Auto-synced verified Admitad coupon offer.',
        code ? `Apply promo code ${code} at checkout.` : 'Discount applies automatically on qualifying items.',
      ],
      start_date: nowIso,
      end_date: cp.date_end ? new Date(endMs).toISOString() : null,
      source_url: `https://${meta.domain}/`,
      affiliate_url: cp.goto_link,
      last_verified_at: nowIso,
      status: 'active',
      is_trending: Boolean(pct && pct >= 15),
      is_coming_soon: false,
      limited_time: Boolean(cp.date_end),
      offer_kind: code ? 'promo' : 'discount',
      image: {
        src: `https://www.google.com/s2/favicons?domain=${meta.domain}&sz=128`,
        alt: cleanName,
      },
      tags: [meta.brand_id, 'admitad-verified'],
    };

    fs.writeFileSync(path.join(dealsDir, `${slug}.json`), JSON.stringify(dealDoc, null, 2) + '\n');
    existingFiles.add(`${slug}.json`);
    if (code) existingCodesByBrand.add(`${meta.brand_id}|${code.toUpperCase()}`);
    added++;
    if (added >= 20) break;
  }

  console.log(`Admitad auto-sync complete: added ${added} new verified coupon deals.`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
