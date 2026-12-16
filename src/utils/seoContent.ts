export interface FaqItem {
  q: string;
  a: string;
}

const CURRENCY_BY_COUNTRY: Record<string, string> = {
  PK: 'PKR',
  US: 'USD',
  UK: 'GBP',
  GB: 'GBP',
  AE: 'AED',
  SA: 'SAR',
  IN: 'INR',
  CA: 'CAD',
  AU: 'AUD',
  DE: 'EUR',
  FR: 'EUR',
  NL: 'EUR',
  ES: 'EUR',
  IT: 'EUR',
  JP: 'JPY',
  SG: 'SGD',
  MY: 'MYR',
  KE: 'KES',
  TR: 'TRY',
  DK: 'DKK',
  SE: 'SEK',
  NO: 'NOK',
  QA: 'QAR',
  KW: 'KWD',
  BH: 'BHD',
  OM: 'OMR',
  GLOBAL: 'USD',
};

export function currencyForCountry(code: string): string {
  return CURRENCY_BY_COUNTRY[String(code || 'GLOBAL').toUpperCase()] || 'USD';
}

export function formatReadableDate(iso?: string | null): string {
  if (!iso) return 'December 2026';
  const clean = iso.split('T')[0];
  const d = new Date(`${clean}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return clean;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

export function buildClickableBrandMeta(params: {
  brandName: string;
  countryLabel: string;
  liveCount: number;
  topOffer: string;
  topCode?: string | null;
  shortBio?: string;
  existingTitle?: string;
  existingDesc?: string;
}): { title: string; description: string } {
  const { brandName, countryLabel, liveCount, topOffer, topCode, shortBio, existingTitle, existingDesc } = params;
  const hasStrongExistingTitle =
    Boolean(existingTitle) &&
    /(%|off|free|code|verified|2026)/i.test(existingTitle || '') &&
    (existingTitle || '').length <= 68;

  const title = hasStrongExistingTitle
    ? existingTitle!
    : liveCount > 0
      ? `${brandName} Discount Codes & ${topOffer} (${countryLabel}) — Verified Dec 2026`
      : `${brandName} Promo Codes & Sales (${countryLabel}) — Dec 2026 Tracker`;

  const description =
    existingDesc && existingDesc.length >= 90 && /(2026|verified|off|free)/i.test(existingDesc)
      ? existingDesc
      : liveCount > 0
        ? `Save with ${liveCount} verified ${brandName} ${liveCount === 1 ? 'deal' : 'deals'} in ${countryLabel} (Dec 2026), led by ${topOffer}${topCode ? ` (Code: ${topCode})` : ''}. Updated daily on BeeDND.`
        : `Track upcoming ${brandName} discounts, promo codes & seasonal drops in ${countryLabel} (Dec 2026). ${shortBio || ''} Get instant alerts on BeeDND.`.trim();

  return { title, description };
}

export function buildClickableDealMeta(params: {
  brandLabel: string;
  cleanTitle: string;
  displayBadge: string;
  countryLabel: string;
  promoCode?: string | null;
  shortDescription: string;
  lastVerifiedAt: string;
  existingTitle?: string;
  existingDesc?: string;
}): { title: string; description: string } {
  const {
    brandLabel,
    cleanTitle,
    displayBadge,
    countryLabel,
    promoCode,
    shortDescription,
    lastVerifiedAt,
    existingTitle,
    existingDesc,
  } = params;

  const hasPunchyExistingTitle =
    Boolean(existingTitle) &&
    /(%|off|free|trial|verified|2026)/i.test(existingTitle || '') &&
    (existingTitle || '').length <= 68;

  const verifiedDate = formatReadableDate(lastVerifiedAt);
  const title = hasPunchyExistingTitle
    ? existingTitle!
    : promoCode
      ? `${brandLabel} Promo Code (${promoCode}): ${displayBadge} — ${countryLabel} | Dec 2026`
      : `${brandLabel} ${displayBadge} (${countryLabel}) — Verified ${verifiedDate}`;

  const description =
    existingDesc && existingDesc.length >= 90 && /(2026|verified|off|free|code)/i.test(existingDesc)
      ? existingDesc
      : `${promoCode ? `Code: ${promoCode} · ` : ''}${shortDescription} Verified ${brandLabel} offer (${displayBadge}) in ${countryLabel} as of ${verifiedDate} on BeeDND.`;

  return { title, description };
}

export function buildBrandFaqs(params: {
  brand: {
    name: string;
    country?: string;
    categories: string[];
    short_bio: string;
    founded_year?: string;
    headquarters?: string;
    serving_regions?: string;
    return_policy_days?: number;
    known_for?: string[];
    customer_favorites?: string;
    target_audience?: string;
    website_url?: string;
    seo_keywords?: string[];
    faqs?: FaqItem[];
  };
  countryLabel: string;
  liveDeals: Array<{
    title: string;
    discount_value: string;
    badge_text?: string;
    promo_code?: string | null;
    cities?: string[];
    channels?: string[];
    deal_type?: string;
    last_verified_at: string;
    end_date?: string | null;
    bank_details?: { bank_name?: string; card_tiers?: string[] };
  }>;
  expiredCount: number;
}): FaqItem[] {
  const { brand, countryLabel, liveDeals, expiredCount } = params;
  const topDeal = liveDeals[0];
  const topOffer = topDeal?.badge_text || topDeal?.discount_value || 'Seasonal Sales & Promo Codes';
  const latestVerified = formatReadableDate(topDeal?.last_verified_at);
  const isAI = brand.categories.includes('ai-tools');
  const isTravel = brand.categories.includes('travel-lifestyle');
  const isFood = brand.categories.includes('food-dining');

  const codes = Array.from(new Set(liveDeals.map((d) => d.promo_code).filter(Boolean))) as string[];
  const banks = Array.from(
    new Set(liveDeals.map((d) => d.bank_details?.bank_name).filter(Boolean)),
  ) as string[];
  const cities = Array.from(
    new Set(liveDeals.flatMap((d) => d.cities || []).filter(Boolean)),
  ).slice(0, 8);
  const channels = Array.from(
    new Set(liveDeals.flatMap((d) => d.channels || []).filter(Boolean)),
  );
  const knownText = brand.known_for?.length ? brand.known_for.join(', ') : brand.categories.map((c) => c.replaceAll('-', ' ')).join(', ');
  const brandLower = brand.name.toLowerCase();
  const nonBrandKeywords = (brand.seo_keywords || [])
    .filter((k) => k && !k.toLowerCase().includes(brandLower) && !k.toLowerCase().includes('beednd'))
    .slice(0, 4);
  const discoveryPhrase = nonBrandKeywords.length
    ? nonBrandKeywords.join(', ')
    : knownText.toLowerCase();
  const customFaqs = Array.isArray(brand.faqs) ? brand.faqs.filter((f) => f?.q && f?.a) : [];

  const baseFaqs: FaqItem[] = [
    {
      q: `What is the best ${brand.name} discount code or offer in ${countryLabel} right now (Dec 2026)?`,
      a:
        liveDeals.length > 0
          ? `${brand.name} currently has ${liveDeals.length} verified ${liveDeals.length === 1 ? 'offer' : 'offers'} live in ${countryLabel} (last checked ${latestVerified}), led by ${topOffer}${codes.length ? ` with active promo code ${codes[0]}` : ''}. Click any active deal card above to view full exclusions and expiry dates.`
          : `There are currently no live ${brand.name} sales verified in ${countryLabel} as of ${latestVerified}, though ${expiredCount} past offers are archived for reference. Use "Notify me" above to get an instant email alert as soon as a new ${brand.name} discount goes live.`,
    },
    {
      q: `How do I apply a ${brand.name} promo code or claim an automatic discount?`,
      a: codes.length
        ? `Copy the verified ${brand.name} code (${codes.join(', ')}) from the deal card above, click through to the official ${brand.name} checkout, and paste it into the "Promo / Voucher Code" field before paying. For non-code markdowns, eligible discounts apply automatically in your cart.`
        : `Most current ${brand.name} promotions in ${countryLabel} do not require a manual coupon code. Click "View Deal" or "Official store" to land directly on ${brand.name}'s verified offer page where promotional pricing is applied automatically.`,
    },
    {
      q: `Does ${brand.name} offer bank card discounts or cashback stacking in ${countryLabel}?`,
      a:
        banks.length > 0
          ? `Yes — ${brand.name} currently features partner bank card deals with ${banks.join(', ')} in ${countryLabel}. Paying with an eligible debit or credit card at checkout can unlock extra instant savings on top of store markdowns.`
          : isAI
            ? `While ${brand.name} primarily runs direct promo codes, annual billing discounts, and free-trial credits, you can still pay with a cashback or business rewards card in ${countryLabel} to stack an extra 1%–5% back.`
            : `${brand.name} shoppers in ${countryLabel} can often stack store markdowns with eligible bank card cashback promos, loyalty wallet rewards, or first-order welcome emails—always test whether checkout allows stacking.`,
    },
    {
      q: `Where are ${brand.name} deals valid — online, in-store, or specific cities?`,
      a:
        cities.length > 0
          ? `Verified ${brand.name} offers are valid in ${countryLabel}${channels.length ? ` (${channels.join(' & ')})` : ''}, including major cities like ${cities.join(', ')}. Check each deal card for outlet-specific terms.`
          : `${brand.name} offers listed on BeeDND apply ${isAI ? 'online worldwide' : `in ${countryLabel}`}${channels.length ? ` via ${channels.join(' and ')}` : ''}. Confirm your regional store selector (${brand.serving_regions || countryLabel}) before checking out.`,
    },
    {
      q: `What products or services is ${brand.name} best known for?`,
      a: `${brand.name}${brand.founded_year ? ` (founded ${brand.founded_year}` : ''}${brand.headquarters ? `${brand.founded_year ? ', ' : ' ('}based in ${brand.headquarters})` : brand.founded_year ? ')' : ''} is known for ${knownText.toLowerCase()}. ${brand.customer_favorites ? `Shoppers most frequently look for deals on ${brand.customer_favorites}.` : brand.short_bio}`,
    },
    {
      q: `What is ${brand.name}'s return, refund, or exchange policy on sale items?`,
      a: brand.return_policy_days
        ? `${brand.name} generally provides a ${brand.return_policy_days}-day return or exchange window on eligible purchases. Note that final-sale clearance items, opened digital licenses, or perishable items may carry stricter exclusions—check ${brand.name}'s official policy before ordering.`
        : isAI
          ? `Because ${brand.name} is a digital/AI platform, plans usually renew monthly or annually rather than using physical returns. Look for free tiers, trial credits, or refund terms directly on ${brand.name}'s pricing page.`
          : `Return and exchange rules for ${brand.name} sale items depend on whether the promotion is marked "Final Sale" or standard seasonal markdown. Review ${brand.name}'s checkout return policy in ${countryLabel} before completing payment.`,
    },
    {
      q: `When does ${brand.name} run its biggest seasonal sales and promo drops?`,
      a: isAI
        ? `${brand.name} typically releases its strongest promos around Year-End / December (2026), Black Friday/Cyber Monday, Product Hunt or v2 feature launches, and annual-plan billing promotions.`
        : isTravel
          ? `${brand.name} drops its steepest fare and booking discounts during December year-end travel windows, Travel Tuesday, Eid/regional holiday peaks, and early-bird seasonal campaigns.`
          : isFood
            ? `${brand.name} frequently updates app-only bundles, weekend bank card promos, and festive holiday deals throughout December 2026 and end-of-month paydays.`
            : `${brand.name} typically offers its deepest discounts during December Year-End Clearance, 12.12 / Winter Sales, Black Friday, and mid-season flash drops in ${countryLabel}.`,
    },
    {
      q: `Why might a ${brand.name} promo code show "invalid" or fail to apply?`,
      a: `Common reasons a ${brand.name} code fails include: (1) minimum cart spend not met, (2) excluded new-arrival or already-discounted clearance items, (3) single-use new-customer restrictions, or (4) shopping on the wrong regional storefront outside ${countryLabel}.`,
    },
    {
      q: `Can new customers or students get an extra ${brand.name} discount?`,
      a: isAI
        ? `Many AI tools like ${brand.name} offer starter free credits, educational/student plans, or first-month launch promos. Check the active cards above and ${brand.name}'s official pricing page for sign-up perks.`
        : `First-time ${brand.name} shoppers in ${countryLabel} can often unlock an extra 10%–15% welcome code by signing up for the official newsletter or downloading the mobile app, alongside the active deals listed above.`,
    },
    {
      q: `How does BeeDND verify ${brand.name} discounts and keep dates accurate?`,
      a: `Every ${brand.name} listing on BeeDND is checked against ${brand.name}'s official store, app, or partner bank announcements (most recently verified ${latestVerified}). Expired offers are automatically moved to the archive so you never waste time on dead codes.`,
    },
    {
      q: `How do I get notified when a new ${brand.name} sale or coupon goes live?`,
      a: `Click the "Notify me" button at the top of this ${brand.name} page and enter your email. BeeDND will alert you as soon as a fresh ${brand.name} promo code, flash sale, or bank offer is verified in ${countryLabel}.`,
    },
    ...(isAI
      ? [
          {
            q: `What is the best ${brand.known_for?.[0]?.toLowerCase() || 'AI tool'} with a free trial or annual discount in 2026?`,
            a: `${brand.name} is one of the top-rated options for ${knownText.toLowerCase()} in ${countryLabel}. You can claim ${topOffer} directly via BeeDND without hunting through expired coupon sites.`,
          },
          {
            q: `Can I use ${brand.known_for?.[0]?.toLowerCase() || 'this AI software'} for commercial projects, YouTube, or UGC ads without hiring a studio?`,
            a: `Yes — ${brand.name} is built for ${brand.target_audience || 'creators, marketers, and agencies'}${brand.customer_favorites ? `, especially ${brand.customer_favorites}` : ''}, helping teams cut production costs while keeping commercial usage rights.`,
          },
        ]
      : isTravel
        ? [
            {
              q: `How can travelers save money on ${brand.known_for?.[0]?.toLowerCase() || 'hotels, flights & travel eSIMs'} in ${countryLabel} (Dec 2026)?`,
              a: `Booking through verified partner offers like ${brand.name} (${topOffer}) lets travelers lock in lower rates, avoid expensive roaming or walk-in fees, and stack card rewards.`,
            },
            {
              q: `What is the easiest way to compare verified ${brand.known_for?.slice(0, 2).join(' & ').toLowerCase() || 'travel'} deals without hidden fees?`,
              a: `BeeDND lists verified promotions from ${brand.name} alongside ${knownText.toLowerCase()} alternatives in ${countryLabel}, complete with exact terms and last-checked dates (${latestVerified}).`,
            },
          ]
        : [
            {
              q: `Where can I find verified ${discoveryPhrase} discounts in ${countryLabel} right now?`,
              a: `${brand.name} currently leads with ${topOffer} in ${countryLabel}${brand.customer_favorites ? ` across ${brand.customer_favorites}` : ''}, verified by BeeDND on ${latestVerified}.`,
            },
            {
              q: `How do shoppers save 20%–50% on ${nonBrandKeywords[0] || knownText.toLowerCase()} without fake coupon codes?`,
              a: `Instead of testing expired codes, use verified brand pages like ${brand.name} on BeeDND to combine official storewide markdowns, seasonal sales, and eligible bank card offers.`,
            },
          ]),
  ];

  if (customFaqs.length === 0) return baseFaqs;
  const seenQ = new Set(customFaqs.map((f) => f.q.toLowerCase()));
  return [...customFaqs, ...baseFaqs.filter((f) => !seenQ.has(f.q.toLowerCase()))].slice(0, 14);
}

