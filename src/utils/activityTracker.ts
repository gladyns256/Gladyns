import {
  ActivityCategory,
  ActivityLogEntry,
  LocationAccuracySource,
} from '../types/marketplace';
import { STORAGE_KEYS, readStorage, writeStorage } from './marketplaceStorage';

const MAX_ACTIVITY_LOGS = 2500;
export const ACTIVITY_UPDATED_EVENT = 'arcmarket:activity-updated';
export const LOCATION_UPDATED_EVENT = 'arcmarket:location-updated';

export interface ActivityLifetimeStats {
  totalEvents: number;
  storefrontEvents: number;
  adminEvents: number;
  byDate: Record<string, number>;
  byCountry: Record<string, { country: string; code: string; count: number }>;
  byArea: Record<string, number>;
  byDevice: Record<'Desktop' | 'Mobile' | 'Tablet', number>;
  lastUpdatedAt: number;
}

function buildBaselineActivityStats(logs: ActivityLogEntry[]): ActivityLifetimeStats {
  const byDate: Record<string, number> = {};
  const byCountry: Record<string, { country: string; code: string; count: number }> = {};
  const byArea: Record<string, number> = {};
  const byDevice: Record<'Desktop' | 'Mobile' | 'Tablet', number> = {
    Desktop: 0,
    Mobile: 0,
    Tablet: 0,
  };
  let storefrontEvents = 0;
  let adminEvents = 0;

  for (const l of logs) {
    if (l.source === 'admin') adminEvents += 1;
    else storefrontEvents += 1;
    if (l.dateLabel) byDate[l.dateLabel] = (byDate[l.dateLabel] || 0) + 1;
    byDevice[l.deviceType] = (byDevice[l.deviceType] || 0) + 1;
    const countryKey = l.country || 'Unknown';
    if (byCountry[countryKey]) {
      byCountry[countryKey].count += 1;
    } else {
      byCountry[countryKey] = { country: countryKey, code: l.countryCode || '—', count: 1 };
    }
    const areaKey = l.commune || l.location || 'Unknown';
    byArea[areaKey] = (byArea[areaKey] || 0) + 1;
  }

  return {
    totalEvents: logs.length,
    storefrontEvents,
    adminEvents,
    byDate,
    byCountry,
    byArea,
    byDevice,
    lastUpdatedAt: Date.now(),
  };
}

export function loadActivityStats(): ActivityLifetimeStats {
  const stored = readStorage<Partial<ActivityLifetimeStats> | null>(STORAGE_KEYS.activityStats, null);
  const logs = loadActivityLogs();
  if (!stored || typeof stored !== 'object' || typeof stored.totalEvents !== 'number') {
    return buildBaselineActivityStats(logs);
  }
  return {
    totalEvents: Math.max(stored.totalEvents, logs.length),
    storefrontEvents: typeof stored.storefrontEvents === 'number' ? stored.storefrontEvents : 0,
    adminEvents: typeof stored.adminEvents === 'number' ? stored.adminEvents : 0,
    byDate: stored.byDate && typeof stored.byDate === 'object' ? stored.byDate : {},
    byCountry: stored.byCountry && typeof stored.byCountry === 'object' ? stored.byCountry : {},
    byArea: stored.byArea && typeof stored.byArea === 'object' ? stored.byArea : {},
    byDevice: {
      Desktop: stored.byDevice?.Desktop ?? 0,
      Mobile: stored.byDevice?.Mobile ?? 0,
      Tablet: stored.byDevice?.Tablet ?? 0,
    },
    lastUpdatedAt: typeof stored.lastUpdatedAt === 'number' ? stored.lastUpdatedAt : Date.now(),
  };
}

const GEO_SESSION_STORAGE_KEY = 'gladyns_resolved_geo_v2';
const GEO_VERIFIED_PERSIST_KEY = 'gladyns_verified_geo_v1';
const VISITOR_IDENTITY_STORAGE_KEY = 'gladyns_visitor_identity_v1';
const VISITOR_SESSION_COUNTED_KEY = 'gladyns_visitor_session_counted_v1';
const GEO_SESSION_TTL_MS = 60 * 60 * 1000;
const SESSION_STARTED_AT = Date.now();

export interface VisitorIdentity {
  visitorId: string;
  visitCount: number;
  isReturning: boolean;
  firstSeenAt: number;
  lastSeenAt: number;
}

let cachedVisitorIdentity: VisitorIdentity | null = null;

