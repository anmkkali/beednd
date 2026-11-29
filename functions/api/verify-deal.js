import { esc, sendResendEmail } from './_resend.js';

function htmlPage(title, bodyHtml, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>${esc(title)}</title></head>` +
      `<body style="font-family:system-ui,-apple-system,sans-serif;max-width:540px;margin:60px auto;padding:24px;color:#111;">${bodyHtml}</body></html>`,
    { status, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
  );
}

export async function onRequestGet({ request, env }) {
  try {
    const url = new URL(request.url);
    const id = Number(url.searchParams.get('id') || '0');
    const token = String(url.searchParams.get('token') || '').trim();

    if (!id || !token || !env.DB) {
      return htmlPage('Invalid Request', '<h2>Invalid verification link</h2><p>Missing deal id or token.</p>', 400);
    }

    const row = await env.DB.prepare('SELECT id, title, claim_url, email, status, token FROM deal_submissions WHERE id = ?1')
      .bind(id)
      .first();

    if (!row || row.token !== token) {
      return htmlPage('Unauthorized', '<h2>Invalid or expired link</h2><p>This verification link does not match.</p>', 403);
    }

    if (row.status === 'live') {
      return htmlPage(
        'Already Notified',
        `<h2>Already marked live</h2><p><strong>${esc(row.title)}</strong> was already verified and ${esc(row.email)} was notified.</p>`
      );
    }

    await env.DB.prepare("UPDATE deal_submissions SET status = 'live' WHERE id = ?1").bind(id).run();

    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Nectar <nectar@beednd.com>',
      to: row.email,
      replyTo: 'nectar@beednd.com',
      subject: `Your deal is now live on BeeDND: ${row.title}`,
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111;">
          <h2 style="margin:0 0 12px;">Great news — your deal is verified &amp; live!</h2>
          <p style="line-height:1.6;color:#333;">
            Your submitted deal <strong>${esc(row.title)}</strong> has been verified and is now live on BeeDND.
          </p>
          <p style="margin-top:24px;">
            <a href="https://beednd.com/" style="display:inline-block;background:#111;color:#fff;text-decoration:none;padding:10px 18px;border-radius:4px;font-weight:600;">View on BeeDND</a>
          </p>
        </div>
      `,
    });

    return htmlPage(
      'Deal Verified & Submitter Notified',
      `<h2>Deal marked live!</h2><p><strong>${esc(row.title)}</strong> is now marked live, and an email notification was sent to <strong>${esc(row.email)}</strong> from <code>nectar@beednd.com</code>.</p>`
    );
  } catch (err) {
    return htmlPage('Error', `<h2>Something went wrong</h2><p>${esc(err?.message || 'Unknown error')}</p>`, 500);
  }
}