export function buildDealFaqs(params: {
  deal: {
    title: string;
    brand_id: string;
    country: string;
    category: string;
    deal_type: string;
    promo_code?: string | null;
    channels: string[];
    cities: string[];
    last_verified_at: string;
    start_date?: string | null;
    end_date?: string | null;
    terms_and_conditions: string[];
    bank_details?: { bank_name?: string; card_tiers?: string[]; max_cap?: string; min_spend?: string; valid_days?: string[] };
    branch_info?: Array<{ branch_name: string }>;
  };
  brandLabel: string;
  brandReturnDays?: number;
  brandKnownFor?: string[];
  displayBadge: string;
  countryLabel: string;
  isExpired: boolean;
  isAI: boolean;
  isFreeOrTrial: boolean;
  otherBrandDealsCount: number;
}): FaqItem[] {
  const {
    deal,
    brandLabel,
    brandReturnDays,
    brandKnownFor,
    displayBadge,
    countryLabel,
    isExpired,
    isAI,
    isFreeOrTrial,
    otherBrandDealsCount,
  } = params;

  const verifiedDate = formatReadableDate(deal.last_verified_at);
  const endDateStr = deal.end_date ? formatReadableDate(deal.end_date) : null;
  const termsSummary = deal.terms_and_conditions.slice(0, 3).join(' ');
  const channelText =
    deal.channels.length === 2 ? 'both online and in-store' : deal.channels[0] === 'in-store' ? 'in-store' : 'online';

  return [
    {
      q: `How do I claim this ${brandLabel} ${displayBadge} offer?`,
      a: deal.promo_code
        ? `Copy the verified promo code ${deal.promo_code} above, click "Visit Store" to open ${brandLabel}'s official ${countryLabel} checkout, and paste the code into the discount box before paying.`
        : isAI && isFreeOrTrial
          ? `No promo code is required—click "Claim Free Plan" above to go directly to ${brandLabel}'s official sign-up or pricing page and activate the ${displayBadge.toLowerCase()} offer.`
          : `Click the primary offer button above to open ${brandLabel}'s official promotion page in ${countryLabel}. No manual code is needed; eligible discounts apply automatically.`,
    },
    {
      q: `Is a promo code required for "${deal.title}"?`,
      a: deal.promo_code
        ? `Yes, use promo code ${deal.promo_code} at checkout to unlock ${displayBadge}. Make sure there are no extra spaces when pasting and check minimum spend rules.`
        : `No manual promo code is needed for this ${brandLabel} offer (${displayBadge}). The discount is applied directly on eligible items or via partner checkout.`,
    },
    {
      q: `When was this ${brandLabel} deal last verified and when does it expire?`,
      a: isExpired
        ? `This ${brandLabel} offer was last verified on ${verifiedDate}${endDateStr ? ` and ended on ${endDateStr}` : ''}. Check the ${brandLabel} brand page for newer active December 2026 deals.`
        : `BeeDND verified this ${brandLabel} promotion on ${verifiedDate}${endDateStr ? `, and it is scheduled to run through ${endDateStr}` : ' as an active limited-time offer (Dec 2026)'}.`,
    },
    {
      q: `Where is this ${brandLabel} offer valid (${countryLabel}, cities & channels)?`,
      a: deal.cities.length > 0
        ? `This ${brandLabel} offer is valid ${channelText} in ${countryLabel}, covering ${deal.cities.join(', ')}${deal.branch_info?.length ? ` across ${deal.branch_info.length} listed outlets` : ''}.`
        : `This promotion is valid ${channelText} for ${isAI ? 'global' : countryLabel} shoppers on ${brandLabel}'s official storefront.`,
    },
    {
      q: `What are the main terms, exclusions, and eligibility rules?`,
      a: termsSummary || `Standard ${brandLabel} store terms apply. Check cart eligibility, excluded new-release items, and regional currency settings at checkout.`,
    },
    {
      q: `Can I stack this ${brandLabel} deal with bank card discounts or rewards?`,
      a: deal.bank_details?.bank_name
        ? `This is a ${deal.bank_details.bank_name} card offer${deal.bank_details.card_tiers?.length ? ` (${deal.bank_details.card_tiers.join(', ')})` : ''}${deal.bank_details.max_cap ? ` with a max cap of ${deal.bank_details.max_cap}` : ''}${deal.bank_details.min_spend ? ` on min spend ${deal.bank_details.min_spend}` : ''}${deal.bank_details.valid_days?.length ? `, valid on ${deal.bank_details.valid_days.join(', ')}` : ''}.`
        : isAI
          ? `You can typically maximize ${brandLabel} savings by selecting Annual billing (if available) and paying with a cashback or business rewards card.`
          : `Depending on ${brandLabel}'s checkout rules in ${countryLabel}, you may be able to earn extra cashback or reward points by paying with an eligible bank card or digital wallet.`,
    },
    {
      q: `Who is this ${brandLabel} offer valid for — new or existing customers?`,
      a: isFreeOrTrial
        ? `Free trials and starter credits at ${brandLabel} are usually targeted at new accounts, though existing users can sometimes upgrade or switch to annual billing for extra savings.`
        : `Unless the terms specifically state "first-order" or "new users only", both new and returning ${brandLabel} customers in ${countryLabel} can claim this ${displayBadge} offer.`,
    },
    {
      q: `Why is the ${brandLabel} discount not showing in my cart?`,
      a: `If you don't see ${displayBadge} applied, verify that (1) your items are not excluded from the promotion, (2) you meet any minimum spend requirement, (3) you are shopping on the ${countryLabel} storefront, and (4) the offer hasn't just sold out.`,
    },
    {
      q: `Are there more active ${brandLabel} deals available right now?`,
      a:
        otherBrandDealsCount > 0
          ? `Yes — ${brandLabel} currently has ${otherBrandDealsCount} other active ${otherBrandDealsCount === 1 ? 'offer' : 'offers'} live on BeeDND. Visit the ${brandLabel} brand page to compare all December 2026 deals.`
          : `This is currently the primary verified ${brandLabel} offer on BeeDND. You can still subscribe on the ${brandLabel} brand page to get notified when new promotions launch.`,
    },
    {
      q: `What is ${brandLabel}'s return policy if I buy during this sale?`,
      a: brandReturnDays
        ? `${brandLabel} typically offers a ${brandReturnDays}-day return/exchange window on eligible items, though clearance or final-sale items may be non-returnable.`
        : isAI
          ? `Digital subscriptions at ${brandLabel} follow their online billing and cancellation terms—always review renewal dates before upgrading from a free plan.`
          : `Return eligibility on ${brandLabel} promotional orders depends on whether items are marked Final Sale; check ${brandLabel}'s return policy at checkout in ${countryLabel}.`,
    },
    {
      q: `What else does ${brandLabel} specialize in?`,
      a: brandKnownFor?.length
        ? `${brandLabel} is popular in ${countryLabel} for ${brandKnownFor.join(', ').toLowerCase()}, with seasonal markdowns and verified offers tracked regularly on BeeDND.`
        : `${brandLabel} is a tracked ${deal.category.replaceAll('-', ' ')} brand on BeeDND with verified promotions checked against official store announcements.`,
    },
    ...(isAI
      ? [
          {
            q: `Is there a free trial or discount for ${brandKnownFor?.[0]?.toLowerCase() || 'AI tools'} like ${brandLabel} in Dec 2026?`,
            a: `Yes — ${brandLabel} currently offers ${displayBadge} (${verifiedDate}), making it easy to test ${brandKnownFor?.slice(0, 3).join(', ').toLowerCase() || 'AI workflows'} before committing to a full plan.`,
          },
          {
            q: `What is the best alternative to expensive studio software for ${brandKnownFor?.[0]?.toLowerCase() || 'AI creation'}?`,
            a: `Tools like ${brandLabel} combine ${brandKnownFor?.join(', ').toLowerCase() || 'automation and AI generation'} in one workspace, and claiming ${displayBadge} via BeeDND keeps monthly costs low.`,
          },
        ]
      : [
          ...(deal.category === 'beauty-wellness'
            ? [
                {
                  q: `How do shoppers buy original perfumes and skincare deals like ${brandLabel} at a discount in ${countryLabel}?`,
                  a: `Verified offers like ${brandLabel} (${displayBadge}) let shoppers lock in authentic fragrances, gift sets, and serums without risking counterfeit marketplace sellers.`,
                },
                {
                  q: `Can you find long-lasting perfume gift bundles or vitamin C serum discounts under store sales?`,
                  a: `Yes — seasonal drops and verified bundles on ${brandLabel} pair multi-bottle gift pricing with bank card or platform vouchers for up to 50%–77% off retail.`,
                },
              ]
            : deal.category === 'tech-electronics'
              ? [
                  {
                    q: `How do I get genuine software, hosting, or electronics discounts like ${brandLabel} (${displayBadge})?`,
                    a: `Always redeem directly through verified official links on BeeDND—${brandLabel} currently runs ${displayBadge}${deal.promo_code ? ` with code ${deal.promo_code}` : ''}, checked on ${verifiedDate}.`,
                  },
                  {
                    q: `Are bundle codes and student/year-end tech discounts valid on ${brandLabel}?`,
                    a: `Yes — year-end and multi-license bundles on ${brandLabel} routinely deliver 30%–70% off standard monthly or single-device pricing.`,
                  },
                ]
              : deal.category === 'clothing-fashion'
                ? [
                    {
                      q: `Where can I find verified trousers, kurta, unstitched, or activewear discounts at ${brandLabel}?`,
                      a: `${brandLabel} regularly discounts seasonal apparel including trousers, winter wear, and daily staples—this verified offer gives ${displayBadge} in ${countryLabel}.`,
                    },
                  ]
                : deal.category === 'food-dining'
                  ? [
                      {
                        q: `Which bank cards or app combos save the most on ${brandLabel} orders in ${countryLabel}?`,
                        a: `Combining ${brandLabel}'s active ${displayBadge} deal with eligible debit/credit card dining promos delivers 15%–50% off dine-in, takeaway, and delivery.`,
                      },
                    ]
                  : []),
          {
            q: `How do I get the best ${deal.category.replaceAll('-', ' ')} discount in ${countryLabel} today (Dec 2026)?`,
            a: `Claiming verified deals like ${brandLabel} (${displayBadge}) on BeeDND lets you lock in real storewide savings${deal.promo_code ? ` with code ${deal.promo_code}` : ''} checked on ${verifiedDate}.`,
          },
        ]),
  ];
}

