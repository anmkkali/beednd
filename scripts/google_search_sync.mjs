import fs from 'node:fs';
import crypto from 'node:crypto';

const SITE_URL = process.env.GSC_SITE_URL || 'sc-domain:beednd.com';
const SITEMAP_URL = process.env.GSC_SITEMAP_URL || 'https://beednd.com/sitemap.xml';

function loadServiceAccount() {
  const raw = (process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!raw) {
    throw new Error('GOOGLE_SERVICE_ACCOUNT_JSON env var is not set.');
  }
  if (raw.startsWith('{')) {
    return JSON.parse(raw);
  }
  return JSON.parse(fs.readFileSync(raw, 'utf8'));
}

function b64u(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_');
}

async function getAccessToken(sa, scope) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(
    JSON.stringify({
      iss: sa.client_email,
      scope,
      aud: sa.token_uri,
      exp: now + 3600,
      iat: now,
    })
  );
  const unsigned = `${header}.${claim}`;
  const sig = crypto.sign('RSA-SHA256', Buffer.from(unsigned), sa.private_key);
  const assertion = `${unsigned}.${b64u(sig)}`;

  const res = await fetch(sa.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(`OAuth token error (${res.status}): ${JSON.stringify(data)}`);
  }
  return data.access_token;
}

async function main() {
  const sa = loadServiceAccount();
  const token = await getAccessToken(sa, 'https://www.googleapis.com/auth/webmasters');
  const encodedSite = encodeURIComponent(SITE_URL);
  const encodedSitemap = encodeURIComponent(SITEMAP_URL);

  // 1. Submit sitemap to Google Search Console
  const putRes = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/sitemaps/${encodedSitemap}`,
    {
      method: 'PUT',
      headers: { Authorization: `Bearer ${token}` },
    }
  );
  if (!putRes.ok) {
    throw new Error(`Sitemap submit failed (${putRes.status}): ${await putRes.text()}`);
  }
  console.log(`Submitted sitemap: ${SITEMAP_URL} -> ${SITE_URL} (HTTP ${putRes.status})`);

  // 2. Fetch registered sitemaps status
  const listRes = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/sitemaps`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const listData = await listRes.json();
  for (const sm of listData.sitemap || []) {
    console.log(`Sitemap: ${sm.path} | lastSubmitted=${sm.lastSubmitted} | errors=${sm.errors} | warnings=${sm.warnings}`);
  }

  // 3. Fetch last 7 days Search Analytics summary
  const end = new Date();
  const start = new Date(end.getTime() - 7 * 86400 * 1000);
  const fmt = (d) => d.toISOString().slice(0, 10);
  const analyticsRes = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        startDate: fmt(start),
        endDate: fmt(end),
        dimensions: ['date'],
      }),
    }
  );
  if (analyticsRes.ok) {
    const analytics = await analyticsRes.json();
    const rows = analytics.rows || [];
    const totals = rows.reduce(
      (acc, r) => ({
        clicks: acc.clicks + (r.clicks || 0),
        impressions: acc.impressions + (r.impressions || 0),
      }),
      { clicks: 0, impressions: 0 }
    );
    console.log(`Last 7 days (${fmt(start)}..${fmt(end)}): clicks=${totals.clicks}, impressions=${totals.impressions}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
