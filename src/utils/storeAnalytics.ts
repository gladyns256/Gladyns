import { STORAGE_KEYS, readStorage, writeStorage } from './marketplaceStorage';
import { getCachedAccurateLocation } from './activityTracker';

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

export interface SiteVisitRecord {
  id: string;
  path: string;
  source: string;
  referrer: string;
  location: string;
  country: string;
  city: string;
  device: 'Mobile' | 'Tablet' | 'Desktop';
  timestamp: number;
}

export interface SiteTrafficStats {
  totalViews: number;
  bySource: Record<string, number>;
  byLocation: Record<string, number>;
  byPage: Record<string, number>;
  byDevice: Record<string, number>;
  recentVisits: SiteVisitRecord[];
  lastUpdatedAt: number;
}

const EMPTY_SITE_TRAFFIC: SiteTrafficStats = {
  totalViews: 0,
  bySource: {},
  byLocation: {},
  byPage: {},
  byDevice: {},
  recentVisits: [],
  lastUpdatedAt: 0,
};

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

function classifyTrafficSource(): { source: string; referrer: string } {
  if (typeof window === 'undefined') {
    return { source: 'Direct', referrer: '' };
  }

  try {
    const params = new URLSearchParams(window.location.search);
    const utm = (params.get('utm_source') || params.get('ref') || params.get('source') || '')
      .trim()
      .toLowerCase();
    if (utm) {
      if (utm.includes('google')) return { source: 'Google', referrer: `utm:${utm}` };
      if (utm.includes('whatsapp') || utm === 'wa') return { source: 'WhatsApp', referrer: `utm:${utm}` };
      if (utm.includes('facebook') || utm === 'fb') return { source: 'Facebook', referrer: `utm:${utm}` };
      if (utm.includes('instagram') || utm === 'ig') return { source: 'Instagram', referrer: `utm:${utm}` };
      if (utm.includes('tiktok')) return { source: 'TikTok', referrer: `utm:${utm}` };
      if (utm.includes('youtube') || utm === 'yt') return { source: 'YouTube', referrer: `utm:${utm}` };
      if (utm.includes('twitter') || utm === 'x') return { source: 'X / Twitter', referrer: `utm:${utm}` };
      if (utm.includes('linkedin')) return { source: 'LinkedIn', referrer: `utm:${utm}` };
      return { source: utm.charAt(0).toUpperCase() + utm.slice(1), referrer: `utm:${utm}` };
    }
  } catch {
    // Ignore URL parse errors
  }

  const rawRef = (typeof document !== 'undefined' ? document.referrer : '').trim();
  if (!rawRef) return { source: 'Direct', referrer: '' };

  try {
    const refUrl = new URL(rawRef);
    const host = refUrl.hostname.toLowerCase().replace(/^www\./, '');
    const currentHost = window.location.hostname.toLowerCase().replace(/^www\./, '');
    if (!host || host === currentHost) {
      return { source: 'Direct', referrer: '' };
    }
    if (host.includes('google.')) return { source: 'Google', referrer: host };
    if (host.includes('whatsapp.com') || host === 'wa.me') return { source: 'WhatsApp', referrer: host };
    if (host.includes('facebook.com') || host.includes('fb.com') || host.includes('m.facebook')) {
      return { source: 'Facebook', referrer: host };
    }
    if (host.includes('instagram.com') || host === 'l.instagram.com') {
      return { source: 'Instagram', referrer: host };
    }
    if (host.includes('tiktok.com')) return { source: 'TikTok', referrer: host };
    if (host.includes('youtube.com') || host === 'youtu.be') return { source: 'YouTube', referrer: host };
    if (host.includes('twitter.com') || host === 't.co' || host === 'x.com') {
      return { source: 'X / Twitter', referrer: host };
    }
    if (host.includes('bing.com')) return { source: 'Bing', referrer: host };
    if (host.includes('yahoo.com')) return { source: 'Yahoo', referrer: host };
    if (host.includes('linkedin.com') || host === 'lnkd.in') return { source: 'LinkedIn', referrer: host };
    return { source: host, referrer: host };
  } catch {
    return { source: 'Direct', referrer: '' };
  }
}