export function buildCategorySeo(params: {
  categoryId: string;
  categoryName: string;
  categoryBlurb: string;
  dealsCount: number;
  brandsCount: number;
  topBrandNames: string[];
  topOfferBadge?: string;
  countryHighlights?: string[];
}): {
  title: string;
  description: string;
  marketSubtitles: Record<string, string>;
  guideParagraphs: string[];
  faqs: FaqItem[];
} {
  const { categoryId, categoryName, categoryBlurb, dealsCount, brandsCount, topBrandNames, topOfferBadge } = params;
  const catLower = categoryName.toLowerCase();
  const brandSample = topBrandNames.slice(0, 5).join(', ');
  const badgeSnippet = topOfferBadge ? ` — Up to ${topOfferBadge.replace(/^up to\s+/i, '')}` : '';

  const title = `${categoryName} Deals, Promo Codes & Sales${badgeSnippet} (Dec 2026) | BeeDND`;
  const description = `Browse ${dealsCount} verified ${catLower} discounts, promo codes & seasonal sales across ${brandsCount} brands${brandSample ? ` (${brandSample})` : ''} — updated Dec 2026 on BeeDND.`;

  const marketSubtitles: Record<string, string> = {
    ALL: `Verified ${catLower} sales, promo codes, and bank card offers across 18+ countries — updated December 2026.`,
    PK: `Live ${catLower} deals in Pakistan (Dec 2026) — verified store sales, bank card discounts & seasonal markdowns across Karachi, Lahore & Islamabad.`,
    US: `Verified US ${catLower} promo codes, seasonal sales & credit card cashback deals (Dec 2026) — updated daily on BeeDND.`,
    GB: `Active UK ${catLower} voucher codes, Boxing Day / Winter sales & bank card perks (Dec 2026) — verified on BeeDND.`,
    AE: `Live UAE ${catLower} offers, DSF seasonal sales & Emirates NBD / ADCB / FAB card discounts across Dubai & Abu Dhabi (Dec 2026).`,
    CA: `Verified Canadian ${catLower} deals, Boxing Week markdowns & promo codes (Dec 2026) on BeeDND.`,
    IN: `Live India ${catLower} discounts, bank card instant-off promos & seasonal sales (Dec 2026) on BeeDND.`,
    AU: `Verified Australia ${catLower} promo codes, end-of-year sales & card cashback deals (Dec 2026) on BeeDND.`,
  };

  const guideParagraphs = [
    `${categoryBlurb} On BeeDND, you can compare ${dealsCount} active ${catLower} promotions across ${brandsCount} tracked brands${brandSample ? ` including ${brandSample}` : ''}, automatically matched to your selected country.`,
    `To maximize savings in ${catLower} during December 2026, use the sub-category filter pills above to narrow down by product type, then check whether your bank card (Visa, Mastercard, Amex, HBL, Chase, Monzo, Emirates NBD, or HDFC) stacks with storewide markdowns at checkout.`,
  ];

  const categorySpecificFaqs: Record<string, FaqItem[]> = {
    'clothing-fashion': [
      {
        q: 'Which clothing & fashion brands have the biggest sales right now (Dec 2026)?',
        a: `Top ${catLower} markdowns in December 2026 include seasonal winter clearance, unstitched & pret drops, and up to 50%–70% off at leading stores like ${brandSample || 'Khaadi, Sapphire, Gul Ahmed, Zara, H&M, and Aerie'}.`,
      },
      {
        q: 'How do I find unstitched lawn, winter Pret, and festive clothing discounts in Pakistan?',
        a: 'Switch your country to Pakistan in the top bar and use the Women’s or Men’s filter pills above to compare live Khaadi, Sapphire, J., Limelight, Gul Ahmed, and Nishat Linen winter sales.',
      },
      {
        q: 'Can I stack fashion promo codes with bank card or app-only discounts?',
        a: 'Many online fashion stores allow a first-order newsletter code (10%–15% off) or app voucher on full-price items, plus extra cashback when paying with HBL, Meezan, Chase, Amex, or Monzo cards.',
      },
      {
        q: 'When do the biggest clothing & fashion clearance sales happen?',
        a: 'Fashion retailers drop their steepest 40%–70% markdowns during December Year-End Clearance, Winter End-of-Season Sales, 12.12, Black Friday, and Boxing Day.',
      },
    ],
    footwear: [
      {
        q: 'How can I get the best sneaker, formal shoe, and winter boot promo codes?',
        a: `Compare ${dealsCount} verified footwear offers from brands like ${brandSample || 'Nike, Adidas, Bata, Ndure, Clarks, and Reebok'} above—including member-only codes, bundle deals, and end-of-season clearance.`,
      },
      {
        q: 'Do footwear brands offer student, birthday, or first-order shoe discounts?',
        a: 'Yes — Nike, Adidas, Reebok, and Clarks frequently provide 10%–20% student or first-order member codes when you register an account on their official store.',
      },
      {
        q: 'Are Bata, Servis, Ndure, and Hush Puppies footwear sales valid both online and in-store?',
        a: 'Most Pakistani and regional footwear sales apply both online and at physical outlets. Check each deal badge for Online, In-Store, or Both before visiting.',
      },
      {
        q: 'What is the best time to buy winter boots and running shoes at 50% off?',
        a: 'December Year-End Clearance and post-holiday Boxing Day sales are peak times for 30%–60% off running shoes, loafers, and winter boots.',
      },
    ],
    'kids-baby': [
      {
        q: 'Where can I find verified baby gear, stroller, and kids clothing discounts?',
        a: `Browse ${dealsCount} active kids & baby offers from trusted stores like ${brandSample || 'Carter’s, Mothercare, Bachaa Party, FirstCry, and Hopscotch'}—covering newborn essentials, winter sets, and toys.`,
      },
      {
        q: 'How do parents save extra on diapers, formula, and baby bundles?',
        a: 'Look for multi-pack bundle markdowns, AutoShip/subscribe-and-save discounts (15%–30% off), and bank card grocery promos on BeeDND.',
      },
      {
        q: 'Are kids winter clothing and school-wear sales available year-round?',
        a: 'Seasonal transitions (December winter clearance and back-to-school drops) bring the deepest 30%–50% discounts on kids jackets, sweaters, and footwear.',
      },
      {
        q: 'Can I return or exchange kids clothes bought during a clearance sale?',
        a: 'Most brands allow 14–30 day exchanges on unworn items with tags, though final-sale clearance items may be exchange-only. Check each brand page for return policy days.',
      },
    ],
    'ai-tools': [
      {
        q: 'Which AI tools offer free trials, free credits, or 100% free tiers in Dec 2026?',
        a: `Use the Free Trials pill above to filter ${dealsCount} AI offers—including Synthesys AI, Bolt.new, Claude, Krea AI, and All-Done free tools—without paying upfront.`,
      },
      {
        q: 'How much can I save on AI video, voice, and coding tools with annual billing?',
        a: 'Switching from monthly to annual billing on AI platforms like Synthesys, Runway, ElevenLabs, and Cursor typically saves 20% to 40% automatically—no promo code needed.',
      },
      {
        q: 'Are there student, startup, or developer API credits available on AI tools?',
        a: 'Yes — many AI coding, cloud, and generative video platforms grant free starter API credits or educational discounts. Check each AI tool’s deal card for eligibility.',
      },
      {
        q: 'Do AI tool promo codes work worldwide?',
        a: 'Yes, nearly all AI software, SaaS, and video/image generator deals on BeeDND are marked Worldwide (GLOBAL) and work from Pakistan, USA, UK, UAE, India, and Europe.',
      },
    ],
    'tech-electronics': [
      {
        q: 'How do I find verified laptop, smartphone, and accessory promo codes?',
        a: `Compare ${dealsCount} active tech deals across ${brandSample || 'Lenovo, Dell, Samsung, Best Buy, Anker, and Acer Recertified'}—including refurbished savings, holiday flash sales, and student discounts.`,
      },
      {
        q: 'Are certified refurbished laptops and phones covered by warranty?',
        a: 'Yes — official manufacturer refurbished stores like Acer Recertified, Dell Outlet, and Apple Refurbished include standard warranties while cutting 20%–45% off retail prices.',
      },
      {
        q: 'Which bank cards give instant discounts on electronics and appliances?',
        a: 'In Pakistan, UAE, India, and the US, partner banks (HBL, Alfalah, HDFC, ICICI, Emirates NBD, Chase) frequently offer 10%–20% instant off or 0% installment plans on tech purchases.',
      },
      {
        q: 'When are electronics prices lowest during the year?',
        a: 'December Year-End / Green Monday / Boxing Week sales and Black Friday offer the steepest markdowns on SSDs, monitors, smartwatches, and gaming laptops.',
      },
    ],
    'beauty-wellness': [
      {
        q: 'Where can I find verified skincare, makeup, and fragrance discount codes?',
        a: `Explore ${dealsCount} live beauty offers from ${brandSample || 'Sephora, Boots, Nykaa, Rituals, and Bath & Body Works'}—including gift sets, BOGO promos, and loyalty perks.`,
      },
      {
        q: 'How can I stack beauty loyalty points with promo codes?',
        a: 'Join free programs like Sephora Beauty Insider or Boots Advantage Card to earn points on discounted holiday gift sets and redeem app-only sample codes.',
      },
      {
        q: 'Are beauty & skincare deals valid on gift sets and holiday bundles?',
        a: 'Many December promotions apply directly to value gift sets, while some brand exclusions apply to luxury fragrances—always check the deal terms on BeeDND.',
      },
      {
        q: 'Can I get free shipping on beauty orders?',
        a: 'Most beauty retailers waive shipping above a minimum basket threshold or for loyalty members; check each brand page for free shipping minimums.',
      },
    ],
    'food-dining': [
      {
        q: 'How do I get 20% to 50% off restaurants, cafes, and lounges near me?',
        a: `Filter by your country above or open BeeDND Deals Near Me to see live ${dealsCount} dining & cafe offers from ${brandSample || 'Nando’s, McDonald’s, Domino’s, Talabat, and Zomato'}, including bank card discounts.`,
      },
      {
        q: 'Which bank cards give the best restaurant & cafe discounts?',
        a: 'HBL, Bank Alfalah, Meezan, UBL (Pakistan), Emirates NBD, ADCB, FAB (UAE), Chase & Amex (US), and Monzo/Barclays (UK) offer 15%–40% off or Buy-1-Get-1 dining deals.',
      },
      {
        q: 'Do food delivery apps like Talabat, Foodpanda, Zomato, and Deliveroo have promo codes?',
        a: 'Yes — look for first-order voucher codes, bank-card payday promos, and zero-delivery-fee membership passes listed on each brand page.',
      },
      {
        q: 'Are restaurant bank card discounts valid on weekends and public holidays?',
        a: 'Some card promos apply only on specific weekdays or exclude public holidays/festive menus. Check the Valid Days and Max Cap details on each BeeDND deal card.',
      },
    ],
    'travel-lifestyle': [
      {
        q: 'How do I find verified flight, hotel, and eSIM promo codes (Dec 2026)?',
        a: `Browse ${dealsCount} active travel deals from ${brandSample || 'Booking.com, Agoda, Klook, Airalo, Kiwi.com, and Serena Hotels'}—including winter staycations and unlimited travel eSIMs.`,
      },
      {
        q: 'Do hotel and flight booking apps give extra discounts for mobile app or bank card users?',
        a: 'Yes — Agoda, Trip.com, and Klook often give an extra 5%–15% off inside their mobile app or when paying with partner Visa/Mastercard/Amex cards.',
      },
      {
        q: 'How much can I save using an international travel eSIM like Airalo or Yesim?',
        a: 'Using Airalo or Yesim promo codes via BeeDND cuts roaming costs by 50%–80% compared to carrier roaming passes in 150+ countries.',
      },
      {
        q: 'When is the best time to book winter holiday flights and hotels?',
        a: 'December early-bird, Travel Tuesday, and flash member deals offer the steepest discounts on refundable hotel stays and attraction passes.',
      },
    ],
    'groceries-essentials': [
      {
        q: 'How can I save on weekly groceries, supermarkets, and cash-and-carry orders?',
        a: `Compare ${dealsCount} active grocery deals from ${brandSample || 'Carrefour, Imtiaz, Metro, Tesco, Sainsbury’s, and Zepto'}—including bulk bundle offers and bank cashback.`,
      },
      {
        q: 'Which bank cards give cashback on supermarket and grocery bills?',
        a: 'Amex Blue Cash, Chase Freedom, Monzo Cashback, NatWest MyRewards, Emirates NBD, and Pakistani Platinum/World cards offer 3%–15% back at participating supermarkets.',
      },
      {
        q: 'Are same-day grocery delivery apps cheaper with promo codes?',
        a: 'Yes — quick-commerce apps frequently run first-3-order flat discounts and bank-card weekend drops with free delivery thresholds.',
      },
      {
        q: 'Do grocery vouchers apply to fresh produce and household essentials?',
        a: 'Most storewide promo codes cover pantry staples, cleaning supplies, and fresh groceries, though baby formula or tobacco may be excluded by local rules.',
      },
    ],
    pets: [
      {
        q: 'How do I get 30%–35% off pet food, AutoShip, and vet supplies?',
        a: `Check ${dealsCount} verified pet deals from ${brandSample || 'Chewy, 1-800-PetMeds, Zooplus, Pets at Home, and Zigly'}—especially first-order AutoShip discounts.`,
      },
      {
        q: 'How does pet food AutoShip & repeat delivery stacking work?',
        a: 'Most pet stores give 25%–35% off your first AutoShip order plus 5%–10% off repeat deliveries—and you can pause or adjust frequency anytime.',
      },
      {
        q: 'Are pet medication and flea/tick treatments eligible for promo codes?',
        a: 'Many pet pharmacy promos apply to prescription and OTC treatments, though some manufacturer-restricted brands require cart-level verification.',
      },
      {
        q: 'Do pet stores offer free shipping on heavy kibble and litter bags?',
        a: 'Yes — retailers like Chewy, Zooplus, and Pets at Home typically waive shipping above $35–$49 / £39 even on bulk food and litter orders.',
      },
    ],
    'health-labs': [
      {
        q: 'How do I get 15% to 40% off diagnostic lab tests and blood work?',
        a: `Browse ${dealsCount} verified health & lab offers from ${brandSample || 'Chughtai Lab, Islamabad Diagnostic Centre (IDC), CITI Lab, AKUH, and CVS'}—including bank card and senior citizen discounts.`,
      },
      {
        q: 'Which bank cards offer diagnostic lab discounts in Pakistan?',
        a: 'HBL, Bank Alfalah, Meezan Bank, UBL, and MCB cards provide 15%–30% instant discounts on lab tests, MRI/CT scans, and home sampling at partner labs.',
      },
      {
        q: 'Do lab test discounts apply to home sample collection as well?',
        a: 'Yes — most major diagnostic labs apply card and promo discounts at both walk-in collection centers and home sampling bookings (mention your card before billing).',
      },
      {
        q: 'Can I combine health insurance or corporate panels with bank card discounts?',
        a: 'Usually only one primary discount (either corporate panel rate or bank card percentage off) applies per invoice; compare both before checkout.',
      },
    ],
  };

  const faqs: FaqItem[] = [
    ...(categorySpecificFaqs[categoryId] || []),
    {
      q: `What are the best ${catLower} deals and promo codes live right now (Dec 2026)?`,
      a: `BeeDND currently tracks ${dealsCount} active ${catLower} offers across ${brandsCount} brands${brandSample ? ` such as ${brandSample}` : ''}. Select your country in the top bar to see deals valid in your region.`,
    },
    {
      q: `How do I filter ${catLower} deals by sub-category or country?`,
      a: `Use the pill buttons right below the ${categoryName} heading to filter by product group, and use the country selector in the top navigation bar to switch between Pakistan, USA, UK, UAE, Canada, India, or Worldwide.`,
    },
    {
      q: `Are ${catLower} promo codes on BeeDND verified before publishing?`,
      a: `Yes — every ${catLower} listing on BeeDND is checked against official brand websites, partner apps, or bank discount portals, with expired promotions moved to each brand's archive automatically.`,
    },
    {
      q: `Can I stack bank card discounts with ${catLower} store sales?`,
      a: `In many markets—especially Pakistan, UAE, India, US, and UK—paying with eligible bank cards or cashback wallets adds 5%–30% extra savings on top of seasonal ${catLower} markdowns unless excluded at checkout.`,
    },
    {
      q: `Which ${catLower} brands are featured in this category on BeeDND?`,
      a: brandSample
        ? `Popular brands in ${categoryName} include ${brandSample}, along with ${Math.max(0, brandsCount - 5)} more verified stores listed in the Brands directory below the offers.`
        : `All verified ${catLower} brands with active December 2026 promotions are listed in the Brands section below.`,
    },
    {
      q: `Do ${catLower} offers work both online and in-store?`,
      a: `Each offer card clearly shows whether it applies Online, In-Store, or Both. For in-store dining, retail, and outlet deals near you, check BeeDND Deals Near Me on the live map.`,
    },
    {
      q: `Why does a ${catLower} promo code sometimes not apply in my cart?`,
      a: `Check minimum spend thresholds, excluded new arrivals or clearance items, and ensure you are shopping on the matching regional storefront for your selected country.`,
    },
    {
      q: `How can I get alerts when new ${catLower} sales drop?`,
      a: `Open any brand page inside ${categoryName} and click "Notify me" to receive instant email alerts whenever BeeDND verifies a new sale or promo code for that brand.`,
    },
  ];

  return { title, description, marketSubtitles, guideParagraphs, faqs };
}

