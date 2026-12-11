import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import brandsWatchlist from '../data/brandsWatchlist.json';

function absLogo(url?: string) {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://')) return url;
  return `https://beednd.com${url.startsWith('/') ? '' : '/'}${url}`;
}

export const GET: APIRoute = async () => {
  const [deals, brands] = await Promise.all([
    getCollection('deals', ({ data }) => data.status === 'active'),
    getCollection('brands'),
  ]);

  const brandMap = new Map(brands.map((b) => [b.data.id, b.data]));
  const brandsPayload: Record<string, { n: string; c: string; co: string; l: string }> = {};
  for (const b of brands) {
    brandsPayload[b.data.id] = {
      n: b.data.name,
      c: b.data.categories?.[0] || '',
      co: b.data.country || 'GLOBAL',
      l: absLogo(b.data.logo_url),
    };
  }
  for (const b of brandsWatchlist) {
    if (!brandsPayload[b.id]) {
      brandsPayload[b.id] = {
        n: b.name,
        c: b.category || '',
        co: b.country || 'GLOBAL',
        l: '',
      };
    }
  }

  const sortedDeals = [...deals].sort((a, b) =>
    (b.data.last_verified_at || '').localeCompare(a.data.last_verified_at || '')
  );

  const dealsPayload = sortedDeals.slice(0, 1500).map((d) => {
    const b = brandMap.get(d.data.brand_id);
    return {
      s: d.data.slug,
      t: d.data.title,
      bi: d.data.brand_id,
      bn: b?.name || brandsPayload[d.data.brand_id]?.n || d.data.brand_id,
      c: d.data.category,
      co: d.data.country || 'GLOBAL',
      bg: d.data.badge_text || d.data.discount_value || 'LIVE DEAL',
      cd: d.data.promo_code || '',
      ex: d.data.expires_at ? d.data.expires_at.slice(0, 10) : '',
      lg: absLogo(b?.logo_url),
    };
  });

  return new Response(JSON.stringify({ brands: brandsPayload, deals: dealsPayload }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
