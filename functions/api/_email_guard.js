export const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  'guerrillamail.info',
  'guerrillamail.org',
  'guerrillamail.net',
  'guerrillamail.biz',
  'guerrillamail.de',
  'sharklasers.com',
  'grr.la',
  'pokemail.net',
  'spam4.me',
  '10minutemail.com',
  '10minutemail.net',
  '10minutemail.org',
  'temp-mail.org',
  'temp-mail.io',
  'tempmail.com',
  'tempmail.net',
  'tempmailo.com',
  'tmpmail.org',
  'tmpmail.net',
  'yopmail.com',
  'yopmail.fr',
  'yopmail.net',
  'jetable.org',
  'throwawaymail.com',
  'trashmail.com',
  'trashmail.net',
  'trashmail.de',
  'getnada.com',
  'nada.email',
  'dispostable.com',
  'maildrop.cc',
  'mintemail.com',
  'mohmal.com',
  'emailondeck.com',
  'fakeinbox.com',
  'mailnesia.com',
  'mytemp.email',
  'burnermail.io',
  'tempr.email',
  'discard.email',
  'mailcatch.com',
  'wegwerfmail.de',
  'dropmail.me',
  'harakirimail.com',
  'inboxbear.com',
  'meltmail.com',
  'spambog.com',
  'crazymailing.com',
  'generator.email',
  'mail.tm',
  'mail.gw',
  'inboxkitten.com',
  'emailfake.com',
  'tempail.com',
  'moakt.com',
  '1secmail.com',
  '1secmail.org',
  '1secmail.net',
]);

export async function validateRealEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(clean)) {
    return { ok: false, error: 'Please enter a valid email address.' };
  }
  const domain = clean.split('@')[1];
  if (DISPOSABLE_EMAIL_DOMAINS.has(domain)) {
    return {
      ok: false,
      error: 'Temporary or disposable email addresses are not accepted. Please use your real brand or regular email.',
    };
  }

  // Verify domain has MX records via Cloudflare DoH (fail-open on network/timeout so real brands are never blocked).
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 2500);
    const res = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=MX`, {
      headers: { Accept: 'application/dns-json' },
      signal: ctrl.signal,
    });
    clearTimeout(timer);
    if (res.ok) {
      const data = await res.json();
      if (data.Status === 3 || (Array.isArray(data.Answer) && data.Answer.length === 0 && data.Status === 0)) {
        // Fallback check A record before rejecting (some small mail servers rely on implicit A record)
        const aRes = await fetch(`https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(domain)}&type=A`, {
          headers: { Accept: 'application/dns-json' },
        });
        if (aRes.ok) {
          const aData = await aRes.json();
          if (aData.Status === 3 || !Array.isArray(aData.Answer) || aData.Answer.length === 0) {
            return {
              ok: false,
              error: `The email domain "${domain}" does not appear to accept email. Please use a valid brand or personal email.`,
            };
          }
        }
      }
    }
  } catch {
    // Fail-open if DoH is unreachable
  }

  return { ok: true };
}
