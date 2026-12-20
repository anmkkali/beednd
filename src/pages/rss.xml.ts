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
  const [deals, blogs] = await Promise.all([
    getCollection('deals', ({ data }) => data.status === 'active'),
    getCollection('blog', ({ data }) => data.is_published),
  ]);

  const activeDeals = deals
    .filter((d) => !d.data.end_date || Number.isNaN(Date.parse(d.data.end_date)) || Date.parse(d.data.end_date) >= nowMs)
    .sort((a, b) => b.data.last_verified_at.localeCompare(a.data.last_verified_at))
    .slice(0, 45);

  const recentBlogs = blogs
    .sort((a, b) => b.data.published_date.localeCompare(a.data.published_date))
    .slice(0, 15);

  const items = [
    ...activeDeals.map((d) => ({
      title: d.data.title,
      link: `${SITE}/deals/${d.data.slug}/`,
      description: d.data.short_description,
      pubDate: new Date(d.data.last_verified_at || nowMs).toUTCString(),
    })),
    ...recentBlogs.map((b) => ({
      title: b.data.title,
      link: `${SITE}/blog/${b.slug}/`,
      description: b.data.description,
      pubDate: new Date(b.data.published_date || nowMs).toUTCString(),
    })),
  ].sort((a, b) => Date.parse(b.pubDate) - Date.parse(a.pubDate));

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>BeeDND — Verified Deals, Promo Codes &amp; Guides</title>
    <link>${SITE}/</link>
    <description>Latest verified brand discounts, promo codes, bank card offers, and shopping guides on BeeDND.</description>
    <language>en-us</language>
    <lastBuildDate>${new Date(nowMs).toUTCString()}</lastBuildDate>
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
