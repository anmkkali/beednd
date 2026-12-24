import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';

const fashionSynonyms =
  'trouser trousers pants pant denim jeans shirt shirts polo tee tees t-shirt kurtas kurta lawn unstitched stitched fabric fabrics apparel clothes clothing wear suit bottoms';
const aiSynonyms = 'ai llm gpt model generator video transcription voice prompts bot builder';
const techSynonyms = 'laptop computer phone mobile hardware gadgets accessories audio hosting server';

function getEnrichedTerms(deal: any, brandName: string) {
  let extra = '';
  const cat = deal.data.category;
  if (cat === 'clothing-fashion' || deal.data.brand_id === 'engine' || deal.data.brand_id === 'khaadi' || deal.data.brand_id === 'sapphire') {
    extra += ` ${fashionSynonyms}`;
  } else if (cat === 'ai-tools') {
    extra += ` ${aiSynonyms}`;
  } else if (cat === 'tech-electronics') {
    extra += ` ${techSynonyms}`;
  }
  return `${deal.data.title} ${brandName} ${deal.data.brand_id} ${cat} ${deal.data.offer_kind || ''} ${deal.data.deal_type} ${(deal.data.cities || []).join(' ')} ${(deal.data.tags || []).join(' ')} ${deal.data.discount_value} ${deal.data.applies_to || ''} ${extra}`
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export const GET: APIRoute = async () => {
  const [deals, brands, posts] = await Promise.all([
    getCollection('deals', ({ data }) => data.status === 'active'),
    getCollection('brands'),
    getCollection('blog', ({ data }) => data.is_published),
  ]);

  const brandMap = new Map(brands.map((b) => [b.data.id, b.data]));

  const payload = {
    d: deals.map((deal) => {
      const brand = brandMap.get(deal.data.brand_id);
      const brandName = brand?.name || deal.data.brand_id;
      const cities = deal.data.cities || [];
      const citiesLabel = cities.length > 0 ? `${cities.slice(0, 2).join(', ')}${cities.length > 2 ? ` +${cities.length - 2}` : ''}` : '';
      return [
        deal.data.slug,
        deal.data.title,
        brandName,
        deal.data.country || 'GLOBAL',
        deal.data.badge_text || deal.data.discount_value || '',
        citiesLabel,
        getEnrichedTerms(deal, brandName),
        brand?.logo_url || '',
        brand?.slug || deal.data.brand_id,
      ];
    }),
    b: brands.map((brand) => [
      brand.data.slug,
      brand.data.name,
      brand.data.country || 'GLOBAL',
      `${brand.data.name} ${brand.data.categories.join(' ')} ${brand.data.country} brand ${brand.data.name.toLowerCase() === 'engine' ? fashionSynonyms : ''}`
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim(),
      brand.data.logo_url || '',
    ]),
    p: posts.map((post) => [
      post.slug,
      post.data.title,
      post.data.target_country || 'GLOBAL',
      `${post.data.title} ${post.data.description || ''} ${(post.data.tags || []).join(' ')} ${post.data.target_country || ''} blog`
        .toLowerCase()
        .replace(/\s+/g, ' ')
        .trim(),
    ]),
  };

  return new Response(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