function readCookieValue(name: string): string {
  if (typeof document === 'undefined') return '';
  const match = document.cookie.match(new RegExp(`(?:^|;\\s*)${name}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : '';
}

function writeCookieValue(name: string, value: string, days = 365): void {
  if (typeof document === 'undefined') return;
  try {
    const expires = new Date(Date.now() + days * 86400000).toUTCString();
    document.cookie = `${name}=${encodeURIComponent(value)}; expires=${expires}; path=/; SameSite=Lax`;
  } catch {
    // Ignore cookie errors
  }
}

function generateVisitorId(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  try {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const bytes = new Uint8Array(6);
      crypto.getRandomValues(bytes);
      for (const b of bytes) code += alphabet[b % alphabet.length];
    }
  } catch {
    // Fallback below
  }
  while (code.length < 6) {
    code += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return `VIS-${code}`;
}

/**
 * Assigns a permanent unique Visitor ID (e.g. VIS-7K4M9P) to EVERY visitor (guests & logged-in users)
 * and tracks returning sessions across visits.
 */
export function getOrCreateVisitorIdentity(): VisitorIdentity {
  if (cachedVisitorIdentity) return cachedVisitorIdentity;
  const now = Date.now();
  if (typeof window === 'undefined') {
    return { visitorId: 'VIS-SERVER', visitCount: 1, isReturning: false, firstSeenAt: now, lastSeenAt: now };
  }

  let stored: Partial<VisitorIdentity> | null = null;
  try {
    const raw = window.localStorage.getItem(VISITOR_IDENTITY_STORAGE_KEY);
    if (raw) stored = JSON.parse(raw) as Partial<VisitorIdentity>;
  } catch {
    stored = null;
  }

  const cookieVid = readCookieValue('gladyns_vid');
  const existingId =
    (typeof stored?.visitorId === 'string' && /^VIS-[A-Z0-9]{5,10}$/.test(stored.visitorId)
      ? stored.visitorId
      : '') ||
    (/^VIS-[A-Z0-9]{5,10}$/.test(cookieVid) ? cookieVid : '') ||
    generateVisitorId();

  let sessionAlreadyCounted = false;
  try {
    sessionAlreadyCounted = window.sessionStorage.getItem(VISITOR_SESSION_COUNTED_KEY) === '1';
  } catch {
    sessionAlreadyCounted = false;
  }

  const prevCount = typeof stored?.visitCount === 'number' && stored.visitCount >= 1 ? stored.visitCount : 0;
  const nextCount = sessionAlreadyCounted ? Math.max(1, prevCount) : prevCount + 1;
  const firstSeenAt =
    typeof stored?.firstSeenAt === 'number' && stored.firstSeenAt > 0 ? stored.firstSeenAt : now;

  const identity: VisitorIdentity = {
    visitorId: existingId,
    visitCount: nextCount,
    isReturning: nextCount > 1,
    firstSeenAt,
    lastSeenAt: now,
  };

  cachedVisitorIdentity = identity;
  try {
    window.localStorage.setItem(VISITOR_IDENTITY_STORAGE_KEY, JSON.stringify(identity));
    window.sessionStorage.setItem(VISITOR_SESSION_COUNTED_KEY, '1');
  } catch {
    // Ignore storage quota issues
  }
  writeCookieValue('gladyns_vid', existingId, 365);
  return identity;
}

export interface AbidjanCommunePreset {
  name: string;
  lat: number;
  lng: number;
  etaLabel: string;
}

export const ABIDJAN_COMMUNE_OPTIONS: AbidjanCommunePreset[] = [
  { name: 'Cocody', lat: 5.3600, lng: -3.9678, etaLabel: '30–60 min' },
  { name: 'Marcory', lat: 5.3036, lng: -3.9827, etaLabel: '30–60 min' },
  { name: 'Plateau', lat: 5.3235, lng: -4.0206, etaLabel: '45–75 min' },
  { name: 'Adjamé', lat: 5.3526, lng: -4.0236, etaLabel: '45–90 min' },
  { name: 'Abobo', lat: 5.4240, lng: -4.0205, etaLabel: '60–120 min' },
  { name: 'Yopougon', lat: 5.3364, lng: -4.0885, etaLabel: '60–120 min' },
  { name: 'Treichville', lat: 5.2974, lng: -4.0063, etaLabel: '45–75 min' },
  { name: 'Koumassi', lat: 5.2951, lng: -3.9518, etaLabel: '45–90 min' },
  { name: 'Port-Bouët', lat: 5.2582, lng: -3.9306, etaLabel: '60–120 min' },
  { name: 'Attécoubé', lat: 5.3358, lng: -4.0419, etaLabel: '45–90 min' },
  { name: 'Bingerville', lat: 5.3552, lng: -3.8902, etaLabel: '60–120 min' },
  { name: 'Anyama', lat: 5.4946, lng: -4.0518, etaLabel: '90–150 min' },
  { name: 'Songon', lat: 5.3239, lng: -4.2528, etaLabel: '90–150 min' },
];

interface GeoMapping {
  city: string;
  country: string;
  code: string;
}

const TIMEZONE_GEO_MAP: Record<string, GeoMapping> = {
  'Africa/Abidjan': { city: 'Abidjan', country: "Côte d'Ivoire", code: 'CI' },
  'Africa/Accra': { city: 'Accra', country: 'Ghana', code: 'GH' },
  'Africa/Dakar': { city: 'Dakar', country: 'Senegal', code: 'SN' },
  'Africa/Lagos': { city: 'Lagos', country: 'Nigeria', code: 'NG' },
  'Africa/Bamako': { city: 'Bamako', country: 'Mali', code: 'ML' },
  'Africa/Ouagadougou': { city: 'Ouagadougou', country: 'Burkina Faso', code: 'BF' },
  'Africa/Lome': { city: 'Lomé', country: 'Togo', code: 'TG' },
  'Africa/Porto-Novo': { city: 'Cotonou', country: 'Benin', code: 'BJ' },
  'Africa/Douala': { city: 'Douala', country: 'Cameroon', code: 'CM' },
  'Africa/Casablanca': { city: 'Casablanca', country: 'Morocco', code: 'MA' },
  'Africa/Algiers': { city: 'Algiers', country: 'Algeria', code: 'DZ' },
  'Africa/Tunis': { city: 'Tunis', country: 'Tunisia', code: 'TN' },
  'Africa/Cairo': { city: 'Cairo', country: 'Egypt', code: 'EG' },
  'Africa/Nairobi': { city: 'Nairobi', country: 'Kenya', code: 'KE' },
  'Africa/Johannesburg': { city: 'Johannesburg', country: 'South Africa', code: 'ZA' },
  'Africa/Kinshasa': { city: 'Kinshasa', country: 'DR Congo', code: 'CD' },
  'Europe/Paris': { city: 'Paris', country: 'France', code: 'FR' },
  'Europe/London': { city: 'London', country: 'United Kingdom', code: 'GB' },
  'Europe/Brussels': { city: 'Brussels', country: 'Belgium', code: 'BE' },
  'Europe/Berlin': { city: 'Berlin', country: 'Germany', code: 'DE' },
  'Europe/Madrid': { city: 'Madrid', country: 'Spain', code: 'ES' },
  'Europe/Rome': { city: 'Rome', country: 'Italy', code: 'IT' },
  'Europe/Zurich': { city: 'Zurich', country: 'Switzerland', code: 'CH' },
  'Europe/Amsterdam': { city: 'Amsterdam', country: 'Netherlands', code: 'NL' },
  'Europe/Lisbon': { city: 'Lisbon', country: 'Portugal', code: 'PT' },
  'America/New_York': { city: 'New York', country: 'United States', code: 'US' },
  'America/Chicago': { city: 'Chicago', country: 'United States', code: 'US' },
  'America/Denver': { city: 'Denver', country: 'United States', code: 'US' },
  'America/Los_Angeles': { city: 'Los Angeles', country: 'United States', code: 'US' },
  'America/Toronto': { city: 'Toronto', country: 'Canada', code: 'CA' },
  'America/Montreal': { city: 'Montreal', country: 'Canada', code: 'CA' },
  'America/Sao_Paulo': { city: 'São Paulo', country: 'Brazil', code: 'BR' },
  'Asia/Dubai': { city: 'Dubai', country: 'United Arab Emirates', code: 'AE' },
  'Asia/Riyadh': { city: 'Riyadh', country: 'Saudi Arabia', code: 'SA' },
  'Asia/Tokyo': { city: 'Tokyo', country: 'Japan', code: 'JP' },
  'Asia/Singapore': { city: 'Singapore', country: 'Singapore', code: 'SG' },
  'Asia/Shanghai': { city: 'Shanghai', country: 'China', code: 'CN' },
  'Asia/Kolkata': { city: 'Mumbai', country: 'India', code: 'IN' },
  'Australia/Sydney': { city: 'Sydney', country: 'Australia', code: 'AU' },
};

const REGION_CODE_NAMES: Record<string, string> = {
  CI: "Côte d'Ivoire",
  GH: 'Ghana',
  SN: 'Senegal',
  NG: 'Nigeria',
  FR: 'France',
  GB: 'United Kingdom',
  US: 'United States',
  CA: 'Canada',
  BE: 'Belgium',
  CH: 'Switzerland',
  DE: 'Germany',
  MA: 'Morocco',
  CM: 'Cameroon',
  BJ: 'Benin',
  TG: 'Togo',
  BF: 'Burkina Faso',
  ML: 'Mali',
  AE: 'United Arab Emirates',
};

export interface ResolvedClientLocation {
  city: string;
  commune?: string;
  quartier?: string;
  neighborhood?: string;
  region?: string;
  country: string;
  countryCode: string;
  street?: string;
  formattedAddress?: string;
  lat: number | null;
  lng: number | null;
  accuracyMeters?: number;
  timezone?: string;
  isp?: string;
  ip?: string;
  source: LocationAccuracySource;
  resolvedAt: number;
}

export interface GeocodeSearchResult {
  displayName: string;
  lat: number;
  lng: number;
  city: string;
  neighborhood: string;
  street: string;
  country: string;
  countryCode: string;
}

export interface ClientEnvironmentInfo {
  deviceType: 'Desktop' | 'Mobile' | 'Tablet';
  os: string;
  browser: string;
  screenSize: string;
  timezone: string;
  location: string;
  commune?: string;
  quartier?: string;
  region?: string;
  country: string;
  countryCode: string;
  locationSource: LocationAccuracySource;
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  ipAddress?: string;
}

const SOURCE_PRIORITY: Record<LocationAccuracySource, number> = {
  timezone: 0,
  ip: 1,
  proxy: 1,
  manual: 2,
  gps: 3,
};

let cachedAccurateLocation: ResolvedClientLocation | null = null;
let inflightInitPromise: Promise<ResolvedClientLocation | null> | null = null;

function formatLocationDisplay(geo: ResolvedClientLocation): string {
  const parts: string[] = [];
  if (geo.commune && geo.commune.toLowerCase() !== geo.city.toLowerCase()) {
    parts.push(geo.commune);
  }
  if (
    geo.quartier &&
    geo.quartier.toLowerCase() !== (geo.commune || '').toLowerCase() &&
    geo.quartier.toLowerCase() !== geo.city.toLowerCase()
  ) {
    parts.push(geo.quartier);
  }
  if (geo.city) {
    parts.push(geo.city);
  }
  return parts.join(', ') || geo.neighborhood || geo.city || 'Abidjan';
}

function readCachedGeoFromSession(): ResolvedClientLocation | null {
  if (cachedAccurateLocation && Date.now() - cachedAccurateLocation.resolvedAt < GEO_SESSION_TTL_MS) {
    return cachedAccurateLocation;
  }
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(GEO_SESSION_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<ResolvedClientLocation>;
      if (
        typeof parsed.city === 'string' &&
        typeof parsed.country === 'string' &&
        typeof parsed.resolvedAt === 'number' &&
        Date.now() - parsed.resolvedAt < GEO_SESSION_TTL_MS
      ) {
        cachedAccurateLocation = {
          city: parsed.city,
          commune: parsed.commune,
          quartier: parsed.quartier,
          neighborhood: parsed.neighborhood,
          region: parsed.region,
          country: parsed.country,
          countryCode: parsed.countryCode || '—',
          street: parsed.street,
          formattedAddress: parsed.formattedAddress,
          lat: typeof parsed.lat === 'number' ? parsed.lat : null,
          lng: typeof parsed.lng === 'number' ? parsed.lng : null,
          accuracyMeters: typeof parsed.accuracyMeters === 'number' ? parsed.accuracyMeters : undefined,
          timezone: parsed.timezone,
          isp: parsed.isp,
          ip: parsed.ip,
          source: parsed.source || 'ip',
          resolvedAt: parsed.resolvedAt,
        };
        return cachedAccurateLocation;
      }
    }
    // Restore returning visitor's previously verified GPS or Commune location from localStorage
    const persistedRaw = window.localStorage.getItem(GEO_VERIFIED_PERSIST_KEY);
    if (persistedRaw) {
      const parsed = JSON.parse(persistedRaw) as Partial<ResolvedClientLocation>;
      if (
        typeof parsed.city === 'string' &&
        typeof parsed.country === 'string' &&
        (parsed.source === 'gps' || parsed.source === 'manual')
      ) {
        cachedAccurateLocation = {
          city: parsed.city,
          commune: parsed.commune,
          quartier: parsed.quartier,
          neighborhood: parsed.neighborhood,
          region: parsed.region,
          country: parsed.country,
          countryCode: parsed.countryCode || 'CI',
          street: parsed.street,
          formattedAddress: parsed.formattedAddress,
          lat: typeof parsed.lat === 'number' ? parsed.lat : null,
          lng: typeof parsed.lng === 'number' ? parsed.lng : null,
          accuracyMeters: typeof parsed.accuracyMeters === 'number' ? parsed.accuracyMeters : undefined,
          timezone: parsed.timezone,
          isp: parsed.isp,
          ip: parsed.ip,
          source: parsed.source,
          resolvedAt: Date.now(),
        };
        return cachedAccurateLocation;
      }
    }
  } catch {
    // Ignore storage issues
  }
  return null;
}

function saveResolvedGeo(
  geo: ResolvedClientLocation,
  backfillSessionLogs = true,
  allowOverrideHigher = false
): void {
  const current = readCachedGeoFromSession();
  if (
    !allowOverrideHigher &&
    current &&
    SOURCE_PRIORITY[current.source] > SOURCE_PRIORITY[geo.source]
  ) {
    return;
  }

  cachedAccurateLocation = geo;
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(GEO_SESSION_STORAGE_KEY, JSON.stringify(geo));
      if (geo.source === 'gps' || geo.source === 'manual') {
        window.localStorage.setItem(GEO_VERIFIED_PERSIST_KEY, JSON.stringify(geo));
      }
    } catch {
      // Ignore storage quota issues
    }
  }

  if (backfillSessionLogs) {
    backfillRecentSessionLogs(geo);
  }

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(LOCATION_UPDATED_EVENT, { detail: geo }));
  }
}

/**
 * Updates recent activity entries from the current session that were logged with
 * a lower-accuracy location before IP, manual commune, or GPS geolocation resolved.
 */
function backfillRecentSessionLogs(geo: ResolvedClientLocation): void {
  const existing = loadActivityLogs();
  if (existing.length === 0) return;

  const displayLocation = formatLocationDisplay(geo);
  const nextPriority = SOURCE_PRIORITY[geo.source];

  let changed = false;
  const updated = existing.map((entry) => {
    const isFromCurrentSession = entry.timestamp >= SESSION_STARTED_AT - 5000;
    const prevPriority = SOURCE_PRIORITY[entry.locationSource || 'timezone'];

    if (isFromCurrentSession && (prevPriority < nextPriority || geo.source === 'manual')) {
      changed = true;
      return {
        ...entry,
        location: displayLocation,
        commune: geo.commune || entry.commune,
        quartier: geo.quartier || entry.quartier,
        region: geo.region || entry.region,
        country: geo.country || entry.country,
        countryCode: geo.countryCode || entry.countryCode,
        locationSource: geo.source,
        latitude: geo.lat ?? entry.latitude,
        longitude: geo.lng ?? entry.longitude,
        accuracyMeters: geo.accuracyMeters ?? entry.accuracyMeters,
        ipAddress: geo.ip || entry.ipAddress,
        timezone: geo.timezone || entry.timezone,
      };
    }
    return entry;
  });

  if (changed) {
    writeStorage(STORAGE_KEYS.activityLogs, updated);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ACTIVITY_UPDATED_EVENT));
    }
  }
}

export function getCachedAccurateLocation(): ResolvedClientLocation | null {
  return readCachedGeoFromSession();
}

/**
 * Allows a shopper in Abidjan to select their exact commune (e.g. Adjamé, Abobo, Cocody)
 * directly from the storefront delivery area selector, recording verified commune + coordinates.
 */
export function setManualCommuneLocation(communeName: string): ResolvedClientLocation | null {
  const preset = ABIDJAN_COMMUNE_OPTIONS.find(
    (c) => c.name.toLowerCase() === communeName.trim().toLowerCase()
  );
  if (!preset) return null;
  const existing = readCachedGeoFromSession();
  const resolved: ResolvedClientLocation = {
    city: 'Abidjan',
    commune: preset.name,
    neighborhood: preset.name,
    region: "District Autonome d'Abidjan",
    country: "Côte d'Ivoire",
    countryCode: 'CI',
    lat: preset.lat,
    lng: preset.lng,
    timezone: existing?.timezone || 'Africa/Abidjan',
    ip: existing?.ip,
    source: 'manual',
    resolvedAt: Date.now(),
  };
  saveResolvedGeo(resolved, true, true);
  return resolved;
}

/**
 * Resolves real-time IP/Proxy geolocation from the Express server (/api/geo/current).
 */
export async function initAccurateLocation(forceRefresh = false): Promise<ResolvedClientLocation | null> {
  if (typeof window === 'undefined') return null;

  if (!forceRefresh) {
    const cached = readCachedGeoFromSession();
    if (cached && cached.source !== 'timezone') {
      return cached;
    }
    if (inflightInitPromise) return inflightInitPromise;
  }

  inflightInitPromise = (async () => {
    try {
      const response = await fetch('/api/geo/current', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!response.ok) return null;
      const data = (await response.json()) as {
        ok?: boolean;
        city?: string;
        commune?: string;
        quartier?: string;
        region?: string;
        country?: string;
        countryCode?: string;
        lat?: number | null;
        lng?: number | null;
        timezone?: string;
        isp?: string;
        ip?: string;
        source?: 'ip' | 'proxy';
      };

      if (!data.ok || (!data.city && !data.country)) return null;

      const resolved: ResolvedClientLocation = {
        city: (data.city || data.region || 'Unknown City').trim(),
        commune: (data.commune || '').trim() || undefined,
        quartier: (data.quartier || '').trim() || undefined,
        region: (data.region || '').trim() || undefined,
        country: (data.country || 'Unknown Country').trim(),
        countryCode: (data.countryCode || '—').trim().toUpperCase(),
        lat: typeof data.lat === 'number' ? data.lat : null,
        lng: typeof data.lng === 'number' ? data.lng : null,
        timezone: (data.timezone || '').trim() || undefined,
        isp: (data.isp || '').trim() || undefined,
        ip: (data.ip || '').trim() || undefined,
        source: data.source === 'proxy' ? 'proxy' : 'ip',
        resolvedAt: Date.now(),
      };

      saveResolvedGeo(resolved, true, false);

      // If visitor already granted browser GPS permission previously, silently upgrade to street/commune GPS
      try {
        if (navigator.permissions?.query && navigator.geolocation) {
          const perm = await navigator.permissions.query({ name: 'geolocation' });
          if (perm.state === 'granted') {
            void requestGpsLocation();
          }
        }
      } catch {
        // Permissions API optional
      }

      return resolved;
    } catch {
      return null;
    } finally {
      inflightInitPromise = null;
    }
  })();

  return inflightInitPromise;
}

/**
 * Reverse-geocodes exact GPS coordinates via /api/geo/reverse into exact commune (e.g. Adjamé,
 * Abobo, Cocody), quartier, street, city, region, and country.
 */
export async function updateAccurateLocationFromCoords(
  lat: number,
  lng: number,
  accuracyMeters?: number
): Promise<ResolvedClientLocation | null> {
  if (typeof window === 'undefined' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }

  const existing = readCachedGeoFromSession();
  const roundedAcc =
    typeof accuracyMeters === 'number' && Number.isFinite(accuracyMeters)
      ? Math.max(1, Math.round(accuracyMeters))
      : undefined;

  try {
    const response = await fetch(
      `/api/geo/reverse?lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`,
      { headers: { Accept: 'application/json' } }
    );

    if (response.ok) {
      const data = (await response.json()) as {
        ok?: boolean;
        city?: string;
        commune?: string;
        quartier?: string;
        neighborhood?: string;
        region?: string;
        country?: string;
        countryCode?: string;
        street?: string;
        formattedAddress?: string;
      };

      if (data.ok && (data.city || data.country || data.commune)) {
        const resolved: ResolvedClientLocation = {
          city: (data.city || data.region || existing?.city || 'Abidjan').trim(),
          commune: (data.commune || '').trim() || undefined,
          quartier: (data.quartier || '').trim() || undefined,
          neighborhood: (data.neighborhood || data.commune || '').trim() || undefined,
          region: (data.region || '').trim() || undefined,
          country: (data.country || existing?.country || "Côte d'Ivoire").trim(),
          countryCode: (data.countryCode || existing?.countryCode || 'CI').trim().toUpperCase(),
          street: (data.street || '').trim() || undefined,
          formattedAddress: (data.formattedAddress || '').trim() || undefined,
          lat,
          lng,
          accuracyMeters: roundedAcc,
          timezone: existing?.timezone,
          ip: existing?.ip,
          source: 'gps',
          resolvedAt: Date.now(),
        };
        saveResolvedGeo(resolved, true, true);
        return resolved;
      }
    }
  } catch {
    // Fall through to coordinate-only GPS record
  }

  const fallbackGps: ResolvedClientLocation = {
    city: existing?.city || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    commune: existing?.commune,
    region: existing?.region,
    country: existing?.country || "Côte d'Ivoire",
    countryCode: existing?.countryCode || 'CI',
    lat,
    lng,
    accuracyMeters: roundedAcc,
    timezone: existing?.timezone,
    ip: existing?.ip,
    source: 'gps',
    resolvedAt: Date.now(),
  };
  saveResolvedGeo(fallbackGps, true, true);
  return fallbackGps;
}

/**
 * Prompts the browser for high-accuracy GPS location and reverse-geocodes it into
 * an exact commune (e.g. Adjamé, Abobo), quartier, street, city, region, and country.
 */
export function requestGpsLocation(): Promise<{
  ok: boolean;
  location?: ResolvedClientLocation;
  error?: string;
}> {
  return new Promise((resolve) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      resolve({
        ok: false,
        error: 'GPS geolocation is not supported by this browser.',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const resolved = await updateAccurateLocationFromCoords(
          pos.coords.latitude,
          pos.coords.longitude,
          pos.coords.accuracy
        );
        if (resolved) {
          resolve({ ok: true, location: resolved });
        } else {
          resolve({ ok: false, error: 'Could not resolve street address for your GPS coordinates.' });
        }
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          resolve({
            ok: false,
            error: 'Location permission was denied. You can pick your commune manually instead.',
          });
        } else if (err.code === err.TIMEOUT) {
          resolve({
            ok: false,
            error: 'Location request timed out. Please try again.',
          });
        } else {
          resolve({
            ok: false,
            error: 'Unable to detect your GPS location right now.',
          });
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 }
    );
  });
}

/**
 * Forward-geocodes a real street address or place name via /api/geo/search.
 */
export async function searchAddressGeocode(query: string): Promise<GeocodeSearchResult[]> {
  const q = query.trim();
  if (q.length < 2) return [];
  try {
    const response = await fetch(`/api/geo/search?q=${encodeURIComponent(q)}`, {
      headers: { Accept: 'application/json' },
    });
    if (!response.ok) return [];
    const data = (await response.json()) as {
      ok?: boolean;
      results?: GeocodeSearchResult[];
    };
    return data.ok && Array.isArray(data.results) ? data.results : [];
  } catch {
    return [];
  }
}

export function detectClientEnvironment(): ClientEnvironmentInfo {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return {
      deviceType: 'Desktop',
      os: 'Unknown OS',
      browser: 'Unknown Browser',
      screenSize: '1440×900',
      timezone: 'Africa/Abidjan',
      location: 'Abidjan',
      country: "Côte d'Ivoire",
      countryCode: 'CI',
      locationSource: 'timezone',
    };
  }

  const ua = navigator.userAgent || '';
  const width = window.innerWidth || window.screen?.width || 1280;

  let deviceType: 'Desktop' | 'Mobile' | 'Tablet' = 'Desktop';
  if (
    /iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(ua) ||
    (width >= 640 && width < 1024 && 'ontouchstart' in window)
  ) {
    deviceType = 'Tablet';
  } else if (
    /Mobile|iPhone|iPod|Android.*Mobile|BlackBerry|IEMobile|Opera Mini/i.test(ua) ||
    width < 640
  ) {
    deviceType = 'Mobile';
  }

  let os = 'Linux';
  if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/CrOS/i.test(ua)) os = 'ChromeOS';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/OPR\/|Opera/i.test(ua)) browser = 'Opera';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Chrome\//i.test(ua) && !/Edg\//i.test(ua)) browser = 'Chrome';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  const screenSize =
    window.screen && window.screen.width && window.screen.height
      ? `${window.screen.width}×${window.screen.height}`
      : `${window.innerWidth}×${window.innerHeight}`;

  let timezone = 'Africa/Abidjan';
  try {
    timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Abidjan';
  } catch {
    timezone = 'Africa/Abidjan';
  }

  const accurate = readCachedGeoFromSession();
  if (accurate) {
    return {
      deviceType,
      os,
      browser,
      screenSize,
      timezone: accurate.timezone || timezone,
      location: formatLocationDisplay(accurate),
      commune: accurate.commune,
      quartier: accurate.quartier,
      region: accurate.region,
      country: accurate.country,
      countryCode: accurate.countryCode,
      locationSource: accurate.source,
      latitude: accurate.lat ?? undefined,
      longitude: accurate.lng ?? undefined,
      accuracyMeters: accurate.accuracyMeters,
      ipAddress: accurate.ip,
    };
  }

  void initAccurateLocation();

  let geo = TIMEZONE_GEO_MAP[timezone];
  if (!geo) {
    const parts = timezone.split('/');
    const rawCity = (parts[parts.length - 1] || 'Abidjan').replace(/_/g, ' ');
    const langParts = (navigator.language || 'fr-CI').split('-');
    const langRegion = (langParts[1] || '').toUpperCase();
    const countryFromLang = REGION_CODE_NAMES[langRegion];
    geo = {
      city: rawCity,
      country: countryFromLang || parts[0] || "Côte d'Ivoire",
      code: langRegion || 'CI',
    };
  }

  return {
    deviceType,
    os,
    browser,
    screenSize,
    timezone,
    location: geo.city,
    country: geo.country,
    countryCode: geo.code,
    locationSource: 'timezone',
  };
}

export function formatActivityDate(ms: number): string {
  const d = new Date(ms);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

export function formatActivityTime(ms: number): string {
  const d = new Date(ms);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export function loadActivityLogs(): ActivityLogEntry[] {
  const stored = readStorage<ActivityLogEntry[]>(STORAGE_KEYS.activityLogs, []);
  return Array.isArray(stored) ? stored : [];
}

export interface RecordActivityInput {
  source: 'storefront' | 'admin';
  category: ActivityCategory;
  action: string;
  details: string;
  actorName: string;
  actorId?: string;
  pageUrl?: string;
  locationOverride?: string;
  countryOverride?: string;
  countryCodeOverride?: string;
}

export function recordActivity(input: RecordActivityInput): ActivityLogEntry {
  const now = Date.now();
  const env = detectClientEnvironment();
  const visitor = getOrCreateVisitorIdentity();
  const pageUrl =
    input.pageUrl ||
    (typeof window !== 'undefined'
      ? `${window.location.pathname}${window.location.search}`
      : '/');

  const resolvedActorId =
    input.actorId || (input.source === 'admin' ? 'ADMIN' : visitor.visitorId);

  const entry: ActivityLogEntry = {
    id: `act-${now}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: now,
    dateLabel: formatActivityDate(now),
    timeLabel: formatActivityTime(now),
    source: input.source,
    category: input.category,
    action: input.action,
    details: input.details,
    actorName: input.actorName || (input.source === 'admin' ? 'Store Admin' : 'Guest Shopper'),
    actorId: resolvedActorId,
    visitorId: input.source === 'admin' ? undefined : visitor.visitorId,
    visitNumber: input.source === 'admin' ? undefined : visitor.visitCount,
    isReturningVisitor: input.source === 'admin' ? undefined : visitor.isReturning,
    pageUrl,
    deviceType: env.deviceType,
    os: env.os,
    browser: env.browser,
    screenSize: env.screenSize,
    timezone: env.timezone,
    location: input.locationOverride || env.location,
    commune: env.commune,
    quartier: env.quartier,
    region: env.region,
    country: input.countryOverride || env.country,
    countryCode: input.countryCodeOverride || env.countryCode,
    locationSource: env.locationSource,
    latitude: env.latitude,
    longitude: env.longitude,
    accuracyMeters: env.accuracyMeters,
    ipAddress: env.ipAddress,
  };

  const existing = loadActivityLogs();
  const next = [entry, ...existing].slice(0, MAX_ACTIVITY_LOGS);
  writeStorage(STORAGE_KEYS.activityLogs, next);

  // Update unlimited lifetime counters so Total Events NEVER gets stuck at 500 or 2,500
  const prevStats = loadActivityStats();
  const countryKey = entry.country || 'Unknown';
  const areaKey = entry.commune || entry.location || 'Unknown';
  const nextByDate: Record<string, number> = {
    ...prevStats.byDate,
    [entry.dateLabel]: (prevStats.byDate[entry.dateLabel] || 0) + 1,
  };
  // Keep latest 120 dates to keep JSON compact while preserving unlimited totalEvents
  const sortedDates = Object.keys(nextByDate).sort();
  if (sortedDates.length > 120) {
    for (const oldDate of sortedDates.slice(0, sortedDates.length - 120)) {
      delete nextByDate[oldDate];
    }
  }
  const prevCountry = prevStats.byCountry[countryKey];
  const nextStats: ActivityLifetimeStats = {
    totalEvents: prevStats.totalEvents + 1,
    storefrontEvents: prevStats.storefrontEvents + (entry.source === 'storefront' ? 1 : 0),
    adminEvents: prevStats.adminEvents + (entry.source === 'admin' ? 1 : 0),
    byDate: nextByDate,
    byCountry: {
      ...prevStats.byCountry,
      [countryKey]: {
        country: countryKey,
        code: entry.countryCode || prevCountry?.code || '—',
        count: (prevCountry?.count || 0) + 1,
      },
    },
    byArea: {
      ...prevStats.byArea,
      [areaKey]: (prevStats.byArea[areaKey] || 0) + 1,
    },
    byDevice: {
      ...prevStats.byDevice,
      [entry.deviceType]: (prevStats.byDevice[entry.deviceType] || 0) + 1,
    },
    lastUpdatedAt: now,
  };
  writeStorage(STORAGE_KEYS.activityStats, nextStats);

  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ACTIVITY_UPDATED_EVENT, { detail: entry }));
  }

  return entry;
}

