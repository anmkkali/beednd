export function normalizeBrandKey(nameOrId: string): string {
  return String(nameOrId || '')
    .toLowerCase()
    .replace(/\.(new|com|ai|io|co|uk|pk|ae)$/i, '')
    .replace(/\s+(uk|us|uae|pk|pakistan|india|sa|ca|au|new)$/i, '')
    .replace(/[^a-z0-9]/g, '');
}

export function getVisitRotationSeed(): number {
  try {
    const slot5m = Math.floor(Date.now() / (5 * 60 * 1000)) % 97;
    const prev = Number(sessionStorage.getItem('beednd_feed_rot') || '0');
    const next = (prev + 1) % 1000;
    sessionStorage.setItem('beednd_feed_rot', String(next));
    return next + slot5m;
  } catch {
    return (Math.floor(Date.now() / (5 * 60 * 1000)) % 97) + 1;
  }
}

export function dedupeFeedByBrand(rows: HTMLElement[], rotSeed: number, isMarketVisible: (el: HTMLElement) => boolean): void {
  const byBrand = new Map<string, HTMLElement[]>();
  for (const row of rows) {
    if (row.classList.contains('hidden')) continue;
    if (!isMarketVisible(row)) continue;
    const key = row.dataset.brandKey || '';
    if (!key) continue;
    let bucket = byBrand.get(key);
    if (!bucket) {
      bucket = [];
      byBrand.set(key, bucket);
    }
    bucket.push(row);
  }

  for (const [key, bucket] of byBrand) {
    if (bucket.length <= 1) continue;
    let hash = 0;
    for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
    const keepIdx = (rotSeed + hash) % bucket.length;
    bucket.forEach((el, idx) => {
      if (idx !== keepIdx) el.classList.add('hidden');
    });
  }
}
