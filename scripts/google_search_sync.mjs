import fs from 'node:fs';
import crypto from 'node:crypto';

const SITE_URL = process.env.GSC_SITE_URL || 'sc-domain:beednd.com';
const SITEMAP_URL = process.env.GSC_SITEMAP_URL || 'https://beednd.com/sitemap.xml';
const INDEXNOW_KEY = 'beednd-indexnow-2026';

function loadServiceAccount() {
  const raw = (process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '').trim();
  if (!raw) return null;
  if (raw.startsWith('{')) return JSON.parse(raw);
  return JSON.parse(fs.readFileSync(raw, 'utf8'));
}

function b64u(input) {
  return Buffer.from(input).toString('base64').replace(/=/g, '').replace(/\+/g, '-').replace(/\//g, '_');
}

async function getAccessToken(sa, scope) {
  const now = Math.floor(Date.now() / 1000);
  const header = b64u(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = b64u(JSON.stringify({ iss: sa.client_email, scope, aud: sa.token_uri, exp: now + 3600, iat: now }));
  const unsigned = `${header}.${claim}`;
  const sig = crypto.sign('RSA-SHA256', Buffer.from(unsigned), sa.private_key);
  const res = await fetch(sa.token_uri, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${b64u(sig)}` }),
  });
  const data = await res.json();
  if (!res.ok || !data.access_token) throw new Error(`OAuth error (${res.status}): ${JSON.stringify(data)}`);
  return data.access_token;
}

async function submitIndexNow(extraUrls = []) {
  const keyUrls = [
    ...extraUrls,
    'https://beednd.com/',
    'https://beednd.com/brands/',
    'https://beednd.com/trending/',
    'https://beednd.com/blog/',
    'https://beednd.com/free-trials/',
    'https://beednd.com/promo-codes/',
    'https://beednd.com/vouchers/',
    'https://beednd.com/store-sales/',
    'https://beednd.com/banks/',
    'https://beednd.com/country/us/',
    'https://beednd.com/country/gb/',
    'https://beednd.com/country/pk/',
    'https://beednd.com/country/ae/',
    'https://beednd.com/country/ca/',
    'https://beednd.com/country/tr/',
    'https://beednd.com/categories/clothing-fashion/',
    'https://beednd.com/categories/footwear/',
    'https://beednd.com/categories/kids-baby/',
    'https://beednd.com/categories/ai-tools/',
    'https://beednd.com/categories/tech-electronics/',
    'https://beednd.com/categories/personal-care/',
  ];
  try {
    const res = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: 'beednd.com',
        key: INDEXNOW_KEY,
        keyLocation: `https://beednd.com/${INDEXNOW_KEY}.txt`,
        urlList: keyUrls,
      }),
    });
    console.log(`IndexNow ping (${keyUrls.length} URLs): HTTP ${res.status}`);
  } catch (e) {
    console.warn('IndexNow ping failed:', e?.message || e);
  }
}

async function pingGoogleWebSub() {
  try {
    const res = await fetch('https://pubsubhubbub.appspot.com/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        'hub.mode': 'publish',
        'hub.url': 'https://beednd.com/rss.xml',
      }),
    });
    console.log(`Google WebSub (PubSubHubbub) ping (rss.xml): HTTP ${res.status}`);
  } catch (e) {
    console.warn('Google WebSub ping failed:', e?.message || e);
  }
}

async function main() {
  const extraUrls = process.argv.slice(2).filter((a) => a.startsWith('http'));
  await submitIndexNow(extraUrls);
  await pingGoogleWebSub();

  const sa = loadServiceAccount();
  if (!sa) {
    console.log('GOOGLE_SERVICE_ACCOUNT_JSON not set; skipping Google Search Console API.');
    return;
  }

  const token = await getAccessToken(sa, 'https://www.googleapis.com/auth/webmasters');
  const encodedSite = encodeURIComponent(SITE_URL);
  const encodedSitemap = encodeURIComponent(SITEMAP_URL);

  const putRes = await fetch(
    `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/sitemaps/${encodedSitemap}`,
    { method: 'PUT', headers: { Authorization: `Bearer ${token}` } }
  );
  if (!putRes.ok) throw new Error(`Sitemap submit failed (${putRes.status}): ${await putRes.text()}`);
  console.log(`Submitted sitemap: ${SITEMAP_URL} -> ${SITE_URL} (HTTP ${putRes.status})`);

  const listRes = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/sitemaps`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const listData = await listRes.json();
  for (const sm of listData.sitemap || []) {
    console.log(`Sitemap: ${sm.path} | lastSubmitted=${sm.lastSubmitted} | errors=${sm.errors} | warnings=${sm.warnings}`);
  }

  // Inspect core pages
  for (const url of ['https://beednd.com/', 'https://beednd.com/brands/', 'https://beednd.com/trending/', 'https://beednd.com/blog/']) {
    const r = await fetch('https://searchconsole.googleapis.com/v1/urlInspection/index:inspect', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ inspectionUrl: url, siteUrl: SITE_URL }),
    });
    const d = await r.json();
    const idx = d?.inspectionResult?.indexStatusResult;
    if (idx) console.log(`Inspect ${url} -> ${idx.verdict} (${idx.coverageState}, lastCrawl=${idx.lastCrawlTime})`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
