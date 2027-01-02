/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useMemo, useRef, Suspense, lazy } from 'react';
import { CheckCircle2, ShoppingBag, X } from 'lucide-react';
import {
  CATEGORIES,
  INITIAL_ADDRESSES,
  PRODUCTS,
} from './data/marketplace';
import {
  AppView,
  BrandInfo,
  BrandName,
  CartItem,
  CategoryInfo,
  CategorySlug,
  CustomBrandSection,
  CustomerAccount,
  CustomerPreferences,
  HeroAdItem,
  ManagedReview,
  NotificationItem,
  OrderRecord,
  Product,
  ProfileTab,
  SavedAddress,
  SiteSettings,
  UserProfile,
} from './types/marketplace';
import { hashCustomerPassword, verifyCustomerPassword } from './utils/customerAuth';
import { MarketplaceHeader } from './components/MarketplaceHeader';
import { HomeView } from './components/HomeView';
import {
  BrandsDirectoryPage,
  BrandStorefrontPage,
  CategoryExplorerPage,
  HotDealsPage,
  NewArrivalsPage,
} from './components/CatalogPages';
import { ProductDetailPage } from './components/ProductDetailPage';
import { MarketplaceCartDrawer } from './components/MarketplaceCartDrawer';
import { QuickViewModal } from './components/QuickViewModal';
import { AiAssistantWidget } from './components/AiAssistantWidget';
import { OrderTrackerModal } from './components/OrderTrackerModal';
import { MarketplaceFooter } from './components/MarketplaceFooter';
import {
  initMarketingPixels,
  trackAddToCart,
  trackPageView,
  trackPurchase,
  trackViewProduct,
} from './utils/marketingPixels';

const ProfileHubPage = lazy(() =>
  import('./components/ProfileHubPage').then((m) => ({ default: m.ProfileHubPage }))
);
const OrdersPage = lazy(() =>
  import('./components/OrdersPage').then((m) => ({ default: m.OrdersPage }))
);
const ForYouPage = lazy(() =>
  import('./components/ForYouPage').then((m) => ({ default: m.ForYouPage }))
);
const CustomerAuthPages = lazy(() =>
  import('./components/CustomerAuthPages').then((m) => ({ default: m.CustomerAuthPages }))
);
const WishlistPage = lazy(() =>
  import('./components/WishlistPage').then((m) => ({ default: m.WishlistPage }))
);
const CheckoutPage = lazy(() =>
  import('./components/CheckoutPage').then((m) => ({ default: m.CheckoutPage }))
);
const AboutUsPage = lazy(() =>
  import('./components/AboutUsPage').then((m) => ({ default: m.AboutUsPage }))
);
const LocationPage = lazy(() =>
  import('./components/LocationPage').then((m) => ({ default: m.LocationPage }))
);
const TermsPage = lazy(() =>
  import('./components/TermsPage').then((m) => ({ default: m.TermsPage }))
);
const RefundPolicyPage = lazy(() =>
  import('./components/RefundPolicyPage').then((m) => ({ default: m.RefundPolicyPage }))
);
const UnavailablePage = lazy(() =>
  import('./components/UnavailablePage').then((m) => ({ default: m.UnavailablePage }))
);
import {
  CatalogGridSkeleton,
  HomePageSkeleton,
  ProductDetailSkeleton,
} from './components/StorefrontSkeletons';
import {
  SeasonalEffects,
  triggerSeasonalBurst,
} from './components/ChristmasEffects';
import { PushOptInPrompt } from './components/PushNotificationBanner';
import {
  getSeasonalBannerText,
  resolveActiveSeasonalEvent,
} from './utils/seasonalEvents';
import { syncSeasonalFavicon } from './components/SantaCap';
import {
  PRIMARY_CUSTOMER_ID,
  STORAGE_KEYS,
  formatFCFA,
  formatStepTimestamp,
  setActiveFcfaRate,
  loadBrandSections,
  loadCustomProducts,
  loadDeletedProductIds,
  loadHeroAds,
  loadManagedBrands,
  loadManagedCategories,
  loadManagedReviews,
  loadNormalizedCustomers,
  loadNormalizedNotifications,
  loadNormalizedOrders,
  loadProductOverrides,
  loadRestockAlertsByCustomer,
  loadSiteSettings,
  loadStockOverrides,
  loadStockQuantities,
  mergeCatalogProducts,
  readStorage,
  writeStorage,
} from './utils/marketplaceStorage';
import { initAccurateLocation, recordActivity } from './utils/activityTracker';
import {
  recordProductView,
  recordSearchAnalytic,
  recordSiteVisit,
} from './utils/storeAnalytics';
import { syncStorefrontSeo } from './utils/seoManager';
import {
  VIEW_PAGE_TITLES,
  parseStorefrontUrl,
  syncStorefrontHistory,
} from './utils/urlRouting';
import { buildProductSeoSlug } from './utils/productSlug';
import {
  CLOUD_SYNC_UPDATED_EVENT,
  ensureCloudWriteHook,
  hydrateStoreFromSupabase,
  pushKeyToSupabaseNow,
  startSupabaseRealtimeSync,
} from './utils/supabaseSync';
import {
  notifyAdminsOfNewOrder,
  registerNotificationServiceWorker,
  seedSeenNotificationTags,
  syncExistingPushSubscription,
  triggerServiceWorkerNotification,
} from './utils/pushNotifications';

const EMPTY_CART: CartItem[] = [];
const EMPTY_STRING_LIST: string[] = [];
const EMPTY_ADDRESSES: SavedAddress[] = [];
const EMPTY_ORDERS: OrderRecord[] = [];
const EMPTY_NOTIFICATIONS: NotificationItem[] = [];
const GUEST_BUCKET_ID = 'GUEST';

// Unique per-device Visitor ID (stored strictly in this browser, NEVER synced to Supabase)
// so every single visitor has their own unique ID, Recently Viewed, Wishlist, Cart & Searches.
const UNIQUE_VISITOR_ID_KEY = 'arcmarket_unique_visitor_id';

