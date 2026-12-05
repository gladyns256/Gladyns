import { STORAGE_KEYS, readStorage, writeStorage } from './marketplaceStorage';

export interface ProductViewRecord {
  productId: string;
  views: number;
  lastViewedAt: number;
}

export interface SearchAnalyticRecord {
  key: string;
  query: string;
  count: number;
  matchCount: number;
  found: boolean;
  lastSearchedAt: number;
  dismissed?: boolean;
}

export const ANALYTICS_UPDATED_EVENT = 'gladyns-store-analytics-updated';

function emitAnalyticsUpdated() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(ANALYTICS_UPDATED_EVENT));
  }
}

export function loadProductViews(): Record<string, ProductViewRecord> {
  const raw = readStorage<Record<string, ProductViewRecord> | null>(STORAGE_KEYS.productViews, null);
  if (!raw || typeof raw !== 'object') return {};
  return raw;
}

export function getProductViewCount(productId: string): number {
  const all = loadProductViews();
  return all[productId]?.views ?? 0;
}

// Guard against rapid duplicate view increments on the exact same product within 2.5s
const recentViewStamp = new Map<string, number>();

export function recordProductView(productId: string): number {
  if (!productId) return 0;
  const now = Date.now();
  const last = recentViewStamp.get(productId) ?? 0;
  const currentMap = loadProductViews();
  const existing = currentMap[productId];

  if (now - last < 2500 && existing) {
    return existing.views;
  }

  recentViewStamp.set(productId, now);
  const nextViews = (existing?.views ?? 0) + 1;
  const updated: Record<string, ProductViewRecord> = {
    ...currentMap,
    [productId]: {
      productId,
      views: nextViews,
      lastViewedAt: now,
    },
  };
  writeStorage(STORAGE_KEYS.productViews, updated);
  emitAnalyticsUpdated();
  return nextViews;
}

export function clearProductViews(): void {
  writeStorage(STORAGE_KEYS.productViews, {});
  emitAnalyticsUpdated();
}

export function loadSearchAnalytics(): SearchAnalyticRecord[] {
  const raw = readStorage<SearchAnalyticRecord[] | null>(STORAGE_KEYS.searchAnalytics, null);
  if (!Array.isArray(raw)) return [];
  return raw.filter((item) => item && typeof item.key === 'string' && typeof item.query === 'string');
}

// Prevent double-counting the exact same search query fired by debounce + Enter within 4 seconds
let lastRecordedSearchKey = '';
let lastRecordedSearchTime = 0;

export function recordSearchAnalytic(rawQuery: string, matchCount: number): void {
  const trimmed = rawQuery.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2) return;

  const key = trimmed.toLowerCase();
  const now = Date.now();
  if (key === lastRecordedSearchKey && now - lastRecordedSearchTime < 4000) {
    return;
  }
  lastRecordedSearchKey = key;
  lastRecordedSearchTime = now;

  const list = loadSearchAnalytics();
  const idx = list.findIndex((item) => item.key === key);
  const found = matchCount > 0;

  let nextList: SearchAnalyticRecord[];
  if (idx >= 0) {
    const prev = list[idx];
    nextList = list.map((item, i) =>
      i === idx
        ? {
            ...prev,
            query: trimmed,
            count: prev.count + 1,
            matchCount,
            found,
            lastSearchedAt: now,
            dismissed: found ? prev.dismissed : false,
          }
        : item
    );
  } else {
    nextList = [
      {
        key,
        query: trimmed,
        count: 1,
        matchCount,
        found,
        lastSearchedAt: now,
        dismissed: false,
      },
      ...list,
    ].slice(0, 300);
  }

  writeStorage(STORAGE_KEYS.searchAnalytics, nextList);
  emitAnalyticsUpdated();
}

export function dismissMissingSearch(key: string): SearchAnalyticRecord[] {
  const list = loadSearchAnalytics();
  const nextList = list.map((item) => (item.key === key ? { ...item, dismissed: true } : item));
  writeStorage(STORAGE_KEYS.searchAnalytics, nextList);
  emitAnalyticsUpdated();
  return nextList;
}

export function removeSearchAnalytic(key: string): SearchAnalyticRecord[] {
  const list = loadSearchAnalytics().filter((item) => item.key !== key);
  writeStorage(STORAGE_KEYS.searchAnalytics, list);
  emitAnalyticsUpdated();
  return list;
}

export function clearSearchAnalytics(): void {
  writeStorage(STORAGE_KEYS.searchAnalytics, []);
  emitAnalyticsUpdated();
}

export function loadAdminDisplayName(): string {
  const saved = readStorage<string>(STORAGE_KEYS.adminName, 'Gladyns Admin');
  return (saved || '').trim() || 'Gladyns Admin';
}

export function saveAdminDisplayName(name: string): string {
  const clean = name.trim() || 'Gladyns Admin';
  writeStorage(STORAGE_KEYS.adminName, clean);
  return clean;
}
