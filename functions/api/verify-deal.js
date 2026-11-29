import { esc, jsonResponse, sendResendEmail } from './_resend.js';
import { dealLiveTemplate, dealRejectedTemplate } from './_templates.js';

function htmlPage(title, bodyHtml, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(title)}</title></head>` +
      `<body style="font-family:system-ui,-apple-system,sans-serif;max-width:540px;margin:60px auto;padding:24px;color:#111;">${bodyHtml}</body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

async function handleVerify({ id, token, action, reason, dealUrl, badgeText, brandName, code, env, wantsJson }) {
  if (!id || !env.DB) {
    return wantsJson ? jsonResponse({ error: 'Missing id or DB' }, 400) : htmlPage('Invalid Request', '<h2>Invalid verification link</h2>', 400);
  }

  const row = await env.DB.prepare('SELECT id, title, claim_url, email, status, token FROM deal_submissions WHERE id = ?1')
    .bind(id)
    .first();

  if (!row || row.token !== token) {
    return wantsJson ? jsonResponse({ error: 'Unauthorized' }, 403) : htmlPage('Unauthorized', '<h2>Invalid or expired link</h2>', 403);
  }

  if (row.status !== 'pending') {
    return wantsJson
      ? jsonResponse({ ok: true, already: row.status })
      : htmlPage('Already Processed', `<h2>Already ${esc(row.status)}</h2><p><strong>${esc(row.title)}</strong> was already processed.</p>`);
  }

  const nextStatus = action === 'reject' ? 'rejected' : 'live';
  await env.DB.prepare('UPDATE deal_submissions SET status = ?1 WHERE id = ?2').bind(nextStatus, id).run();

  if (nextStatus === 'live') {
    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Nectar <nectar@beednd.com>',
      to: row.email,
      replyTo: 'nectar@beednd.com',
      subject: `Your deal is now live on BeeDND: ${row.title}`,
      html: dealLiveTemplate({
        title: row.title,
        brandName: brandName || 'BeeDND Verified',
        badgeText: badgeText || 'VERIFIED LIVE',
        code: code || '',
        dealUrl: dealUrl || 'https://beednd.com/',
      }),
    });
  } else {
    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Nectar <nectar@beednd.com>',
      to: row.email,
      replyTo: 'nectar@beednd.com',
      subject: `Verification update for your BeeDND deal: ${row.title}`,
      html: dealRejectedTemplate({ title: row.title, reason }),
    });
  }

  return wantsJson
    ? jsonResponse({ ok: true, status: nextStatus, email: row.email })
    : htmlPage(
        `Deal ${nextStatus}`,
        `<h2>Deal marked ${esc(nextStatus)}!</h2><p><strong>${esc(row.title)}</strong> was marked <strong>${esc(nextStatus)}</strong> and <strong>${esc(row.email)}</strong> has been notified.</p>`
      );
}

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    return await handleVerify({
      id: Number(url.searchParams.get('id') || '0'),
      token: String(url.searchParams.get('token') || '').trim(),
      action: String(url.searchParams.get('action') || 'approve').trim(),
      reason: String(url.searchParams.get('reason') || '').trim(),
      dealUrl: String(url.searchParams.get('deal_url') || '').trim(),
      badgeText: String(url.searchParams.get('badge') || '').trim(),
      brandName: String(url.searchParams.get('brand') || '').trim(),
      code: String(url.searchParams.get('code') || '').trim(),
      env,
      wantsJson: false,
    });
  } catch (err) {
    return htmlPage('Error', `<h2>Something went wrong</h2><p>${esc(err?.message || 'Unknown error')}</p>`, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    const auth = request.headers.get('Authorization') || '';
    const expected = env.ADMIN_SECRET ? `Bearer ${env.ADMIN_SECRET}` : '';
    const body = await request.json();
    if (!expected || auth !== expected) {
      return jsonResponse({ error: 'Unauthorized' }, 401);
    }
    return await handleVerify({
      id: Number(body.id || 0),
      token: String(body.token || '').trim(),
      action: String(body.action || 'approve').trim(),
      reason: String(body.reason || '').trim(),
      dealUrl: String(body.deal_url || '').trim(),
      badgeText: String(body.badge || '').trim(),
      brandName: String(body.brand || '').trim(),
      code: String(body.code || '').trim(),
      env,
      wantsJson: true,
    });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed' }, 500);
  }
}
