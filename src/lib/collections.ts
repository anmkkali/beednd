import { getCollection } from 'astro:content';

let activeDealsCache: Promise<any[]> | null = null;
let banksCache: Promise<any[]> | null = null;

export function getCachedActiveDeals() {
  if (!activeDealsCache) {
    activeDealsCache = getCollection('deals', ({ data }) => data.status === 'active');
  }
  return activeDealsCache;
}

export function getCachedBanks() {
  if (!banksCache) {
    banksCache = getCollection('banks');
  }
  return banksCache;
}
