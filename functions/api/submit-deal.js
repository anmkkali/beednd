import { esc, jsonResponse, sendResendEmail } from './_resend.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const title = String(body.title || '').trim().slice(0, 220);
    const details = String(body.details || '').trim().slice(0, 2000);
    const claimUrl = String(body.claim_url || '').trim().slice(0, 500);
    const sourceUrl = String(body.source_url || '').trim().slice(0, 500);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
    const page = String(body.page || '').trim().slice(0, 400);

    const isUrl = (u) => /^https?:\/\/\S+\.\S+/.test(u);
    if (!title || !details || !isUrl(claimUrl) || !/^\S+@\S+\.\S+$/.test(email)) {
      return jsonResponse({ error: 'Please provide title, details, valid claim link and email.' }, 400);
    }
    if (sourceUrl && !isUrl(sourceUrl)) {
      return jsonResponse({ error: 'Deal page link must start with http:// or https://' }, 400);
    }

    const token = crypto.randomUUID();
    const now = new Date().toISOString();
    let submissionId = 0;

    if (env.DB) {
      const insertRes = await env.DB.prepare(
        `INSERT INTO deal_submissions (title, details, claim_url, source_url, email, page, status, token, created_at)
         VALUES (?1, ?2, ?3, ?4, ?5, ?6, 'pending', ?7, ?8)`
      )
        .bind(title, details, claimUrl, sourceUrl, email, page, token, now)
        .run();
      submissionId = insertRes.meta?.last_row_id || 0;
    }

    const verifyUrl = `https://beednd.com/api/verify-deal?id=${encodeURIComponent(String(submissionId))}&token=${encodeURIComponent(token)}`;

    // 1. Notify BeeDND review inbox (nectar@beednd.com -> beedndeals@gmail.com)
    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Nectar <nectar@beednd.com>',
      to: 'nectar@beednd.com',
      replyTo: email,
      subject: `[Deal Submission #${submissionId}] ${title}`,
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111;">
          <h2 style="margin:0 0 12px;">New Deal Submitted for Review</h2>
          <p><strong>Title:</strong> ${esc(title)}</p>
          <p><strong>Submitted by:</strong> ${esc(email)}</p>
          <p><strong>Claim Link:</strong> <a href="${esc(claimUrl)}">${esc(claimUrl)}</a></p>
          ${sourceUrl ? `<p><strong>Source Link:</strong> <a href="${esc(sourceUrl)}">${esc(sourceUrl)}</a></p>` : ''}
          <p><strong>Details:</strong><br/>${esc(details).replace(/\n/g, '<br/>')}</p>
          ${
            submissionId
              ? `<p style="margin-top:24px;">
                  <a href="${esc(verifyUrl)}" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:12px 20px;border-radius:4px;font-weight:700;">
                    Mark Deal Live &amp; Notify Submitter
                  </a>
                </p>`
              : ''
          }
        </div>
      `,
    });

    // 2. Confirm receipt to submitter
    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Nectar <nectar@beednd.com>',
      to: email,
      replyTo: 'nectar@beednd.com',
      subject: `We received your deal submission: ${title}`,
      html: `
        <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111;">
          <h2 style="margin:0 0 12px;">Thanks for sharing a deal on BeeDND!</h2>
          <p style="line-height:1.6;color:#333;">
            We received your submission: <strong>${esc(title)}</strong>.
          </p>
          <p style="line-height:1.6;color:#333;">
            Our team will verify the offer details and send you an email as soon as it goes live on BeeDND.
          </p>
        </div>
      `,
    });

    return jsonResponse({ ok: true, id: submissionId });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to submit deal.' }, 500);
  }
}
