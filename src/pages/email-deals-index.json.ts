import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

export const GET: APIRoute = async () => {
  const [deals, brands] = await Promise.all([
    getCollection('deals', ({ data }) => data.status === 'active'),
    getCollection('brands'),
  ]);
  const brandMap = new Map(brands.map((b) => [b.data.id, b.data]));

  const items = deals.slice(0, 600).map((d) => {
    const b = brandMap.get(d.data.brand_id);
    return {
      s: d.data.slug,
      t: d.data.title,
      bi: d.data.brand_id,
      bn: b?.name || d.data.brand_id,
      c: d.data.category,
      bg: d.data.badge_text || d.data.discount_value || 'LIVE DEAL',
      cd: d.data.promo_code || '',
      ex: d.data.expires_at ? d.data.expires_at.slice(0, 10) : '',
    };
  });

  return new Response(JSON.stringify(items), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