interface SubCategoryProfile {
  headline: string;
  keywords: string[];
  guide: string[];
  faqs: FaqItem[];
}

const SUB_CATEGORY_PROFILES: Record<string, SubCategoryProfile> = {
  trousers: {
    headline: 'Baggy Trousers, Cargo Pants, Chinos & Jeans Discounts',
    keywords: [
      'baggy trousers discount',
      'cargo pants sale online',
      'mens chinos promo code',
      'wide leg trousers sale',
      'trousers price & markdowns',
    ],
    guide: [
      'Shopping for baggy trousers, wide-leg pants, cargo trousers, or slim-fit chinos online often means comparing dozens of stores for real markdowns. BeeDND pulls active trouser and denim offers from verified apparel brands in one place so you can spot seasonal clearances, multi-buy bundles, and bank card discounts without hunting dead coupon codes.',
      'For the steepest savings on men’s and women’s trousers, combine storewide end-of-season reductions (typically 20%–50% off) with first-order app promos or eligible debit/credit card cashback at checkout.',
    ],
    faqs: [
      {
        q: 'Where can I find verified baggy trousers and cargo pants discounts online?',
        a: 'All active trouser, cargo pant, chino, and denim sales listed above come directly from verified official brand stores—click View offer on any card to shop the live markdown.',
      },
      {
        q: 'How do I get the lowest price on men’s and women’s trousers during sales?',
        a: 'Compare storewide seasonal clearances with bundle deals (e.g., 2-pack chinos or denim) and check whether your bank card or newsletter welcome code stacks at checkout.',
      },
      {
        q: 'Do trouser discounts apply to wide-leg, relaxed-fit, and formal dress pants?',
        a: 'Yes—most seasonal and bank-partner apparel promotions cover casual baggy trousers, cargo pants, chinos, and formal dress trousers unless specific new-arrival lines are excluded.',
      },
    ],
  },
  unstitched: {
    headline: 'Unstitched Lawn, Khaddar, Cambric & Winter Suit Sales',
    keywords: [
      'unstitched winter suits sale',
      'khaddar unstitched sale',
      '3 piece unstitched lawn discount',
      'embroidered unstitched sale',
    ],
    guide: [
      'Unstitched 2-piece and 3-piece collections in khaddar, karandi, linen, and summer lawn see their sharpest price drops during mid-season, 12.12, and end-of-season clearances.',
      'Check each deal card above for flat percentage markdowns, free-shipping thresholds, and eligible bank card offers before ordering directly from the brand’s official storefront.',
    ],
    faqs: [
      {
        q: 'Which brands have live unstitched khaddar and lawn sales right now?',
        a: 'Every brand participating in the active offers above currently runs verified unstitched suit discounts—check the percentage badge and expiry date on each card.',
      },
      {
        q: 'Are 3-piece embroidered unstitched suits included in seasonal discounts?',
        a: 'Yes, seasonal and clearance drops typically include both printed and embroidered 2-piece and 3-piece unstitched volumes alongside basic daily wear.',
      },
    ],
  },
  pret: {
    headline: 'Ready-to-Wear Pret, Kurtis & Co-ord Set Discounts',
    keywords: ['ready to wear pret sale', 'kurtis discount online', 'embroidered pret offers'],
    guide: [
      'Ready-to-wear pret, stitched kurtis, and daily co-ord sets sell out fast during flat 30%–50% off drops. Compare live brand offers above to catch size runs before clearances close.',
    ],
    faqs: [
      {
        q: 'How can I save extra on ready-to-wear pret collections?',
        a: 'Watch for early-access app promos, bank card weekend discounts, and multi-item cart thresholds listed on the offer cards above.',
      },
    ],
  },
  kurta: {
    headline: 'Men’s Kurta, Shalwar Kameez & Waistcoat Discounts',
    keywords: ['mens kurta sale', 'kurta pajama discount', 'waistcoat sale online'],
    guide: [
      'From cotton and wash-and-wear kurtas to festive chikankari and waistcoats, verified brand sales below cover everyday, Friday, and festive wardrobe staples.',
    ],
    faqs: [
      {
        q: 'Do men’s kurta sales include stitched shalwar kameez and waistcoats?',
        a: 'Yes—seasonal apparel promotions regularly cover standalone kurtas, full kurta-pajama sets, and formal waistcoats.',
      },
    ],
  },
  winter: {
    headline: 'Winter Jackets, Coats, Hoodies & Shawl Clearance Deals',
    keywords: ['winter jackets sale', 'mens winter coats discount', 'hoodies & sweaters sale'],
    guide: [
      'Winter outerwear—including puffer jackets, wool coats, fleece hoodies, and khaddar shawls—gets its deepest markdowns during December year-end and post-peak winter clearances.',
    ],
    faqs: [
      {
        q: 'When do winter jackets and coats hit 40%–70% off?',
        a: 'Mid-December through January typically brings the steepest winter outerwear clearances across both local and international apparel brands.',
      },
    ],
  },
  sneakers: {
    headline: 'Sneakers, Trainers & Casual Footwear Promo Codes',
    keywords: ['sneakers discount online', 'trainers promo code', 'casual shoes sale'],
    guide: [
      'Compare verified sneaker and trainer markdowns across athletic and lifestyle footwear brands—check for student perks, app-only drops, and bank card stacking.',
    ],
    faqs: [
      {
        q: 'Are classic and running sneakers included in seasonal footwear sales?',
        a: 'Most brand-wide markdowns include lifestyle sneakers and trainers, though limited-edition collaborations are occasionally excluded.',
      },
    ],
  },
  running: {
    headline: 'Running Shoes, Jogging & Athletic Footwear Discounts',
    keywords: ['running shoes sale', 'athletic shoes promo code', 'marathon trainers discount'],
    guide: [
      'Save on cushioned running shoes, trail trainers, and gym footwear by pairing end-of-season colorways with verified brand promo codes or bank cashback.',
    ],
    faqs: [
      {
        q: 'How do I get the best deal on genuine running shoes?',
        a: 'Shop verified official store markdowns listed above—previous-season colorways often drop 25%–50% off with the exact same midsole tech.',
      },
    ],
  },
  boots: {
    headline: 'Winter Boots, Leather Chelsea & Outdoor Boot Sales',
    keywords: ['winter boots sale', 'leather boots discount', 'chelsea boots promo code'],
    guide: [
      'Leather Chelsea boots, waterproof winter boots, and ankle booties regularly see 20%–50% off during December holiday and winter clearance events.',
    ],
    faqs: [
      {
        q: 'Do footwear bank card discounts work on leather winter boots?',
        a: 'Yes—participating bank card promos and storewide winter sales generally include leather boots and winter footwear.',
      },
    ],
  },
  video: {
    headline: 'Free AI Video Generators, Editors & Lip-Sync Avatar Deals',
    keywords: [
      'free ai video generator',
      'ai video editor free trial',
      'ai lip sync video generator',
      'ugc ai video generator',
    ],
    guide: [
      'Whether you need a free AI video generator, lip-sync spokesperson avatars, or automated UGC ad editing without hiring a studio, verified trials and annual plan discounts let you test workflows before committing.',
      'Compare starter free credits, watermark policies, commercial rights, and annual billing savings (often 20%–40% off) across the AI video tools listed above.',
    ],
    faqs: [
      {
        q: 'Which AI video generators offer free trials or starter credits?',
        a: 'Tools marked Free Trial or Freebies above provide free starter credits or demo renders so you can test lip-sync avatars, text-to-video, and voiceovers before upgrading.',
      },
      {
        q: 'How can creators save up to 35% on paid AI video studios?',
        a: 'Switching from monthly to annual billing or applying verified partner links on BeeDND typically unlocks 20%–35% off Creator and Agency tiers.',
      },
    ],
  },
  image: {
    headline: 'Free AI Image Generators (No Sign Up), Background Removers & Photo Tools',
    keywords: [
      'ai image generator free no sign up',
      'free ai image generator no login',
      'text to image ai free',
      'ai background remover free',
      'ai portrait generator free',
    ],
    guide: [
      'Generate product visuals, remove backgrounds cleanly, and create text-to-image artwork with free AI image generators that require no sign up or credit card. BeeDND highlights browser-based free tools alongside creator plan promo codes.',
      'Compare daily free limits, commercial usage rights, and image-to-image editing features across the verified AI image tools listed above.',
    ],
    faqs: [
      {
        q: 'Are there 100% free AI image generators with no sign up or login?',
        a: 'Yes—check the Freebies-tagged tools above (such as All-Done) for browser-based AI image generation, photo compression, and background removal with zero login required.',
      },
      {
        q: 'Which free AI image generator works best for text-to-image and product photos?',
        a: 'All-Done, Canva, and Krea AI offer fast text-to-image and background tools—use free tiers for quick concepts and verified annual promo codes for commercial batch work.',
      },
    ],
  },
  shirts: {
    headline: 'Men’s Shirts, Polo Tees & Casual Tops Discounts',
    keywords: ['mens shirts sale online', 'polo t shirts discount', 'casual shirts promo code'],
    guide: [
      'Compare seasonal markdowns on formal dress shirts, Oxford button-downs, and everyday polo tees across verified fashion brands.',
    ],
    faqs: [
      {
        q: 'When do men’s casual and formal shirts go on 30%–50% off sale?',
        a: 'Mid-season clearances, 12.12 drops, and year-end sales bring the steepest discounts on multi-pack tees and dress shirts.',
      },
    ],
  },
  coord: {
    headline: 'Co-ord Sets, Matching Two-Piece & Loungewear Sales',
    keywords: ['co ord sets sale online', '2 piece matching set discount', 'ladies coord set sale'],
    guide: [
      'Two-piece printed and solid co-ord sets are among the fastest-moving seasonal drops—track verified brand markdowns above before popular sizes sell out.',
    ],
    faqs: [
      {
        q: 'Are co-ord sets included in flat percentage storewide sales?',
        a: 'Yes—both summer lawn/cotton and winter velvet/khaddar co-ord sets are regularly included in seasonal clearances.',
      },
    ],
  },
  western: {
    headline: 'Western Wear, Tops, Denim & Streetwear Discounts',
    keywords: ['western wear sale online', 'womens tops & denim discount', 'streetwear promo code'],
    guide: [
      'Shop verified discounts on women’s western tops, hoodies, wide-leg denim, and outerwear with direct brand links and bank card stacking.',
    ],
    faqs: [
      {
        q: 'How do I save extra on western wear and denim online?',
        a: 'Pair end-of-season markdowns with first-order newsletter codes or eligible debit/credit card offers at checkout.',
      },
    ],
  },
  bags: {
    headline: 'Handbags, Totes, Backpacks & Travel Bags Sales',
    keywords: ['handbags sale online', 'leather bags discount', 'backpacks promo code'],
    guide: [
      'Save on everyday tote bags, structured work handbags, and travel backpacks through verified seasonal brand sales.',
    ],
    faqs: [
      {
        q: 'Do bag and luggage discounts apply to new-season totes and backpacks?',
        a: 'Seasonal 20%–50% off events typically cover classic totes, crossbody bags, and laptop backpacks.',
      },
    ],
  },
  formal: {
    headline: 'Formal Wear, Bridal & Leather Dress Shoes Discounts',
    keywords: ['formal wear sale', 'leather formal shoes discount', 'mens dress shoes sale'],
    guide: [
      'Compare verified seasonal markdowns and bank card offers on formal leather loafers, Oxfords, and festive formalwear.',
    ],
    faqs: [
      {
        q: 'Are formal leather shoes and festive outfits included in bank card deals?',
        a: 'Yes—participating banks frequently offer 10%–25% instant discounts on partner footwear and formalwear brands.',
      },
    ],
  },
  writing: {
    headline: 'AI Writing Assistants, Copywriting & SEO Content Deals',
    keywords: ['ai writing tool free trial', 'ai copywriting discount code', 'grammar & seo ai promo'],
    guide: [
      'Compare free starter plans and annual billing discounts across top AI writing, editing, and SEO workflow platforms.',
    ],
    faqs: [
      {
        q: 'Which AI writing tools offer generous free plans before upgrading?',
        a: 'Most leading AI assistants offer permanent free tiers with daily prompt allowances—check the Free Trials and Freebies tags above.',
      },
    ],
  },
  coding: {
    headline: 'AI Coding Assistants, App Builders & Developer Tool Discounts',
    keywords: ['ai coding assistant discount', 'ai code editor free trial', 'vibe coding promo code'],
    guide: [
      'Compare free tiers, student/pro trials, and startup credits for AI code editors, full-stack app builders, and debugging copilots.',
    ],
    faqs: [
      {
        q: 'Do AI coding assistants offer free plans or student discounts?',
        a: 'Most AI coding tools include a generous monthly free tier or trial credits, with annual pro discounts for heavier usage.',
      },
    ],
  },
  voice: {
    headline: 'AI Voice Generators, Voice Cloning & Text-to-Speech Deals',
    keywords: ['ai voice cloning free trial', 'ai voiceover generator', 'text to speech ai discount'],
    guide: [
      'Create studio-grade voiceovers in 100+ languages for YouTube, podcasts, and ads using verified free trials and creator plan discounts.',
    ],
    faqs: [
      {
        q: 'Can I test AI voice cloning before paying for a subscription?',
        a: 'Yes—most AI voice platforms listed above offer free character credits or trial minutes to preview voice quality first.',
      },
    ],
  },
  activewear: {
    headline: 'Activewear, Gym Wear, Hoodies & Tracksuits Discounts',
    keywords: [
      'activewear sale online',
      'gym wear discount code',
      'mens tracksuits & joggers sale',
      'athletic hoodies promo code',
    ],
    guide: [
      'Shop verified markdowns on breathable gym tees, joggers, athletic hoodies, and training tracksuits across leading sportswear and casual apparel brands.',
      'Pair seasonal 30%–50% off apparel drops with eligible bank card discounts or multi-buy promos at checkout.',
    ],
    faqs: [
      {
        q: 'Which brands have live activewear, joggers, and gym wear discounts right now?',
        a: 'Every activewear and sportswear offer listed above is currently verified live—click View offer on any card to shop discounted tees, joggers, and hoodies.',
      },
      {
        q: 'Do seasonal fashion sales include men’s and women’s activewear and tracksuits?',
        a: 'Yes—both lifestyle apparel brands and dedicated athletic labels include activewear, tracksuits, and performance tees in seasonal clearances.',
      },
    ],
  },
  stitched: {
    headline: 'Stitched Shalwar Kameez, Pret & Ready-to-Wear Discounts',
    keywords: ['stitched shalwar kameez sale', 'ready to wear suits discount', 'embroidered stitched sale'],
    guide: [
      'Compare verified seasonal markdowns on stitched 2-piece and 3-piece shalwar kameez, festive kurtas, and everyday ready-to-wear outfits.',
    ],
    faqs: [
      {
        q: 'Are stitched 2-piece and 3-piece suits included in seasonal brand sales?',
        a: 'Yes—most seasonal and winter clearances cover both stitched ready-to-wear suits and unstitched collections.',
      },
    ],
  },
  accessories: {
    headline: 'Fashion Accessories, Belts, Watches & Sunglasses Discounts',
    keywords: ['fashion accessories sale', 'mens belts & wallets discount', 'sunglasses promo code'],
    guide: [
      'Save on everyday accessories including leather belts, wallets, scarves, watches, and sunglasses during verified brand sales.',
    ],
    faqs: [
      {
        q: 'Can I use promo codes and bank card offers on fashion accessories?',
        a: 'Yes—storewide promo codes and bank card discounts typically apply to accessories alongside main apparel.',
      },
    ],
  },
};

