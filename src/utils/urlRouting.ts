import { BRANDS, CATEGORIES } from '../data/marketplace';
import { AppView, BrandName, CategorySlug, Product, ProfileTab } from '../types/marketplace';
import { extractProductIdFromSlug } from './productSlug';

export interface StorefrontRouteState {
  view: AppView;
  category?: 'all' | CategorySlug;
  subCategory?: string;
  brand?: BrandName;
  productId?: string;
  productSlug?: string;
  profileTab?: ProfileTab;
  trackOrderId?: string;
  searchQuery?: string;
}

const VALID_STOREFRONT_VIEWS: ReadonlySet<AppView> = new Set<AppView>([
  'home',
  'for-you',
  'categories',
  'brands',
  'brand-store',
  'hot-deals',
  'new-arrivals',
  'product-detail',
  'profile',
  'orders',
  'wishlist',
  'checkout',
  'about',
  'location',
  'terms',
  'refund-policy',
  'unavailable',
  'login',
  'register',
]);

const DIRECT_PATH_VIEWS: ReadonlySet<AppView> = new Set<AppView>([
  'for-you',
  'categories',
  'brands',
  'hot-deals',
  'new-arrivals',
  'orders',
  'wishlist',
  'checkout',
  'profile',
  'about',
  'location',
  'terms',
  'refund-policy',
  'unavailable',
  'login',
  'register',
]);

const VALID_CATEGORY_SLUGS: ReadonlySet<string> = new Set(CATEGORIES.map((c) => c.slug));

const BRAND_LOOKUP = new Map<string, BrandName>(
  BRANDS.map((b) => [b.name.toLowerCase(), b.name])
);

export const VIEW_PAGE_TITLES: Partial<Record<AppView, string>> = {
  'for-you': 'FOR YOU',
  categories: 'Categories',
  brands: 'Official Brands',
  'hot-deals': 'Hot Deals',
  'new-arrivals': 'New Arrivals',
  unavailable: 'Sold Out & Restock Alerts',
  orders: 'My Orders',
  wishlist: 'Saved Wishlist',
  profile: 'My Account',
  checkout: 'Checkout',
  about: 'About Us',
  location: 'Our Locations',
  terms: 'Terms & Conditions',
  'refund-policy': 'Refund Policy',
  login: 'Sign In',
  register: 'Create Account',
};

function safeDecodeSegment(segment: string): string {
  try {
    return decodeURIComponent(segment).trim();
  } catch {
    return segment.trim();
  }
}

/**
 * Resolves a brand name case-insensitively from built-in brands or live catalog products.
 * Also accepts custom brand names (so pasted links to Supabase-synced brands resolve cleanly).
 */
function resolveBrandName(raw: string | null, products: Product[], allowCustom = false): BrandName | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  const known = BRAND_LOOKUP.get(lower);
  if (known) return known;
  const fromCatalog = products.find((p) => p.brand.toLowerCase() === lower);
  if (fromCatalog) return fromCatalog.brand;
  // Also allow hyphenated brand slugs (e.g. "apple", "western-digital")
  const dehyphenated = lower.replace(/-/g, ' ');
  const knownDehyphenated = BRAND_LOOKUP.get(dehyphenated);
  if (knownDehyphenated) return knownDehyphenated;
  const fromCatalogDehyphenated = products.find((p) => p.brand.toLowerCase() === dehyphenated);
  if (fromCatalogDehyphenated) return fromCatalogDehyphenated.brand;
  return allowCustom ? (trimmed as BrandName) : null;
}

/**
 * Resolves a category slug from built-in categories or live catalog products.
 */
function resolveCategorySlug(raw: string | null, products: Product[]): 'all' | CategorySlug {
  if (!raw) return 'all';
  const trimmed = raw.trim().toLowerCase();
  if (!trimmed || trimmed === 'all') return 'all';
  if (VALID_CATEGORY_SLUGS.has(trimmed)) return trimmed as CategorySlug;
  const fromCatalog = products.find((p) => p.category.toLowerCase() === trimmed);
  if (fromCatalog) return fromCatalog.category;
  // Smart shorthand alias matching (e.g. /category/laptops -> laptops-computers, /category/phones -> phones-parts)
  const partialKnown = CATEGORIES.find(
    (c) =>
      c.slug.split('-').includes(trimmed) ||
      c.slug.startsWith(`${trimmed}-`) ||
      c.name.toLowerCase().includes(trimmed)
  );
  if (partialKnown) return partialKnown.slug;
  // Preserve custom admin-created category slugs so deep links survive Supabase hydration
  return trimmed as CategorySlug;
}

