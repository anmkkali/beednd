// Small helpers shared by deal cards, filters and notifications.
type DealLike = {
  offer_kind?: string;
  promo_code?: string;
  tags?: string[];
  category: string;
  brand_id: string;
};

export const KIND_LABELS: Record<string, string> = {
  discount: 'Discounts',
  trial: 'Free trial',
  free: 'Freebies',
  promo: 'Promo codes',
  credits: 'Credits',
};

export const dealKind = (deal: DealLike) => deal.offer_kind || (deal.promo_code ? 'promo' : 'discount');

// Whole-token matching string, for example "|women|unstitched|". Prevents "men" matching "women".
export const dealTokens = (deal: DealLike) =>
  '|' +
  [...(deal.tags || []), deal.category, deal.brand_id]
    .map((tag) => tag.toLowerCase().trim().replace(/\s+/g, '-'))
    .join('|') +
  '|';

export const isAffiliateUrl = (url: string | null | undefined): boolean => {
  if (!url) return false;
  return /s\.daraz\.pk|click\.daraz\.|sub_id1=beednd|subid=beednd|sca_ref=|admitad|rzekl\.com|bywiola\.com|kjuzv\.com|tjzuh\.com|codeaven\.com|rthsu\.com|ziejy\.com|plrvq\.com|ujhjj\.com|xpuvo\.com|zmgig\.com|bednari\.com|ficca2021\.com|vxrlm\.com|flcoz\.com|ntzgd\.com|ewwhk\.com|dhwnh\.com|dorinebeaumont\.com|qwpeg\.com|dhjhk\.com|fas\.st|alitems\.|tp\.media|tpx\.lt|travelpayouts|sjv\.io|pxf\.io|awin1\.com|anrdoezrs\.net|tkqlhce\.com|kqzyfj\.com|dpbolvw\.net|jdoqocy\.com|linksynergy\.com|[?&](ref|via|aff|affiliate)=/i.test(
    url
  );
};

export const isAffiliateDeal = (deal: { affiliate_url?: string | null; source_url?: string | null }): boolean => {
  if (isAffiliateUrl(deal.affiliate_url)) return true;
  if (deal.affiliate_url && deal.source_url) {
    const a = deal.affiliate_url.trim().replace(/\/+$/, '');
    const s = deal.source_url.trim().replace(/\/+$/, '');
    if (a && s && a !== s) return true;
  }
  return false;
};

export const formatDate = (iso: string | null | undefined) => {
  if (!iso) return '';
  const clean = iso.includes('T') ? iso : `${iso}T00:00:00Z`;
  const d = new Date(clean);
  if (Number.isNaN(d.getTime())) return iso.split('T')[0];
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
};

export const shortDate = (iso: string) => formatDate(iso);

export const expiryLabel = (end: string | null | undefined, limited: boolean, now = Date.now()) => {
  if (end) {
    const ms = new Date(end).getTime();
    if (!Number.isNaN(ms)) {
      const days = Math.ceil((ms - now) / 86_400_000);
      if (days < 0) return { label: `Ended ${shortDate(end)}`, expired: true };
      if (days === 0) return { label: 'Ends Today', expired: false };
      if (days <= 7) return { label: `Ends ${shortDate(end)} (${days}d left)`, expired: false };
      return { label: `Ends ${shortDate(end)}`, expired: false };
    }
  }
  return limited
    ? { label: 'While stocks last', expired: false }
    : { label: 'Ongoing offer', expired: false };
};
