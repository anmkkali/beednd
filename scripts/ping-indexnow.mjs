import fs from 'node:fs';
import path from 'node:path';

const HOST = 'beednd.com';
const KEY = '8f4e2a9c7b1d40e6a3c58b2d91f07e4a';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

function extractUrlsFromSitemap(xml) {
  const urls = [];
  const regex = /<loc>(https?:\/\/[^<]+)<\/loc>/g;
  let match;
  while ((match = regex.exec(xml)) !== null) {
    urls.push(match[1].trim());
  }
  return urls;
}

function loadUrls(cliArgs) {
  if (cliArgs.length > 0) {
    return cliArgs;
  }

  const distDir = path.resolve(process.cwd(), 'dist');
  const candidates = ['sitemap-0.xml', 'sitemap.xml'];
  for (const file of candidates) {
    const fullPath = path.join(distDir, file);
    if (fs.existsSync(fullPath)) {
      const xml = fs.readFileSync(fullPath, 'utf8');
      const urls = extractUrlsFromSitemap(xml);
      if (urls.length > 0) {
        console.log(`Loaded ${urls.length} URLs from dist/${file}`);
        return urls;
      }
    }
  }

  return [
    `https://${HOST}/`,
    `https://${HOST}/brands/`,
    `https://${HOST}/banks/`,
    `https://${HOST}/blog/`,
    `https://${HOST}/country/pk/`,
    `https://${HOST}/country/us/`,
    `https://${HOST}/country/gb/`,
    `https://${HOST}/country/ae/`,
  ];
}

async function main() {
  const urls = loadUrls(process.argv.slice(2)).slice(0, 10000);
  if (urls.length === 0) {
    console.error('No URLs found to submit.');
    process.exit(1);
  }

  const payload = {
    host: HOST,
    key: KEY,
    keyLocation: KEY_LOCATION,
    urlList: urls,
  };

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(payload),
  });

  const body = await res.text();
  console.log(`IndexNow response: ${res.status} ${res.statusText}`);
  if (body) console.log(body);
  if (!res.ok) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