function resolveProductId(raw: string | null, products: Product[]): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const extracted = extractProductIdFromSlug(trimmed);
  const candidates = Array.from(new Set([extracted, trimmed].filter(Boolean)));
  for (const cand of candidates) {
    const lower = cand.toLowerCase();
    const found =
      products.find((p) => p.id === cand) ||
      products.find((p) => p.id.toLowerCase() === lower);
    if (found) return found.id;
  }
  // Preserve extracted ID so async Supabase hydration can match custom products
  return extracted || trimmed;
}

/**
 * Parses BOTH clean URL pathnames and legacy query-string parameters into a canonical StorefrontRouteState.
 *
 * Supported clean paths (all work when pasted anywhere):
 *  - /product/<id>
 *  - /brand/<BrandName>
 *  - /category/<slug>
 *  - /categories, /brands, /for-you, /hot-deals, /new-arrivals, /unavailable
 *  - /orders, /orders/<orderId>
 *  - /profile, /profile/addresses, /profile/settings
 *  - /wishlist, /checkout, /about, /location, /terms, /refund-policy, /login, /register
 *  - /search?q=<query>
 *
 * Also remains 100% backwards-compatible with query links:
 *  - /?product=<id>
 *  - /?brand=<BrandName>
 *  - /?view=categories&category=<slug>  (and /?category=<slug>)
 *  - /?view=profile&tab=info|addresses|settings
 *  - /?view=orders&track=<orderId>  (and /?track=<orderId>)
 *  - /?q=<query>
 *  - /?view=<view>
 */
export function parseStorefrontUrl(
  search: string,
  products: Product[],
  pathnameOverride?: string
): StorefrontRouteState {
  const pathname = (
    pathnameOverride !== undefined
      ? pathnameOverride
      : typeof window !== 'undefined'
        ? window.location.pathname
        : '/'
  ).replace(/\/+$/, '') || '/';

  const params = new URLSearchParams(search);
  const querySearch = (params.get('q') || params.get('search') || '').trim();
  const trackParam = (params.get('track') || params.get('order') || '').trim();

  // 1. Check clean pathname segments first (ignoring /index.html)
  if (pathname !== '/' && pathname !== '/index.html') {
    const segments = pathname
      .split('/')
      .filter(Boolean)
      .map(safeDecodeSegment);
    const first = (segments[0] || '').toLowerCase();
    const second = segments[1] || '';

    if ((first === 'product' || first === 'products' || first === 'p') && second) {
      const pid = resolveProductId(second, products);
      if (pid) return { view: 'product-detail', productId: pid };
    }

    if ((first === 'brand' || first === 'brands') && second) {
      const resolvedBrand = resolveBrandName(second, products, true);
      if (resolvedBrand) {
        const brandCat = segments[2] ? resolveCategorySlug(segments[2], products) : undefined;
        return {
          view: 'brand-store',
          brand: resolvedBrand,
          ...(brandCat && brandCat !== 'all' ? { category: brandCat } : {}),
        };
      }
    }

    if ((first === 'category' || first === 'categories') && second) {
      const subParam = (segments[2] || params.get('sub') || '').trim().toLowerCase() || undefined;
      return {
        view: 'categories',
        category: resolveCategorySlug(second, products),
        subCategory: subParam && subParam !== 'all' ? subParam : undefined,
      };
    }

    if (first === 'orders') {
      return {
        view: 'orders',
        trackOrderId: second || trackParam || undefined,
      };
    }

    if (first === 'profile') {
      const tabRaw = (second || params.get('tab') || '').toLowerCase();
      const profileTab: ProfileTab =
        tabRaw === 'addresses' ? 'addresses' : tabRaw === 'settings' ? 'settings' : 'info';
      return { view: 'profile', profileTab };
    }

    if (first === 'search') {
      return {
        view: 'home',
        searchQuery: querySearch || second || undefined,
      };
    }

    if (DIRECT_PATH_VIEWS.has(first as AppView)) {
      const view = first as AppView;
      if (view === 'categories') {
        const catParam = params.get('category')?.trim() ?? null;
        const subParam = params.get('sub')?.trim().toLowerCase() || undefined;
        return {
          view: 'categories',
          category: resolveCategorySlug(catParam, products),
          subCategory: subParam && subParam !== 'all' ? subParam : undefined,
        };
      }
      return { view };
    }
  }

  // 2. Fallback to query parameters (fully backwards-compatible)
  const productParam = params.get('product')?.trim() ?? null;
  const brandParam = params.get('brand')?.trim() ?? null;
  const categoryParam = params.get('category')?.trim() ?? null;
  const viewParam = params.get('view')?.trim() as AppView | undefined;
  const tabParam = params.get('tab')?.trim();

  if (productParam) {
    const pid = resolveProductId(productParam, products);
    if (pid) return { view: 'product-detail', productId: pid };
  }

  if (brandParam) {
    const resolvedBrand = resolveBrandName(brandParam, products, true);
    if (resolvedBrand) {
      return { view: 'brand-store', brand: resolvedBrand };
    }
  }

  if (trackParam && (!viewParam || viewParam === 'orders')) {
    return { view: 'orders', trackOrderId: trackParam };
  }

  if (categoryParam && (!viewParam || viewParam === 'categories')) {
    const resolvedCat = resolveCategorySlug(categoryParam, products);
    const subParam = params.get('sub')?.trim().toLowerCase() || undefined;
    return {
      view: 'categories',
      category: resolvedCat,
      subCategory: subParam && subParam !== 'all' ? subParam : undefined,
    };
  }

  if (viewParam && VALID_STOREFRONT_VIEWS.has(viewParam)) {
    if (viewParam === 'categories') {
      const subParam = params.get('sub')?.trim().toLowerCase() || undefined;
      return {
        view: 'categories',
        category: resolveCategorySlug(categoryParam, products),
        subCategory: subParam && subParam !== 'all' ? subParam : undefined,
      };
    }
    if (viewParam === 'profile') {
      const profileTab: ProfileTab =
        tabParam === 'addresses'
          ? 'addresses'
          : tabParam === 'settings'
            ? 'settings'
            : 'info';
      return { view: 'profile', profileTab };
    }
    if (viewParam === 'orders') {
      return { view: 'orders', trackOrderId: trackParam || undefined };
    }
    if (viewParam === 'brand-store') {
      return { view: 'brands' };
    }
    if (viewParam === 'product-detail') {
      return { view: 'home' };
    }
    return { view: viewParam };
  }

  if (querySearch) {
    return { view: 'home', searchQuery: querySearch };
  }

  return { view: 'home' };
}

