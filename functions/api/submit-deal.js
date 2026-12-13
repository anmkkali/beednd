import { esc, jsonResponse, sendResendEmail } from './_resend.js';
import { submissionReceivedTemplate } from './_templates.js';
import { validateRealEmail } from './_email_guard.js';

export async function onRequestPost({ request, env }) {
  try {
    const body = await request.json();
    const title = String(body.title || '').trim().slice(0, 220);
    const country = String(body.country || 'Global / Worldwide').trim().slice(0, 100);
    const rawDetails = String(body.details || '').trim().slice(0, 1880);
    const details = country ? `Country / Market: ${country}\n${rawDetails}` : rawDetails;
    const claimUrl = String(body.claim_url || '').trim().slice(0, 500);
    const sourceUrl = String(body.source_url || '').trim().slice(0, 500);
    const email = String(body.email || '').trim().toLowerCase().slice(0, 180);
    const page = String(body.page || '').trim().slice(0, 400);

    const isUrl = (u) => /^https?:\/\/\S+\.\S+/.test(u);
    if (!title || !details || !isUrl(claimUrl) || !/^\S+@\S+\.\S+$/.test(email)) {
      return jsonResponse({ error: 'Please provide title, details, valid claim link and email.' }, 400);
    }
    const emailCheck = await validateRealEmail(email);
    if (!emailCheck.ok) {
      return jsonResponse({ error: emailCheck.error }, 400);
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

    const approveUrl = `https://beednd.com/api/verify-deal?id=${encodeURIComponent(String(submissionId))}&token=${encodeURIComponent(token)}&action=approve`;
    const rejectUrl = `https://beednd.com/api/verify-deal?id=${encodeURIComponent(String(submissionId))}&token=${encodeURIComponent(token)}&action=reject`;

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
          <p><strong>Country / Market:</strong> ${esc(country)}</p>
          <p><strong>Submitted by:</strong> ${esc(email)}</p>
          <p><strong>Claim Link:</strong> <a href="${esc(claimUrl)}">${esc(claimUrl)}</a></p>
          ${sourceUrl ? `<p><strong>Source Link:</strong> <a href="${esc(sourceUrl)}">${esc(sourceUrl)}</a></p>` : ''}
          <p><strong>Details:</strong><br/>${esc(details).replace(/\n/g, '<br/>')}</p>
          ${
            submissionId
              ? `<p style="margin-top:24px;">
                  <a href="${esc(approveUrl)}" style="display:inline-block;background:#16a34a;color:#fff;text-decoration:none;padding:11px 18px;border-radius:4px;font-weight:700;margin-right:8px;">
                    Mark Live &amp; Notify Submitter
                  </a>
                  <a href="${esc(rejectUrl)}" style="display:inline-block;background:#dc2626;color:#fff;text-decoration:none;padding:11px 18px;border-radius:4px;font-weight:700;">
                    Reject &amp; Notify Issues
                  </a>
                </p>`
              : ''
          }
        </div>
      `,
    });

    // 2. Branded editorial confirmation to submitter (1-24 hours review notice)
    await sendResendEmail(env.RESEND_API_KEY, {
      from: 'BeeDND Nectar <nectar@beednd.com>',
      to: email,
      replyTo: 'nectar@beednd.com',
      subject: `We received your deal submission: ${title}`,
      html: submissionReceivedTemplate({ title }),
    });

    return jsonResponse({ ok: true, id: submissionId });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Failed to submit deal.' }, 500);
  }
}
