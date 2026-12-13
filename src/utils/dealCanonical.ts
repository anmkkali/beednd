export interface DealCanonicalCandidate {
  slug: string;
  brand_id: string;
  status: string;
  end_date?: string | null;
  numeric_discount_percent?: number | null;
  last_verified_at?: string;
}

const isDealActive = (d: DealCanonicalCandidate, nowMs: number): boolean => {
  if (d.status !== 'active') return false;
  if (!d.end_date) return true;
  const parsed = Date.parse(d.end_date);
  return Number.isNaN(parsed) || parsed >= nowMs;
};

/**
 * Resolves `-live-offer` vs `-dec-2026-offer` duplicate pairs per brand into a map
 * from the superseded deal slug -> canonical winner slug.
 */
export function buildDuplicateDealCanonicalMap(
  deals: DealCanonicalCandidate[],
  nowMs = Date.now(),
): Map<string, string> {
  const byBrand = new Map<string, DealCanonicalCandidate[]>();
  for (const d of deals) {
    if (d.status === 'draft') continue;
    const list = byBrand.get(d.brand_id);
    if (list) list.push(d);
    else byBrand.set(d.brand_id, [d]);
  }

  const map = new Map<string, string>();
  for (const list of byBrand.values()) {
    const live = list.find((x) => x.slug.endsWith('-live-offer'));
    const dec = list.find((x) => x.slug.endsWith('-dec-2026-offer'));
    if (!live || !dec) continue;

    const liveActive = isDealActive(live, nowMs);
    const decActive = isDealActive(dec, nowMs);

    let winner = dec;
    let loser = live;

    if (liveActive !== decActive) {
      winner = liveActive ? live : dec;
      loser = liveActive ? dec : live;
    } else {
      const livePct = Number(live.numeric_discount_percent || 0);
      const decPct = Number(dec.numeric_discount_percent || 0);
      if (livePct > decPct && decPct === 0) {
        winner = live;
        loser = dec;
      } else if (livePct > decPct + 5) {
        winner = live;
        loser = dec;
      }
    }

    map.set(loser.slug, winner.slug);
  }

  return map;
}