/**
 * Builds a clean, permanent, shareable path for any Storefront route.
 * Every generated URL can be pasted anywhere and opens directly to that exact page or item.
 */
export function buildStorefrontPath(route: StorefrontRouteState): string {
  switch (route.view) {
    case 'home': {
      const q = route.searchQuery?.trim();
      if (q) {
        const params = new URLSearchParams();
        params.set('q', q);
        return `/search?${params.toString()}`;
      }
      return '/';
    }
    case 'product-detail':
      if (route.productSlug || route.productId) {
        return `/product/${encodeURIComponent(route.productSlug || route.productId || '')}`;
      }
      return '/';
    case 'brand-store':
      if (route.brand) {
        return `/brand/${encodeURIComponent(route.brand)}`;
      }
      return '/brands';
    case 'categories':
      if (route.category && route.category !== 'all') {
        const base = `/category/${encodeURIComponent(route.category)}`;
        if (route.subCategory && route.subCategory !== 'all') {
          return `${base}/${encodeURIComponent(route.subCategory)}`;
        }
        return base;
      }
      return '/categories';
    case 'orders':
      if (route.trackOrderId) {
        return `/orders/${encodeURIComponent(route.trackOrderId)}`;
      }
      return '/orders';
    case 'profile':
      if (route.profileTab && route.profileTab !== 'info') {
        return `/profile/${encodeURIComponent(route.profileTab)}`;
      }
      return '/profile';
    default:
      return `/${encodeURIComponent(route.view)}`;
  }
}

/**
 * Syncs the browser address bar with the current Storefront route without reloading.
 */
export function syncStorefrontHistory(
  route: StorefrontRouteState,
  mode: 'push' | 'replace' = 'push'
): void {
  if (typeof window === 'undefined') return;
  const target = buildStorefrontPath(route);
  const current = `${window.location.pathname}${window.location.search}`;
  if (target === current) return;
  if (mode === 'replace') {
    window.history.replaceState(route, '', target);
  } else {
    window.history.pushState(route, '', target);
  }
}

/**
 * Returns the full shareable URL for the current page or a specific Storefront route.
 */
export function getShareableStorefrontUrl(route?: StorefrontRouteState): string {
  if (typeof window === 'undefined') return '';
  if (route) {
    return `${window.location.origin}${buildStorefrontPath(route)}`;
  }
  return window.location.href;
}

// ======================================================
// ADMIN PORTAL URL ROUTING HELPERS
// ======================================================

export interface AdminRouteState {
  tab: string;
  orderId?: string | null;
  customerId?: string | null;
}

/**
 * Returns true when the Admin Portal is served from its dedicated private subdomain/domain
 * (e.g. https://hq.gladyns.store) rather than under /admin on the public storefront.
 */
