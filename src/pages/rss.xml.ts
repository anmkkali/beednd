import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const SITE = 'https://beednd.com';

const escXml = (v: string) =>
  String(v || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');

export const GET: APIRoute = async () => {
  const nowMs = Date.now();
  const [deals, blogs, brands] = await Promise.all([
    getCollection('deals', ({ data }) => data.status === 'active'),
    getCollection('blog', ({ data }) => data.is_published),
    getCollection('brands'),
  ]);

  const activeDeals = deals
    .filter((d) => !d.data.end_date || Number.isNaN(Date.parse(d.data.end_date)) || Date.parse(d.data.end_date) >= nowMs)
    .sort((a, b) => b.data.last_verified_at.localeCompare(a.data.last_verified_at));

  const activeBrandIds = new Set(activeDeals.map((d) => d.data.brand_id));
  const activeBrands = brands.filter((b) => activeBrandIds.has(b.data.id));

  const nowUtc = new Date(nowMs).toUTCString();
  const coreHubs = [
    { title: 'BeeDND — Verified Global Deals, Promo Codes & Store Sales', link: `${SITE}/`, description: 'Live verified discounts, promo codes, bank card offers, and AI free trials across 18+ countries.', pubDate: nowUtc },
    { title: 'Verified Brand Discounts — BeeDND', link: `${SITE}/discounts/`, description: 'Active percentage-off brand discounts and seasonal markdowns verified on official stores.', pubDate: nowUtc },
    { title: 'Verified Promo Codes — BeeDND', link: `${SITE}/promo-codes/`, description: 'Working promo codes and coupon codes verified directly from official brand stores.', pubDate: nowUtc },
    { title: 'Trending Discounts & Deals — BeeDND', link: `${SITE}/trending/`, description: 'Most popular and trending verified brand discounts and limited-time offers.', pubDate: nowUtc },
    { title: 'Free Trials & AI Tool Deals — BeeDND', link: `${SITE}/free-trials/`, description: 'Verified free trials, starter credits, and annual software promo codes.', pubDate: nowUtc },
    { title: 'All Verified Brands — BeeDND', link: `${SITE}/brands/`, description: 'Browse hundreds of verified brands with live offers matched to your country.', pubDate: nowUtc },
    { title: 'Bank & Card Deals Hub — BeeDND', link: `${SITE}/banks/`, description: 'Instant credit & debit card discounts across major banks.', pubDate: nowUtc },
    { title: 'Shopping Guides & Blog — BeeDND', link: `${SITE}/blog/`, description: 'Editorial shopping guides, seasonal sale breakdowns, and AI tool reviews.', pubDate: nowUtc },
  ];

  const items = [
    ...coreHubs,
    ...activeDeals.map((d) => ({
      title: d.data.title,
      link: `${SITE}/brands/${d.data.brand_id}/#offer-${d.data.slug}`,
      description: d.data.short_description,
      pubDate: new Date(d.data.last_verified_at || nowMs).toUTCString(),
    })),
    ...blogs.map((b) => ({
      title: b.data.title,
      link: `${SITE}/blog/${b.slug}/`,
      description: b.data.description,
      pubDate: new Date(b.data.published_date || nowMs).toUTCString(),
    })),
    ...activeBrands.map((br) => ({
      title: `${br.data.name} Promo Codes & Verified Deals`,
      link: `${SITE}/brands/${br.data.slug}/`,
      description: br.data.short_bio || `Verified ${br.data.name} discounts and promo codes on BeeDND.`,
      pubDate: nowUtc,
    })),
  ].sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>BeeDND — Complete Deals, Brands, Bank Offers &amp; Guides Feed</title>
    <link>${SITE}/</link>
    <description>All live verified discounts, promo codes, brand hubs, bank card offers, and shopping guides across BeeDND.</description>
    <language>en-us</language>
    <lastBuildDate>${nowUtc}</lastBuildDate>
    <atom:link href="${SITE}/rss.xml" rel="self" type="application/rss+xml" />
${items
  .map(
    (item) => `    <item>
      <title>${escXml(item.title)}</title>
      <link>${escXml(item.link)}</link>
      <guid isPermaLink="true">${escXml(item.link)}</guid>
      <pubDate>${item.pubDate}</pubDate>
      <description>${escXml(item.description)}</description>
    </item>`
  )
  .join('\n')}
  </channel>
</rss>`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' },
  });
};
