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

  return [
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
  ];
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
  ];
}