export function buildSubCategorySeo(params: {
  categoryId: string;
  categoryName: string;
  groupId: string;
  groupLabel: string;
  subId?: string;
  filterLabel?: string;
  dealsCount: number;
  brandsCount: number;
  brandNames: string[];
}): {
  title: string;
  description: string;
  h1: string;
  subtitle: string;
  keywords: string[];
  guideParagraphs: string[];
  faqs: FaqItem[];
} {
  const { categoryId, categoryName, groupId, groupLabel, subId, filterLabel, dealsCount, brandsCount, brandNames } = params;
  const key = (subId || groupId || '').toLowerCase();
  const profile = SUB_CATEGORY_PROFILES[key];
  const displayName = filterLabel || groupLabel;
  const brandSample = brandNames.slice(0, 4).join(', ');

  const h1 = profile?.headline || `${displayName} Discounts, Sales & Promo Codes`;
  const title = profile
    ? `${profile.headline} (Dec 2026) | ${categoryName} — BeeDND`
    : `${displayName} — ${categoryName} Discounts & Promo Codes (Dec 2026)`;

  const description =
    dealsCount > 0
      ? `Browse ${dealsCount} verified ${displayName.toLowerCase()} offers across ${brandsCount} brands${brandSample ? ` (${brandSample})` : ''} in ${categoryName}. Updated daily on BeeDND.`
      : `Track verified ${displayName.toLowerCase()} deals, seasonal markdowns, and promo codes in ${categoryName} on BeeDND.`;

  const subtitle =
    dealsCount > 0
      ? `${dealsCount} live ${displayName.toLowerCase()} offers across ${brandsCount} verified ${brandsCount === 1 ? 'brand' : 'brands'} in ${categoryName}.`
      : `Verified ${displayName.toLowerCase()} brands and upcoming deals in ${categoryName}.`;

  const keywords = profile?.keywords || [
    `${displayName.toLowerCase()} discount`,
    `${displayName.toLowerCase()} sale online`,
    `${categoryName.toLowerCase()} promo codes`,
  ];

  const guideParagraphs = profile?.guide || [
    `Explore verified ${displayName.toLowerCase()} promotions in ${categoryName}${brandSample ? ` from brands like ${brandSample}` : ''}. BeeDND checks active storewide sales, coupon codes, and partner bank card offers so you can compare real discounts in one place.`,
    `To maximize savings on ${displayName.toLowerCase()}, check whether percentage markdowns can be combined with free shipping thresholds, welcome newsletter codes, or eligible card cashback at checkout.`,
  ];

  const faqs: FaqItem[] = [
    ...(profile?.faqs || []),
    {
      q: `What are the best ${displayName.toLowerCase()} deals live right now (Dec 2026)?`,
      a:
        dealsCount > 0
          ? `There are ${dealsCount} verified ${displayName.toLowerCase()} offers active right now across ${brandsCount} brands${brandSample ? `, including ${brandSample}` : ''}.`
          : `New ${displayName.toLowerCase()} offers are added daily—check the parent ${categoryName} hub or subscribe to brand alerts to catch the next drop.`,
    },
    {
      q: `How do I claim a ${displayName.toLowerCase()} discount on BeeDND?`,
      a: `Click "View offer" on any active deal card above to view full terms, copy any promo code if required, and land directly on the official brand storefront.`,
    },
    {
      q: `Can I stack bank card offers with ${displayName.toLowerCase()} sales?`,
      a: `Where participating banks run category or storewide cashback promos, paying with an eligible card can add extra savings on top of seasonal ${displayName.toLowerCase()} markdowns.`,
    },
  ];

  return { title, description, h1, subtitle, keywords, guideParagraphs, faqs };
}