export function isDedicatedAdminHost(hostnameOverride?: string): boolean {
  const host = (
    hostnameOverride !== undefined
      ? hostnameOverride
      : typeof window !== 'undefined'
        ? window.location.hostname
        : ''
  )
    .trim()
    .toLowerCase();
  if (!host || host === 'localhost' || host === '127.0.0.1') return false;
  return host === 'hq.gladyns.store' || /^(hq|admin|ops|portal|console)\./i.test(host);
}

/**
 * Returns the public storefront URL so "Visit Storefront" / "Back to Storefront" links
 * inside Admin always jump to https://gladyns.store/ when running on hq.gladyns.store.
 */
export function getStorefrontBaseUrl(): string {
  if (isDedicatedAdminHost()) {
    return 'https://gladyns.store/';
  }
  return '/';
}

export function parseAdminUrl(
  search: string,
  validTabs: ReadonlySet<string>,
  pathnameOverride?: string
): AdminRouteState {
  const pathname = (
    pathnameOverride !== undefined
      ? pathnameOverride
      : typeof window !== 'undefined'
        ? window.location.pathname
        : '/admin'
  ).replace(/\/+$/, '');

  const params = new URLSearchParams(search);
  let tab = params.get('tab')?.trim() || '';
  let orderId = params.get('order')?.trim() || null;
  let customerId = params.get('customer')?.trim() || null;

  // Support BOTH /admin/<tab>/<id> (shared domain) AND /<tab>/<id> (dedicated hq.gladyns.store domain)
  const segments = pathname.split('/').filter(Boolean).map(safeDecodeSegment);
  const startIdx = segments[0]?.toLowerCase() === 'admin' ? 1 : isDedicatedAdminHost() ? 0 : -1;
  if (startIdx >= 0 && segments[startIdx]) {
    const pathTab = segments[startIdx].toLowerCase();
    if (!tab && validTabs.has(pathTab)) {
      tab = pathTab;
    }
    const idSeg = segments[startIdx + 1];
    if (idSeg) {
      if ((tab === 'orders' || tab === 'receipts') && !orderId) {
        orderId = idSeg;
      } else if (tab === 'customers' && !customerId) {
        customerId = idSeg;
      }
    }
  }

  return {
    tab: tab && validTabs.has(tab) ? tab : 'overview',
    orderId,
    customerId,
  };
}

export function buildAdminPath(route: AdminRouteState): string {
  if (isDedicatedAdminHost()) {
    if (!route.tab || route.tab === 'overview') return '/overview';
    if ((route.tab === 'orders' || route.tab === 'receipts') && route.orderId) {
      return `/${encodeURIComponent(route.tab)}/${encodeURIComponent(route.orderId)}`;
    }
    if (route.tab === 'customers' && route.customerId) {
      return `/customers/${encodeURIComponent(route.customerId)}`;
    }
    return `/${encodeURIComponent(route.tab)}`;
  }

  const basePath =
    typeof window !== 'undefined' && window.location.pathname === '/admin.html'
      ? '/admin.html'
      : '/admin';

  if (basePath === '/admin') {
    if (!route.tab || route.tab === 'overview') return '/admin';
    if ((route.tab === 'orders' || route.tab === 'receipts') && route.orderId) {
      return `/admin/${encodeURIComponent(route.tab)}/${encodeURIComponent(route.orderId)}`;
    }
    if (route.tab === 'customers' && route.customerId) {
      return `/admin/customers/${encodeURIComponent(route.customerId)}`;
    }
    return `/admin/${encodeURIComponent(route.tab)}`;
  }

  const params = new URLSearchParams();
  if (route.tab && route.tab !== 'overview') {
    params.set('tab', route.tab);
  }
  if ((route.tab === 'orders' || route.tab === 'receipts') && route.orderId) {
    params.set('order', route.orderId);
  }
  if (route.tab === 'customers' && route.customerId) {
    params.set('customer', route.customerId);
  }
  const qs = params.toString();
  return qs ? `${basePath}?${qs}` : basePath;
}

export function syncAdminHistory(
  route: AdminRouteState,
  mode: 'push' | 'replace' = 'push'
): void {
  if (typeof window === 'undefined') return;
  const target = buildAdminPath(route);
  const current = `${window.location.pathname}${window.location.search}`;
  if (target === current) return;
  if (mode === 'replace') {
    window.history.replaceState(route, '', target);
  } else {
    window.history.pushState(route, '', target);
  }
}

/**
 * Copies text to clipboard safely, with an automatic fallback for sandboxed iframes.
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to legacy textarea copy fallback
    }
  }
  if (typeof document === 'undefined') return false;
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const copied = document.execCommand('copy');
    document.body.removeChild(textarea);
    return copied;
  } catch {
    return false;
  }
}
