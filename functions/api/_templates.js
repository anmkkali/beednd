import { esc } from './_resend.js';

function renderEmailShell({ preheader, eyebrow, title, bodyHtml, footerNote }) {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${esc(title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#F4F3EF;color:#111318;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader || title)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F4F3EF;padding:28px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;background-color:#FAFAF8;border:1px solid #E2DFD7;">
          <!-- Top Brand Bar -->
          <tr>
            <td style="padding:18px 28px;border-bottom:1px solid #E2DFD7;background-color:#111318;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <a href="https://beednd.com/" style="text-decoration:none;color:#FAFAF8;font-family:Georgia,'Times New Roman',serif;font-size:20px;font-weight:700;letter-spacing:0.06em;">
                      BEE<span style="color:#F59E0B;">DND</span>
                    </a>
                  </td>
                  <td align="right" style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#A1A1AA;">
                    Verified Deals &amp; Drops
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:30px 28px;">
              ${
                eyebrow
                  ? `<p style="margin:0 0 10px;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;color:#B45309;">${esc(eyebrow)}</p>`
                  : ''
              }
              <h1 style="margin:0 0 16px;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:1.2;font-weight:400;color:#111318;">
                ${esc(title)}
              </h1>
              ${bodyHtml}
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 28px;border-top:1px solid #E2DFD7;background-color:#F4F3EF;font-size:12px;line-height:1.6;color:#6B7280;">
              <p style="margin:0 0 6px;">${footerNote || 'Sent by BeeDND — Global Deals, Promo Codes &amp; Brand Discounts.'}</p>
              <p style="margin:0;">
                <a href="https://beednd.com/" style="color:#111318;text-decoration:underline;">beednd.com</a>
                &nbsp;&middot;&nbsp;
                <a href="https://beednd.com/contact/" style="color:#111318;text-decoration:underline;">Contact</a>
                &nbsp;&middot;&nbsp;
                <a href="https://beednd.com/brands/" style="color:#111318;text-decoration:underline;">Brands</a>
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export function renderDealCard({ brandName, title, badgeText, code, dealUrl, expiresText }) {
  return `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:20px 0;border:1px solid #111318;background-color:#FFFFFF;">
    <tr>
      <td style="padding:18px 20px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td style="vertical-align:middle;">
              <span style="display:inline-block;font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#6B7280;">
                ${esc(brandName || 'BeeDND')}
              </span>
              ${
                expiresText
                  ? `<span style="display:inline-block;margin-left:8px;font-size:11px;color:#9CA3AF;">&middot; ${esc(expiresText)}</span>`
                  : ''
              }
            </td>
            <td align="right" style="vertical-align:middle;">
              <span style="display:inline-block;padding:4px 10px;border:1px solid #F59E0B;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;">
                ${esc(badgeText || 'LIVE DEAL')}
              </span>
            </td>
          </tr>
        </table>
        <p style="margin:12px 0 14px;font-family:Georgia,'Times New Roman',serif;font-size:20px;line-height:1.3;color:#111318;">
          <a href="${esc(dealUrl)}" style="color:#111318;text-decoration:none;">${esc(title)}</a>
        </p>
        ${
          code
            ? `<p style="margin:0 0 14px;font-size:12.5px;color:#374151;">
                Promo code:
                <span style="display:inline-block;margin-left:6px;padding:3px 9px;border:1px dashed #111318;background-color:#F9FAFB;font-family:monospace;font-size:13px;font-weight:700;color:#111318;">
                  ${esc(code)}
                </span>
              </p>`
            : ''
        }
        <a href="${esc(dealUrl)}" style="display:inline-block;padding:11px 18px;background-color:#111318;color:#FAFAF8;text-decoration:none;font-size:13.5px;font-weight:600;">
          View Deal on BeeDND &rarr;
        </a>
      </td>
    </tr>
  </table>`;
}

export function welcomeTemplate({ name, brandLabel }) {
  return renderEmailShell({
    preheader: `You're subscribed to verified deal alerts for ${brandLabel} on BeeDND.`,
    eyebrow: 'BeeDND Drops',
    title: `Welcome, ${name}!`,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#374151;">
        You're now subscribed to verified deal alerts for <strong>${esc(brandLabel)}</strong>.
      </p>
      <p style="margin:0 0 22px;font-size:15px;line-height:1.65;color:#374151;">
        Whenever a new discount, promo code, or seasonal sale goes live, we'll send you a clean Deal Card linking straight to the verified offer page on BeeDND.
      </p>
      <a href="https://beednd.com/" style="display:inline-block;padding:12px 20px;background-color:#111318;color:#FAFAF8;text-decoration:none;font-size:14px;font-weight:600;">
        Explore Live Deals &rarr;
      </a>
    `,
    footerNote: 'You received this because you subscribed for deal alerts on BeeDND. Reply to hey@beednd.com anytime.',
  });
}

export function dealAlertTemplate({ name, brandName, title, badgeText, code, dealUrl, expiresText }) {
  return renderEmailShell({
    preheader: `${brandName}: ${title} (${badgeText || 'New Deal'})`,
    eyebrow: 'New Deal Drop',
    title: `${brandName} just dropped a new offer`,
    bodyHtml: `
      <p style="margin:0 0 8px;font-size:15px;line-height:1.6;color:#374151;">
        Hi ${esc(name || 'there')}, a new verified discount is now live for <strong>${esc(brandName)}</strong>:
      </p>
      ${renderDealCard({ brandName, title, badgeText, code, dealUrl, expiresText })}
      <p style="margin:12px 0 0;font-size:13px;line-height:1.6;color:#6B7280;">
        Click the deal card above to view full terms, pricing details, and the official brand claim link on BeeDND.
      </p>
    `,
    footerNote: 'Sent by BeeDND Drops (drops@beednd.com).',
  });
}

export function submissionReceivedTemplate({ title }) {
  return renderEmailShell({
    preheader: `We received your deal submission: ${title}. Review takes 1–24 hours.`,
    eyebrow: 'Deal Submission Received',
    title: 'Thanks — your deal is in review',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#374151;">
        We received your submission for <strong>${esc(title)}</strong>.
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;border-left:3px solid #F59E0B;background-color:#FEFCE8;">
        <tr>
          <td style="padding:12px 16px;font-size:14px;line-height:1.6;color:#374151;">
            <strong>What happens next?</strong><br/>
            Our verification bot and editorial team check the official brand page for live pricing, strikethrough discounts, and promo terms. Verification usually takes <strong>1 to 24 hours</strong>.
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:14.5px;line-height:1.6;color:#374151;">
        As soon as it's verified, we'll email you from <strong>nectar@beednd.com</strong> with the live link (or let you know if anything needs clarification).
      </p>
    `,
    footerNote: 'Sent by BeeDND Nectar (nectar@beednd.com).',
  });
}

export function dealLiveTemplate({ title, brandName, badgeText, code, dealUrl }) {
  return renderEmailShell({
    preheader: `Great news! Your submitted deal "${title}" is now live on BeeDND.`,
    eyebrow: 'Verified & Published',
    title: 'Your deal is now live on BeeDND!',
    bodyHtml: `
      <p style="margin:0 0 10px;font-size:15px;line-height:1.65;color:#374151;">
        Our verification check confirmed the live discount on the official page. Your submission is now published and visible to shoppers:
      </p>
      ${renderDealCard({
        brandName: brandName || 'BeeDND Verified',
        title,
        badgeText: badgeText || 'VERIFIED LIVE',
        code,
        dealUrl: dealUrl || 'https://beednd.com/',
      })}
    `,
    footerNote: 'Sent by BeeDND Nectar (nectar@beednd.com).',
  });
}

export function dealRejectedTemplate({ title, reason }) {
  return renderEmailShell({
    preheader: `Update on your BeeDND deal submission: ${title}`,
    eyebrow: 'Verification Update',
    title: 'We could not verify this deal yet',
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#374151;">
        Our verification bot checked the link you submitted for <strong>${esc(title)}</strong>, but could not publish it yet:
      </p>
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:16px 0;border-left:3px solid #DC2626;background-color:#FEF2F2;">
        <tr>
          <td style="padding:12px 16px;font-size:14px;line-height:1.6;color:#7F1D1D;">
            <strong>Reason:</strong> ${esc(reason || 'No active discount, strikethrough sale price, or valid promo code was detected on the linked page.')}
          </td>
        </tr>
      </table>
      <p style="margin:0 0 18px;font-size:14.5px;line-height:1.6;color:#374151;">
        If the offer is live on another official page, reply directly to this email with the updated link or resubmit on BeeDND.
      </p>
      <a href="https://beednd.com/" style="display:inline-block;padding:11px 18px;background-color:#111318;color:#FAFAF8;text-decoration:none;font-size:13.5px;font-weight:600;">
        Back to BeeDND &rarr;
      </a>
    `,
    footerNote: 'Sent by BeeDND Nectar (nectar@beednd.com).',
  });
}

export function heyAutoReplyTemplate({ senderName, originalSubject, replyMessage }) {
  return renderEmailShell({
    preheader: `Re: ${originalSubject || 'Your message to BeeDND'}`,
    eyebrow: 'BeeDND Support',
    title: `Hi ${senderName || 'there'}, thanks for reaching out`,
    bodyHtml: `
      <p style="margin:0 0 14px;font-size:15px;line-height:1.65;color:#374151;">
        ${esc(replyMessage).replace(/\n/g, '<br/>')}
      </p>
      <p style="margin:16px 0 0;font-size:13.5px;line-height:1.6;color:#6B7280;">
        If you have more details to add (like a brand link, deal URL, or screenshot), simply reply to this email and our team will follow up.
      </p>
    `,
    footerNote: 'Sent by BeeDND Support (hey@beednd.com).',
  });
}
