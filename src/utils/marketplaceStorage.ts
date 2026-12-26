import {
  BRANDS,
  CATEGORIES,
  INITIAL_NOTIFICATIONS,
  INITIAL_ORDERS,
  INITIAL_USER_PROFILE,
  PRODUCTS,
  UNAVAILABLE_PRODUCTS,
} from '../data/marketplace';
import {
  BrandInfo,
  CartItem,
  CategoryInfo,
  CustomBrandSection,
  CustomerAccount,
  HeroAdItem,
  ManagedReview,
  NotificationItem,
  OrderRecord,
  PolicyDurationUnit,
  Product,
  SavedAddress,
  SiteSettings,
  UserProfile,
} from '../types/marketplace';
import { normalizeLegacyOrderStatus } from '../components/OrderTimelineStepper';

export const PRIMARY_CUSTOMER_ID = 'CUS-10482';

export const STORAGE_KEYS = {
  orders: 'arcmarket_orders',
  notifications: 'arcmarket_notifications',
  customProducts: 'arcmarket_custom_products',
  deletedProductIds: 'arcmarket_deleted_product_ids',
  productOverrides: 'arcmarket_product_overrides',
  brandSections: 'arcmarket_brand_sections',
  stockOverrides: 'arcmarket_stock_overrides',
  stockQuantities: 'arcmarket_stock_quantities',
  brands: 'arcmarket_brands',
  categories: 'arcmarket_categories',
  heroAds: 'arcmarket_hero_ads',
  siteSettings: 'arcmarket_site_settings',
  customers: 'arcmarket_customers',
  activeCustomerId: 'arcmarket_active_customer_id',
  cartsByCustomer: 'arcmarket_carts_by_customer',
  wishlistsByCustomer: 'arcmarket_wishlists_by_customer',
  recentByCustomer: 'arcmarket_recent_by_customer',
  addressesByCustomer: 'arcmarket_addresses_by_customer',
  restockAlertsByCustomer: 'arcmarket_restock_alerts_by_customer',
  reviews: 'arcmarket_managed_reviews',
  activityLogs: 'arcmarket_activity_logs',
  activityStats: 'arcmarket_activity_stats',
  isAuthenticated: 'arcmarket_is_authenticated',
  language: 'arcmarket_language',
  adminLanguage: 'arcmarket_admin_language',
  adminName: 'arcmarket_admin_name',
  productViews: 'arcmarket_product_views',
  searchAnalytics: 'arcmarket_search_analytics',
  siteTraffic: 'arcmarket_site_traffic',
  profileLegacy: 'arcmarket_profile',
} as const;

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  settingsVersion: 2,
  storeName: 'Gladyns Marketplace',
  storeTagline: 'Verified Official Tech, Audio & Lifestyle Marketplace — Abidjan',
  country: "Côte d'Ivoire",
  city: 'Abidjan',
  currencyCode: 'XOF',
  currencySymbol: 'FCFA',
  fcfaRate: 600,
  whatsappPhone: '+2250500619923',
  supportPhone: '+2250500619923',
  supportEmail: 'gladyns256@gmail.com',
  rccmTaxId: 'CI-ABJ-2026-B-14892',
  freeDeliveryThresholdUsd: 150,
  standardDeliveryFeeUsd: 12,
  activePromoCode: 'SAVE10',
  aboutHeadline: 'Built For People Who Care About Authentic Tech at Gladyns Marketplace.',
  aboutSubtitle:
    'Factory-sealed official hardware delivered across Abidjan & nationwide with Wave, Orange Money, MTN MoMo, and Cash on Delivery.',
  aboutStory:
    'Gladyns Marketplace connects tech enthusiasts, studios, and businesses in Côte d’Ivoire directly to 12 verified global hardware brands. Every laptop, phone, and audio unit is serial-verified, factory-sealed, and backed by official 12-month warranty support from our Cocody Riviera and Marcory Zone 4 hubs.',
  locationMainHub: 'Gladyns Marketplace Cocody Riviera Flagship',
  locationAddress: 'Boulevard François Mitterrand, Riviera Palmeraie, Abidjan, Côte d’Ivoire',
  locationHours: 'Mon – Sat: 8:30 AM – 8:00 PM · Sun: 10:00 AM – 6:00 PM',
  locationSecondaryHub: 'Gladyns Marketplace Marcory Zone 4 Express Hub',
  locationSecondaryAddress: 'Rue Pierre et Marie Curie, Zone 4C, Marcory, Abidjan',
  termsSummary:
    'All devices sold by Gladyns Marketplace are 100% factory-sealed and serial-registered. Customers may inspect packaging upon delivery across Abidjan (Cocody, Plateau, Marcory, Treichville, Yopougon, Bingerville) before completing Cash on Delivery or Mobile Money payment.',
  refundPolicyDays: 14,
  refundPolicyUnit: 'days',
  warrantyMonths: 12,
  warrantyUnit: 'months',
  refundPolicySummary:
    'Enjoy a 14-day hassle-free exchange or refund guarantee on sealed or factory-defective products, plus a full 12-month official brand warranty serviced at our Abidjan support benches.',
  showroomHubs: [
    {
      id: 'hub-cocody-riviera',
      name: 'Gladyns Marketplace Cocody Riviera Flagship',
      badge: 'Flagship Showroom',
      neighborhood: 'Cocody · Riviera Palmeraie',
      address: 'Boulevard François Mitterrand, Riviera Palmeraie, Abidjan',
      hours: 'Mon – Sat: 8:30 AM – 8:00 PM · Sun: 10:00 AM – 6:00 PM',
      phone: '+2250500619923',
      email: 'gladyns256@gmail.com',
      lat: 5.3601,
      lng: -3.9685,
    },
    {
      id: 'hub-marcory-zone4',
      name: 'Gladyns Marketplace Marcory Zone 4 Express Hub',
      badge: 'Express Pickup & Tech Bar',
      neighborhood: 'Marcory · Zone 4C',
      address: 'Rue Pierre et Marie Curie, Zone 4C, Marcory, Abidjan',
      hours: 'Mon – Sat: 9:00 AM – 7:30 PM · Sun: 11:00 AM – 5:30 PM',
      phone: '+2250500619923',
      email: 'gladyns256@gmail.com',
      lat: 5.3025,
      lng: -3.9875,
    },
  ],
  customContacts: [],
  customPolicyClauses: [],
  christmasEffectsEnabled: true,
  christmasSnowIntensity: 'festive',
  christmasShowLights: true,
  christmasBannerText: 'Merry Christmas — Festive Deals & Express Delivery Across Abidjan',
  seasonalMode: 'auto',
  seasonalManualEvent: null,
  seasonalDisabledAutoEvents: [],
  seasonalShowSantaCap: true,
  seasonalBannerOverrides: {},
  socialLinks: [
    {
      id: 'social-whatsapp',
      platform: 'whatsapp',
      label: 'WhatsApp',
      url: 'https://wa.me/2250500619923',
      active: true,
    },
    {
      id: 'social-facebook',
      platform: 'facebook',
      label: 'Facebook',
      url: 'https://facebook.com/gladynsmarketplace',
      active: true,
    },
    {
      id: 'social-instagram',
      platform: 'instagram',
      label: 'Instagram',
      url: 'https://instagram.com/gladynsmarketplace',
      active: true,
    },
    {
      id: 'social-tiktok',
      platform: 'tiktok',
      label: 'TikTok',
      url: 'https://tiktok.com/@gladynsmarketplace',
      active: true,
    },
  ],
};

