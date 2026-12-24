import { DEAL_TO_BRAND } from '../_deal_routes.js';

export async function onRequestGet({ params, request }) {
  const slugPart = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const rawSlug = String(slugPart || '').replace(/\/+$/, '').toLowerCase();
  const origin = new URL(request.url).origin;
  const brandSlug = DEAL_TO_BRAND[rawSlug];
  const target = brandSlug
    ? `${origin}/brands/${encodeURIComponent(brandSlug)}/#offer-${encodeURIComponent(rawSlug)}`
    : `${origin}/brands/`;

  return new Response(null, {
    status: 301,
    headers: {
      Location: target,
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