export function clearActivityLogs(): void {
  writeStorage(STORAGE_KEYS.activityLogs, []);
  writeStorage(STORAGE_KEYS.activityStats, {
    totalEvents: 0,
    storefrontEvents: 0,
    adminEvents: 0,
    byDate: {},
    byCountry: {},
    byArea: {},
    byDevice: { Desktop: 0, Mobile: 0, Tablet: 0 },
    lastUpdatedAt: Date.now(),
  } satisfies ActivityLifetimeStats);
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ACTIVITY_UPDATED_EVENT));
  }
}

export function exportActivityLogsToCsv(logs: ActivityLogEntry[]): void {
  if (typeof document === 'undefined' || logs.length === 0) return;
  const headers = [
    'Date',
    'Time',
    'Source',
    'Category',
    'Action',
    'Details',
    'Actor',
    'Actor ID',
    'Visitor ID',
    'Visit #',
    'Returning Visitor',
    'Device',
    'OS',
    'Browser',
    'Screen',
    'Location',
    'Commune',
    'Quartier',
    'Region',
    'Country',
    'Country Code',
    'Location Source',
    'Latitude',
    'Longitude',
    'GPS Accuracy (m)',
    'IP Address',
    'Timezone',
    'Page URL',
  ];

  const escapeCsv = (val: string | number | undefined) => {
    const str = String(val ?? '');
    if (/[",\n\r]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = [
    headers.join(','),
    ...logs.map((l) =>
      [
        l.dateLabel,
        l.timeLabel,
        l.source,
        l.category,
        l.action,
        l.details,
        l.actorName,
        l.actorId || '',
        l.visitorId || '',
        typeof l.visitNumber === 'number' ? l.visitNumber : '',
        l.isReturningVisitor ? 'Yes' : l.visitorId ? 'No' : '',
        l.deviceType,
        l.os,
        l.browser,
        l.screenSize,
        l.location,
        l.commune || '',
        l.quartier || '',
        l.region || '',
        l.country,
        l.countryCode,
        l.locationSource || 'timezone',
        typeof l.latitude === 'number' ? l.latitude.toFixed(6) : '',
        typeof l.longitude === 'number' ? l.longitude.toFixed(6) : '',
        typeof l.accuracyMeters === 'number' ? l.accuracyMeters : '',
        l.ipAddress || '',
        l.timezone,
        l.pageUrl,
      ]
        .map(escapeCsv)
        .join(',')
    ),
  ];

  const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `gladyns-activity-log-${formatActivityDate(Date.now())}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