export const DEFAULT_HERO_ADS: HeroAdItem[] = [
  {
    id: 'ad-ci-launch-1',
    active: true,
    badge: 'ABIDJAN EXPRESS · 0:08',
    eyebrow: '01 · LIVRAISON ABIDJAN & WAVE CI',
    headline: 'Official Global Brands, Delivered Across Abidjan.',
    caption:
      'Pay with Wave, Orange Money, MTN MoMo or Cash on Delivery — factory-sealed Apple, Samsung, Sony & JBL.',
    accentHighlight: 'CODE: SAVE10',
    image: '/src/assets/images/hero_keyboard_mouse_1794782506971.jpg',
    ctaLabel: 'Shop Hot Deals',
    ctaView: 'hot-deals',
    secondaryLabel: 'Abidjan Showrooms',
    secondaryView: 'location',
    durationSec: 8,
    themeGradient: 'from-[#1E40AF] via-[#1D4ED8] to-[#60A5FA]/80',
    createdAt: Date.now() - 86400000,
  },
  {
    id: 'ad-ci-audio-2',
    active: true,
    badge: 'STUDIO FLASH · 0:08',
    eyebrow: '02 · COCODY & ZONE 4 PICKUP',
    headline: 'Pro Audio & Flagship Laptops In Stock Today.',
    caption:
      '30-minute express hub pickup in Cocody Riviera & Marcory Zone 4 with 12-month official warranty.',
    accentHighlight: 'FREE DELIVERY 90 000+ FCFA',
    image: '/src/assets/images/hero_studio_audio_1794782508381.jpg',
    ctaLabel: 'New Arrivals',
    ctaView: 'new-arrivals',
    secondaryLabel: 'Official Brands',
    secondaryView: 'brands',
    durationSec: 8,
    themeGradient: 'from-[#1E3A8A] via-[#2563EB] to-[#60A5FA]/80',
    createdAt: Date.now() - 43200000,
  },
];

