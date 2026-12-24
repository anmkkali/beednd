import { DEAL_TO_AFFILIATE } from '../_deal_routes.js';

function escHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function onRequestGet({ params, request }) {
  const slugPart = Array.isArray(params.slug) ? params.slug[0] : params.slug;
  const rawSlug = String(slugPart || '').replace(/\/+$/, '').toLowerCase();
  const targetUrl = DEAL_TO_AFFILIATE[rawSlug];

  if (!targetUrl) {
    const origin = new URL(request.url).origin;
    return new Response(null, {
      status: 302,
      headers: {
        Location: `${origin}/brands/`,
        'X-Robots-Tag': 'noindex, nofollow',
      },
    });
  }

  const safeUrl = escHtml(targetUrl);
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <meta http-equiv="refresh" content="0; url=${safeUrl}" />
    <meta name="robots" content="noindex, nofollow" />
    <title>Redirecting to the store</title>
    <style>
      body { margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center; font-family: system-ui, sans-serif; background: #f5f4ef; color: #141413; }
      a { color: inherit; }
    </style>
  </head>
  <body>
    <p>Taking you to the store. If nothing happens, <a href="${safeUrl}" rel="nofollow sponsored noopener">continue here</a>.</p>
  </body>
</html>`;

  return new Response(html, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      'Cache-Control': 'public, max-age=3600',
    },
  });
}
