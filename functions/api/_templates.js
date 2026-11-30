import { esc } from './_resend.js';

const LOGO_URL = 'https://beednd.com/images/email/beednd-logo.png';
const WELCOME_BEE_URL = 'https://beednd.com/images/email/welcome-bee.webp';
const SUBMIT_BEE_URL = 'https://beednd.com/images/email/submit-bee.webp';

function renderEmailShell({ preheader, eyebrow, title, introText, heroVariant = 'welcome', bodyHtml, ctaLabel = 'Explore Live Deals →', ctaUrl = 'https://beednd.com/', footerNote }) {
  const heroImg = heroVariant === 'submit' ? SUBMIT_BEE_URL : WELCOME_BEE_URL;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${esc(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=EB+Garamond:wght@600&family=Plus+Jakarta+Sans:wght@400;600;700&display=swap" rel="stylesheet" />
</head>
<body style="margin:0;padding:0;background-color:#F3F2EE;color:#141413;font-family:'Plus Jakarta Sans',-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">${esc(preheader || title)}</div>
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background-color:#F3F2EE;padding:24px 12px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;background-color:#FFFFFF;border:1px solid #E5E2DA;">
          <!-- Figma Hero Banner -->
          <tr>
            <td style="padding:0;background-color:#FFFFFF;border-bottom:1px solid #ECEAE3;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td style="padding:22px 28px 14px;">
                    <a href="https://beednd.com/" style="text-decoration:none;display:inline-block;">
                      <img src="${LOGO_URL}" alt="BeeDND" width="140" height="28" style="display:block;height:28px;width:auto;border:0;" />
                    </a>
                  </td>
                </tr>
                <tr>
                  <td style="padding:0;background-color:#FFF8E1;">
                    <img src="${heroImg}" alt="BeeDND Verified Deals" width="620" height="232" style="display:block;width:100%;max-width:620px;height:auto;border:0;" />
                  </td>
                </tr>
                <tr>
                  <td style="padding:26px 28px 12px;">
                    ${
                      eyebrow
                        ? `<p style="margin:0 0 8px;font-family:'Plus Jakarta Sans',-apple-system,sans-serif;font-size:15px;font-weight:700;letter-spacing:-0.01em;color:#141413;">${esc(eyebrow)}</p>`
                        : ''
                    }
                    <h1 style="margin:0 0 12px;font-family:'EB Garamond',Georgia,'Times New Roman',serif;font-size:36px;line-height:1.12;font-weight:600;letter-spacing:-0.02em;color:#141413;">
                      ${esc(title)}
                    </h1>
                    ${
                      introText
                        ? `<p style="margin:0;font-family:'Plus Jakarta Sans',-apple-system,sans-serif;font-size:15.5px;line-height:1.6;color:#55524B;">${introText}</p>`
                        : ''
                    }
                  </td>
                </tr>
              </table>
            </td>
          </tr>

          <!-- Main Body -->
          <tr>
            <td style="padding:20px 28px 28px;">
              ${bodyHtml}
              ${
                ctaLabel && ctaUrl
                  ? `<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:24px;">
                      <tr>
                        <td align="center" style="background-color:#000000;">
                          <a href="${esc(ctaUrl)}" style="display:block;padding:15px 24px;font-family:'Plus Jakarta Sans',-apple-system,sans-serif;font-size:15px;font-weight:700;letter-spacing:-0.01em;color:#FFFFFF;text-decoration:none;text-align:center;">
                            ${esc(ctaLabel)}
                          </a>
                        </td>
                      </tr>
                    </table>`
                  : ''
              }
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="padding:18px 28px;border-top:1px solid #E5E2DA;background-color:#FAFAF8;font-size:12px;line-height:1.6;color:#6B7280;">
              <p style="margin:0 0 6px;">${footerNote || 'Sent by BeeDND — Global Deals, Promo Codes &amp; Brand Discounts.'}</p>
              <p style="margin:0;">
                <a href="https://beednd.com/" style="color:#141413;text-decoration:underline;">beednd.com</a>
                &nbsp;&middot;&nbsp;
                <a href="https://beednd.com/brands/" style="color:#141413;text-decoration:underline;">Brands</a>
                &nbsp;&middot;&nbsp;
                <a href="https://beednd.com/contact/" style="color:#141413;text-decoration:underline;">Contact</a>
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

export function renderDealCard({ brandName, logoUrl, title, badgeText, code, dealUrl, expiresText }) {
  const initial = esc((brandName || 'B').charAt(0).toUpperCase());
  const avatarHtml = logoUrl
    ? `<img src="${esc(logoUrl)}" alt="${esc(brandName)}" width="38" height="38" style="display:block;width:38px;height:38px;object-fit:contain;border:1px solid #E5E2DA;background:#FFFFFF;padding:3px;border-radius:6px;" />`
    : `<div style="width:38px;height:38px;line-height:38px;text-align:center;border:1px solid #E5E2DA;background:#F3F2EE;border-radius:6px;font-weight:700;font-size:15px;color:#141413;">${initial}</div>`;

  return `
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:14px 0;border:1px solid #141413;background-color:#FFFFFF;">
    <tr>
      <td style="padding:16px 18px;">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
          <tr>
            <td width="46" style="vertical-align:middle;padding-right:10px;">
              ${avatarHtml}
            </td>
            <td style="vertical-align:middle;">
              <span style="display:block;font-size:12px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#141413;">
                ${esc(brandName || 'BeeDND')}
              </span>
              ${
                expiresText
                  ? `<span style="display:block;font-size:11px;color:#6B7280;margin-top:2px;">${esc(expiresText)}</span>`
                  : ''
              }
            </td>
            <td align="right" style="vertical-align:middle;">
              <span style="display:inline-block;padding:4px 10px;border:1px solid #F59E0B;background-color:#FEF3C7;color:#92400E;font-size:11.5px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;">
                ${esc(badgeText || 'LIVE DEAL')}
              </span>
            </td>
          </tr>
        </table>
        <p style="margin:12px 0 12px;font-family:'EB Garamond',Georgia,'Times New Roman',serif;font-size:21px;line-height:1.25;font-weight:600;color:#141413;">
          <a href="${esc(dealUrl)}" style="color:#141413;text-decoration:none;">${esc(title)}</a>
        </p>
        ${
          code
            ? `<p style="margin:0 0 12px;font-size:12.5px;color:#374151;">
                Promo code:
                <span style="display:inline-block;margin-left:6px;padding:3px 9px;border:1px dashed #141413;background-color:#FAFAF8;font-family:monospace;font-size:13px;font-weight:700;color:#141413;">
                  ${esc(code)}
                </span>
              </p>`
            : ''
        }
        <a href="${esc(dealUrl)}" style="display:inline-block;padding:9px 15px;background-color:#141413;color:#FFFFFF;text-decoration:none;font-size:13px;font-weight:600;">
          View Deal on BeeDND &rarr;
        </a>
      </td>
    </tr>
  </table>`;
}

export function welcomeTemplate({ name, brandLabel, brandNames = [], categoryLabel }) {
  const isMulti = Array.isArray(brandNames) && brandNames.length > 1;
  const displayList =
    brandNames.length > 1
      ? `${brandNames.slice(0, -1).map(esc).join(', ')} &amp; ${esc(brandNames[brandNames.length - 1])}`
      : esc(brandLabel);
  const catNote = categoryLabel
    ? ` and handpicked offers from related <strong>${esc(categoryLabel)}</strong> brands`
    : '';
  const chipsHtml =
    brandNames.length > 0
      ? `<div style="margin:0 0 16px;">
          <p style="margin:0 0 8px;font-size:11.5px;font-weight:700;letter-spacing:0.1em;text-transform:uppercase;color:#6B7280;">
            ${isMulti ? `Tracked Brands (${brandNames.length})` : 'Tracked Brand'}
          </p>
          <div>
            ${brandNames
              .map(
                (b) =>
                  `<span style="display:inline-block;margin:0 6px 6px 0;padding:5px 11px;border:1px solid #141413;background-color:#FAFAF8;font-size:12.5px;font-weight:600;color:#141413;">${esc(b)}</span>`
              )
              .join('')}
          </div>
        </div>`
      : '';

  return renderEmailShell({
    preheader: `You're subscribed to verified deal alerts for ${brandLabel} on BeeDND.`,
    eyebrow: 'BeeDND Drops',
    title: `Welcome, ${name}!`,
    introText: isMulti
      ? `You're subscribed to verified deal alerts for <strong>${brandNames.length} brands</strong> (${displayList}). As soon as any of them drops a new discount${catNote}, we'll email you right away.`
      : `You're subscribed to verified deal alerts for <strong>${displayList}</strong>. As soon as <strong>${displayList}</strong> drops a new discount${catNote}, we'll email you right away.`,
    heroVariant: 'welcome',
    bodyHtml: `
      ${chipsHtml}
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-left:3px solid #F59E0B;background-color:#FFFBEB;">
        <tr>
          <td style="padding:14px 16px;font-size:14.5px;line-height:1.6;color:#374151;">
            <strong>What happens next?</strong><br/>
            We watch <strong>${displayList}</strong> daily for verified markdowns, promo codes, and seasonal sales. You'll only receive relevant alerts — never spam.
          </td>
        </tr>
      </table>
    `,
    ctaLabel: 'Explore Live Deals →',
    ctaUrl: 'https://beednd.com/',
    footerNote: 'You received this because you subscribed for deal alerts on BeeDND. Reply to hey@beednd.com anytime.',
  });
}

export function dealAlertTemplate({ name, brandName, logoUrl, title, badgeText, code, dealUrl, expiresText }) {
  return renderEmailShell({
    preheader: `${brandName}: ${title} (${badgeText || 'New Deal'})`,
    eyebrow: 'BeeDND Drops · New Deal Live',
    title: `${brandName} just dropped a deal`,
    introText: `Hi ${esc(name || 'there')}, a new verified offer for <strong>${esc(brandName)}</strong> is now live on BeeDND.`,
    heroVariant: 'welcome',
    bodyHtml: renderDealCard({ brandName, logoUrl, title, badgeText, code, dealUrl, expiresText }),
    ctaLabel: 'Claim Deal on BeeDND →',
    ctaUrl: dealUrl || 'https://beednd.com/',
    footerNote: 'Sent by BeeDND Drops (drops@beednd.com).',
  });
}

export function relatedDealsDigestTemplate({ name, subscribedBrand, categoryLabel, deals }) {
  const cardsHtml = deals
    .map((d) =>
      renderDealCard({
        brandName: d.bn,
        logoUrl: d.lg,
        title: d.t,
        badgeText: d.bg,
        code: d.cd,
        dealUrl: `https://beednd.com/deals/${d.s}/`,
        expiresText: d.ex ? `Ends ${d.ex}` : '',
      })
    )
    .join('');

  return renderEmailShell({
    preheader: `Live ${categoryLabel || 'brand'} deals related to ${subscribedBrand} on BeeDND.`,
    eyebrow: `BeeDND Drops · ${categoryLabel || 'Curated Deals'}`,
    title: `Top ${categoryLabel || 'brand'} deals live now`,
    introText: `Hi ${esc(name || 'there')}, while we keep watching <strong>${esc(subscribedBrand)}</strong> for its next discount, here are verified live offers from similar <strong>${esc(categoryLabel || 'related')}</strong> brands:`,
    heroVariant: 'welcome',
    bodyHtml: cardsHtml,
    ctaLabel: 'Explore Live Deals →',
    ctaUrl: 'https://beednd.com/',
    footerNote: 'Sent by BeeDND Drops (drops@beednd.com).',
  });
}

export function submissionReceivedTemplate({ title }) {
  return renderEmailShell({
    preheader: `We received your deal submission: ${title}. Review takes 1–24 hours.`,
    eyebrow: 'BeeDND Nectar · Deal Submission',
    title: 'Your deal is in review',
    introText: `Thanks for submitting <strong>${esc(title)}</strong>. Our verification bot and editorial team are checking the official brand page.`,
    heroVariant: 'submit',
    bodyHtml: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:6px 0 12px;border-left:3px solid #F59E0B;background-color:#FEFCE8;">
        <tr>
          <td style="padding:14px 16px;font-size:14.5px;line-height:1.6;color:#374151;">
            <strong>Verification timeline: 1 to 24 hours</strong><br/>
            We verify live pricing, strikethrough discounts, and promo terms directly on the brand's site, then email you from <strong>nectar@beednd.com</strong> as soon as it goes live.
          </td>
        </tr>
      </table>
    `,
    ctaLabel: 'Explore Live Deals →',
    ctaUrl: 'https://beednd.com/',
    footerNote: 'Sent by BeeDND Nectar (nectar@beednd.com).',
  });
}

export function dealLiveTemplate({ title, brandName, logoUrl, badgeText, code, dealUrl }) {
  return renderEmailShell({
    preheader: `Great news! Your submitted deal "${title}" is now live on BeeDND.`,
    eyebrow: 'BeeDND Nectar · Verified Live',
    title: 'Your deal is now live!',
    introText: 'Our verification check confirmed the active discount on the official brand page. Shoppers can now claim it on BeeDND.',
    heroVariant: 'submit',
    bodyHtml: renderDealCard({
      brandName: brandName || 'BeeDND Verified',
      logoUrl,
      title,
      badgeText: badgeText || 'VERIFIED LIVE',
      code,
      dealUrl: dealUrl || 'https://beednd.com/',
    }),
    ctaLabel: 'View Your Live Deal →',
    ctaUrl: dealUrl || 'https://beednd.com/',
    footerNote: 'Sent by BeeDND Nectar (nectar@beednd.com).',
  });
}

export function dealRejectedTemplate({ title, reason }) {
  return renderEmailShell({
    preheader: `Verification update on your BeeDND deal submission: ${title}`,
    eyebrow: 'BeeDND Nectar · Verification Update',
    title: 'Deal could not be verified yet',
    introText: `Our verification bot checked the link you submitted for <strong>${esc(title)}</strong>, but couldn't confirm an active discount.`,
    heroVariant: 'submit',
    bodyHtml: `
      <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin:6px 0 14px;border-left:3px solid #DC2626;background-color:#FEF2F2;">
        <tr>
          <td style="padding:14px 16px;font-size:14.5px;line-height:1.6;color:#7F1D1D;">
            <strong>Issue found:</strong> ${esc(reason || 'No active discount, strikethrough sale price, or valid promo code was detected on the linked page.')}
          </td>
        </tr>
      </table>
      <p style="margin:0;font-size:14.5px;line-height:1.6;color:#55524B;">
        If the offer is live on another official page, simply reply to this email with the updated link or resubmit on BeeDND.
      </p>
    `,
    ctaLabel: 'Explore Live Deals →',
    ctaUrl: 'https://beednd.com/',
    footerNote: 'Sent by BeeDND Nectar (nectar@beednd.com).',
  });
}

export function heyAutoReplyTemplate({ senderName, originalSubject, replyMessage }) {
  return renderEmailShell({
    preheader: `Re: ${originalSubject || 'Your message to BeeDND'}`,
    eyebrow: 'BeeDND Support',
    title: `Hi ${senderName || 'there'}, thanks for reaching out`,
    introText: esc(replyMessage).replace(/\n/g, '<br/>'),
    heroVariant: 'submit',
    bodyHtml: `
      <p style="margin:0;font-size:14.5px;line-height:1.6;color:#55524B;">
        If you'd like to share a brand link, country, or extra details, simply reply directly to this email and we'll follow up.
      </p>
    `,
    ctaLabel: 'Explore Live Deals →',
    ctaUrl: 'https://beednd.com/',
    footerNote: 'Sent by BeeDND Support (hey@beednd.com).',
  });
}