export function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

type StorageWriteHook = (key: string, value: unknown) => void;
const storageWriteHooks = new Set<StorageWriteHook>();

export function registerStorageWriteHook(hook: StorageWriteHook): () => void {
  storageWriteHooks.add(hook);
  return () => {
    storageWriteHooks.delete(hook);
  };
}

export function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
  for (const hook of storageWriteHooks) {
    try {
      hook(key, value);
    } catch {
      // Never block local writes on cloud sync errors
    }
  }
}

let cachedFcfaRate: number | null = null;

/** Read active Côte d'Ivoire FCFA conversion multiplier from live settings or default */
export function getActiveFcfaRate(): number {
  if (cachedFcfaRate !== null && cachedFcfaRate > 0) return cachedFcfaRate;
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.siteSettings);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SiteSettings>;
      if (parsed && typeof parsed.fcfaRate === 'number' && parsed.fcfaRate > 0) {
        cachedFcfaRate = parsed.fcfaRate;
        return cachedFcfaRate;
      }
    }
  } catch {
    // Ignore storage read errors
  }
  return DEFAULT_SITE_SETTINGS.fcfaRate;
}

/** Update the cached FCFA multiplier whenever site settings load or save */
export function setActiveFcfaRate(rate: number): void {
  if (Number.isFinite(rate) && rate > 0) {
    cachedFcfaRate = rate;
  }
}

/** Convert internal catalog base units to an exact integer Côte d'Ivoire FCFA value */
export function toFCFA(baseAmount: number, rate?: number): number {
  const effectiveRate = typeof rate === 'number' && rate > 0 ? rate : getActiveFcfaRate();
  return Math.round((Number(baseAmount) || 0) * effectiveRate);
}

/** Convert an admin-entered Côte d'Ivoire FCFA integer back into internal catalog base units */
export function fromFCFA(fcfaAmount: number, rate?: number): number {
  const effectiveRate = typeof rate === 'number' && rate > 0 ? rate : getActiveFcfaRate();
  return (Number(fcfaAmount) || 0) / effectiveRate;
}

/** Format an already-FCFA integer amount (e.g. 250000 -> "250 000 FCFA") */
export function formatFCFAExact(fcfaAmount: number): string {
  const rounded = Math.round(Number(fcfaAmount) || 0);
  const sign = rounded < 0 ? '-' : '';
  const absStr = Math.abs(rounded)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return `${sign}${absStr} FCFA`;
}

/** Format base catalog amount into authentic Côte d'Ivoire FCFA (XOF) */
export function formatFCFA(baseAmount: number, rate?: number): string {
  return formatFCFAExact(toFCFA(baseAmount, rate));
}

/** Build a clean WhatsApp wa.me link for Côte d'Ivoire (+225) or any registered international number */
export function buildWhatsAppUrl(phone: string, prefillText?: string): string {
  const digitsOnly = (phone || '').replace(/[^\d]/g, '');
  let normalized = digitsOnly;
  if (normalized.length === 10 && normalized.startsWith('0')) {
    normalized = `225${normalized}`;
  } else if (normalized.length === 8) {
    normalized = `22507${normalized}`;
  } else if (!normalized) {
    normalized = '2250500619923';
  }
  const base = `https://wa.me/${normalized}`;
  return prefillText ? `${base}?text=${encodeURIComponent(prefillText)}` : base;
}

export function formatStepTimestamp(ms: number = Date.now()): string {
  try {
    return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  } catch {
    return '00:00';
  }
}

export function extractTimestampFromNotifId(id: string): number | undefined {
  const match = /^notif-(\d{13})/.exec(id);
  if (!match) return undefined;
  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : undefined;
}

