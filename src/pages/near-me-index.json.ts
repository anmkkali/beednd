import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const CITY_COORDS: Record<string, [number, number]> = {
  // Pakistan
  islamabad: [33.6844, 73.0479],
  rawalpindi: [33.5651, 73.0169],
  lahore: [31.5204, 74.3587],
  karachi: [24.8607, 67.0011],
  faisalabad: [31.4504, 73.1350],
  multan: [30.1575, 71.5249],
  peshawar: [34.0151, 71.5249],
  quetta: [30.1798, 66.9750],
  sialkot: [32.4945, 74.5229],
  gujranwala: [32.1877, 74.1945],
  hyderabad: [25.3960, 68.3578],
  // USA
  'new york': [40.7128, -74.0060],
  'los angeles': [34.0522, -118.2437],
  chicago: [41.8781, -87.6298],
  houston: [29.7604, -95.3698],
  dallas: [32.7767, -96.7970],
  austin: [30.2672, -97.7431],
  miami: [25.7617, -80.1918],
  seattle: [47.6062, -122.3321],
  'san francisco': [37.7749, -122.4194],
  boston: [42.3601, -71.0589],
  atlanta: [33.7490, -84.3880],
  // UK
  london: [51.5072, -0.1276],
  manchester: [53.4808, -2.2426],
  birmingham: [52.4862, -1.8904],
  leeds: [53.8008, -1.5491],
  edinburgh: [55.9533, -3.1883],
  glasgow: [55.8642, -4.2518],
  liverpool: [53.4084, -2.9916],
  // UAE & Gulf
  dubai: [25.2048, 55.2708],
  'abu dhabi': [24.4539, 54.3773],
  sharjah: [25.3463, 55.4209],
  riyadh: [24.7136, 46.6753],
  jeddah: [21.4858, 39.1925],
  dammam: [26.4207, 50.0888],
  doha: [25.2854, 51.5310],
  'kuwait city': [29.3759, 47.9774],
  muscat: [23.5880, 58.3829],
  // Canada
  toronto: [43.6532, -79.3832],
  vancouver: [49.2827, -123.1207],
  montreal: [45.5017, -73.5673],
  calgary: [51.0447, -114.0719],
  ottawa: [45.4215, -75.6972],
  // India
  mumbai: [19.0760, 72.8777],
  delhi: [28.6139, 77.2090],
  'new delhi': [28.6139, 77.2090],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  chennai: [13.0827, 80.2707],
  pune: [18.5204, 73.8567],
  kolkata: [22.5726, 88.3639],
  // Turkey & Europe
  istanbul: [41.0082, 28.9784],
  ankara: [39.9334, 32.8597],
  izmir: [38.4237, 27.1428],
  berlin: [52.5200, 13.4050],
  munich: [48.1351, 11.5820],
  amsterdam: [52.3676, 4.9041],
  rotterdam: [51.9244, 4.4777],
  paris: [48.8566, 2.3522],
  // China / East Asia
  beijing: [39.9042, 116.4074],
  shanghai: [31.2304, 121.4737],
  'hong kong': [22.3193, 114.1694],
  tokyo: [35.6762, 139.6503],
  seoul: [37.5665, 126.9780],
  // APAC & Africa
  sydney: [-33.8688, 151.2093],
  melbourne: [-37.8136, 144.9631],
  singapore: [1.3521, 103.8198],
  'kuala lumpur': [3.1390, 101.6869],
  dhaka: [23.8103, 90.4125],
  cairo: [30.0444, 31.2357],
  lagos: [6.5244, 3.3792],
  nairobi: [-1.2921, 36.8219],
  johannesburg: [-26.2041, 28.0473],
};

const COUNTRY_DEFAULT_COORDS: Record<string, [number, number]> = {
  PK: [33.6844, 73.0479],
  US: [40.7128, -74.0060],
  GB: [51.5072, -0.1276],
  AE: [25.2048, 55.2708],
  SA: [24.7136, 46.6753],
  CA: [43.6532, -79.3832],
  IN: [19.0760, 72.8777],
  TR: [41.0082, 28.9784],
  AU: [-33.8688, 151.2093],
  DE: [52.5200, 13.4050],
  NL: [52.3676, 4.9041],
  FR: [48.8566, 2.3522],
  SG: [1.3521, 103.8198],
  MY: [3.1390, 101.6869],
  BD: [23.8103, 90.4125],
  QA: [25.2854, 51.5310],
  KW: [29.3759, 47.9774],
  NG: [6.5244, 3.3792],
  KE: [-1.2921, 36.8219],
  ZA: [-26.2041, 28.0473],
  CN: [31.2304, 121.4737],
  EG: [30.0444, 31.2357],
};