function getOrCreateUniqueVisitorId(): string {
  try {
    const existing = localStorage.getItem(UNIQUE_VISITOR_ID_KEY);
    if (existing && /^VIS-[A-Z0-9-]+$/i.test(existing.trim())) {
      return existing.trim();
    }
    let randHex = '';
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(6);
      crypto.getRandomValues(bytes);
      randHex = Array.from(bytes)
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();
    } else {
      randHex = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`.toUpperCase();
    }
    const generated = `VIS-${randHex.slice(0, 6)}-${randHex.slice(6, 12)}`;
    localStorage.setItem(UNIQUE_VISITOR_ID_KEY, generated);
    return generated;
  } catch {
    return `VIS-${Date.now().toString(36).toUpperCase()}`;
  }
}

function omitSharedGuestKey<T>(map: Record<string, T>): Record<string, T> {
  let dirty = false;
  for (const k of Object.keys(map)) {
    if (k === GUEST_BUCKET_ID || k.startsWith('VIS-')) {
      dirty = true;
      break;
    }
  }
  if (!dirty) return map;
  const next = { ...map };
  for (const k of Object.keys(next)) {
    if (k === GUEST_BUCKET_ID || k.startsWith('VIS-')) {
      delete next[k];
    }
  }
  return next;
}

function generateUniqueCustomerId(existing: CustomerAccount[]): string {
  const used = new Set(existing.map((c) => c.id));
  for (let i = 0; i < 40; i++) {
    const candidate = `CUS-${Math.floor(10000 + Math.random() * 89999)}`;
    if (!used.has(candidate)) return candidate;
  }
  return `CUS-${Date.now().toString().slice(-5)}`;
}

function readInitialAuthState(): boolean {
  try {
    const migrated = localStorage.getItem('arcmarket_guest_default_v1');
    if (!migrated) {
      localStorage.setItem('arcmarket_guest_default_v1', '1');
      localStorage.setItem(STORAGE_KEYS.isAuthenticated, 'false');
      return false;
    }
  } catch {
    return false;
  }
  return readStorage<boolean>(STORAGE_KEYS.isAuthenticated, false);
}

export default function App() {
  // Admin-Published Dynamic Products, Deleted IDs & Product Edits (Synced Live with Admin & Supabase)
  const [customProducts, setCustomProducts] = useState<Product[]>(() => loadCustomProducts());
  const [deletedProductIds, setDeletedProductIds] = useState<string[]>(() =>
    loadDeletedProductIds()
  );
  const [productOverrides, setProductOverrides] = useState<Record<string, Partial<Product>>>(() =>
    loadProductOverrides()
  );

  // Admin-Created Exclusive Brand Home Sections (Synced Live with /admin.html)
  const [brandSections, setBrandSections] = useState<CustomBrandSection[]>(() =>
    loadBrandSections()
  );

  // Admin-Managed Brands & Categories (Synced Live with Admin & Supabase Cloud)
  const [managedBrands, setManagedBrands] = useState<BrandInfo[]>(() => loadManagedBrands());
  const [managedCategories, setManagedCategories] = useState<CategoryInfo[]>(() =>
    loadManagedCategories()
  );

  // Admin Stock / Availability & Quantity Overrides (Synced Live with /admin.html)
  const [stockOverrides, setStockOverrides] = useState<Record<string, boolean>>(() =>
    loadStockOverrides()
  );

  // Storefront-wide Anti-Download Image Shield (blocks desktop drag-and-drop, right-click Save As, mobile long-press)
  useEffect(() => {
    document.body.classList.add('storefront-img-shield');
    const isProtectedTarget = (target: EventTarget | null): boolean => {
      if (!(target instanceof HTMLElement)) return false;
      return (
        target.tagName === 'IMG' ||
        target.dataset.protectedImage === 'true' ||
        Boolean(target.closest('[data-protected-image="true"]'))
      );
    };
    const handleContextMenu = (e: MouseEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
      }
    };
    const handleDragStart = (e: DragEvent) => {
      if (isProtectedTarget(e.target)) {
        e.preventDefault();
      }
    };
    document.addEventListener('contextmenu', handleContextMenu, true);
    document.addEventListener('dragstart', handleDragStart, true);
    return () => {
      document.body.classList.remove('storefront-img-shield');
      document.removeEventListener('contextmenu', handleContextMenu, true);
      document.removeEventListener('dragstart', handleDragStart, true);
    };
  }, []);
  const [stockQuantities, setStockQuantities] = useState<Record<string, number>>(() =>
    loadStockQuantities()
  );
  const [heroAds, setHeroAds] = useState<HeroAdItem[]>(() => loadHeroAds());
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => loadSiteSettings());
  const [managedReviews, setManagedReviews] = useState<ManagedReview[]>(() =>
    loadManagedReviews()
  );

  const allProducts = useMemo(
    () =>
      mergeCatalogProducts(
        customProducts,
        stockOverrides,
        productOverrides,
        stockQuantities,
        managedReviews,
        deletedProductIds
      ),
    [
      customProducts,
      stockOverrides,
      productOverrides,
      stockQuantities,
      managedReviews,
      deletedProductIds,
    ]
  );

  // Capture Google OAuth callback query params synchronously BEFORE syncStorefrontHistory strips them
  const initialGoogleParams = useMemo(() => {
    const params = new URLSearchParams(window.location.search);
    return {
      ticket: params.get('google_ticket')?.trim() || null,
      error: params.get('google_error')?.trim() || null,
    };
  }, []);
  const pendingGoogleTicketRef = useRef<string | null>(initialGoogleParams.ticket);
  const [googleAuthBusy, setGoogleAuthBusy] = useState<boolean>(Boolean(initialGoogleParams.ticket));
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(initialGoogleParams.error);

  // Track whether the customer is currently signed in (defaults to Guest — signed out until the customer signs in or creates an account)
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => readInitialAuthState());

  // Resolve initial deep link synchronously on first render so pasted URLs open with zero homepage flash
  const initialRoute = useMemo(
    () => parseStorefrontUrl(window.location.search, allProducts, window.location.pathname),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [hasHydratedCloudCatalog, setHasHydratedCloudCatalog] = useState<boolean>(false);
  const [pendingDeepLinkProductId, setPendingDeepLinkProductId] = useState<string | null>(() => {
    if (initialRoute.view !== 'product-detail' || !initialRoute.productId) return null;
    const exists = allProducts.some((p) => p.id === initialRoute.productId);
    return exists ? null : initialRoute.productId;
  });

  const [pendingCheckoutRedirect, setPendingCheckoutRedirect] = useState<boolean>(false);
  const [currentView, setCurrentView] = useState<AppView>(() =>
    initialRoute.view === 'profile' && !isAuthenticated
      ? 'login'
      : initialRoute.view
  );
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategorySlug>(
    initialRoute.category ?? 'all'
  );
  const [selectedSubCategory, setSelectedSubCategory] = useState<'all' | string>(
    initialRoute.subCategory ?? 'all'
  );
  const [selectedBrand, setSelectedBrand] = useState<BrandName>(initialRoute.brand ?? 'Apple');
  const [selectedProduct, setSelectedProduct] = useState<Product>(() => {
    if (initialRoute.productId) {
      return allProducts.find((p) => p.id === initialRoute.productId) || allProducts[0] || PRODUCTS[0];
    }
    return allProducts[0] || PRODUCTS[0];
  });
  const [profileTab, setProfileTab] = useState<ProfileTab>(initialRoute.profileTab ?? 'info');
  const [searchQuery, setSearchQuery] = useState(initialRoute.searchQuery ?? '');

  // If a pasted link points to a custom Supabase-synced product, lock onto it as soon as allProducts hydrates
  useEffect(() => {
    if (!pendingDeepLinkProductId) return;
    const lower = pendingDeepLinkProductId.toLowerCase();
    const match =
      allProducts.find((p) => p.id === pendingDeepLinkProductId) ||
      allProducts.find((p) => p.id.toLowerCase() === lower);
    if (match) {
      setSelectedProduct(match);
      setPendingDeepLinkProductId(null);
    }
  }, [allProducts, pendingDeepLinkProductId]);

  const availableProducts = useMemo(
    () => allProducts.filter((p) => p.inStock && p.stockCount > 0),
    [allProducts]
  );

  const resolvedSelectedProduct = useMemo(
    () => allProducts.find((p) => p.id === selectedProduct.id) || selectedProduct,
    [allProducts, selectedProduct]
  );

  const isProductSkeletonView = (view: AppView): boolean =>
    view === 'home' ||
    view === 'for-you' ||
    view === 'categories' ||
    view === 'brands' ||
    view === 'brand-store' ||
    view === 'hot-deals' ||
    view === 'new-arrivals' ||
    view === 'unavailable' ||
    view === 'product-detail' ||
    view === 'wishlist';

  const [isCatalogLoading, setIsCatalogLoading] = useState<boolean>(() =>
    isProductSkeletonView(initialRoute.view)
  );

  const activeSkeletonKey =
    currentView === 'product-detail'
      ? `product-detail:${resolvedSelectedProduct.id}`
      : currentView === 'brand-store'
        ? `brand-store:${selectedBrand}`
        : currentView;

  useEffect(() => {
    if (!isProductSkeletonView(currentView)) {
      setIsCatalogLoading(false);
      return;
    }
    setIsCatalogLoading(true);
    const durationMs = currentView === 'home' ? 680 : 560;
    const timer = window.setTimeout(() => {
      setIsCatalogLoading(false);
    }, durationMs);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeSkeletonKey]);

  // Multi-Customer Accounts with Unique Immutable IDs
  const [customers, setCustomers] = useState<CustomerAccount[]>(() => loadNormalizedCustomers());

  const [activeCustomerId, setActiveCustomerId] = useState<string>(() => {
    const savedId = readStorage<string>(STORAGE_KEYS.activeCustomerId, PRIMARY_CUSTOMER_ID);
    return savedId || PRIMARY_CUSTOMER_ID;
  });

  // Unique immutable ID for this specific browser/visitor (different for every person)
  const [deviceVisitorId] = useState<string>(() => getOrCreateUniqueVisitorId());
  const localCartKey = `arcmarket_visitor_cart_${deviceVisitorId}`;
  const localWishlistKey = `arcmarket_visitor_wishlist_${deviceVisitorId}`;
  const localPromoKey = `arcmarket_visitor_promo_${deviceVisitorId}`;
  const localRecentKey = `arcmarket_visitor_recent_${deviceVisitorId}`;

  const activeCustomer =
    customers.find((c) => c.id === activeCustomerId) || customers[0];
  const resolvedCustomerId = activeCustomer.id;
  const displayCustomerId = isAuthenticated ? resolvedCustomerId : deviceVisitorId;

  const userProfile = useMemo<UserProfile>(
    () =>
      isAuthenticated
        ? {
            fullName: activeCustomer.fullName,
            email: activeCustomer.email,
            phone: activeCustomer.phone,
            avatar: activeCustomer.avatar,
          }
        : {
            fullName: '',
            email: '',
            phone: '',
            avatar: undefined,
          },
    [
      isAuthenticated,
      activeCustomer.fullName,
      activeCustomer.email,
      activeCustomer.phone,
      activeCustomer.avatar,
    ]
  );

  // Strictly Signed-In Customer-Isolated Cloud Buckets (legacy shared 'GUEST' bucket stripped)
  const [cartByCustomer, setCartByCustomer] = useState<Record<string, CartItem[]>>(() => {
    const stored = readStorage<Record<string, CartItem[]> | null>('arcmarket_carts_by_customer', null);
    if (stored && typeof stored === 'object') return omitSharedGuestKey(stored);
    return { [PRIMARY_CUSTOMER_ID]: readStorage<CartItem[]>('arcmarket_cart', []) };
  });

  const [promoByCustomer, setPromoByCustomer] = useState<Record<string, string>>(() => {
    const stored = readStorage<Record<string, string> | null>('arcmarket_promos_by_customer', null);
    if (stored && typeof stored === 'object') return omitSharedGuestKey(stored);
    return { [PRIMARY_CUSTOMER_ID]: readStorage<string>('arcmarket_promo', '') };
  });

  const [wishlistByCustomer, setWishlistByCustomer] = useState<Record<string, string[]>>(() => {
    const stored = readStorage<Record<string, string[]> | null>('arcmarket_wishlists_by_customer', null);
    if (stored && typeof stored === 'object') return omitSharedGuestKey(stored);
    return {
      [PRIMARY_CUSTOMER_ID]: readStorage<string[]>('arcmarket_wishlist', []),
    };
  });

  const [addressesByCustomer, setAddressesByCustomer] = useState<Record<string, SavedAddress[]>>(() => {
    const stored = readStorage<Record<string, SavedAddress[]> | null>('arcmarket_addresses_by_customer', null);
    if (stored && typeof stored === 'object') return omitSharedGuestKey(stored);
    return {
      [PRIMARY_CUSTOMER_ID]: readStorage<SavedAddress[]>('arcmarket_addresses', INITIAL_ADDRESSES),
    };
  });

  const [recentByCustomer, setRecentByCustomer] = useState<Record<string, string[]>>(() => {
    const stored = readStorage<Record<string, string[]> | null>('arcmarket_recent_by_customer', null);
    if (stored && typeof stored === 'object') return omitSharedGuestKey(stored);
    return {
      [PRIMARY_CUSTOMER_ID]: readStorage<string[]>('arcmarket_recent_products', []),
    };
  });

  // Strictly Browser-Local Per-Visitor State (keyed to this person's unique VIS-* ID, NEVER synced to Supabase)
  const [guestCart, setGuestCart] = useState<CartItem[]>(() =>
    readStorage<CartItem[]>(localCartKey, [])
  );
  const [guestPromo, setGuestPromo] = useState<string>(() =>
    readStorage<string>(localPromoKey, '')
  );
  const [guestWishlist, setGuestWishlist] = useState<string[]>(() =>
    readStorage<string[]>(localWishlistKey, [])
  );
  const [guestRecent, setGuestRecent] = useState<string[]>(() =>
    readStorage<string[]>(localRecentKey, [])
  );

  const [restockAlertsByCustomer, setRestockAlertsByCustomer] = useState<Record<string, string[]>>(
    () => loadRestockAlertsByCustomer()
  );

  const [preferencesByCustomer, setPreferencesByCustomer] = useState<
    Record<string, CustomerPreferences>
  >(() =>
    readStorage<Record<string, CustomerPreferences>>('arcmarket_customer_preferences', {})
  );

  const customerPreferences: CustomerPreferences = preferencesByCustomer[resolvedCustomerId] ?? {
    orderUpdates: true,
    restockAlerts: true,
    dealOffers: true,
    defaultPaymentMethod: 'Payment on Delivery (Cash)',
  };

  useEffect(() => {
    writeStorage('arcmarket_customer_preferences', preferencesByCustomer);
  }, [preferencesByCustomer]);

  // Global Orders & Notifications Store (Strictly Tagged & Filtered by customerId)
  const [orders, setOrders] = useState<OrderRecord[]>(() => loadNormalizedOrders());
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadNormalizedNotifications()
  );

  // Derived Customer-Scoped State (Signed-out guests use strictly browser-local private state)
  const cart = isAuthenticated ? (cartByCustomer[resolvedCustomerId] ?? EMPTY_CART) : guestCart;
  const promoCode = isAuthenticated ? (promoByCustomer[resolvedCustomerId] ?? '') : guestPromo;
  const wishlistIds = isAuthenticated
    ? (wishlistByCustomer[resolvedCustomerId] ?? EMPTY_STRING_LIST)
    : guestWishlist;
  const addresses = isAuthenticated
    ? (addressesByCustomer[resolvedCustomerId] ?? EMPTY_ADDRESSES)
    : EMPTY_ADDRESSES;
  const recentProductIds = isAuthenticated
    ? (recentByCustomer[resolvedCustomerId] ?? EMPTY_STRING_LIST)
    : guestRecent;
  const restockAlertIds = isAuthenticated
    ? (restockAlertsByCustomer[resolvedCustomerId] ?? EMPTY_STRING_LIST)
    : EMPTY_STRING_LIST;
  const customerOrders = useMemo(
    () => orders.filter((o) => o.customerId === displayCustomerId),
    [orders, displayCustomerId]
  );
  const customerNotifications = useMemo(
    () => notifications.filter((n) => n.customerId === displayCustomerId),
    [notifications, displayCustomerId]
  );

  const setCart = useCallback(
    (updater: CartItem[] | ((prev: CartItem[]) => CartItem[])) => {
      if (!isAuthenticated) {
        setGuestCart((prev) => (typeof updater === 'function' ? updater(prev) : updater));
        return;
      }
      setCartByCustomer((prev) => {
        const current = prev[resolvedCustomerId] ?? [];
        const next = typeof updater === 'function' ? updater(current) : updater;
        return { ...omitSharedGuestKey(prev), [resolvedCustomerId]: next };
      });
    },
    [isAuthenticated, resolvedCustomerId]
  );

  const setPromoCode = useCallback(
    (code: string) => {
      if (!isAuthenticated) {
        setGuestPromo(code);
        return;
      }
      setPromoByCustomer((prev) => ({
        ...omitSharedGuestKey(prev),
        [resolvedCustomerId]: code,
      }));
    },
    [isAuthenticated, resolvedCustomerId]
  );

  const setWishlistIds = useCallback(
    (updater: string[] | ((prev: string[]) => string[])) => {
      if (!isAuthenticated) {
        setGuestWishlist((prev) => (typeof updater === 'function' ? updater(prev) : updater));
        return;
      }
      setWishlistByCustomer((prev) => {
        const current = prev[resolvedCustomerId] ?? [];
        const next = typeof updater === 'function' ? updater(current) : updater;
        return { ...omitSharedGuestKey(prev), [resolvedCustomerId]: next };
      });
    },
    [isAuthenticated, resolvedCustomerId]
  );

  const setAddresses = useCallback(
    (updater: SavedAddress[] | ((prev: SavedAddress[]) => SavedAddress[])) => {
      setAddressesByCustomer((prev) => {
        const current = prev[resolvedCustomerId] ?? [];
        const next = typeof updater === 'function' ? updater(current) : updater;
        return { ...omitSharedGuestKey(prev), [resolvedCustomerId]: next };
      });
    },
    [resolvedCustomerId]
  );

  const setRecentProductIds = useCallback(
    (updater: string[] | ((prev: string[]) => string[])) => {
      if (!isAuthenticated) {
        setGuestRecent((prev) => (typeof updater === 'function' ? updater(prev) : updater));
        return;
      }
      setRecentByCustomer((prev) => {
        const current = prev[resolvedCustomerId] ?? [];
        const next = typeof updater === 'function' ? updater(current) : updater;
        return { ...omitSharedGuestKey(prev), [resolvedCustomerId]: next };
      });
    },
    [isAuthenticated, resolvedCustomerId]
  );

  const [cartDrawerOpen, setCartDrawerOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [trackedOrderId, setTrackedOrderId] = useState<string | undefined>(initialRoute.trackOrderId);
  const [trackOrderOpen, setTrackOrderOpen] = useState<boolean>(Boolean(initialRoute.trackOrderId));
  const [justAddedId, setJustAddedId] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastAction, setToastAction] = useState<{ label: string; onClick: () => void } | null>(null);
  const [cartReminderDismissed, setCartReminderDismissed] = useState<boolean>(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);
  const [calendarNow, setCalendarNow] = useState<Date>(() => new Date());

  // Re-check calendar date every minute so seasonal events activate and expire automatically by month
  useEffect(() => {
    const timer = window.setInterval(() => {
      setCalendarNow(new Date());
    }, 60_000);
    return () => window.clearInterval(timer);
  }, []);

  const activeSeasonalEvent = useMemo(
    () => resolveActiveSeasonalEvent(siteSettings, calendarNow),
    [siteSettings, calendarNow]
  );
  const activeSeasonalEventId = activeSeasonalEvent?.id ?? null;
  const showSantaCap =
    activeSeasonalEventId === 'christmas' && siteSettings.seasonalShowSantaCap !== false;
  const activeSeasonalBannerText = activeSeasonalEvent
    ? getSeasonalBannerText(activeSeasonalEvent, siteSettings)
    : undefined;

  // Sync full-web seasonal dataset (used by Black Friday CSS takeover) & dynamic browser tab icon (with December Santa Cap)
  useEffect(() => {
    if (activeSeasonalEventId) {
      document.documentElement.dataset.seasonalEvent = activeSeasonalEventId;
    } else {
      delete document.documentElement.dataset.seasonalEvent;
    }
    const brandInitial = (siteSettings.storeName || 'G').trim().charAt(0).toUpperCase() || 'G';
    syncSeasonalFavicon({
      brandInitial,
      showSantaCap,
      isBlackFriday: activeSeasonalEventId === 'black_friday',
    });
  }, [activeSeasonalEventId, showSantaCap, siteSettings.storeName]);

  useEffect(() => {
    void initAccurateLocation();
    initMarketingPixels();
  }, []);

  useEffect(() => {
    const handleQuotaExceeded = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
  }, []);

  // Live Cross-File Sync: Refresh Storefront state when Admin (/admin.html) updates shared localStorage
  useEffect(() => {
    const handleStorageSync = (e: StorageEvent) => {
      if (!e.key) return;
      if (e.key === STORAGE_KEYS.orders) setOrders(loadNormalizedOrders());
      if (e.key === STORAGE_KEYS.notifications) setNotifications(loadNormalizedNotifications());
      if (e.key === STORAGE_KEYS.customProducts) setCustomProducts(loadCustomProducts());
      if (e.key === STORAGE_KEYS.deletedProductIds) setDeletedProductIds(loadDeletedProductIds());
      if (e.key === STORAGE_KEYS.productOverrides) setProductOverrides(loadProductOverrides());
      if (e.key === STORAGE_KEYS.brandSections) setBrandSections(loadBrandSections());
      if (e.key === STORAGE_KEYS.brands) setManagedBrands(loadManagedBrands());
      if (e.key === STORAGE_KEYS.categories) setManagedCategories(loadManagedCategories());
      if (e.key === STORAGE_KEYS.stockOverrides) setStockOverrides(loadStockOverrides());
      if (e.key === STORAGE_KEYS.stockQuantities) setStockQuantities(loadStockQuantities());
      if (e.key === STORAGE_KEYS.heroAds) setHeroAds(loadHeroAds());
      if (e.key === STORAGE_KEYS.siteSettings) setSiteSettings(loadSiteSettings());
      if (e.key === STORAGE_KEYS.reviews) setManagedReviews(loadManagedReviews());
      if (e.key === STORAGE_KEYS.customers) setCustomers(loadNormalizedCustomers());
      if (e.key === STORAGE_KEYS.isAuthenticated) {
        setIsAuthenticated(readStorage<boolean>(STORAGE_KEYS.isAuthenticated, false));
      }
      if (e.key === STORAGE_KEYS.restockAlertsByCustomer) {
        setRestockAlertsByCustomer(loadRestockAlertsByCustomer());
      }
    };
    const handleWindowFocus = () => {
      setSiteSettings(loadSiteSettings());
      setHeroAds(loadHeroAds());
      setBrandSections(loadBrandSections());
      setManagedBrands(loadManagedBrands());
      setManagedCategories(loadManagedCategories());
      setManagedReviews(loadManagedReviews());
      setIsAuthenticated(readStorage<boolean>(STORAGE_KEYS.isAuthenticated, false));
    };
    window.addEventListener('storage', handleStorageSync);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      window.removeEventListener('storage', handleStorageSync);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  // Keep global FCFA formatter synced with live site settings
  useEffect(() => {
    setActiveFcfaRate(siteSettings.fcfaRate);
  }, [siteSettings.fcfaRate]);

  // Keep document title, SEO meta tags, Open Graph, Twitter Cards, canonical URL & JSON-LD synced live
  useEffect(() => {
    // CRITICAL SEO GUARD: Never emit fallback demo product (PRODUCTS[0]) metadata while a
    // deep-linked custom product is still hydrating from Supabase, or if it was deleted!
    if (currentView === 'product-detail' && pendingDeepLinkProductId) {
      if (hasHydratedCloudCatalog) {
        document.title = `Product Not Found — ${siteSettings.storeName || 'Gladyns Marketplace'}`;
        let robotsMeta = document.querySelector<HTMLMetaElement>('meta[name="robots"]');
        if (!robotsMeta) {
          robotsMeta = document.createElement('meta');
          robotsMeta.name = 'robots';
          document.head.appendChild(robotsMeta);
        }
        robotsMeta.content = 'noindex, follow';
      }
      return;
    }

    syncStorefrontSeo({
      view: currentView,
      siteSettings,
      categories: managedCategories,
      selectedProduct: resolvedSelectedProduct,
      selectedBrand,
      selectedCategory,
      selectedSubCategory,
    });
  }, [
    siteSettings,
    managedCategories,
    currentView,
    resolvedSelectedProduct,
    pendingDeepLinkProductId,
    hasHydratedCloudCatalog,
    selectedBrand,
    selectedCategory,
    selectedSubCategory,
  ]);

  // Record live website page views + visitor traffic source & location for Admin Insights
  useEffect(() => {
    const path =
      currentView === 'product-detail' && resolvedSelectedProduct
        ? `/product/${resolvedSelectedProduct.id}`
        : currentView === 'categories'
          ? selectedCategory && selectedCategory !== 'all'
            ? selectedSubCategory && selectedSubCategory !== 'all'
              ? `/category/${selectedCategory}/${selectedSubCategory}`
              : `/category/${selectedCategory}`
            : '/categories'
          : currentView === 'brand-store'
            ? `/brand/${selectedBrand}`
            : currentView === 'home'
              ? '/'
              : `/${currentView}`;
    recordSiteVisit(path);
  }, [currentView, resolvedSelectedProduct?.id, selectedBrand, selectedCategory, selectedSubCategory]);

  // Hydrate shared catalog/settings/orders from Supabase and subscribe to live realtime updates
  useEffect(() => {
    ensureCloudWriteHook();
    void hydrateStoreFromSupabase().finally(() => {
      setHasHydratedCloudCatalog(true);
    });
    const stopRealtime = startSupabaseRealtimeSync();

    const handleCloudSync = (event: Event) => {
      const detail = (event as CustomEvent<{ keys?: string[] }>).detail;
      const keys = new Set(detail?.keys ?? []);
      if (keys.has(STORAGE_KEYS.orders)) setOrders(loadNormalizedOrders());
      if (keys.has(STORAGE_KEYS.notifications)) setNotifications(loadNormalizedNotifications());
      if (keys.has(STORAGE_KEYS.customProducts)) setCustomProducts(loadCustomProducts());
      if (keys.has(STORAGE_KEYS.deletedProductIds)) setDeletedProductIds(loadDeletedProductIds());
      if (keys.has(STORAGE_KEYS.productOverrides)) setProductOverrides(loadProductOverrides());
      if (keys.has(STORAGE_KEYS.brandSections)) setBrandSections(loadBrandSections());
      if (keys.has(STORAGE_KEYS.brands)) setManagedBrands(loadManagedBrands());
      if (keys.has(STORAGE_KEYS.categories)) setManagedCategories(loadManagedCategories());
      if (keys.has(STORAGE_KEYS.stockOverrides)) setStockOverrides(loadStockOverrides());
      if (keys.has(STORAGE_KEYS.stockQuantities)) setStockQuantities(loadStockQuantities());
      if (keys.has(STORAGE_KEYS.heroAds)) setHeroAds(loadHeroAds());
      if (keys.has(STORAGE_KEYS.siteSettings)) setSiteSettings(loadSiteSettings());
      if (keys.has(STORAGE_KEYS.reviews)) setManagedReviews(loadManagedReviews());
      if (keys.has(STORAGE_KEYS.customers)) setCustomers(loadNormalizedCustomers());
      if (keys.has(STORAGE_KEYS.restockAlertsByCustomer)) {
        setRestockAlertsByCustomer(loadRestockAlertsByCustomer());
      }
      if (keys.has(STORAGE_KEYS.cartsByCustomer)) {
        const nextCarts = readStorage<Record<string, CartItem[]> | null>(STORAGE_KEYS.cartsByCustomer, null);
        if (nextCarts && typeof nextCarts === 'object') setCartByCustomer(omitSharedGuestKey(nextCarts));
      }
      if (keys.has(STORAGE_KEYS.wishlistsByCustomer)) {
        const nextWish = readStorage<Record<string, string[]> | null>(STORAGE_KEYS.wishlistsByCustomer, null);
        if (nextWish && typeof nextWish === 'object') setWishlistByCustomer(omitSharedGuestKey(nextWish));
      }
      if (keys.has(STORAGE_KEYS.addressesByCustomer)) {
        const nextAddr = readStorage<Record<string, SavedAddress[]> | null>(STORAGE_KEYS.addressesByCustomer, null);
        if (nextAddr && typeof nextAddr === 'object') setAddressesByCustomer(omitSharedGuestKey(nextAddr));
      }
      if (keys.has(STORAGE_KEYS.recentByCustomer)) {
        const nextRecent = readStorage<Record<string, string[]> | null>(STORAGE_KEYS.recentByCustomer, null);
        if (nextRecent && typeof nextRecent === 'object') setRecentByCustomer(omitSharedGuestKey(nextRecent));
      }
      if (keys.has('arcmarket_customer_preferences')) {
        setPreferencesByCustomer(readStorage<Record<string, CustomerPreferences>>('arcmarket_customer_preferences', {}));
      }
      if (keys.has('arcmarket_promos_by_customer')) {
        const nextPromos = readStorage<Record<string, string> | null>('arcmarket_promos_by_customer', null);
        if (nextPromos && typeof nextPromos === 'object') setPromoByCustomer(omitSharedGuestKey(nextPromos));
      }
    };

    window.addEventListener(CLOUD_SYNC_UPDATED_EVENT, handleCloudSync);
    return () => {
      stopRealtime();
      window.removeEventListener(CLOUD_SYNC_UPDATED_EVENT, handleCloudSync);
    };
  }, []);

  // Register Notification Service Worker (/sw.js) & keep browser PushSubscription linked to active customer
  const swSeededNotifRef = useRef(false);
  useEffect(() => {
    void registerNotificationServiceWorker();
  }, []);

  useEffect(() => {
    void syncExistingPushSubscription({
      role: 'customer',
      customerId: isAuthenticated ? resolvedCustomerId : undefined,
    });
  }, [isAuthenticated, resolvedCustomerId]);

  useEffect(() => {
    const relevant = isAuthenticated
      ? notifications.filter((n) => n.customerId === resolvedCustomerId)
      : notifications.filter((n) => n.type === 'product' || n.type === 'promo');

    if (!swSeededNotifRef.current) {
      swSeededNotifRef.current = true;
      seedSeenNotificationTags(relevant.map((n) => `notif-${n.id}`));
      return;
    }

    const latestUnread = relevant.find((n) => !n.read);
    if (!latestUnread) return;
    const url = latestUnread.productId
      ? `/product/${encodeURIComponent(latestUnread.productId)}`
      : latestUnread.orderId
        ? `/orders/${encodeURIComponent(latestUnread.orderId)}`
        : latestUnread.type === 'promo'
          ? '/hot-deals'
          : '/';
    void triggerServiceWorkerNotification({
      title: latestUnread.title,
      body: latestUnread.message,
      image: latestUnread.productImage,
      url,
      tag: `notif-${latestUnread.id}`,
      role: 'customer',
    });
  }, [notifications, isAuthenticated, resolvedCustomerId]);

  // Normalize canonical URL on initial load without wiping deep-link paths or query params
  useEffect(() => {
    syncStorefrontHistory(
      {
        view: currentView,
        category: selectedCategory,
        subCategory:
          currentView === 'categories' &&
          selectedCategory !== 'all' &&
          selectedSubCategory !== 'all'
            ? selectedSubCategory
            : undefined,
        brand: selectedBrand,
        productId: pendingDeepLinkProductId || resolvedSelectedProduct.id,
        productSlug:
          !pendingDeepLinkProductId && resolvedSelectedProduct
            ? buildProductSeoSlug(resolvedSelectedProduct)
            : undefined,
        profileTab,
        trackOrderId: currentView === 'orders' && trackOrderOpen ? trackedOrderId : undefined,
        searchQuery: currentView === 'home' ? searchQuery : undefined,
      },
      'replace'
    );
    // Run once on initial mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Support Browser Back / Forward navigation across every Storefront page, category, brand, order & product
  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseStorefrontUrl(window.location.search, allProducts, window.location.pathname);
      const authed = readStorage<boolean>(STORAGE_KEYS.isAuthenticated, false);
      setCurrentView(parsed.view === 'profile' && !authed ? 'login' : parsed.view);
      if (parsed.category) setSelectedCategory(parsed.category);
      else if (parsed.view === 'categories') setSelectedCategory('all');
      setSelectedSubCategory(parsed.subCategory ?? 'all');
      if (parsed.brand) setSelectedBrand(parsed.brand);
      if (parsed.productId) {
        const found = allProducts.find((p) => p.id === parsed.productId);
        if (found) {
          setSelectedProduct(found);
          setPendingDeepLinkProductId(null);
        } else {
          setPendingDeepLinkProductId(parsed.productId);
        }
      } else {
        setPendingDeepLinkProductId(null);
      }
      if (parsed.profileTab) setProfileTab(parsed.profileTab);
      else if (parsed.view === 'profile') setProfileTab('info');
      if (parsed.trackOrderId) {
        setTrackedOrderId(parsed.trackOrderId);
        setTrackOrderOpen(true);
      } else {
        setTrackOrderOpen(false);
        setTrackedOrderId(undefined);
      }
      if (parsed.searchQuery !== undefined) {
        setSearchQuery(parsed.searchQuery);
      } else if (parsed.view !== 'home') {
        setSearchQuery('');
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [allProducts]);

  const showToast = useCallback(
    (message: string, action?: { label: string; onClick: () => void }) => {
      setToastMsg(message);
      setToastAction(action ?? null);
    },
    []
  );

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => {
      setToastMsg(null);
      setToastAction(null);
    }, toastAction ? 5200 : 2800);
    return () => clearTimeout(t);
  }, [toastMsg, toastAction]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.customProducts, customProducts);
  }, [customProducts]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.brandSections, brandSections);
  }, [brandSections]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.stockOverrides, stockOverrides);
  }, [stockOverrides]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.restockAlertsByCustomer, restockAlertsByCustomer);
  }, [restockAlertsByCustomer]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.customers, customers);
  }, [customers]);

  useEffect(() => {
    if (isAuthenticated) {
      writeStorage(STORAGE_KEYS.activeCustomerId, resolvedCustomerId);
    }
  }, [isAuthenticated, resolvedCustomerId]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.isAuthenticated, isAuthenticated);
  }, [isAuthenticated]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.cartsByCustomer, omitSharedGuestKey(cartByCustomer));
  }, [cartByCustomer]);

  useEffect(() => {
    writeStorage('arcmarket_promos_by_customer', omitSharedGuestKey(promoByCustomer));
  }, [promoByCustomer]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.wishlistsByCustomer, omitSharedGuestKey(wishlistByCustomer));
  }, [wishlistByCustomer]);

  // Persist browser-local per-visitor buckets (keyed to unique VIS-* ID, never synced to Supabase)
  useEffect(() => {
    writeStorage(localCartKey, guestCart);
  }, [localCartKey, guestCart]);

  useEffect(() => {
    writeStorage(localPromoKey, guestPromo);
  }, [localPromoKey, guestPromo]);

  useEffect(() => {
    writeStorage(localWishlistKey, guestWishlist);
  }, [localWishlistKey, guestWishlist]);

  useEffect(() => {
    writeStorage(localRecentKey, guestRecent);
  }, [localRecentKey, guestRecent]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.orders, orders);
  }, [orders]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.reviews, managedReviews);
  }, [managedReviews]);

  const logStorefrontEvent = useCallback(
    (
      category: 'auth' | 'navigation' | 'product' | 'cart' | 'order' | 'review' | 'search',
      action: string,
      details: string,
      overrideActor?: { name: string; id?: string }
    ) => {
      recordActivity({
        source: 'storefront',
        category,
        action,
        details,
        actorName: overrideActor?.name ?? (isAuthenticated ? activeCustomer.fullName : 'Guest Shopper'),
        actorId: overrideActor?.id ?? (isAuthenticated ? resolvedCustomerId : undefined),
      });
    },
    [isAuthenticated, activeCustomer.fullName, resolvedCustomerId]
  );

  const lastTrackedPageRef = useRef<string>('');
  useEffect(() => {
    const viewKey = `${currentView}|${selectedCategory}|${selectedBrand}|${
      currentView === 'product-detail' ? resolvedSelectedProduct.id : ''
    }|${currentView === 'profile' ? profileTab : ''}`;
    if (lastTrackedPageRef.current === viewKey) return;
    lastTrackedPageRef.current = viewKey;

    if (currentView === 'product-detail') {
      recordProductView(resolvedSelectedProduct.id);
      trackViewProduct({
        id: resolvedSelectedProduct.id,
        name: resolvedSelectedProduct.name,
        price: resolvedSelectedProduct.price,
        category: resolvedSelectedProduct.categoryName,
      });
      logStorefrontEvent(
        'product',
        'Viewed Product',
        `${resolvedSelectedProduct.brand} ${resolvedSelectedProduct.name} (${formatFCFA(resolvedSelectedProduct.price, siteSettings.fcfaRate)})`
      );
    } else if (currentView === 'categories') {
      trackPageView(window.location.pathname + window.location.search);
      const cat =
        managedCategories.find((c) => c.slug === selectedCategory) ||
        CATEGORIES.find((c) => c.slug === selectedCategory);
      logStorefrontEvent(
        'navigation',
        'Browsed Category',
        selectedCategory === 'all'
          ? 'All Marketplace Categories'
          : `${cat?.name || selectedCategory} category`
      );
    } else if (currentView === 'brand-store') {
      trackPageView(window.location.pathname + window.location.search);
      logStorefrontEvent('navigation', 'Visited Brand Store', `${selectedBrand} Official Store`);
    } else if (currentView === 'profile') {
      trackPageView(window.location.pathname + window.location.search);
      logStorefrontEvent('navigation', 'Opened Customer Hub', `Profile tab: ${profileTab}`);
    } else {
      trackPageView(window.location.pathname + window.location.search);
      const label = VIEW_PAGE_TITLES[currentView] || 'Home Storefront';
      logStorefrontEvent('navigation', 'Visited Page', label);
    }
  }, [
    currentView,
    selectedCategory,
    selectedBrand,
    resolvedSelectedProduct.id,
    resolvedSelectedProduct.brand,
    resolvedSelectedProduct.name,
    resolvedSelectedProduct.price,
    profileTab,
    logStorefrontEvent,
  ]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.notifications, notifications);
  }, [notifications]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.addressesByCustomer, addressesByCustomer);
  }, [addressesByCustomer]);

  useEffect(() => {
    writeStorage(STORAGE_KEYS.recentByCustomer, omitSharedGuestKey(recentByCustomer));
  }, [recentByCustomer]);

  const recordProductActivity = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      setRecentProductIds((prev) => {
        const merged: string[] = [];
        const seen = new Set<string>();
        for (const id of [...ids, ...prev]) {
          if (!seen.has(id)) {
            seen.add(id);
            merged.push(id);
          }
          if (merged.length >= 12) break;
        }
        return merged;
      });
    },
    [setRecentProductIds]
  );

  const recordSearchMatches = useCallback(
    (rawQuery: string) => {
      const q = rawQuery.trim().toLowerCase();
      if (q.length < 2) return;
      const tokens = q.split(/\s+/).filter((t) => t.length >= 2);
      const allMatches = allProducts.filter((p) => {
        const haystack = [
          p.name,
          p.brand,
          p.categoryName,
          p.category,
          p.subCategoryName || '',
          p.subCategory || '',
          p.keySpec,
          p.shortDesc,
          ...p.specs.map((s) => `${s.label} ${s.value}`),
        ]
          .join(' ')
          .toLowerCase();
        if (haystack.includes(q)) return true;
        return tokens.length > 0 && tokens.every((tok) => haystack.includes(tok));
      });
      const topMatches = allMatches.slice(0, 4);
      if (topMatches.length > 0) {
        recordProductActivity(topMatches.map((m) => m.id));
      }
      recordSearchAnalytic(rawQuery, allMatches.length);
      logStorefrontEvent(
        'search',
        allMatches.length > 0 ? 'Searched Catalog' : 'Search Not Found',
        `Query "${rawQuery.trim()}" · ${allMatches.length} ${allMatches.length === 1 ? 'match' : 'matches'}`
      );
    },
    [allProducts, recordProductActivity, logStorefrontEvent]
  );

  useEffect(() => {
    const q = searchQuery.trim();
    if (currentView === 'home') {
      syncStorefrontHistory({ view: 'home', searchQuery: q || undefined }, 'replace');
    }
    if (q.length < 2) return;
    const timer = setTimeout(() => {
      recordSearchMatches(q);
    }, 650);
    return () => clearTimeout(timer);
  }, [searchQuery, currentView, recordSearchMatches]);

  const navigateTo = (view: AppView, forceAllow = false) => {
    if (view === 'admin') {
      window.location.assign('/admin.html');
      return;
    }
    if ((view === 'login' || view === 'register') && isAuthenticated && !forceAllow) {
      setCurrentView('profile');
      syncStorefrontHistory({ view: 'profile', profileTab }, 'push');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (view === 'checkout') {
      setCartDrawerOpen(false);
    }
    if (view !== 'login' && view !== 'register' && view !== 'checkout') {
      setPendingCheckoutRedirect(false);
    }
    setCurrentView(view);
    syncStorefrontHistory(
      {
        view,
        category: view === 'categories' ? 'all' : selectedCategory,
        brand: selectedBrand,
        productId: resolvedSelectedProduct.id,
        profileTab: view === 'profile' ? profileTab : undefined,
      },
      'push'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToCategory = (slug: 'all' | CategorySlug, subSlug?: string) => {
    const cleanSub = slug === 'all' ? 'all' : subSlug || 'all';
    setSelectedCategory(slug);
    setSelectedSubCategory(cleanSub);
    setCurrentView('categories');
    syncStorefrontHistory(
      {
        view: 'categories',
        category: slug,
        subCategory: cleanSub !== 'all' ? cleanSub : undefined,
      },
      'push'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCategoryExplorerChange = (
    slug: 'all' | CategorySlug,
    subSlug: 'all' | string = 'all'
  ) => {
    const cleanSub = slug === 'all' ? 'all' : subSlug || 'all';
    setSelectedCategory(slug);
    setSelectedSubCategory(cleanSub);
    syncStorefrontHistory(
      {
        view: 'categories',
        category: slug,
        subCategory: cleanSub !== 'all' ? cleanSub : undefined,
      },
      'push'
    );
  };

  const navigateToBrand = (brand: BrandName) => {
    setSelectedBrand(brand);
    setCurrentView('brand-store');
    syncStorefrontHistory({ view: 'brand-store', brand }, 'push');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateToProduct = (product: Product) => {
    recordProductActivity([product.id]);
    setSelectedProduct(product);
    setCurrentView('product-detail');
    syncStorefrontHistory(
      {
        view: 'product-detail',
        productId: product.id,
        productSlug: buildProductSeoSlug(product),
      },
      'push'
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenQuickView = (product: Product) => {
    recordProductActivity([product.id]);
    recordProductView(product.id);
    logStorefrontEvent(
      'product',
      'Opened Quick View',
      `${product.brand} ${product.name} (${formatFCFA(product.price, siteSettings.fcfaRate)})`
    );
    setQuickViewProduct(product);
  };

  const navigateToProfile = (tab: ProfileTab, forceAllow = false) => {
    if (!isAuthenticated && !forceAllow) {
      navigateTo('login');
      showToast('Please sign in to view your account');
      return;
    }
    setProfileTab(tab);
    setCurrentView('profile');
    syncStorefrontHistory({ view: 'profile', profileTab: tab }, 'push');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProfileTabChange = (tab: ProfileTab) => {
    setProfileTab(tab);
    syncStorefrontHistory({ view: 'profile', profileTab: tab }, 'push');
  };

  const mergeGuestCartIntoCustomer = (targetCustomerId: string) => {
    if (guestCart.length > 0) {
      setCartByCustomer((prev) => {
        const merged = [...(prev[targetCustomerId] ?? [])];
        for (const gi of guestCart) {
          const existing = merged.find((item) => item.product.id === gi.product.id);
          if (existing) {
            existing.quantity += gi.quantity;
          } else {
            merged.push({ ...gi });
          }
        }
        return { ...omitSharedGuestKey(prev), [targetCustomerId]: merged };
      });
      setGuestCart([]);
    }
    if (guestWishlist.length > 0) {
      setWishlistByCustomer((prev) => {
        const merged = Array.from(new Set([...(prev[targetCustomerId] ?? []), ...guestWishlist]));
        return { ...omitSharedGuestKey(prev), [targetCustomerId]: merged };
      });
      setGuestWishlist([]);
    }
    if (guestPromo) {
      setPromoByCustomer((prev) => ({
        ...omitSharedGuestKey(prev),
        [targetCustomerId]: prev[targetCustomerId] || guestPromo,
      }));
      setGuestPromo('');
    }
    if (guestRecent.length > 0) {
      setRecentByCustomer((prev) => {
        const merged = Array.from(new Set([...guestRecent, ...(prev[targetCustomerId] ?? [])])).slice(0, 12);
        return { ...omitSharedGuestKey(prev), [targetCustomerId]: merged };
      });
      setGuestRecent([]);
    }
  };

  const handleSaveProfile = (updated: UserProfile) => {
    setCustomers((prev) => {
      const next = prev.map((c) =>
        c.id === resolvedCustomerId
          ? {
              ...c,
              fullName: updated.fullName,
              email: updated.email,
              phone: updated.phone,
              avatar: 'avatar' in updated ? updated.avatar : c.avatar,
            }
          : c
      );
      writeStorage(STORAGE_KEYS.customers, next);
      pushKeyToSupabaseNow(STORAGE_KEYS.customers, next);
      return next;
    });
    logStorefrontEvent(
      'auth',
      'Updated Profile',
      `Updated profile contact details for ${updated.fullName}`,
      { name: updated.fullName, id: resolvedCustomerId }
    );
    showToast('Profile updated');
  };

  const handleUpdatePreferences = (next: CustomerPreferences) => {
    setPreferencesByCustomer((prev) => ({
      ...prev,
      [resolvedCustomerId]: next,
    }));
    showToast('Account settings saved');
  };

  const handleChangeCustomerPassword = async (
    currentPassword: string,
    newPassword: string
  ): Promise<{ ok: boolean; error?: string }> => {
    if (activeCustomer.passwordHash && activeCustomer.passwordSalt) {
      const valid = await verifyCustomerPassword(
        currentPassword,
        activeCustomer.passwordHash,
        activeCustomer.passwordSalt
      );
      if (!valid) {
        return { ok: false, error: 'Current password is incorrect.' };
      }
    }
    const { hash, salt } = await hashCustomerPassword(newPassword);
    setCustomers((prev) =>
      prev.map((c) =>
        c.id === resolvedCustomerId ? { ...c, passwordHash: hash, passwordSalt: salt } : c
      )
    );
    logStorefrontEvent(
      'auth',
      'Updated Account Password',
      `${activeCustomer.fullName} changed their account password`,
      { name: activeCustomer.fullName, id: resolvedCustomerId }
    );
    showToast('Password updated securely');
    return { ok: true };
  };

  const handleDeleteAccount = () => {
    const targetId = resolvedCustomerId;
    const targetName = activeCustomer.fullName;
    logStorefrontEvent('auth', 'Deleted Customer Account', `${targetName} (${targetId}) deleted their account`, {
      name: targetName,
      id: targetId,
    });
    setCartByCustomer((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setWishlistByCustomer((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setAddressesByCustomer((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setRecentByCustomer((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setPreferencesByCustomer((prev) => {
      const next = { ...prev };
      delete next[targetId];
      return next;
    });
    setCustomers((prev) => {
      const remaining = prev.filter((c) => c.id !== targetId);
      return remaining.length > 0 ? remaining : prev;
    });
    writeStorage(STORAGE_KEYS.isAuthenticated, false);
    setIsAuthenticated(false);
    setPendingCheckoutRedirect(false);
    setCartDrawerOpen(false);
    setTrackOrderOpen(false);
    navigateTo('home', true);
    showToast('Your account has been removed and signed out');
  };

  const handleLoginSuccess = (targetId: string) => {
    const found = customers.find((c) => c.id === targetId);
    if (!found) return;
    mergeGuestCartIntoCustomer(found.id);
    setActiveCustomerId(found.id);
    setIsAuthenticated(true);
    writeStorage(STORAGE_KEYS.isAuthenticated, true);
    setCartDrawerOpen(false);
    setTrackOrderOpen(false);
    logStorefrontEvent('auth', 'Customer Signed In', `${found.fullName} signed in via email/password`, {
      name: found.fullName,
      id: found.id,
    });
    if (pendingCheckoutRedirect) {
      setPendingCheckoutRedirect(false);
      navigateTo('checkout', true);
      showToast(`Welcome back, ${found.fullName}! Returning you to checkout.`);
    } else {
      navigateToProfile('info', true);
      showToast(`Welcome back, ${found.fullName}!`);
    }
  };

  const handleSetLegacyPasswordAndLogin = (
    targetId: string,
    passwordHash: string,
    passwordSalt: string
  ) => {
    const found = customers.find((c) => c.id === targetId);
    if (!found) return;
    setCustomers((prev) =>
      prev.map((c) => (c.id === targetId ? { ...c, passwordHash, passwordSalt } : c))
    );
    mergeGuestCartIntoCustomer(targetId);
    setActiveCustomerId(targetId);
    setIsAuthenticated(true);
    writeStorage(STORAGE_KEYS.isAuthenticated, true);
    setCartDrawerOpen(false);
    setTrackOrderOpen(false);
    logStorefrontEvent(
      'auth',
      'Activated Account Password',
      `${found.fullName} set an account password and signed in`,
      { name: found.fullName, id: found.id }
    );
    if (pendingCheckoutRedirect) {
      setPendingCheckoutRedirect(false);
      navigateTo('checkout', true);
      showToast(`Password saved — returning you to checkout, ${found.fullName}!`);
    } else {
      navigateToProfile('info', true);
      showToast(`Password saved — welcome back, ${found.fullName}!`);
    }
  };

  const handleRegisterSuccess = (input: {
    fullName: string;
    email: string;
    phone: string;
    passwordHash: string;
    passwordSalt: string;
  }) => {
    const newId = generateUniqueCustomerId(customers);
    const created: CustomerAccount = {
      id: newId,
      fullName: input.fullName.trim(),
      email: input.email.trim(),
      phone: input.phone.trim(),
      createdAt: new Date().toISOString().slice(0, 10),
      passwordHash: input.passwordHash,
      passwordSalt: input.passwordSalt,
    };
    const guestItems = cartByCustomer[GUEST_BUCKET_ID] ?? [];
    const guestPromo = promoByCustomer[GUEST_BUCKET_ID] ?? '';
    setCustomers((prev) => {
      const next = [...prev, created];
      writeStorage(STORAGE_KEYS.customers, next);
      pushKeyToSupabaseNow(STORAGE_KEYS.customers, next);
      return next;
    });
    setCartByCustomer((prev) => ({
      ...prev,
      [newId]: guestItems,
      [GUEST_BUCKET_ID]: [],
    }));
    setPromoByCustomer((prev) => ({
      ...prev,
      [newId]: guestPromo,
      [GUEST_BUCKET_ID]: '',
    }));
    setWishlistByCustomer((prev) => ({ ...prev, [newId]: prev[GUEST_BUCKET_ID] ?? [] }));
    setAddressesByCustomer((prev) => ({ ...prev, [newId]: [] }));
    setRecentByCustomer((prev) => ({ ...prev, [newId]: prev[GUEST_BUCKET_ID] ?? [] }));
    setActiveCustomerId(newId);
    writeStorage(STORAGE_KEYS.activeCustomerId, newId);
    setIsAuthenticated(true);
    writeStorage(STORAGE_KEYS.isAuthenticated, true);
    setCartDrawerOpen(false);
    setTrackOrderOpen(false);
    logStorefrontEvent(
      'auth',
      'New Customer Registered',
      `Created customer account ${created.fullName} (${created.email})`,
      { name: created.fullName, id: newId }
    );
    if (pendingCheckoutRedirect) {
      setPendingCheckoutRedirect(false);
      navigateTo('checkout', true);
      showToast(`Welcome, ${created.fullName}! Your cart is ready for checkout.`);
    } else {
      navigateToProfile('info', true);
      showToast(`Welcome, ${created.fullName}! Your Customer ID is ${newId}`);
    }
  };

  const handleStartGoogleAuth = (authMode: 'login' | 'register') => {
    setGoogleAuthError(null);
    setGoogleAuthBusy(true);
    const shouldReturnCheckout =
      pendingCheckoutRedirect || (currentView === 'checkout' && !isAuthenticated);
    const params = new URLSearchParams({
      mode: authMode,
      checkout: shouldReturnCheckout ? '1' : '0',
    });
    window.location.assign(`/api/auth/google/start?${params.toString()}`);
  };

  // Complete verified Google OAuth callback (hydrate Supabase first so existing accounts never duplicate)
  useEffect(() => {
    const ticket = pendingGoogleTicketRef.current;
    if (!ticket) return;
    pendingGoogleTicketRef.current = null;

    let cancelled = false;
    const finishGoogleAuth = async () => {
      setGoogleAuthBusy(true);
      setGoogleAuthError(null);
      try {
        const [resp] = await Promise.all([
          fetch('/api/auth/google/verify-ticket', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ticket }),
          }),
          hydrateStoreFromSupabase().catch(() => undefined),
        ]);

        const data = (await resp.json()) as {
          ok?: boolean;
          error?: string;
          checkout?: boolean;
          profile?: {
            googleId: string;
            email: string;
            fullName: string;
            avatarUrl?: string;
            emailVerified?: boolean;
          };
        };

        if (cancelled) return;

        if (!resp.ok || !data.ok || !data.profile) {
          setGoogleAuthError(
            data.error || 'Could not verify your Google account. Please try again.'
          );
          return;
        }

        const { googleId, email, fullName, avatarUrl } = data.profile;
        const cleanEmail = email.trim().toLowerCase();
        const cleanGoogleName =
          fullName.trim() || cleanEmail.split('@')[0] || 'Gladyns Customer';
        const latestCustomers = loadNormalizedCustomers();
        const existing = latestCustomers.find(
          (c) =>
            (c.googleId && c.googleId === googleId) ||
            c.email.trim().toLowerCase() === cleanEmail
        );

        let targetCustomer: CustomerAccount;
        let nextCustomers: CustomerAccount[];
        let isNewAccount = false;

        if (existing) {
          const isDemoPlaceholderName =
            !existing.fullName ||
            existing.fullName.trim().toLowerCase() === 'amara diallo';
          targetCustomer = {
            ...existing,
            fullName: isDemoPlaceholderName ? cleanGoogleName : existing.fullName,
            googleId,
            avatar: existing.avatar || avatarUrl || undefined,
            authProvider:
              existing.passwordHash && existing.passwordSalt ? 'both' : 'google',
          };
          nextCustomers = latestCustomers.map((c) =>
            c.id === existing.id ? targetCustomer : c
          );
          mergeGuestCartIntoCustomer(existing.id);
        } else {
          isNewAccount = true;
          const newId = generateUniqueCustomerId(latestCustomers);
          targetCustomer = {
            id: newId,
            fullName: cleanGoogleName,
            email: cleanEmail,
            phone: '',
            avatar: avatarUrl || undefined,
            createdAt: new Date().toISOString().slice(0, 10),
            googleId,
            authProvider: 'google',
          };
          const guestItems = cartByCustomer[GUEST_BUCKET_ID] ?? [];
          const guestPromo = promoByCustomer[GUEST_BUCKET_ID] ?? '';
          nextCustomers = [...latestCustomers, targetCustomer];
          setCartByCustomer((prev) => ({
            ...prev,
            [newId]: guestItems,
            [GUEST_BUCKET_ID]: [],
          }));
          setPromoByCustomer((prev) => ({
            ...prev,
            [newId]: guestPromo,
            [GUEST_BUCKET_ID]: '',
          }));
          setWishlistByCustomer((prev) => ({ ...prev, [newId]: prev[GUEST_BUCKET_ID] ?? [] }));
          setAddressesByCustomer((prev) => ({ ...prev, [newId]: [] }));
          setRecentByCustomer((prev) => ({ ...prev, [newId]: prev[GUEST_BUCKET_ID] ?? [] }));
        }

        // Persist synchronously & flush straight to Supabase so reload/cloud sync never falls back to customers[0]
        setCustomers(nextCustomers);
        writeStorage(STORAGE_KEYS.customers, nextCustomers);
        pushKeyToSupabaseNow(STORAGE_KEYS.customers, nextCustomers);

        setActiveCustomerId(targetCustomer.id);
        writeStorage(STORAGE_KEYS.activeCustomerId, targetCustomer.id);
        setIsAuthenticated(true);
        writeStorage(STORAGE_KEYS.isAuthenticated, true);
        setCartDrawerOpen(false);
        setTrackOrderOpen(false);

        logStorefrontEvent(
          'auth',
          isNewAccount ? 'New Customer Registered via Google' : 'Customer Signed In via Google',
          `${targetCustomer.fullName} (${targetCustomer.email}) authenticated with Google OAuth`,
          { name: targetCustomer.fullName, id: targetCustomer.id }
        );

        const returnToCheckout = Boolean(data.checkout) || pendingCheckoutRedirect;
        if (returnToCheckout) {
          setPendingCheckoutRedirect(false);
          navigateTo('checkout', true);
          showToast(
            isNewAccount
              ? `Welcome, ${targetCustomer.fullName}! Your cart is ready for checkout.`
              : `Welcome back, ${targetCustomer.fullName}! Returning you to checkout.`
          );
        } else {
          navigateToProfile('info', true);
          showToast(
            isNewAccount
              ? `Welcome, ${targetCustomer.fullName}! Signed up with Google (${targetCustomer.id})`
              : `Welcome back, ${targetCustomer.fullName}!`
          );
        }
      } catch (err) {
        if (!cancelled) {
          setGoogleAuthError(
            err instanceof Error
              ? err.message
              : 'Unable to reach Google sign-in verification service.'
          );
        }
      } finally {
        if (!cancelled) {
          setGoogleAuthBusy(false);
        }
      }
    };

    void finishGoogleAuth();
    return () => {
      cancelled = true;
    };
    // Run once when a Google OAuth callback ticket is captured on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSignOut = () => {
    logStorefrontEvent(
      'auth',
      'Customer Signed Out',
      `${activeCustomer.fullName} signed out of their account`
    );
    writeStorage(STORAGE_KEYS.isAuthenticated, false);
    setIsAuthenticated(false);
    setPendingCheckoutRedirect(false);
    setCartDrawerOpen(false);
    setTrackOrderOpen(false);
    navigateTo('login', true);
    showToast('You have signed out of your customer account');
  };

  const handleAddToCart = (product: Product, qty = 1) => {
    if (!product.inStock || product.stockCount <= 0) {
      showToast(`"${product.name}" is currently sold out — enable Restock Alert`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    setJustAddedId(product.id);
    setTimeout(() => setJustAddedId((curr) => (curr === product.id ? null : curr)), 1200);
    trackAddToCart({
      id: product.id,
      name: product.name,
      price: product.price,
      quantity: qty,
      category: product.categoryName,
    });
    logStorefrontEvent(
      'cart',
      'Added to Cart',
      `${qty}× ${product.brand} ${product.name} (${formatFCFA(product.price * qty, siteSettings.fcfaRate)})`
    );
    if (activeSeasonalEventId) {
      triggerSeasonalBurst();
    }
    setCartReminderDismissed(false);
    showToast(`Added "${product.name}" to cart`, {
      label: 'View Cart →',
      onClick: () => {
        setToastMsg(null);
        setToastAction(null);
        setCartDrawerOpen(true);
      },
    });
  };

  const handleBuyNow = (product: Product, qty: number) => {
    if (!product.inStock || product.stockCount <= 0) {
      showToast(`"${product.name}" is currently sold out`);
      return;
    }
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + qty } : i
        );
      }
      return [...prev, { product, quantity: qty }];
    });
    logStorefrontEvent(
      'cart',
      'Buy Now Checkout',
      `${qty}× ${product.brand} ${product.name} (${formatFCFA(product.price * qty, siteSettings.fcfaRate)})`
    );
    navigateTo('checkout');
  };

  const handleUpdateCartQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    const prod = allProducts.find((p) => p.id === productId);
    setCart((prev) => prev.filter((item) => item.product.id !== productId));
    if (prod) {
      logStorefrontEvent('cart', 'Removed from Cart', `${prod.brand} ${prod.name}`);
    }
  };

  const handleToggleWishlist = (productId: string) => {
    const exists = wishlistIds.includes(productId);
    setWishlistIds((prev) =>
      exists ? prev.filter((id) => id !== productId) : [...prev, productId]
    );
    const prod = allProducts.find((p) => p.id === productId);
    if (prod) {
      logStorefrontEvent(
        'cart',
        exists ? 'Removed from Wishlist' : 'Saved to Wishlist',
        `${prod.brand} ${prod.name}`
      );
      showToast(exists ? `Removed "${prod.name}" from wishlist` : `Saved "${prod.name}" to wishlist`);
    }
  };

  const handleMoveWishlistToCart = (product: Product) => {
    handleAddToCart(product, 1);
    setWishlistIds((prev) => prev.filter((id) => id !== product.id));
  };

  const handleMoveAllWishlistToCart = (productsToMove: Product[]) => {
    if (productsToMove.length === 0) return;
    setCart((prev) => {
      const merged = [...prev];
      for (const p of productsToMove) {
        const existing = merged.find((item) => item.product.id === p.id);
        if (existing) existing.quantity += 1;
        else merged.push({ product: p, quantity: 1 });
      }
      return merged;
    });
    setWishlistIds([]);
    setCartDrawerOpen(true);
    showToast(`Moved ${productsToMove.length} items to cart`);
  };

  const handleReorder = (order: OrderRecord) => {
    const newItems: CartItem[] = [];
    for (const oi of order.items) {
      const found = allProducts.find((p) => p.id === oi.productId);
      if (found) {
        newItems.push({ product: found, quantity: oi.quantity });
      }
    }
    if (newItems.length > 0) {
      setCart((prev) => {
        const merged = [...prev];
        for (const ni of newItems) {
          const ex = merged.find((m) => m.product.id === ni.product.id);
          if (ex) ex.quantity += ni.quantity;
          else merged.push(ni);
        }
        return merged;
      });
      setCartDrawerOpen(true);
      showToast(`Re-added items from #${order.id} to cart`);
    }
  };

  // STEP 1: Customer places order -> status is 'Order Placed' (NOT Confirmed yet) + warm thank-you notification
  const handleConfirmOrder = (
    payload: Omit<OrderRecord, 'id' | 'customerId' | 'date' | 'status' | 'timeline'>
  ): OrderRecord => {
    const randomId = `ORD-${Math.floor(1000 + Math.random() * 8999)}`;
    const nowMs = Date.now();
    const nowTime = formatStepTimestamp(nowMs);
    const orderCustomerId = displayCustomerId;
    const created: OrderRecord = {
      ...payload,
      id: randomId,
      customerId: orderCustomerId,
      date: new Date(nowMs).toISOString().slice(0, 10),
      status: 'Order Placed',
      timeline: {
        'Order Placed': nowTime,
      },
    };

    const itemsSummary = created.items
      .map((item) => `${item.quantity}× ${item.name}`)
      .join(', ');

    setOrders((prev) => [created, ...prev]);
    setNotifications((prev) => [
      {
        id: `notif-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
        customerId: orderCustomerId,
        orderId: created.id,
        stage: 'Order Placed',
        title: `Thank you for shopping with ${siteSettings.storeName || 'Gladyns Marketplace'}! · #${created.id}`,
        message: `Your order for ${itemsSummary} (${formatFCFA(created.total, siteSettings.fcfaRate)}) has been placed. Step 1 (Order Placed) is marked — we'll notify you as soon as our Admin confirms it.`,
        time: nowTime,
        createdAt: nowMs,
        read: false,
        type: 'order',
      },
      ...prev,
    ]);
    setCart([]);
    setPromoCode('');
    trackPurchase({
      orderId: created.id,
      total: created.total,
      items: created.items.map((item) => ({
        id: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
      })),
    });
    logStorefrontEvent(
      'order',
      `Placed Order #${created.id}`,
      `${itemsSummary} · Total ${formatFCFA(created.total, siteSettings.fcfaRate)} · Delivery to ${created.city}`,
      !isAuthenticated && created.customerName
        ? { name: created.customerName, id: orderCustomerId }
        : undefined
    );
    void notifyAdminsOfNewOrder({
      orderId: created.id,
      customerName: created.customerName || userProfile.fullName || 'Customer',
      totalFormatted: formatFCFA(created.total, siteSettings.fcfaRate),
      itemSummary: itemsSummary,
      image: created.items[0]?.image,
    });
    if (activeSeasonalEventId) {
      triggerSeasonalBurst();
    }
    showToast(`Order #${created.id} placed! Awaiting Admin confirmation.`);
    return created;
  };

  const handleSubmitProductReview = (input: {
    product: Product;
    author: string;
    rating: number;
    comment: string;
  }) => {
    const now = Date.now();
    const created: ManagedReview = {
      id: `rev-${now}-${Math.random().toString(36).slice(2, 6)}`,
      productId: input.product.id,
      productName: input.product.name,
      productBrand: input.product.brand,
      productImage: input.product.image,
      customerId: isAuthenticated ? resolvedCustomerId : undefined,
      author: input.author.trim(),
      rating: input.rating,
      date: new Date(now).toISOString().slice(0, 10),
      comment: input.comment.trim(),
      status: 'published',
      createdAt: now,
    };
    setManagedReviews((prev) => [created, ...prev]);
    logStorefrontEvent(
      'review',
      'Submitted Product Review',
      `${input.rating}★ on ${input.product.brand} ${input.product.name} — "${input.comment.trim().slice(0, 90)}"`,
      { name: input.author.trim(), id: isAuthenticated ? resolvedCustomerId : undefined }
    );
    showToast(`Thank you! Your ${input.rating}-star review is now live.`);
  };

  const handleToggleRestockAlert = (product: Product) => {
    const exists = restockAlertIds.includes(product.id);
    setRestockAlertsByCustomer((prev) => {
      const current = prev[resolvedCustomerId] ?? [];
      const next = exists
        ? current.filter((id) => id !== product.id)
        : [...current, product.id];
      return { ...prev, [resolvedCustomerId]: next };
    });
    logStorefrontEvent(
      'product',
      exists ? 'Disabled Restock Alert' : 'Enabled Restock Alert',
      `${product.brand} ${product.name}`
    );
    showToast(
      exists
        ? `Removed restock alert for "${product.name}"`
        : `Restock alert enabled for "${product.name}"`
    );
  };

  const handleAddAddress = (addr: Omit<SavedAddress, 'id'>) => {
    const created: SavedAddress = { ...addr, id: `addr-${Date.now()}` };
    setAddresses((prev) => [...prev, created]);
    logStorefrontEvent('navigation', 'Saved Delivery Address', `${created.label} — ${created.city}`);
    showToast(`Saved address "${created.label}"`);
  };

  const handleSetDefaultAddress = (id: string) => {
    setAddresses((prev) => prev.map((a) => ({ ...a, isDefault: a.id === id })));
    showToast('Default delivery address updated');
  };

  const totalCartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900">
      {gmpQuotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      <SeasonalEffects
        activeEvent={activeSeasonalEvent}
        intensity={siteSettings.christmasSnowIntensity || 'festive'}
        showLights={siteSettings.christmasShowLights !== false}
        bannerText={activeSeasonalBannerText}
        hideMobileBanner={currentView === 'checkout' || cartDrawerOpen}
        onExploreDeals={() => navigateTo('hot-deals')}
      />
      <MarketplaceHeader
        currentView={currentView}
        isCartOpen={cartDrawerOpen}
        searchQuery={searchQuery}
        products={allProducts}
        brands={managedBrands}
        categories={managedCategories}
        wishlistIds={wishlistIds}
        onSearchChange={setSearchQuery}
        onSearchSubmit={recordSearchMatches}
        onNavigate={(view) => {
          if (view === 'categories') {
            setSelectedCategory('all');
            setSelectedSubCategory('all');
          }
          navigateTo(view);
        }}
        onNavigateBrand={navigateToBrand}
        onNavigateProduct={navigateToProduct}
        onSelectCategory={navigateToCategory}
        onNavigateProfile={navigateToProfile}
        onAddToCart={(p) => handleAddToCart(p, 1)}
        onToggleWishlist={handleToggleWishlist}
        onOpenCart={() => setCartDrawerOpen(true)}
        onOpenTrackOrder={() => setTrackOrderOpen(true)}
        cartCount={totalCartCount}
        wishlistCount={wishlistIds.length}
        notifications={customerNotifications}
        onMarkAllRead={() =>
          setNotifications((prev) =>
            prev.map((n) => (n.customerId === displayCustomerId ? { ...n, read: true } : n))
          )
        }
        onMarkNotificationRead={(id) =>
          setNotifications((prev) =>
            prev.map((n) =>
              n.id === id && n.customerId === displayCustomerId ? { ...n, read: true } : n
            )
          )
        }
        userProfile={userProfile}
        customerId={displayCustomerId}
        isAuthenticated={isAuthenticated}
        onSignOut={handleSignOut}
        siteSettings={siteSettings}
        activeSeasonalEvent={activeSeasonalEventId}
        showSantaCap={showSantaCap}
      />

      <main
        className={`flex-1 ${
          currentView !== 'home' && currentView !== 'checkout' ? 'pb-20 md:pb-0' : ''
        }`}
      >
        {isCatalogLoading && isProductSkeletonView(currentView) ? (
          currentView === 'home' ? (
            <HomePageSkeleton />
          ) : currentView === 'product-detail' ? (
            <ProductDetailSkeleton />
          ) : (
            <CatalogGridSkeleton />
          )
        ) : (
          <Suspense fallback={<HomePageSkeleton />}>
        {currentView === 'home' && totalCartCount > 0 && !cartReminderDismissed && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-3">
            <div className="rounded-2xl bg-[#EEF4FF] border border-blue-200/80 px-3.5 py-2.5 flex items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-8 h-8 rounded-xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                    {totalCartCount} {totalCartCount === 1 ? 'item' : 'items'} waiting in your cart ·{' '}
                    <span className="text-[#1D4ED8] tabular-nums">
                      {formatFCFA(
                        cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0),
                        siteSettings.fcfaRate
                      )}
                    </span>
                  </p>
                  <p className="text-[11px] text-slate-600 hidden sm:block">
                    Fast Abidjan delivery · Pay on Delivery, Wave, Orange Money or MTN MoMo
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setCartDrawerOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-white text-slate-800 border border-blue-200 hover:bg-blue-50 text-xs font-semibold transition-colors cursor-pointer"
                >
                  View Cart
                </button>
                <button
                  type="button"
                  onClick={() => navigateTo('checkout')}
                  className="px-3.5 py-1.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Checkout →
                </button>
                <button
                  type="button"
                  onClick={() => setCartReminderDismissed(true)}
                  aria-label="Dismiss cart reminder"
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-white/70 transition-colors cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}
        {currentView === 'home' && (
          <div className="skeleton-reveal">
            <HomeView
              products={allProducts}
              brands={managedBrands}
              categories={managedCategories}
              brandSections={brandSections}
              heroAds={heroAds}
              wishlistIds={wishlistIds}
              justAddedId={justAddedId}
              recentProductIds={recentProductIds}
              onClearRecentProducts={() => setRecentProductIds([])}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={navigateToProduct}
              onQuickView={handleOpenQuickView}
              onNavigate={(view) => {
                if (view === 'categories') {
                  setSelectedCategory('all');
                  setSelectedSubCategory('all');
                }
                navigateTo(view);
              }}
              onSelectCategoryPage={navigateToCategory}
              onSelectBrandPage={navigateToBrand}
              siteSettings={siteSettings}
              activeSeasonalEvent={activeSeasonalEventId}
            />
          </div>
        )}

        {currentView === 'for-you' && (
          <div className="skeleton-reveal">
            <ForYouPage
              products={allProducts}
              brands={managedBrands}
              categories={managedCategories}
              wishlistIds={wishlistIds}
              justAddedId={justAddedId}
              fcfaRate={siteSettings.fcfaRate}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={navigateToProduct}
              onQuickView={handleOpenQuickView}
              onSelectBrand={navigateToBrand}
              onSelectCategory={navigateToCategory}
            />
          </div>
        )}

        {currentView === 'categories' && (
          <div className="skeleton-reveal">
            <CategoryExplorerPage
              products={allProducts}
              brands={managedBrands}
              categories={managedCategories}
              initialCategory={selectedCategory}
              initialSubCategory={selectedSubCategory}
              onCategoryChange={handleCategoryExplorerChange}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              onSelectBrand={navigateToBrand}
              onBackHome={() => navigateTo('home')}
              wishlistIds={wishlistIds}
              justAddedId={justAddedId}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={navigateToProduct}
              activeSeasonalEvent={activeSeasonalEventId}
            />
          </div>
        )}

        {currentView === 'brands' && (
          <div className="skeleton-reveal">
            <BrandsDirectoryPage
              products={allProducts}
              brands={managedBrands}
              categories={managedCategories}
              searchQuery={searchQuery}
              onClearSearch={() => setSearchQuery('')}
              onSelectBrand={navigateToBrand}
              onBackHome={() => navigateTo('home')}
              wishlistIds={wishlistIds}
              justAddedId={justAddedId}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={navigateToProduct}
            />
          </div>
        )}

        {currentView === 'brand-store' && (
          <div className="skeleton-reveal">
            <BrandStorefrontPage
              products={allProducts}
              brands={managedBrands}
              categories={managedCategories}
              brandName={selectedBrand}
              onBackBrands={() => navigateTo('brands')}
              wishlistIds={wishlistIds}
              justAddedId={justAddedId}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={navigateToProduct}
            />
          </div>
        )}

        {currentView === 'hot-deals' && (
          <div className="skeleton-reveal">
            <HotDealsPage
              products={availableProducts}
              brands={managedBrands}
              categories={managedCategories}
              onBackHome={() => navigateTo('home')}
              wishlistIds={wishlistIds}
              justAddedId={justAddedId}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={navigateToProduct}
              activeSeasonalEvent={activeSeasonalEventId}
            />
          </div>
        )}

        {currentView === 'new-arrivals' && (
          <div className="skeleton-reveal">
            <NewArrivalsPage
              products={availableProducts}
              brands={managedBrands}
              categories={managedCategories}
              onBackHome={() => navigateTo('home')}
              wishlistIds={wishlistIds}
              justAddedId={justAddedId}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={navigateToProduct}
              onQuickView={handleOpenQuickView}
              activeSeasonalEvent={activeSeasonalEventId}
            />
          </div>
        )}

        {currentView === 'unavailable' && (
          <div className="skeleton-reveal">
            <UnavailablePage
              products={allProducts}
              categories={managedCategories}
              restockAlertIds={restockAlertIds}
              wishlistIds={wishlistIds}
              justAddedId={justAddedId}
              onToggleRestockAlert={handleToggleRestockAlert}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onToggleWishlist={handleToggleWishlist}
              onOpenProduct={navigateToProduct}
              onBackHome={() => navigateTo('home')}
              onBrowseAvailable={() => navigateToCategory('all')}
            />
          </div>
        )}

        {currentView === 'product-detail' && (
          <div className="skeleton-reveal">
            {pendingDeepLinkProductId && !hasHydratedCloudCatalog ? (
              <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-10 space-y-6">
                <div className="w-full h-[360px] sm:h-[460px] rounded-3xl skeleton-shimmer" />
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 space-y-3">
                    <div className="h-8 w-3/4 rounded-xl skeleton-shimmer" />
                    <div className="h-4 w-1/2 rounded-lg skeleton-shimmer skeleton-delay-1" />
                    <div className="h-24 w-full rounded-2xl skeleton-shimmer skeleton-delay-2" />
                  </div>
                  <div className="lg:col-span-5">
                    <div className="h-56 w-full rounded-3xl skeleton-shimmer skeleton-delay-1" />
                  </div>
                </div>
              </div>
            ) : pendingDeepLinkProductId && hasHydratedCloudCatalog ? (
              <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Product No Longer Available
                </h1>
                <p className="text-sm text-slate-500">
                  This product has been removed or updated in our catalog. Explore our latest
                  in-stock items below.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingDeepLinkProductId(null);
                      navigateTo('for-you');
                    }}
                    className="h-11 px-6 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    Browse All Products
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingDeepLinkProductId(null);
                      navigateTo('home');
                    }}
                    className="h-11 px-6 rounded-full bg-[#F4F8FF] hover:bg-blue-100 text-[#1D4ED8] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
                  >
                    Back to Home
                  </button>
                </div>
              </div>
            ) : (
              <ProductDetailPage
                products={allProducts}
                product={resolvedSelectedProduct}
                siteSettings={siteSettings}
                managedReviews={managedReviews}
                defaultReviewerName={isAuthenticated ? activeCustomer.fullName : ''}
                isWishlisted={wishlistIds.includes(resolvedSelectedProduct.id)}
                wishlistIds={wishlistIds}
                restockAlertIds={restockAlertIds}
                justAddedId={justAddedId}
                onAddToCart={handleAddToCart}
                onBuyNow={handleBuyNow}
                onToggleWishlist={handleToggleWishlist}
                onToggleRestockAlert={handleToggleRestockAlert}
                onSubmitReview={handleSubmitProductReview}
                onNavigateHome={() => navigateTo('home')}
                onNavigateCategory={navigateToCategory}
                onNavigateBrand={navigateToBrand}
                onOpenProduct={navigateToProduct}
              />
            )}
          </div>
        )}

        {((currentView === 'login' || currentView === 'register') && !isAuthenticated) ||
        (currentView === 'profile' && !isAuthenticated) ? (
          <CustomerAuthPages
            mode={currentView === 'register' ? 'register' : 'login'}
            customers={customers}
            siteSettings={siteSettings}
            checkoutRedirect={pendingCheckoutRedirect}
            cartCount={totalCartCount}
            googleBusy={googleAuthBusy}
            googleError={googleAuthError}
            onStartGoogleAuth={handleStartGoogleAuth}
            onClearGoogleError={() => setGoogleAuthError(null)}
            onSwitchMode={(nextMode) => navigateTo(nextMode)}
            onLoginSuccess={handleLoginSuccess}
            onSetLegacyPasswordAndLogin={handleSetLegacyPasswordAndLogin}
            onRegisterSuccess={handleRegisterSuccess}
            onBackHome={() => navigateTo('home')}
            onOpenTerms={() => navigateTo('terms')}
          />
        ) : null}

        {(currentView === 'profile' || currentView === 'login' || currentView === 'register') &&
          isAuthenticated && (
          <ProfileHubPage
            products={allProducts}
            activeTab={profileTab}
            onChangeTab={handleProfileTabChange}
            profile={userProfile}
            customerId={resolvedCustomerId}
            hasPassword={Boolean(activeCustomer.passwordHash && activeCustomer.passwordSalt)}
            preferences={customerPreferences}
            onSaveProfile={handleSaveProfile}
            onUpdatePreferences={handleUpdatePreferences}
            onChangePassword={handleChangeCustomerPassword}
            onClearRecentProducts={() => {
              setRecentProductIds([]);
              showToast('Recently viewed history cleared');
            }}
            onDeleteAccount={handleDeleteAccount}
            onSignOut={handleSignOut}
            ordersCount={customerOrders.length}
            wishlistCount={wishlistIds.length}
            wishlistIds={wishlistIds}
            recentProductIds={recentProductIds}
            orders={customerOrders}
            justAddedId={justAddedId}
            addresses={addresses}
            onAddAddress={handleAddAddress}
            onSetDefaultAddress={handleSetDefaultAddress}
            onOpenOrders={() => navigateTo('orders')}
            onOpenWishlist={() => navigateTo('wishlist')}
            onOpenTrackOrder={() => setTrackOrderOpen(true)}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onToggleWishlist={handleToggleWishlist}
            onOpenProduct={navigateToProduct}
            onBrowseMarketplace={() => navigateToCategory('all')}
            onBackHome={() => navigateTo('home')}
          />
        )}

        {currentView === 'orders' && (
          <OrdersPage
            products={allProducts}
            orders={customerOrders}
            customerId={displayCustomerId}
            wishlistIds={wishlistIds}
            justAddedId={justAddedId}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onToggleWishlist={handleToggleWishlist}
            onReorder={handleReorder}
            onOpenProduct={navigateToProduct}
            onOpenTrackOrder={() => setTrackOrderOpen(true)}
            onBackHome={() => navigateTo('home')}
            onBrowseDeals={() => navigateTo('hot-deals')}
          />
        )}

        {currentView === 'wishlist' && (
          <div className="skeleton-reveal">
            <WishlistPage
              products={allProducts}
              wishlistIds={wishlistIds}
              justAddedId={justAddedId}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onMoveToCart={handleMoveWishlistToCart}
              onMoveAllToCart={handleMoveAllWishlistToCart}
              onRemoveWishlist={handleToggleWishlist}
              onOpenProduct={navigateToProduct}
              onBackHome={() => navigateTo('home')}
              onBrowseCategories={() => navigateToCategory('all')}
            />
          </div>
        )}

        {currentView === 'checkout' && (
          <CheckoutPage
            products={allProducts}
            items={cart}
            orders={customerOrders}
            customerId={displayCustomerId}
            wishlistIds={wishlistIds}
            justAddedId={justAddedId}
            promoCode={promoCode}
            userProfile={userProfile}
            addresses={addresses}
            defaultPaymentMethod={customerPreferences.defaultPaymentMethod}
            onApplyPromo={(code) => {
              setPromoCode(code);
              const active = (siteSettings.activePromoCode || 'SAVE10').trim().toUpperCase();
              if (active && code.trim().toUpperCase() === active) {
                showToast(`Promo ${active} applied!`);
              }
            }}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            onToggleWishlist={handleToggleWishlist}
            onOpenProduct={navigateToProduct}
            onConfirmOrder={handleConfirmOrder}
            onViewOrders={() => navigateTo('orders')}
            onBackHome={() => navigateTo('home')}
            onOpenTerms={() => navigateTo('terms')}
            onOpenRefundPolicy={() => navigateTo('refund-policy')}
            siteSettings={siteSettings}
          />
        )}

        {currentView === 'about' && (
          <AboutUsPage
            siteSettings={siteSettings}
            brands={managedBrands}
            categories={managedCategories}
            products={allProducts}
            onNavigate={(view) => {
              if (view === 'categories') setSelectedCategory('all');
              navigateTo(view);
            }}
            onSelectBrand={navigateToBrand}
            onOpenTrackOrder={() => setTrackOrderOpen(true)}
            onBackHome={() => navigateTo('home')}
          />
        )}

        {currentView === 'location' && (
          <LocationPage
            siteSettings={siteSettings}
            products={allProducts}
            onNavigate={(view) => {
              if (view === 'categories') setSelectedCategory('all');
              navigateTo(view);
            }}
            onBackHome={() => navigateTo('home')}
            onShowToast={showToast}
          />
        )}

        {currentView === 'terms' && (
          <TermsPage
            siteSettings={siteSettings}
            products={allProducts}
            onNavigate={(view) => {
              if (view === 'categories') setSelectedCategory('all');
              navigateTo(view);
            }}
            onOpenTrackOrder={() => setTrackOrderOpen(true)}
            onBackHome={() => navigateTo('home')}
          />
        )}

        {currentView === 'refund-policy' && (
          <RefundPolicyPage
            siteSettings={siteSettings}
            products={allProducts}
            orders={customerOrders}
            onNavigate={(view) => {
              if (view === 'categories') setSelectedCategory('all');
              navigateTo(view);
            }}
            onOpenTrackOrder={() => setTrackOrderOpen(true)}
            onBackHome={() => navigateTo('home')}
            onShowToast={showToast}
          />
        )}
          </Suspense>
        )}
      </main>

      {currentView === 'home' && (
        <MarketplaceFooter
          siteSettings={siteSettings}
          hasDesktopDownNav={false}
          activeSeasonalEvent={activeSeasonalEventId}
          showSantaCap={showSantaCap}
          onNavigate={(view) => {
            if (view === 'categories') setSelectedCategory('all');
            navigateTo(view);
          }}
          onNavigateProfile={navigateToProfile}
          onOpenTrackOrder={() => setTrackOrderOpen(true)}
        />
      )}

      {/* Slide-Over Cart Drawer */}
      <MarketplaceCartDrawer
        products={allProducts}
        isOpen={cartDrawerOpen}
        isAuthenticated={isAuthenticated}
        items={cart}
        wishlistIds={wishlistIds}
        promoCode={promoCode}
        onApplyPromo={setPromoCode}
        onClose={() => setCartDrawerOpen(false)}
        onAddToCart={(p) => handleAddToCart(p, 1)}
        onToggleWishlist={handleToggleWishlist}
        onOpenProduct={navigateToProduct}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={() => navigateTo('checkout')}
        siteSettings={siteSettings}
      />

      {/* Quick View Modal */}
      <QuickViewModal
        product={quickViewProduct}
        isWishlisted={quickViewProduct ? wishlistIds.includes(quickViewProduct.id) : false}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={(p, qty = 1) => handleAddToCart(p, qty)}
        onToggleWishlist={handleToggleWishlist}
        onOpenFullProduct={navigateToProduct}
      />

      {/* Order Tracker Modal (Supports Direct /orders/<orderId> Shareable Tracking Links) */}
      <OrderTrackerModal
        isOpen={trackOrderOpen}
        orders={customerOrders}
        allOrders={orders}
        initialOrderId={trackedOrderId}
        customerId={displayCustomerId}
        onTrackedOrderChange={(orderId) => {
          setTrackedOrderId(orderId);
          if (orderId) {
            syncStorefrontHistory({ view: 'orders', trackOrderId: orderId }, 'replace');
          }
        }}
        onClose={() => {
          setTrackOrderOpen(false);
          setTrackedOrderId(undefined);
          if (currentView === 'orders') {
            syncStorefrontHistory({ view: 'orders' }, 'replace');
          }
        }}
      />

      {/* Background Push Notification Opt-In Prompt */}
      <PushOptInPrompt
        role="customer"
        customerId={isAuthenticated ? resolvedCustomerId : undefined}
        onEnabled={showToast}
      />

      {/* Catalog-Aware Bilingual AI Shopping & Parts Assistant */}
      <AiAssistantWidget
        products={allProducts}
        storeName={siteSettings.storeName}
        whatsappPhone={siteSettings.whatsappPhone}
        fcfaRate={siteSettings.fcfaRate}
        hidden={
          currentView === 'login' ||
          currentView === 'register' ||
          currentView === 'checkout'
        }
        elevateOnMobile={currentView === 'product-detail'}
        onOpenProduct={navigateToProduct}
      />

      {/* Instant Toast Notification (Top-center so it never covers Ask AI, WhatsApp, or Mobile Bottom Nav) */}
      {toastMsg && (
        <div
          role="status"
          className="fixed left-1/2 -translate-x-1/2 top-[76px] md:top-[80px] z-[80] max-w-[calc(100vw-2rem)] bg-white/95 backdrop-blur-xl text-slate-900 pl-3 pr-3 py-2 rounded-2xl shadow-[0_18px_40px_-10px_rgba(29,78,216,0.28)] ring-1 ring-blue-200 flex items-center gap-2.5 text-xs font-semibold animate-in fade-in"
        >
          <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-3.5 h-3.5" />
          </span>
          <span className="truncate max-w-[200px] sm:max-w-[320px]">{toastMsg}</span>
          {toastAction && (
            <button
              type="button"
              onClick={toastAction.onClick}
              className="ml-1 px-2.5 py-1 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold shrink-0 transition-colors cursor-pointer"
            >
              {toastAction.label}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