/** Generate a valid 13-digit EAN-13 barcode with real check digit */
export function generateEAN13Barcode(): string {
  const prefix = '618'; // GS1 Côte d'Ivoire country prefix (618)
  let body = prefix;
  for (let i = 0; i < 9; i++) {
    body += Math.floor(Math.random() * 10).toString();
  }
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    const digit = Number(body[i]);
    sum += i % 2 === 0 ? digit : digit * 3;
  }
  const checkDigit = (10 - (sum % 10)) % 10;
  return `${body}${checkDigit}`;
}

export const UNBRANDED_BRAND_VALUE = 'No Brand';

/** Returns true when a product is marked as unbranded / generic / OEM */
export function isUnbrandedBrand(brand?: string | null): boolean {
  const normalized = (brand || '').trim().toLowerCase();
  return (
    !normalized ||
    normalized === 'no brand' ||
    normalized === 'unbranded' ||
    normalized === 'generic' ||
    normalized === 'none' ||
    normalized === 'n/a'
  );
}

/** Generate a clean structured SKU from Brand + Category + random 4-digit sequence */
export function generateStructuredSKU(brand: string, category: string): string {
  const brandCode =
    (isUnbrandedBrand(brand) ? 'GEN' : brand)
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3)
      .padEnd(3, 'X') || 'ARC';
  const catCode =
    category
      .replace(/[^a-zA-Z0-9]/g, '')
      .toUpperCase()
      .slice(0, 3)
      .padEnd(3, 'X') || 'GEN';
  const rand = Math.floor(1000 + Math.random() * 9000);
  const alpha = String.fromCharCode(65 + Math.floor(Math.random() * 26));
  return `${brandCode}-${catCode}-${rand}${alpha}`;
}

export function loadNormalizedOrders(): OrderRecord[] {
  const legacySeededIds = new Set(['ORD-8492', 'ORD-7315']);
  const raw = readStorage<Array<Partial<OrderRecord> & { id: string; status?: string }>>(
    STORAGE_KEYS.orders,
    INITIAL_ORDERS
  );
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((o) => o && o.id && !legacySeededIds.has(o.id))
    .map((o) => {
      const normalizedStatus = normalizeLegacyOrderStatus(String(o.status || 'Order Placed'));
      const existingTimeline = o.timeline || {};
      return {
        ...(o as OrderRecord),
        customerId: o.customerId || PRIMARY_CUSTOMER_ID,
        status: normalizedStatus,
        timeline: {
          'Order Placed': existingTimeline['Order Placed'] || o.date || 'Placed',
          ...existingTimeline,
        },
      };
    });
}

export function loadNormalizedNotifications(): NotificationItem[] {
  const legacySeededNotifs = new Set(['notif-1', 'notif-2', 'notif-3']);
  const raw = readStorage<Array<Partial<NotificationItem> & { id: string }>>(
    STORAGE_KEYS.notifications,
    INITIAL_NOTIFICATIONS
  );
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((n) => n && n.id && !legacySeededNotifs.has(n.id))
    .map((n) => {
      const inferredCreatedAt =
        typeof n.createdAt === 'number'
          ? n.createdAt
          : extractTimestampFromNotifId(n.id) ?? Date.now();
      return {
        ...(n as NotificationItem),
        customerId: n.customerId || PRIMARY_CUSTOMER_ID,
        createdAt: inferredCreatedAt,
        time:
          !n.time || n.time === 'Just now' ? formatStepTimestamp(inferredCreatedAt) : n.time,
      };
    });
}

export function loadNormalizedCustomers(): CustomerAccount[] {
  const stored = readStorage<CustomerAccount[]>(STORAGE_KEYS.customers, []);
  if (Array.isArray(stored) && stored.length > 0) return stored;
  const legacyProfile = readStorage<UserProfile>(STORAGE_KEYS.profileLegacy, INITIAL_USER_PROFILE);
  return [
    {
      id: PRIMARY_CUSTOMER_ID,
      fullName: legacyProfile.fullName,
      email: legacyProfile.email,
      phone: legacyProfile.phone || '+225 07 49 21 80 14',
      createdAt: '2026-11-01',
    },
  ];
}

export function loadCustomProducts(): Product[] {
  const stored = readStorage<Product[]>(STORAGE_KEYS.customProducts, []);
  return Array.isArray(stored) ? stored : [];
}