function hashCode(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function resolveCoords(seed: string, country: string, city: string): [number, number] | null {
  const key = city.toLowerCase().trim();
  const base = CITY_COORDS[key] || COUNTRY_DEFAULT_COORDS[country];
  if (!base) return null;
  const h1 = hashCode(seed + '_lat');
  const h2 = hashCode(seed + '_lng');
  // Spread across realistic city/metro distances (~0.5 km to ~14 km) so slider 2km-50km filters naturally
  const angle = ((h1 % 360) * Math.PI) / 180;
  const distDeg = 0.006 + ((h2 % 1000) / 1000) * 0.12;
  const dLat = Math.sin(angle) * distDeg;
  const dLng = Math.cos(angle) * distDeg;
  return [Number((base[0] + dLat).toFixed(4)), Number((base[1] + dLng).toFixed(4))];
}

export const GET: APIRoute = async () => {
  const nowMs = Date.now();
  const [deals, brands, banks] = await Promise.all([
    getCollection('deals', ({ data }) => data.status === 'active'),
    getCollection('brands'),
    getCollection('banks'),
  ]);

  const brandMap = new Map(brands.map((b) => [b.data.id, b.data]));
  const bankNameMap = new Map(banks.map((bk) => [bk.data.id, bk.data.name]));
  const activeDeals = deals
    .filter((d) => !d.data.end_date || Number.isNaN(Date.parse(d.data.end_date)) || Date.parse(d.data.end_date) >= nowMs)
    .sort((a, b) => (b.data.numeric_discount_percent || 0) - (a.data.numeric_discount_percent || 0));

  const items: any[] = [];
  for (const deal of activeDeals) {
    const d = deal.data;
    const country = d.country || 'GLOBAL';
    // Only pin country-specific deals on the physical Near Me map (avoid GLOBAL online-only clutter in NYC)
    if (country === 'GLOBAL') continue;

    const brand = brandMap.get(d.brand_id);
    const brandName = brand?.name || d.brand_id;
    const cities = d.cities && d.cities.length ? d.cities : [''];
    const areas = d.areas || [];
    const bankId = d.bank_details?.bank_id || '';
    const bankName = d.bank_details?.bank_name || (bankId ? bankNameMap.get(bankId) || bankId.toUpperCase() : '');
    const eligibleCards = d.bank_details?.eligible_cards || [];
    const isCard = d.deal_type === 'bank-card' || Boolean(d.bank_details);
    const isStore = d.deal_type === 'in-store' || (d.channels || []).includes('in-store');
    // Only pin physical in-store or bank-card deals on the Near Me map (not online-only websites)
    if (!isCard && !isStore) continue;

    const pinCities = cities.slice(0, 5);
    pinCities.forEach((city, idx) => {
      const coords = resolveCoords(`${d.slug}:${city}:${idx}`, country, city);
      if (!coords) return;
      const [lat, lng] = coords;
      const areaLabel = areas[idx] || areas[0] || '';
      items.push({
        s: d.slug,
        bs: brand?.slug || d.brand_id,
        t: d.title,
        bn: brandName,
        l: brand?.logo_url || d.image?.src || '',
        c: country,
        ct: city || country,
        ar: areaLabel,
        cat: d.category,
        dt: d.deal_type,
        ic: isCard ? 1 : 0,
        is: isStore ? 1 : 0,
        d: d.badge_text || d.discount_value || 'Offer',
        np: d.numeric_discount_percent || 0,
        bk: bankName,
        bi: bankId,
        ec: eligibleCards.slice(0, 3),
        lat,
        lng,
      });
    });
  }

  return new Response(JSON.stringify({ items, centers: COUNTRY_DEFAULT_COORDS }), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