function detectSimpleDevice(): 'Mobile' | 'Tablet' | 'Desktop' {
  if (typeof navigator === 'undefined') return 'Desktop';
  const ua = navigator.userAgent || '';
  if (/iPad|Tablet|PlayBook|Silk/i.test(ua)) return 'Tablet';
  if (/Mobi|Android|iPhone|iPod/i.test(ua)) return 'Mobile';
  return 'Desktop';
}

function resolveVisitorLocationLabel(): { location: string; city: string; country: string } {
  const loc = getCachedAccurateLocation();
  const city = (loc?.city || '').trim();
  const country = (loc?.country || '').trim();
  if (city && country) {
    return { location: `${city}, ${country}`, city, country };
  }
  if (city) return { location: city, city, country: '' };
  if (country) return { location: country, city: '', country };
  return { location: "Abidjan, Côte d'Ivoire (Detected)", city: 'Abidjan', country: "Côte d'Ivoire" };
}

export function loadSiteTraffic(): SiteTrafficStats {
  const raw = readStorage<Partial<SiteTrafficStats> | null>(STORAGE_KEYS.siteTraffic, null);
  if (!raw || typeof raw !== 'object') return { ...EMPTY_SITE_TRAFFIC };
  return {
    totalViews: typeof raw.totalViews === 'number' && raw.totalViews >= 0 ? raw.totalViews : 0,
    bySource: raw.bySource && typeof raw.bySource === 'object' ? raw.bySource : {},
    byLocation: raw.byLocation && typeof raw.byLocation === 'object' ? raw.byLocation : {},
    byPage: raw.byPage && typeof raw.byPage === 'object' ? raw.byPage : {},
    byDevice: raw.byDevice && typeof raw.byDevice === 'object' ? raw.byDevice : {},
    recentVisits: Array.isArray(raw.recentVisits) ? raw.recentVisits : [],
    lastUpdatedAt: typeof raw.lastUpdatedAt === 'number' ? raw.lastUpdatedAt : 0,
  };
}

let lastVisitPath = '';
let lastVisitTime = 0;

export function recordSiteVisit(rawPath?: string): SiteTrafficStats {
  const path = (
    rawPath ||
    (typeof window !== 'undefined' ? window.location.pathname : '/') ||
    '/'
  )
    .trim()
    .slice(0, 140);
  const now = Date.now();
  const current = loadSiteTraffic();

  // Deduplicate rapid double-renders on the exact same page within 3s
  if (path === lastVisitPath && now - lastVisitTime < 3000) {
    return current;
  }
  lastVisitPath = path;
  lastVisitTime = now;

  // Remember the initial session traffic source so internal clicks don't overwrite Google/WhatsApp/Facebook as "Direct"
  let { source, referrer } = classifyTrafficSource();
  try {
    const sessionKey = 'gladyns_session_source';
    if (source !== 'Direct') {
      sessionStorage.setItem(sessionKey, JSON.stringify({ source, referrer }));
    } else {
      const saved = sessionStorage.getItem(sessionKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { source?: string; referrer?: string };
        if (parsed.source) {
          source = parsed.source;
          referrer = parsed.referrer || '';
        }
      }
    }
  } catch {
    // Ignore sessionStorage errors
  }

  const { location, city, country } = resolveVisitorLocationLabel();
  const device = detectSimpleDevice();

  const visit: SiteVisitRecord = {
    id: `visit-${now}-${Math.random().toString(36).slice(2, 6)}`,
    path,
    source,
    referrer,
    location,
    country,
    city,
    device,
    timestamp: now,
  };

  const next: SiteTrafficStats = {
    totalViews: current.totalViews + 1,
    bySource: {
      ...current.bySource,
      [source]: (current.bySource[source] ?? 0) + 1,
    },
    byLocation: {
      ...current.byLocation,
      [location]: (current.byLocation[location] ?? 0) + 1,
    },
    byPage: {
      ...current.byPage,
      [path]: (current.byPage[path] ?? 0) + 1,
    },
    byDevice: {
      ...current.byDevice,
      [device]: (current.byDevice[device] ?? 0) + 1,
    },
    recentVisits: [visit, ...current.recentVisits].slice(0, 80),
    lastUpdatedAt: now,
  };

  writeStorage(STORAGE_KEYS.siteTraffic, next);
  emitAnalyticsUpdated();
  return next;
}

export function clearSiteTraffic(): void {
  writeStorage(STORAGE_KEYS.siteTraffic, { ...EMPTY_SITE_TRAFFIC });
  emitAnalyticsUpdated();
}