export function loadDeletedProductIds(): string[] {
  const stored = readStorage<string[]>(STORAGE_KEYS.deletedProductIds, []);
  return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : [];
}

export function loadProductOverrides(): Record<string, Partial<Product>> {
  const stored = readStorage<Record<string, Partial<Product>>>(STORAGE_KEYS.productOverrides, {});
  return stored && typeof stored === 'object' ? stored : {};
}

export function loadBrandSections(): CustomBrandSection[] {
  const stored = readStorage<CustomBrandSection[]>(STORAGE_KEYS.brandSections, []);
  return Array.isArray(stored) ? stored : [];
}

export function loadStockOverrides(): Record<string, boolean> {
  const stored = readStorage<Record<string, boolean>>(STORAGE_KEYS.stockOverrides, {});
  return stored && typeof stored === 'object' ? stored : {};
}

export function loadStockQuantities(): Record<string, number> {
  const stored = readStorage<Record<string, number>>(STORAGE_KEYS.stockQuantities, {});
  return stored && typeof stored === 'object' ? stored : {};
}

export function loadManagedBrands(): BrandInfo[] {
  const stored = readStorage<BrandInfo[] | null>(STORAGE_KEYS.brands, null);
  if (Array.isArray(stored)) return stored;
  return BRANDS;
}

const DEFAULT_CATEGORY_MAP = new Map<string, CategoryInfo>(
  CATEGORIES.map((c) => [c.slug, c])
);

export function loadManagedCategories(): CategoryInfo[] {
  const stored = readStorage<CategoryInfo[] | null>(STORAGE_KEYS.categories, null);
  if (Array.isArray(stored)) {
    return stored.map((cat) => {
      if (cat.subCategories !== undefined) return cat;
      const defaultCat = DEFAULT_CATEGORY_MAP.get(cat.slug);
      return defaultCat?.subCategories
        ? { ...cat, subCategories: defaultCat.subCategories }
        : cat;
    });
  }
  return CATEGORIES;
}

export function loadHeroAds(): HeroAdItem[] {
  const stored = readStorage<HeroAdItem[] | null>(STORAGE_KEYS.heroAds, null);
  if (Array.isArray(stored)) return stored;
  return DEFAULT_HERO_ADS;
}

export function loadSiteSettings(): SiteSettings {
  const stored = readStorage<Partial<SiteSettings> | null>(STORAGE_KEYS.siteSettings, null);
  if (stored && typeof stored === 'object') {
    const version = Number(stored.settingsVersion ?? 1);
    if (version < 2) {
      const isLegacyName =
        !stored.storeName || stored.storeName.toLowerCase().includes('arcmarket');
      const isLegacyPhone =
        !stored.whatsappPhone || stored.whatsappPhone.includes('07 08 42 19 60');
      const isLegacySupportPhone =
        !stored.supportPhone || stored.supportPhone.includes('27 22 48 91 30');
      const isLegacyEmail =
        !stored.supportEmail || stored.supportEmail.includes('arcmarket');

      const migrated: SiteSettings = {
        ...DEFAULT_SITE_SETTINGS,
        ...stored,
        settingsVersion: 2,
        storeName: isLegacyName ? DEFAULT_SITE_SETTINGS.storeName : stored.storeName!,
        whatsappPhone: isLegacyPhone ? DEFAULT_SITE_SETTINGS.whatsappPhone : stored.whatsappPhone!,
        supportPhone: isLegacySupportPhone
          ? DEFAULT_SITE_SETTINGS.supportPhone
          : stored.supportPhone!,
        supportEmail: isLegacyEmail ? DEFAULT_SITE_SETTINGS.supportEmail : stored.supportEmail!,
        aboutHeadline: stored.aboutHeadline?.includes('Côte d’Ivoire')
          ? DEFAULT_SITE_SETTINGS.aboutHeadline
          : stored.aboutHeadline ?? DEFAULT_SITE_SETTINGS.aboutHeadline,
        aboutStory: stored.aboutStory?.includes('ArcMarket')
          ? DEFAULT_SITE_SETTINGS.aboutStory
          : stored.aboutStory ?? DEFAULT_SITE_SETTINGS.aboutStory,
        locationMainHub: stored.locationMainHub?.includes('ArcMarket')
          ? DEFAULT_SITE_SETTINGS.locationMainHub
          : stored.locationMainHub ?? DEFAULT_SITE_SETTINGS.locationMainHub,
        locationSecondaryHub: stored.locationSecondaryHub?.includes('ArcMarket')
          ? DEFAULT_SITE_SETTINGS.locationSecondaryHub
          : stored.locationSecondaryHub ?? DEFAULT_SITE_SETTINGS.locationSecondaryHub,
        termsSummary: stored.termsSummary?.includes('ArcMarket')
          ? DEFAULT_SITE_SETTINGS.termsSummary
          : stored.termsSummary ?? DEFAULT_SITE_SETTINGS.termsSummary,
        showroomHubs: Array.isArray(stored.showroomHubs)
          ? stored.showroomHubs
          : DEFAULT_SITE_SETTINGS.showroomHubs,
        customContacts: Array.isArray(stored.customContacts) ? stored.customContacts : [],
        customPolicyClauses: Array.isArray(stored.customPolicyClauses)
          ? stored.customPolicyClauses
          : [],
        socialLinks: Array.isArray(stored.socialLinks)
          ? stored.socialLinks
          : DEFAULT_SITE_SETTINGS.socialLinks,
      };
      writeStorage(STORAGE_KEYS.siteSettings, migrated);
      return migrated;
    }

    return {
      ...DEFAULT_SITE_SETTINGS,
      ...stored,
      showroomHubs: Array.isArray(stored.showroomHubs)
        ? stored.showroomHubs
        : DEFAULT_SITE_SETTINGS.showroomHubs,
      customContacts: Array.isArray(stored.customContacts) ? stored.customContacts : [],
      customPolicyClauses: Array.isArray(stored.customPolicyClauses)
        ? stored.customPolicyClauses
        : [],
      socialLinks: Array.isArray(stored.socialLinks)
        ? stored.socialLinks
        : DEFAULT_SITE_SETTINGS.socialLinks,
    };
  }
  return DEFAULT_SITE_SETTINGS;
}

