import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(fileURLToPath(import.meta.url));
const SITE = 'https://beednd.com';

const slugify = (value) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

// City, brand and bank pages are only listed in the sitemap once at least one active deal exists for them,
// so search engines are not asked to index empty pages.
function buildSitemapMetadata() {
  const dealsDir = path.join(root, 'src/content/deals');
  const blogDir = path.join(root, 'src/content/blog');
  const indexable = new Set();
  const lastmodByPath = new Map();
  const supersededDealPaths = new Set();
  const byBrand = new Map();
  const nowMs = Date.now();

  for (const file of fs.readdirSync(dealsDir).filter((name) => name.endsWith('.json'))) {
    const deal = JSON.parse(fs.readFileSync(path.join(dealsDir, file), 'utf-8'));
    if (deal.status === 'draft') continue;

    const dealDate = (deal.last_verified_at || '').split('T')[0];
    if (dealDate) lastmodByPath.set(`/deals/${deal.slug}/`, dealDate);

    const list = byBrand.get(deal.brand_id) || [];
    list.push(deal);
    byBrand.set(deal.brand_id, list);

    const isExpired = deal.status === 'expired' || (deal.end_date && !Number.isNaN(Date.parse(deal.end_date)) && Date.parse(deal.end_date) < nowMs);
    if (isExpired) continue;

    for (const city of deal.cities || []) {
      const cityPath = `/city/${String(deal.country || '').toLowerCase()}/${slugify(city)}/`;
      indexable.add(cityPath);
      if (dealDate && (!lastmodByPath.has(cityPath) || dealDate > lastmodByPath.get(cityPath))) {
        lastmodByPath.set(cityPath, dealDate);
      }
    }
    const brandPath = `/brands/${deal.brand_id}/`;
    indexable.add(brandPath);
    if (dealDate && (!lastmodByPath.has(brandPath) || dealDate > lastmodByPath.get(brandPath))) {
      lastmodByPath.set(brandPath, dealDate);
    }
    if (deal.bank_details?.bank_id) {
      const bankPath = `/banks/${deal.bank_details.bank_id}/`;
      indexable.add(bankPath);
      if (dealDate && (!lastmodByPath.has(bankPath) || dealDate > lastmodByPath.get(bankPath))) {
        lastmodByPath.set(bankPath, dealDate);
      }
    }
  }

  for (const list of byBrand.values()) {
    const live = list.find((x) => x.slug.endsWith('-live-offer'));
    const dec = list.find((x) => x.slug.endsWith('-dec-2026-offer'));
    if (!live || !dec) continue;
    const isLiveActive = live.status === 'active' && (!live.end_date || Number.isNaN(Date.parse(live.end_date)) || Date.parse(live.end_date) >= nowMs);
    const isDecActive = dec.status === 'active' && (!dec.end_date || Number.isNaN(Date.parse(dec.end_date)) || Date.parse(dec.end_date) >= nowMs);
    let loser = live;
    if (isLiveActive !== isDecActive) {
      loser = isLiveActive ? dec : live;
    } else {
      const livePct = Number(live.numeric_discount_percent || 0);
      const decPct = Number(dec.numeric_discount_percent || 0);
      if ((livePct > decPct && decPct === 0) || livePct > decPct + 5) {
        loser = dec;
      }
    }
    supersededDealPaths.add(`/deals/${loser.slug}/`);
  }

  if (fs.existsSync(blogDir)) {
    for (const file of fs.readdirSync(blogDir).filter((name) => name.endsWith('.md') || name.endsWith('.mdx'))) {
      const raw = fs.readFileSync(path.join(blogDir, file), 'utf-8');
      const slug = file.replace(/\.mdx?$/, '');
      const updatedMatch = raw.match(/^updated_date:\s*["']?(\d{4}-\d{2}-\d{2})/m);
      const pubMatch = raw.match(/^published_date:\s*["']?(\d{4}-\d{2}-\d{2})/m);
      const d = updatedMatch?.[1] || pubMatch?.[1];
      if (d) lastmodByPath.set(`/blog/${slug}/`, d);
    }
  }

  return { indexable, lastmodByPath, supersededDealPaths };
}

const needsDeals = (pathname) =>
  /^\/(city\/[^/]+\/[^/]+|brands\/[^/]+|banks\/[^/]+)\/$/.test(pathname);

function customSitemap() {
  return {
    name: 'custom-sitemap',
    hooks: {
      'astro:build:done': async ({ dir, pages }) => {
        const outDir = fileURLToPath(dir);
        const { indexable, lastmodByPath, supersededDealPaths } = buildSitemapMetadata();
        const today = new Date().toISOString().split('T')[0];

        const urls = pages
          .map((page) => '/' + page.pathname.replace(/^\/+/, '').replace(/index\.html$/, ''))
          .filter((pathname) => !pathname.startsWith('/go/'))
          .filter((pathname) => !pathname.startsWith('/hive/'))
          .filter((pathname) => pathname !== '/404/' && pathname !== '/404.html')
          .filter((pathname) => !supersededDealPaths.has(pathname))
          .filter((pathname) => !needsDeals(pathname) || indexable.has(pathname))
          .map((pathname) => {
            const lastmod = lastmodByPath.get(pathname) || today;
            return `  <url>\n    <loc>${SITE}${pathname}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`;
          });

        const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`;
        fs.writeFileSync(path.join(outDir, 'sitemap.xml'), xml, 'utf-8');
        console.log(`[sitemap] sitemap.xml written with ${urls.length} URLs (excluded ${supersededDealPaths.size} duplicate deals)`);

        // Keep functions/_deal_routes.js in sync for edge /deals/ 301s and /go/ affiliate redirects
        const brandsDir = path.join(root, 'src/content/brands');
        const dealsDir = path.join(root, 'src/content/deals');
        const brandSlugs = new Map();
        for (const f of fs.readdirSync(brandsDir).filter((n) => n.endsWith('.json'))) {
          const b = JSON.parse(fs.readFileSync(path.join(brandsDir, f), 'utf-8'));
          brandSlugs.set(b.id, b.slug || b.id);
        }
        const dealToBrand = {};
        const dealToAff = {};
        for (const f of fs.readdirSync(dealsDir).filter((n) => n.endsWith('.json'))) {
          const d = JSON.parse(fs.readFileSync(path.join(dealsDir, f), 'utf-8'));
          const slug = String(d.slug || '').toLowerCase();
          if (!slug) continue;
          dealToBrand[slug] = brandSlugs.get(d.brand_id) || d.brand_id;
          if (d.affiliate_url) dealToAff[slug] = d.affiliate_url;
        }
        fs.writeFileSync(
          path.join(root, 'functions/_deal_routes.js'),
          `// Auto-generated by astro.config.mjs\nexport const DEAL_TO_BRAND = ${JSON.stringify(dealToBrand)};\nexport const DEAL_TO_AFFILIATE = ${JSON.stringify(dealToAff)};\n`,
          'utf-8'
        );
        console.log(`[edge-routes] functions/_deal_routes.js synced (${Object.keys(dealToBrand).length} deals)`);
      },
    },
  };
}

export default defineConfig({
  site: SITE,
  devToolbar: { enabled: false },
  prefetch: {
    prefetchAll: false,
    defaultStrategy: 'hover',
  },
  compressHTML: true,
  integrations: [tailwind({ applyBaseStyles: false }), customSitemap()],
  output: 'static',
  build: {
    format: 'directory',
    // Small CSS is inlined so the first paint does not wait for a stylesheet request
    inlineStylesheets: 'always',
  },
});
