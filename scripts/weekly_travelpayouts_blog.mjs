import fs from 'node:fs';
import path from 'node:path';

const BLOG_DIR = path.resolve('src/content/blog');
const DEALS_DIR = path.resolve('src/content/deals');

function loadActiveDealByBrand(brandId) {
  for (const f of fs.readdirSync(DEALS_DIR).filter((n) => n.endsWith('.json'))) {
    const d = JSON.parse(fs.readFileSync(path.join(DEALS_DIR, f), 'utf8'));
    if (d.brand_id === brandId && d.status === 'active') return d;
  }
  return null;
}

const TOPICS = [
  {
    slug: 'best-travel-esim-airalo-vs-yesim-roaming-guide-2027',
    title: 'Airalo vs Yesim (2027): Best Travel eSIM Deals for International Roaming',
    description: 'Side-by-side 2027 comparison of Airalo metered eSIMs (from $4.50 + Airmoney) and Yesim unlimited data plans across Europe, UAE, Turkey, and Asia.',
    hero: '/images/blog/best-esim-flight-attraction-travel-deals-2026.webp',
    brands: ['airalo', 'yesim'],
    tags: ['airalo esim deals', 'yesim unlimited esim', 'best travel esim 2027', 'international roaming savings'],
    body: (deals) => `**Quick Answer:** Choose **[Airalo](/brands/airalo/)** for low-cost metered travel eSIMs starting at $4.50 with Airmoney cashback, or **[Yesim](/brands/yesim/)** if you want unlimited mobile data for remote work and streaming abroad.

## Airalo vs. Yesim: Key Differences for 2027 Travelers

| Feature | Airalo | Yesim |
| :--- | :--- | :--- |
| **Pricing Style** | Pay-per-GB starting from $4.50 | Unlimited & flexible regional packs |
| **Rewards** | Airmoney cashback on every top-up | Multi-country Switchless eSIM |
| **Best For** | Maps, messaging & short trips | Heavy social, video & remote work |

## How to Save on Travel Data Before Your Flight

1. **Install over home Wi-Fi:** Activate your eSIM profile before boarding so you connect at arrival without buying overpriced airport SIM cards.
2. **Disable home-SIM roaming:** Keep your primary SIM active for OTP SMS only and turn off data roaming to prevent bill shock.

${deals.airalo ? `<p><a href="/go/${deals.airalo.slug}/" rel="nofollow sponsored" target="_blank" style="display:inline-block;background:#141413;color:#f8be24;padding:10px 18px;font-weight:600;text-decoration:none;border-radius:4px;">Claim Airalo eSIM Deal &rarr;</a></p>` : ''}
${deals.yesim ? `<p><a href="/go/${deals.yesim.slug}/" rel="nofollow sponsored" target="_blank" style="display:inline-block;background:#141413;color:#f8be24;padding:10px 18px;font-weight:600;text-decoration:none;border-radius:4px;">View Yesim Unlimited eSIM &rarr;</a></p>` : ''}

## Frequently Asked Questions

### Does a travel eSIM work on both iPhone and Android?
Yes—all modern iPhones (XS and newer) and carrier-unlocked Android flagships support dual-SIM eSIM profiles.

### Can I top up my eSIM mid-trip?
Both Airalo and Yesim let you add extra data directly inside their mobile apps without reinstalling a new eSIM.`,
  },
  {
    slug: 'klook-vs-tiqets-skip-the-line-city-pass-deals-2027',
    title: 'Klook vs Tiqets (2027): Best Discounts on City Passes & Skip-the-Line Tickets',
    description: 'Compare Klook (up to 40% off passes & transfers) and Tiqets (up to 25% off instant museum QR tickets) for Dubai, Europe, and Asia trips in 2027.',
    hero: '/images/blog/travel-deals-figma.webp',
    brands: ['klook', 'tiqets'],
    tags: ['klook discount deals', 'tiqets promo tickets', 'city pass savings 2027', 'skip the line attraction tickets'],
    body: (deals) => `**Quick Answer:** Book **[Klook](/brands/klook/)** for up to 40% off theme parks, rail passes, and Dubai/Asia attractions, and use **[Tiqets](/brands/tiqets/)** for up to 25% off instant mobile skip-the-line tickets at European museums and landmarks.

## Klook vs. Tiqets: Side-by-Side Comparison

| Platform | Strongest Regions | Best Deals | Official Hub |
| :--- | :--- | :--- | :--- |
| **Klook** | UAE, Singapore, Japan, Thailand, Europe | Up to 40% Off Multi-Passes & Transfers | [Klook Deals](/brands/klook/) |
| **Tiqets** | Italy, France, Spain, UK, Netherlands | Up to 25% Off Instant Museum QR Passes | [Tiqets Deals](/brands/tiqets/) |

## Smart Tips to Avoid Gate Prices

- **Bundle 2–4 attractions together:** Multi-attraction passes on Klook routinely beat individual gate tickets by 25%–40%.
- **Book timed-entry slots early:** Popular venues sell out morning slots days ahead—mobile QR tickets let you walk straight to security.

${deals.klook ? `<p><a href="/go/${deals.klook.slug}/" rel="nofollow sponsored" target="_blank" style="display:inline-block;background:#141413;color:#f8be24;padding:10px 18px;font-weight:600;text-decoration:none;border-radius:4px;">Explore Klook Passes &rarr;</a></p>` : ''}
${deals.tiqets ? `<p><a href="/go/${deals.tiqets.slug}/" rel="nofollow sponsored" target="_blank" style="display:inline-block;background:#141413;color:#f8be24;padding:10px 18px;font-weight:600;text-decoration:none;border-radius:4px;">Browse Tiqets Tickets &rarr;</a></p>` : ''}

## Frequently Asked Questions

### Do Klook and Tiqets tickets work offline on my phone?
Yes—save the PDF or in-app QR pass before heading to the venue so you can scan at the entrance even with weak signal.`,
  },
  {
    slug: 'kiwi-com-multi-city-flight-hacks-and-esim-bundle-2027',
    title: 'How to Book Cheaper Multi-City Flights on Kiwi.com & Pair With Travel eSIMs (2027)',
    description: 'Save on international multi-stop flights with Kiwi.com virtual interlining and stay connected on arrival with Airalo and Yesim eSIM deals.',
    hero: '/images/blog/travel-deals.webp',
    brands: ['kiwi-com', 'airalo', 'yesim'],
    tags: ['kiwi com flight deals', 'cheap multi city flights 2027', 'travel esim bundle', 'flight savings guide'],
    body: (deals) => `**Quick Answer:** Use **[Kiwi.com](/brands/kiwi-com/)** Nomad and multi-carrier search to combine budget airlines across Europe, Middle East, and Asia, then pair your itinerary with a regional **[Airalo](/brands/airalo/)** or **[Yesim](/brands/yesim/)** eSIM for instant airport connectivity.

## Why Multi-Carrier Flight Routing Saves More

Standard flight aggregators only show airlines that share formal baggage alliances. Kiwi.com mixes independent low-cost carriers—often cutting multi-city trip costs significantly when flying between hub airports.

${deals['kiwi-com'] ? `<p><a href="/go/${deals['kiwi-com'].slug}/" rel="nofollow sponsored" target="_blank" style="display:inline-block;background:#141413;color:#f8be24;padding:10px 18px;font-weight:600;text-decoration:none;border-radius:4px;">Search Kiwi.com Flight Deals &rarr;</a></p>` : ''}
${deals.airalo ? `<p><a href="/go/${deals.airalo.slug}/" rel="nofollow sponsored" target="_blank" style="display:inline-block;background:#141413;color:#f8be24;padding:10px 18px;font-weight:600;text-decoration:none;border-radius:4px;">Get Airalo Regional eSIM &rarr;</a></p>` : ''}

## Frequently Asked Questions

### Is a regional eSIM better than a single-country eSIM for multi-city flights?
Yes—if you are visiting 2 or more countries on a Kiwi.com itinerary, a regional Europe, Asia, or Global eSIM switches networks automatically at every border.`,
  },
];

const today = new Date().toISOString().slice(0, 10);
const next = TOPICS.find((t) => !fs.existsSync(path.join(BLOG_DIR, `${t.slug}.md`)));

if (!next) {
  console.log('All scheduled Travelpayouts weekly topics already published.');
  process.exit(0);
}

const deals = {};
for (const b of next.brands) deals[b] = loadActiveDealByBrand(b);
const featuredIds = Object.values(deals).filter(Boolean).map((d) => d.id);

const frontmatter = [
  '---',
  `title: ${JSON.stringify(next.title)}`,
  `description: ${JSON.stringify(next.description)}`,
  `published_date: "${today}"`,
  'author: "BeeDND Travel Desk"',
  `hero_image: "${next.hero}"`,
  'target_country: "GLOBAL"',
  'featured_deal_ids:',
  ...featuredIds.map((id) => `  - "${id}"`),
  'tags:',
  ...next.tags.map((t) => `  - "${t}"`),
  'is_published: true',
  '---',
  '',
].join('\n');

fs.writeFileSync(path.join(BLOG_DIR, `${next.slug}.md`), `${frontmatter}${next.body(deals)}\n`, 'utf8');
console.log(`Published weekly Travelpayouts blog: ${next.slug}.md`);