export function loadRestockAlertsByCustomer(): Record<string, string[]> {
  const stored = readStorage<Record<string, string[]> | null>(
    STORAGE_KEYS.restockAlertsByCustomer,
    null
  );
  return stored && typeof stored === 'object' ? stored : {};
}

export function loadCartsByCustomer(): Record<string, CartItem[]> {
  const stored = readStorage<Record<string, CartItem[]> | null>(STORAGE_KEYS.cartsByCustomer, null);
  return stored && typeof stored === 'object' ? stored : {};
}

export function loadWishlistsByCustomer(): Record<string, string[]> {
  const stored = readStorage<Record<string, string[]> | null>(
    STORAGE_KEYS.wishlistsByCustomer,
    null
  );
  return stored && typeof stored === 'object' ? stored : {};
}

export function loadRecentByCustomer(): Record<string, string[]> {
  const stored = readStorage<Record<string, string[]> | null>(STORAGE_KEYS.recentByCustomer, null);
  return stored && typeof stored === 'object' ? stored : {};
}

export function loadAddressesByCustomer(): Record<string, SavedAddress[]> {
  const stored = readStorage<Record<string, SavedAddress[]> | null>(
    STORAGE_KEYS.addressesByCustomer,
    null
  );
  return stored && typeof stored === 'object' ? stored : {};
}

const LEGACY_MOCK_REVIEW_IDS = new Set(['r1', 'r2', 'r3', 'r4', 'r5', 'r6']);

export function loadManagedReviews(): ManagedReview[] {
  const stored = readStorage<ManagedReview[] | null>(STORAGE_KEYS.reviews, null);
  if (!Array.isArray(stored)) {
    return [];
  }
  const cleaned = stored.filter(
    (rev) => rev && rev.id && !LEGACY_MOCK_REVIEW_IDS.has(rev.id)
  );
  if (cleaned.length !== stored.length) {
    writeStorage(STORAGE_KEYS.reviews, cleaned);
  }
  return cleaned.sort((a, b) => b.createdAt - a.createdAt);
}

export function mergeCatalogProducts(
  customProducts: Product[],
  stockOverrides: Record<string, boolean>,
  productOverrides: Record<string, Partial<Product>> = {},
  stockQuantities: Record<string, number> = {},
  managedReviews: ManagedReview[] = [],
  deletedProductIds: string[] = []
): Product[] {
  const deletedSet = new Set(deletedProductIds);
  const publishedByProduct = new Map<string, ManagedReview[]>();
  for (const rev of managedReviews) {
    if (rev.status !== 'published') continue;
    const list = publishedByProduct.get(rev.productId);
    if (list) list.push(rev);
    else publishedByProduct.set(rev.productId, [rev]);
  }

  const merged = [...customProducts, ...PRODUCTS, ...UNAVAILABLE_PRODUCTS].filter(
    (p) => !deletedSet.has(p.id)
  );
  return merged.map((base) => {
    const patch = productOverrides[base.id];
    let p: Product = patch ? { ...base, ...patch } : base;

    const liveReviews = (publishedByProduct.get(p.id) ?? []).sort(
      (a, b) => b.createdAt - a.createdAt
    );
    const liveReviewCount = liveReviews.length;
    const liveRating =
      liveReviewCount > 0
        ? Number(
            (
              liveReviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
              liveReviewCount
            ).toFixed(1)
          )
        : 0;

    p = {
      ...p,
      rating: liveRating,
      reviewCount: liveReviewCount,
      reviewHighlight: undefined,
      reviews: liveReviews.map((r) => ({
        id: r.id,
        author: r.author,
        rating: r.rating,
        date: r.date,
        comment: r.comment,
        adminReply: r.adminReply,
        adminReplyDate: r.adminReplyDate,
      })),
    };

    const hasQtyOverride = Object.prototype.hasOwnProperty.call(stockQuantities, p.id);
    const hasBoolOverride = Object.prototype.hasOwnProperty.call(stockOverrides, p.id);

    if (hasQtyOverride) {
      const qty = Math.max(0, Math.floor(Number(stockQuantities[p.id]) || 0));
      p = {
        ...p,
        stockCount: qty,
        inStock: qty > 0,
      };
    } else if (hasBoolOverride) {
      const nextInStock = stockOverrides[p.id];
      p = {
        ...p,
        inStock: nextInStock,
        stockCount: nextInStock ? Math.max(p.stockCount, 18) : 0,
      };
    }
    return p;
  });
}

export function normalizePolicyUnit(
  unit: string | undefined | null,
  fallback: PolicyDurationUnit = 'days'
): PolicyDurationUnit {
  if (unit === 'days' || unit === 'weeks' || unit === 'months') return unit;
  return fallback;
}

export function policyDurationToDays(value: number, unit: PolicyDurationUnit): number {
  const safeVal = Math.max(1, Math.round(Number(value) || 1));
  if (unit === 'weeks') return safeVal * 7;
  if (unit === 'months') return safeVal * 30;
  return safeVal;
}

export function formatPolicyDuration(
  value: number,
  unit: PolicyDurationUnit,
  opts?: {
    lang?: 'en' | 'fr';
    short?: boolean;
    hyphenated?: boolean;
    lowercase?: boolean;
  }
): string {
  const safeVal = Math.max(1, Math.round(Number(value) || 1));
  const lang = opts?.lang ?? 'en';
  const short = Boolean(opts?.short);
  const hyphenated = Boolean(opts?.hyphenated);
  const lowercase = Boolean(opts?.lowercase);

  if (lang === 'fr') {
    if (short) {
      const label = unit === 'days' ? 'j' : unit === 'weeks' ? 'sem' : 'mois';
      return `${safeVal} ${label}`;
    }
    const label =
      unit === 'days'
        ? safeVal === 1
          ? 'jour'
          : 'jours'
        : unit === 'weeks'
          ? safeVal === 1
            ? 'semaine'
            : 'semaines'
          : 'mois';
    return `${safeVal} ${label}`;
  }

  if (short) {
    const label =
      unit === 'days'
        ? safeVal === 1
          ? 'Day'
          : 'Days'
        : unit === 'weeks'
          ? safeVal === 1
            ? 'Wk'
            : 'Wks'
          : 'Mo';
    return `${safeVal} ${lowercase ? label.toLowerCase() : label}`;
  }

  if (hyphenated) {
    const singular = unit === 'days' ? 'Day' : unit === 'weeks' ? 'Week' : 'Month';
    return `${safeVal}-${lowercase ? singular.toLowerCase() : singular}`;
  }

  const label =
    unit === 'days'
      ? safeVal === 1
        ? 'Day'
        : 'Days'
      : unit === 'weeks'
        ? safeVal === 1
          ? 'Week'
          : 'Weeks'
        : safeVal === 1
          ? 'Month'
          : 'Months';
  return `${safeVal} ${lowercase ? label.toLowerCase() : label}`;
}
