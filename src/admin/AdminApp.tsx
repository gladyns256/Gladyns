import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  Award,
  BadgeCheck,
  Bell,
  Boxes,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  CreditCard,
  Eye,
  Fingerprint,
  FolderKanban,
  Layers,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Megaphone,
  Menu,
  MessageSquare,
  Package,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Receipt,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  Store,
  TrendingUp,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import {
  ActivityLogEntry,
  BrandInfo,
  CartItem,
  CategoryInfo,
  CustomBrandSection,
  CustomerAccount,
  HeroAdItem,
  ManagedReview,
  NotificationItem,
  OrderRecord,
  OrderStatus,
  Product,
  ReviewStatus,
  SavedAddress,
  SiteSettings,
} from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { PwaInstallButton } from '../components/PwaInstallPrompt';
import {
  ORDER_STEPS,
  getNextOrderStatus,
  getOrderStatusMeta,
} from '../components/OrderTimelineStepper';
import {
  PRIMARY_CUSTOMER_ID,
  STORAGE_KEYS,
  buildWhatsAppUrl,
  formatFCFA,
  formatStepTimestamp,
  generateStructuredSKU,
  loadAddressesByCustomer,
  loadBrandSections,
  loadCartsByCustomer,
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
  loadRecentByCustomer,
  loadRestockAlertsByCustomer,
  loadSiteSettings,
  loadStockOverrides,
  loadStockQuantities,
  loadWishlistsByCustomer,
  mergeCatalogProducts,
  readStorage,
  writeStorage,
} from '../utils/marketplaceStorage';
import {
  ACTIVITY_UPDATED_EVENT,
  clearActivityLogs,
  initAccurateLocation,
  loadActivityLogs,
  recordActivity,
} from '../utils/activityTracker';
import { deleteCloudinaryImages, isCloudinaryAssetUrl } from '../utils/cloudinaryMedia';
import { pingIndexNow } from '../utils/socialPublishing';
import { buildProductSeoPath } from '../utils/productSlug';
import { AdminOrderDetail } from './AdminOrderDetail';
import { AdminProductsWorkspace, ProductFormDraft } from './AdminProductsWorkspace';
import { detectProductSpecTemplate } from './productSpecTemplates';
import { AdminBrandsWorkspace } from './AdminBrandsWorkspace';
import { AdminCategoriesWorkspace } from './AdminCategoriesWorkspace';
import { AdminStockWorkspace } from './AdminStockWorkspace';
import { AdminCustomersWorkspace, WhatsAppIcon } from './AdminCustomersWorkspace';
import { copyTextToClipboard, getStorefrontBaseUrl, parseAdminUrl, syncAdminHistory } from '../utils/urlRouting';
import {
  CLOUD_SYNC_ERROR_EVENT,
  CLOUD_SYNC_UPDATED_EVENT,
  ensureCloudWriteHook,
  hydrateStoreFromSupabase,
  pushKeyToSupabaseNow,
  setSupabaseAdminAuthToken,
  startSupabaseRealtimeSync,
} from '../utils/supabaseSync';
import { AdminReceiptsWorkspace } from './AdminReceiptsWorkspace';
import { AdminHeroAdsWorkspace } from './AdminHeroAdsWorkspace';
import { AdminSettingsTab, AdminSettingsWorkspace } from './AdminSettingsWorkspace';
import { AdminAuthGate } from './AdminAuthGate';
import {
  AdminAuthSession,
  logoutAdminSession,
  logoutOtherAdminDevices,
  verifyAdminSession,
} from '../utils/adminAuth';
import { AdminRevenueTrendChart } from './AdminRevenueTrendChart';
import { AdminDecliningInventoryWidget } from './AdminDecliningInventoryWidget';
import { AdminReviewsWorkspace } from './AdminReviewsWorkspace';
import { AdminActivityWorkspace } from './AdminActivityWorkspace';
import { AdminBrandSectionsWorkspace } from './AdminBrandSectionsWorkspace';
import { AdminInsightsWorkspace } from './AdminInsightsWorkspace';
import { PushNotificationBanner, PushOptInPrompt } from '../components/PushNotificationBanner';
import {
  registerNotificationServiceWorker,
  seedSeenNotificationTags,
  sendAdminPushNotification,
  syncExistingPushSubscription,
  triggerServiceWorkerNotification,
} from '../utils/pushNotifications';
import { LanguageToggle } from '../utils/i18n';
import {
  ANALYTICS_UPDATED_EVENT,
  ProductViewRecord,
  SearchAnalyticRecord,
  SiteTrafficStats,
  clearProductViews,
  clearSearchAnalytics,
  clearSiteTraffic,
  dismissMissingSearch,
  loadAdminDisplayName,
  loadProductViews,
  loadSearchAnalytics,
  loadSiteTraffic,
  removeSearchAnalytic,
  saveAdminDisplayName,
} from '../utils/storeAnalytics';

type AdminSectionId =
  | 'overview'
  | 'insights'
  | 'orders'
  | 'receipts'
  | 'products'
  | 'stock'
  | 'brands'
  | 'categories'
  | 'hero-ads'
  | 'sections'
  | 'customers'
  | 'reviews'
  | 'activity'
  | 'settings';

const NEXT_STAGE_ACTION: Record<
  Exclude<OrderStatus, 'Done'>,
  { label: string; buttonClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  'Order Placed': {
    label: 'Confirm',
    buttonClass: 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white',
    icon: BadgeCheck,
  },
  Confirmed: {
    label: 'Process',
    buttonClass: 'bg-amber-600 hover:bg-amber-700 text-white',
    icon: PackageCheck,
  },
  Processing: {
    label: 'Ship',
    buttonClass: 'bg-blue-600 hover:bg-blue-700 text-white',
    icon: Truck,
  },
  Shipping: {
    label: 'Complete',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    icon: CheckCircle2,
  },
};

const SECTION_META: Record<AdminSectionId, { label: string; title: string; subtitle: string }> = {
  overview: {
    label: 'Dashboard',
    title: 'Dashboard',
    subtitle: 'Orders, revenue in FCFA, stock status, and store activity at a glance.',
  },
  insights: {
    label: 'Views & Search',
    title: 'Product Views & Search Insights',
    subtitle: 'Track live product views, most viewed items, top customer searches, and products searched for but not found in your store.',
  },
  orders: {
    label: 'Orders',
    title: 'Order Management & Dispatch',
    subtitle: 'Click any order to inspect full details, contact customers on WhatsApp or Email, issue official FCFA receipts, or advance dispatch.',
  },
  receipts: {
    label: 'Receipts',
    title: 'Receipt & Invoice Management',
    subtitle: 'Official Côte d’Ivoire FCFA receipts with RCCM tax metadata, print view, and one-click WhatsApp & Email dispatch.',
  },
  products: {
    label: 'Products',
    title: 'Product Catalog Studio',
    subtitle: 'Create and edit products with FCFA pricing, 24 curated taglines, auto-generated Côte d’Ivoire EAN-13 barcode & SKU, and 4-photo galleries.',
  },
  stock: {
    label: 'Inventory',
    title: 'Inventory & Cost Profit Control',
    subtitle: 'Track product purchase costs in FCFA, profit margins, total invested capital, live unit counts, and one-click CSV inventory export.',
  },
  brands: {
    label: 'Brands',
    title: 'Official Brand Stores',
    subtitle: 'Manage official brand partners, taglines, storefront stories, accent colors, and verified catalog counts.',
  },
  categories: {
    label: 'Categories',
    title: 'Storefront Categories',
    subtitle: 'Organize product departments with clean URL slugs, editorial subtitles, and cover photography.',
  },
  'hero-ads': {
    label: 'Hero Banner Ads',
    title: 'Hero Banner Short Ads Studio',
    subtitle: 'Design, reorder, and publish short promotional hero campaigns that play live on the Storefront Home Banner.',
  },
  sections: {
    label: 'Home Sections',
    title: 'Home Brand & Category Sections',
    subtitle: 'Create Home showcase sections for any Brand, Category, or Sub-Category with custom banners and retail Pegboard Wall or Showroom Table displays.',
  },
  customers: {
    label: 'Customers',
    title: 'Customer 360° Directory',
    subtitle: 'Click any customer to inspect every order, live cart, wishlist, browsing history, saved Abidjan addresses, plus direct WhatsApp & Email actions.',
  },
  reviews: {
    label: 'Reviews',
    title: 'Customer Reviews Management',
    subtitle: 'Moderate product ratings, publish or hide customer reviews, post official store replies, and add verified buyer testimonials.',
  },
  activity: {
    label: 'Activity Tracking',
    title: 'Website Activity & Audit Log',
    subtitle: 'Live stream of all Storefront and Admin actions with exact date, time, device, OS, browser, city location, and country.',
  },
  settings: {
    label: 'Settings',
    title: 'Storefront Settings & CMS Pages',
    subtitle: 'Configure Côte d’Ivoire FCFA exchange rate, Abidjan hubs, About Us copy, WhatsApp support line, and Terms & Refund Policy.',
  },
};

const VALID_ADMIN_TABS = new Set<string>([
  ...Object.keys(SECTION_META),
  'inventory',
]);

function parseAdminUrlParams(
  search: string,
  pathname?: string
): {
  tab: AdminSectionId;
  orderId: string | null;
  receiptOrderId: string | null;
  customerId: string | null;
} {
  const parsed = parseAdminUrl(search, VALID_ADMIN_TABS, pathname);
  const tab: AdminSectionId =
    parsed.tab === 'inventory'
      ? 'stock'
      : Object.prototype.hasOwnProperty.call(SECTION_META, parsed.tab)
        ? (parsed.tab as AdminSectionId)
        : 'overview';

  return {
    tab,
    orderId: tab === 'orders' ? parsed.orderId ?? null : null,
    receiptOrderId: tab === 'receipts' ? parsed.orderId ?? null : null,
    customerId: tab === 'customers' ? parsed.customerId ?? null : null,
  };
}

export const AdminApp: React.FC = () => {
  const initialAdminRoute = useMemo(
    () => parseAdminUrlParams(window.location.search, window.location.pathname),
    []
  );

  const [activeSection, setActiveSection] = useState<AdminSectionId>(initialAdminRoute.tab);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sectionHistory, setSectionHistory] = useState<AdminSectionId[]>([]);
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(initialAdminRoute.orderId);
  const [initialReceiptOrderId, setInitialReceiptOrderId] = useState<string | null>(
    initialAdminRoute.receiptOrderId
  );
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(
    initialAdminRoute.customerId
  );
  const [adminLinkCopied, setAdminLinkCopied] = useState(false);
  const [productsStudioKey, setProductsStudioKey] = useState<number>(0);
  const [productsInitialMode, setProductsInitialMode] = useState<'list' | 'create'>('list');
  const [productsInitialName, setProductsInitialName] = useState<string>('');
  const [productsInitialSearch, setProductsInitialSearch] = useState<string>('');
  const [pendingProductDraft, setPendingProductDraft] = useState<ProductFormDraft | null>(null);
  const [returnToProductMode, setReturnToProductMode] = useState<
    null | 'brand' | 'category' | 'subcategory'
  >(null);
  const [brandsStudioKey, setBrandsStudioKey] = useState<number>(0);
  const [brandsInitialMode, setBrandsInitialMode] = useState<'list' | 'create'>('list');
  const [categoriesStudioKey, setCategoriesStudioKey] = useState<number>(0);
  const [categoriesInitialMode, setCategoriesInitialMode] = useState<'list' | 'create' | 'edit'>(
    'list'
  );
  const [categoriesInitialEditSlug, setCategoriesInitialEditSlug] = useState<string | null>(null);
  const [categoriesFocusSub, setCategoriesFocusSub] = useState<boolean>(false);
  const [adminDisplayName, setAdminDisplayName] = useState<string>(() => loadAdminDisplayName());
  const [editingAdminName, setEditingAdminName] = useState(false);
  const [adminNameDraft, setAdminNameDraft] = useState<string>(() => loadAdminDisplayName());
  const [adminNotifOpen, setAdminNotifOpen] = useState(false);
  const [adminNotifFilter, setAdminNotifFilter] = useState<'all' | 'unread'>('all');
  const [adminMenuOpen, setAdminMenuOpen] = useState(false);
  const [readAdminAlertIds, setReadAdminAlertIds] = useState<string[]>([]);
  const adminMenuRef = useRef<HTMLDivElement | null>(null);

  // Server-Verified In-Memory Admin Session (never persisted to localStorage / sessionStorage)
  const [adminSession, setAdminSession] = useState<AdminAuthSession | null>(null);
  const [lockReason, setLockReason] = useState<string | null>(null);
  const [settingsInitialTab, setSettingsInitialTab] = useState<AdminSettingsTab>('brand');
  const [settingsTabNonce, setSettingsTabNonce] = useState(0);

  // Close account dropdown on outside click & close drawer/menu on Escape
  useEffect(() => {
    const handlePointerDown = (e: MouseEvent) => {
      if (adminMenuRef.current && !adminMenuRef.current.contains(e.target as Node)) {
        setAdminMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setAdminNotifOpen(false);
        setAdminMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  // Prevent background page scroll while Admin Notification Drawer is open
  useEffect(() => {
    if (!adminNotifOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [adminNotifOpen]);

  // Synchronized Storefront Data States
  const [orders, setOrders] = useState<OrderRecord[]>(() => loadNormalizedOrders());
  const [notifications, setNotifications] = useState<NotificationItem[]>(() =>
    loadNormalizedNotifications()
  );
  const [customProducts, setCustomProducts] = useState<Product[]>(() => loadCustomProducts());
  const [deletedProductIds, setDeletedProductIds] = useState<string[]>(() =>
    loadDeletedProductIds()
  );
  const [productOverrides, setProductOverrides] = useState<Record<string, Partial<Product>>>(() =>
    loadProductOverrides()
  );
  const [managedBrands, setManagedBrands] = useState<BrandInfo[]>(() => loadManagedBrands());
  const [managedCategories, setManagedCategories] = useState<CategoryInfo[]>(() =>
    loadManagedCategories()
  );
  const [brandSections, setBrandSections] = useState<CustomBrandSection[]>(() =>
    loadBrandSections()
  );
  const [stockOverrides, setStockOverrides] = useState<Record<string, boolean>>(() =>
    loadStockOverrides()
  );
  const [stockQuantities, setStockQuantities] = useState<Record<string, number>>(() =>
    loadStockQuantities()
  );
  const [heroAds, setHeroAds] = useState<HeroAdItem[]>(() => loadHeroAds());
  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => loadSiteSettings());

  // Customer Accounts & Full Web Activity Buckets
  const [customers, setCustomers] = useState<CustomerAccount[]>(() => loadNormalizedCustomers());
  const [activeCustomerId, setActiveCustomerId] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.activeCustomerId, PRIMARY_CUSTOMER_ID)
  );
  const [cartsByCustomer, setCartsByCustomer] = useState<Record<string, CartItem[]>>(() =>
    loadCartsByCustomer()
  );
  const [wishlistsByCustomer, setWishlistsByCustomer] = useState<Record<string, string[]>>(() =>
    loadWishlistsByCustomer()
  );
  const [recentByCustomer, setRecentByCustomer] = useState<Record<string, string[]>>(() =>
    loadRecentByCustomer()
  );
  const [addressesByCustomer, setAddressesByCustomer] = useState<Record<string, SavedAddress[]>>(
    () => loadAddressesByCustomer()
  );
  const [restockAlertsByCustomer, setRestockAlertsByCustomer] = useState<Record<string, string[]>>(
    () => loadRestockAlertsByCustomer()
  );
  const [managedReviews, setManagedReviews] = useState<ManagedReview[]>(() =>
    loadManagedReviews()
  );
  const [activityLogs, setActivityLogs] = useState<ActivityLogEntry[]>(() => loadActivityLogs());
  const [productViews, setProductViews] = useState<Record<string, ProductViewRecord>>(() =>
    loadProductViews()
  );
  const [searchAnalytics, setSearchAnalytics] = useState<SearchAnalyticRecord[]>(() =>
    loadSearchAnalytics()
  );
  const [siteTraffic, setSiteTraffic] = useState<SiteTrafficStats>(() => loadSiteTraffic());

  // Filters State
  const [stageFilter, setStageFilter] = useState<'all' | OrderStatus>('all');
  const [orderSearchQuery, setOrderSearchQuery] = useState('');

  // Toast State
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const showToast = useCallback((message: string) => {
    setToastMsg(message);
  }, []);

  useEffect(() => {
    void initAccurateLocation();
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = window.setTimeout(() => setToastMsg(null), 2800);
    return () => window.clearTimeout(t);
  }, [toastMsg]);

  // Cross-Tab / Cross-File Live Sync Listener
  useEffect(() => {
    const handleStorageChange = (e: StorageEvent) => {
      if (!e.key) return;
      if (e.key === STORAGE_KEYS.orders) setOrders(loadNormalizedOrders());
      if (e.key === STORAGE_KEYS.notifications) setNotifications(loadNormalizedNotifications());
      if (e.key === STORAGE_KEYS.customProducts) setCustomProducts(loadCustomProducts());
      if (e.key === STORAGE_KEYS.deletedProductIds) setDeletedProductIds(loadDeletedProductIds());
      if (e.key === STORAGE_KEYS.productOverrides) setProductOverrides(loadProductOverrides());
      if (e.key === STORAGE_KEYS.brands) setManagedBrands(loadManagedBrands());
      if (e.key === STORAGE_KEYS.categories) setManagedCategories(loadManagedCategories());
      if (e.key === STORAGE_KEYS.brandSections) setBrandSections(loadBrandSections());
      if (e.key === STORAGE_KEYS.stockOverrides) setStockOverrides(loadStockOverrides());
      if (e.key === STORAGE_KEYS.stockQuantities) setStockQuantities(loadStockQuantities());
      if (e.key === STORAGE_KEYS.heroAds) setHeroAds(loadHeroAds());
      if (e.key === STORAGE_KEYS.siteSettings) setSiteSettings(loadSiteSettings());
      if (e.key === STORAGE_KEYS.customers) setCustomers(loadNormalizedCustomers());
      if (e.key === STORAGE_KEYS.activeCustomerId) {
        setActiveCustomerId(readStorage<string>(STORAGE_KEYS.activeCustomerId, PRIMARY_CUSTOMER_ID));
      }
      if (e.key === STORAGE_KEYS.cartsByCustomer) setCartsByCustomer(loadCartsByCustomer());
      if (e.key === STORAGE_KEYS.wishlistsByCustomer) {
        setWishlistsByCustomer(loadWishlistsByCustomer());
      }
      if (e.key === STORAGE_KEYS.recentByCustomer) setRecentByCustomer(loadRecentByCustomer());
      if (e.key === STORAGE_KEYS.addressesByCustomer) {
        setAddressesByCustomer(loadAddressesByCustomer());
      }
      if (e.key === STORAGE_KEYS.restockAlertsByCustomer) {
        setRestockAlertsByCustomer(loadRestockAlertsByCustomer());
      }
      if (e.key === STORAGE_KEYS.reviews) setManagedReviews(loadManagedReviews());
      if (e.key === STORAGE_KEYS.activityLogs) setActivityLogs(loadActivityLogs());
      if (e.key === STORAGE_KEYS.productViews) setProductViews(loadProductViews());
      if (e.key === STORAGE_KEYS.searchAnalytics) setSearchAnalytics(loadSearchAnalytics());
      if (e.key === STORAGE_KEYS.siteTraffic) setSiteTraffic(loadSiteTraffic());
      if (e.key === STORAGE_KEYS.adminName) setAdminDisplayName(loadAdminDisplayName());
    };
    const handleActivityUpdated = () => {
      setActivityLogs(loadActivityLogs());
    };
    const handleAnalyticsUpdated = () => {
      setProductViews(loadProductViews());
      setSearchAnalytics(loadSearchAnalytics());
      setSiteTraffic(loadSiteTraffic());
    };
    const handleWindowFocus = () => {
      void hydrateStoreFromSupabase();
      setManagedReviews(loadManagedReviews());
      setActivityLogs(loadActivityLogs());
      setProductViews(loadProductViews());
      setSearchAnalytics(loadSearchAnalytics());
      setSiteTraffic(loadSiteTraffic());
    };
    const handleCloudSync = (event: Event) => {
      const detail = (event as CustomEvent<{ keys?: string[] }>).detail;
      const keys = new Set(detail?.keys ?? []);
      if (keys.has(STORAGE_KEYS.orders)) setOrders(loadNormalizedOrders());
      if (keys.has(STORAGE_KEYS.notifications)) setNotifications(loadNormalizedNotifications());
      if (keys.has(STORAGE_KEYS.customProducts)) setCustomProducts(loadCustomProducts());
      if (keys.has(STORAGE_KEYS.deletedProductIds)) setDeletedProductIds(loadDeletedProductIds());
      if (keys.has(STORAGE_KEYS.productOverrides)) setProductOverrides(loadProductOverrides());
      if (keys.has(STORAGE_KEYS.brands)) setManagedBrands(loadManagedBrands());
      if (keys.has(STORAGE_KEYS.categories)) setManagedCategories(loadManagedCategories());
      if (keys.has(STORAGE_KEYS.brandSections)) setBrandSections(loadBrandSections());
      if (keys.has(STORAGE_KEYS.stockOverrides)) setStockOverrides(loadStockOverrides());
      if (keys.has(STORAGE_KEYS.stockQuantities)) setStockQuantities(loadStockQuantities());
      if (keys.has(STORAGE_KEYS.heroAds)) setHeroAds(loadHeroAds());
      if (keys.has(STORAGE_KEYS.siteSettings)) setSiteSettings(loadSiteSettings());
      if (keys.has(STORAGE_KEYS.customers)) setCustomers(loadNormalizedCustomers());
      if (keys.has(STORAGE_KEYS.restockAlertsByCustomer)) {
        setRestockAlertsByCustomer(loadRestockAlertsByCustomer());
      }
      if (keys.has(STORAGE_KEYS.reviews)) setManagedReviews(loadManagedReviews());
      if (keys.has(STORAGE_KEYS.activityLogs) || keys.has(STORAGE_KEYS.activityStats)) {
        setActivityLogs(loadActivityLogs());
      }
      if (keys.has(STORAGE_KEYS.productViews)) setProductViews(loadProductViews());
      if (keys.has(STORAGE_KEYS.searchAnalytics)) setSearchAnalytics(loadSearchAnalytics());
      if (keys.has(STORAGE_KEYS.siteTraffic)) setSiteTraffic(loadSiteTraffic());
      if (keys.has(STORAGE_KEYS.adminName)) {
        const syncedName = loadAdminDisplayName();
        setAdminDisplayName(syncedName);
        setAdminNameDraft(syncedName);
      }
      if (keys.has(STORAGE_KEYS.cartsByCustomer)) setCartsByCustomer(loadCartsByCustomer());
      if (keys.has(STORAGE_KEYS.wishlistsByCustomer)) {
        setWishlistsByCustomer(loadWishlistsByCustomer());
      }
      if (keys.has(STORAGE_KEYS.recentByCustomer)) setRecentByCustomer(loadRecentByCustomer());
      if (keys.has(STORAGE_KEYS.addressesByCustomer)) {
        setAddressesByCustomer(loadAddressesByCustomer());
      }
    };

    const handleCloudSyncError = (e: Event) => {
      const detail = (e as CustomEvent<{ key?: string; message?: string }>).detail;
      if (detail?.message) {
        showToast(`Cloud save blocked: ${detail.message}`);
      }
    };

    ensureCloudWriteHook();
    void hydrateStoreFromSupabase();
    const stopRealtime = startSupabaseRealtimeSync();

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener(CLOUD_SYNC_UPDATED_EVENT, handleCloudSync);
    window.addEventListener(CLOUD_SYNC_ERROR_EVENT, handleCloudSyncError);
    window.addEventListener(ACTIVITY_UPDATED_EVENT, handleActivityUpdated);
    window.addEventListener(ANALYTICS_UPDATED_EVENT, handleAnalyticsUpdated);
    window.addEventListener('focus', handleWindowFocus);
    return () => {
      stopRealtime();
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener(CLOUD_SYNC_UPDATED_EVENT, handleCloudSync);
      window.removeEventListener(CLOUD_SYNC_ERROR_EVENT, handleCloudSyncError);
      window.removeEventListener(ACTIVITY_UPDATED_EVENT, handleActivityUpdated);
      window.removeEventListener(ANALYTICS_UPDATED_EVENT, handleAnalyticsUpdated);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, []);

  // Register Notification Service Worker (/sw.js) & fire live OS alerts for incoming orders
  const swSeededOrdersRef = useRef(false);
  useEffect(() => {
    void registerNotificationServiceWorker();
  }, []);

  useEffect(() => {
    setSupabaseAdminAuthToken(adminSession?.token || null);
    if (!adminSession?.token) return;
    void syncExistingPushSubscription({
      role: 'admin',
      adminToken: adminSession.token,
    });
  }, [adminSession?.token]);

  useEffect(() => {
    if (!swSeededOrdersRef.current) {
      swSeededOrdersRef.current = true;
      seedSeenNotificationTags(orders.map((o) => `admin-order-${o.id}`));
      return;
    }
    const newestPending = orders.find((o) => o.status === 'Order Placed');
    if (!newestPending) return;
    void triggerServiceWorkerNotification({
      title: `New Order #${newestPending.id} · ${formatFCFA(newestPending.total, siteSettings.fcfaRate)}`,
      body: `${newestPending.customerName} placed an order (${newestPending.items
        .map((i) => `${i.quantity}× ${i.name}`)
        .join(', ')}). Tap to review.`,
      image: newestPending.items[0]?.image,
      url: `/admin/orders/${encodeURIComponent(newestPending.id)}`,
      tag: `admin-order-${newestPending.id}`,
      role: 'admin',
      requireInteraction: true,
    });
  }, [orders, siteSettings.fcfaRate]);

  // Persist mutations to shared localStorage keys
  useEffect(() => writeStorage(STORAGE_KEYS.orders, orders), [orders]);
  useEffect(() => writeStorage(STORAGE_KEYS.notifications, notifications), [notifications]);
  useEffect(() => writeStorage(STORAGE_KEYS.customProducts, customProducts), [customProducts]);
  useEffect(
    () => writeStorage(STORAGE_KEYS.deletedProductIds, deletedProductIds),
    [deletedProductIds]
  );
  useEffect(
    () => writeStorage(STORAGE_KEYS.productOverrides, productOverrides),
    [productOverrides]
  );
  useEffect(() => writeStorage(STORAGE_KEYS.brands, managedBrands), [managedBrands]);
  useEffect(() => writeStorage(STORAGE_KEYS.categories, managedCategories), [managedCategories]);
  useEffect(() => writeStorage(STORAGE_KEYS.brandSections, brandSections), [brandSections]);
  useEffect(() => writeStorage(STORAGE_KEYS.stockOverrides, stockOverrides), [stockOverrides]);
  useEffect(() => writeStorage(STORAGE_KEYS.stockQuantities, stockQuantities), [stockQuantities]);
  useEffect(() => writeStorage(STORAGE_KEYS.heroAds, heroAds), [heroAds]);
  useEffect(() => writeStorage(STORAGE_KEYS.reviews, managedReviews), [managedReviews]);
  useEffect(() => {
    writeStorage(STORAGE_KEYS.siteSettings, siteSettings);
    const liveName = (siteSettings.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
    document.title = `${liveName} Admin — Operations & CMS Console`;
  }, [siteSettings]);
  useEffect(
    () => writeStorage(STORAGE_KEYS.restockAlertsByCustomer, restockAlertsByCustomer),
    [restockAlertsByCustomer]
  );

  // Record Admin portal section visits cleanly (deduplicated, only when unlocked)
  const lastTrackedAdminSectionRef = useRef<string>('');
  useEffect(() => {
    if (!adminSession) return;
    if (lastTrackedAdminSectionRef.current === activeSection) return;
    lastTrackedAdminSectionRef.current = activeSection;
    recordActivity({
      source: 'admin',
      category: 'admin',
      action: `Opened Admin · ${SECTION_META[activeSection].label}`,
      details: SECTION_META[activeSection].title,
      actorName: 'Store Admin',
      actorId: 'ADMIN',
    });
  }, [activeSection, adminSession]);

  const handleLockAdmin = useCallback(
    (reason?: string) => {
      if (adminSession?.token) {
        void logoutAdminSession(adminSession.token);
      }
      recordActivity({
        source: 'admin',
        category: 'admin',
        action: 'Locked Admin Portal',
        details: reason || 'Admin session locked manually',
        actorName: adminSession?.email || 'Store Admin',
        actorId: 'ADMIN',
      });
      setAdminSession(null);
      setLockReason(reason || 'Admin Portal locked. Sign in with Email & Password or Fingerprint.');
    },
    [adminSession]
  );

  const handleUpdateAdminSession = useCallback((patch: Partial<AdminAuthSession>) => {
    setAdminSession((prev) => (prev ? { ...prev, ...patch } : prev));
  }, []);

  const handleQuickLogoutOtherDevices = useCallback(async () => {
    if (!adminSession?.token) return;
    try {
      const res = await logoutOtherAdminDevices(adminSession.token);
      if (res.ok && res.token) {
        setAdminSession((prev) =>
          prev ? { ...prev, token: res.token, expiresAt: res.expiresAt } : prev
        );
        recordActivity({
          source: 'admin',
          category: 'auth',
          action: 'Logged Out Other Admin Devices',
          details: 'Revoked all other Admin sessions globally via Supabase credential version bump',
          actorName: adminSession.email || 'Store Admin',
        });
        showToast('All other devices have been logged out immediately!');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to log out other devices.');
    }
  }, [adminSession, showToast]);

  // Real-time Session Enforcement Heartbeat:
  // If another device clicks "Log Out Other Devices" or changes password, kick this device out immediately!
  useEffect(() => {
    if (!adminSession?.token) return;
    let active = true;
    const checkNow = () => {
      if (!active || !adminSession?.token) return;
      void verifyAdminSession(adminSession.token).then((res) => {
        if (!active) return;
        if (res.revoked) {
          setAdminSession(null);
          setLockReason(
            'Your Admin session was logged out from another device. Please sign in again.'
          );
        }
      });
    };
    const intervalId = window.setInterval(checkNow, 20_000);
    const onFocus = () => checkNow();
    const onVis = () => {
      if (document.visibilityState === 'visible') checkNow();
    };
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      active = false;
      window.clearInterval(intervalId);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [adminSession?.token]);

  // Automatic inactivity lock when autoLockMinutes > 0
  useEffect(() => {
    if (!adminSession || !adminSession.autoLockMinutes || adminSession.autoLockMinutes <= 0) {
      return;
    }
    const timeoutMs = adminSession.autoLockMinutes * 60 * 1000;
    let timerId = window.setTimeout(() => {
      handleLockAdmin(
        `Admin Portal locked automatically after ${adminSession.autoLockMinutes} minutes of inactivity.`
      );
    }, timeoutMs);

    const resetTimer = () => {
      window.clearTimeout(timerId);
      timerId = window.setTimeout(() => {
        handleLockAdmin(
          `Admin Portal locked automatically after ${adminSession.autoLockMinutes} minutes of inactivity.`
        );
      }, timeoutMs);
    };

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'scroll'];
    events.forEach((ev) => window.addEventListener(ev, resetTimer, { passive: true }));
    return () => {
      window.clearTimeout(timerId);
      events.forEach((ev) => window.removeEventListener(ev, resetTimer));
    };
  }, [adminSession, handleLockAdmin]);

  // Derived Catalog & Metrics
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

  const customProductIds = useMemo(
    () => new Set(customProducts.map((p) => p.id)),
    [customProducts]
  );

  const customerById = useMemo(() => {
    const map = new Map<string, CustomerAccount>();
    for (const c of customers) map.set(c.id, c);
    return map;
  }, [customers]);

  const selectedOrder = useMemo(
    () => (selectedOrderId ? orders.find((o) => o.id === selectedOrderId) || null : null),
    [orders, selectedOrderId]
  );

  const countsByStage = useMemo(() => {
    const map: Record<OrderStatus, number> = {
      'Order Placed': 0,
      Confirmed: 0,
      Processing: 0,
      Shipping: 0,
      Done: 0,
    };
    for (const o of orders) {
      map[o.status] = (map[o.status] || 0) + 1;
    }
    return map;
  }, [orders]);

  const totalRevenueBase = useMemo(
    () => orders.reduce((sum, order) => sum + (Number(order.total) || 0), 0),
    [orders]
  );

  const avgOrderBase = orders.length > 0 ? totalRevenueBase / orders.length : 0;

  const orderProfitStats = useMemo(() => {
    const productMap = new Map(allProducts.map((p) => [p.id, p]));
    let costedRevenueBase = 0;
    let totalCostBase = 0;
    let costedItemsCount = 0;

    for (const order of orders) {
      for (const item of order.items || []) {
        const prod = productMap.get(item.productId);
        if (prod && typeof prod.costPrice === 'number' && prod.costPrice > 0) {
          const qty = Math.max(1, Number(item.quantity) || 1);
          costedRevenueBase += (Number(item.price) || 0) * qty;
          totalCostBase += prod.costPrice * qty;
          costedItemsCount += qty;
        }
      }
    }

    const netProfitBase = costedRevenueBase - totalCostBase;
    const marginPct =
      costedRevenueBase > 0 ? Math.round((netProfitBase / costedRevenueBase) * 1000) / 10 : null;

    return {
      costedItemsCount,
      costedRevenueBase,
      totalCostBase,
      netProfitBase,
      marginPct,
    };
  }, [orders, allProducts]);

  const inventoryStats = useMemo(() => {
    let soldOut = 0;
    let lowStock = 0;
    let totalUnits = 0;
    let valuationBase = 0;
    const attentionList: Product[] = [];

    for (const p of allProducts) {
      const qty = p.inStock ? Math.max(0, p.stockCount) : 0;
      totalUnits += qty;
      valuationBase += qty * p.price;
      if (qty === 0) {
        soldOut += 1;
        attentionList.push(p);
      } else if (qty <= 10) {
        lowStock += 1;
        attentionList.push(p);
      }
    }

    return {
      total: allProducts.length,
      soldOut,
      lowStock,
      inStock: allProducts.length - soldOut,
      totalUnits,
      valuationBase,
      attentionList: attentionList.slice(0, 6),
    };
  }, [allProducts]);

  const activeHeroAdsCount = useMemo(
    () => heroAds.filter((ad) => ad.active).length,
    [heroAds]
  );

  const restockWatchCountByProduct = useMemo(() => {
    const map: Record<string, number> = {};
    for (const list of Object.values(restockAlertsByCustomer)) {
      if (!Array.isArray(list)) continue;
      for (const pid of list) {
        map[pid] = (map[pid] || 0) + 1;
      }
    }
    return map;
  }, [restockAlertsByCustomer]);

  const filteredOrders = useMemo(() => {
    const q = orderSearchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (stageFilter !== 'all' && order.status !== stageFilter) return false;
      if (q) {
        const hitId = order.id.toLowerCase().includes(q);
        const hitCustId = order.customerId.toLowerCase().includes(q);
        const hitName = order.customerName.toLowerCase().includes(q);
        const hitPhone = order.phone.toLowerCase().includes(q);
        const hitEmail = (order.email || '').toLowerCase().includes(q);
        const hitItem = order.items.some((i) => i.name.toLowerCase().includes(q));
        if (!hitId && !hitCustId && !hitName && !hitPhone && !hitEmail && !hitItem) return false;
      }
      return true;
    });
  }, [orders, stageFilter, orderSearchQuery]);

  const navigateToStorefront = (path = '/') => {
    window.location.assign(path);
  };

  const handleUpdateOrderDeliveryFee = (orderId: string, nextDeliveryFeeBase: number) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    const safeFee = Math.max(0, Number(nextDeliveryFeeBase) || 0);
    const nextTotal = Math.max(0, target.subtotal - (target.discountAmount || 0) + safeFee);
    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId ? { ...o, deliveryFee: safeFee, total: nextTotal } : o
      )
    );
    recordActivity({
      source: 'admin',
      category: 'order',
      action: `Updated Delivery Fee · #${target.id}`,
      details: `Set delivery/transport fee to ${formatFCFA(safeFee, siteSettings.fcfaRate)} (New total: ${formatFCFA(nextTotal, siteSettings.fcfaRate)})`,
      actorName: 'Store Admin',
      actorId: 'ADMIN',
    });
    showToast(
      `Delivery / transport fee updated to ${
        safeFee === 0 ? 'Free' : formatFCFA(safeFee, siteSettings.fcfaRate)
      }`
    );
  };

  // Order Stage Handler
  const handleAdvanceOrderStatus = (orderId: string, nextStatus: OrderStatus) => {
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;

    const nowMs = Date.now();
    const nowTime = formatStepTimestamp(nowMs);
    const itemsSummary = target.items
      .map((item) => `${item.quantity}× ${item.name}`)
      .join(', ');

    const stageCopy: Record<
      Exclude<OrderStatus, 'Order Placed'>,
      { title: string; message: string }
    > = {
      Confirmed: {
        title: `Order #${target.id} Confirmed by Admin!`,
        message: `Great news, ${target.customerName}! Step 2 (Confirmed) is now marked for ${itemsSummary}. Your order is approved for Abidjan dispatch.`,
      },
      Processing: {
        title: `Order #${target.id} Is Now Processing`,
        message: `Step 3 (Processing) is marked! Our Abidjan hub specialists are completing factory-seal checks and packing for ${itemsSummary}.`,
      },
      Shipping: {
        title: `Order #${target.id} Is Shipping Now!`,
        message: `Step 4 (Shipping) is marked! Your courier is on the way to ${target.street}, ${target.city} with ${itemsSummary}.`,
      },
      Done: {
        title: `Order #${target.id} Delivered & Done!`,
        message: `Step 5 (Done) is marked! Your order (${itemsSummary}) is complete. Merci for shopping with ${siteSettings.storeName}!`,
      },
    };

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              status: nextStatus,
              timeline: {
                ...o.timeline,
                [nextStatus]: nowTime,
              },
            }
          : o
      )
    );

    if (nextStatus !== 'Order Placed') {
      const copy = stageCopy[nextStatus];
      setNotifications((prev) => [
        {
          id: `notif-${nowMs}-${Math.random().toString(36).slice(2, 6)}`,
          customerId: target.customerId,
          orderId: target.id,
          stage: nextStatus,
          title: copy.title,
          message: copy.message,
          time: nowTime,
          createdAt: nowMs,
          read: false,
          type: 'order',
        },
        ...prev,
      ]);
      void sendAdminPushNotification(adminSession?.token, {
        audience: 'customer',
        customerId: target.customerId,
        title: copy.title,
        body: copy.message,
        url: `/orders/${encodeURIComponent(target.id)}`,
        image: target.items[0]?.image,
        tag: `order-${target.id}-${nextStatus}`,
      });
    }

    recordActivity({
      source: 'admin',
      category: 'order',
      action: `Order #${target.id} → ${nextStatus}`,
      details: `Updated ${target.customerName} (${target.customerId}) order status to ${nextStatus}`,
      actorName: 'Store Admin',
      actorId: 'ADMIN',
    });

    showToast(`#${target.id} updated to ${nextStatus} · ${target.customerId} notified`);
  };

  // Helper: 2-way group sync so linking A -> [B, C] automatically links B <-> C <-> A
  const syncBidirectionalProductLinks = (
    savedId: string,
    nextLinkedIds: string[],
    prevLinkedIds: string[] = []
  ) => {
    const cleanNext = Array.from(new Set(nextLinkedIds.filter((id) => id && id !== savedId)));
    const removedIds = prevLinkedIds.filter((id) => id !== savedId && !cleanNext.includes(id));
    if (cleanNext.length === 0 && removedIds.length === 0) return;

    const fullCluster = Array.from(new Set([savedId, ...cleanNext]));
    const affectedIds = new Set<string>([...cleanNext, ...removedIds]);

    setCustomProducts((prev) => {
      let changed = false;
      const next = prev.map((p) => {
        if (!affectedIds.has(p.id)) return p;
        const existing = Array.isArray(p.linkedProductIds) ? p.linkedProductIds : [];
        let updatedLinks: string[];
        if (cleanNext.includes(p.id)) {
          updatedLinks = Array.from(new Set([...existing, ...fullCluster])).filter(
            (id) => id !== p.id
          );
        } else {
          updatedLinks = existing.filter((id) => id !== savedId);
        }
        const same =
          updatedLinks.length === existing.length &&
          updatedLinks.every((v, idx) => v === existing[idx]);
        if (same) return p;
        changed = true;
        return { ...p, linkedProductIds: updatedLinks };
      });
      if (changed) {
        writeStorage(STORAGE_KEYS.customProducts, next);
        pushKeyToSupabaseNow(STORAGE_KEYS.customProducts, next);
      }
      return changed ? next : prev;
    });

    // Also sync built-in catalog products via productOverrides when linked
    setProductOverrides((prev) => {
      let changed = false;
      const next = { ...prev };
      for (const targetId of affectedIds) {
        if (customProductIds.has(targetId)) continue;
        const baseProd = allProducts.find((p) => p.id === targetId);
        if (!baseProd) continue;
        const existing = Array.isArray(next[targetId]?.linkedProductIds)
          ? (next[targetId]?.linkedProductIds as string[])
          : Array.isArray(baseProd.linkedProductIds)
            ? baseProd.linkedProductIds
            : [];
        const updatedLinks = cleanNext.includes(targetId)
          ? Array.from(new Set([...existing, ...fullCluster])).filter((id) => id !== targetId)
          : existing.filter((id) => id !== savedId);
        const same =
          updatedLinks.length === existing.length &&
          updatedLinks.every((v, idx) => v === existing[idx]);
        if (!same) {
          changed = true;
          next[targetId] = { ...(next[targetId] || {}), linkedProductIds: updatedLinks };
        }
      }
      if (changed) {
        writeStorage(STORAGE_KEYS.productOverrides, next);
        pushKeyToSupabaseNow(STORAGE_KEYS.productOverrides, next);
      }
      return changed ? next : prev;
    });
  };

  // Product Create / Update / Delete Handlers
  const handleCreateProduct = (newProduct: Product) => {
    const nowMs = Date.now();
    const nowTime = formatStepTimestamp(nowMs);

    setCustomProducts((prev) => {
      const next = [newProduct, ...prev];
      writeStorage(STORAGE_KEYS.customProducts, next);
      pushKeyToSupabaseNow(STORAGE_KEYS.customProducts, next);
      return next;
    });
    if (Array.isArray(newProduct.linkedProductIds) && newProduct.linkedProductIds.length > 0) {
      syncBidirectionalProductLinks(newProduct.id, newProduct.linkedProductIds, []);
    }
    setDeletedProductIds((prev) => {
      if (!prev.includes(newProduct.id)) return prev;
      const next = prev.filter((id) => id !== newProduct.id);
      writeStorage(STORAGE_KEYS.deletedProductIds, next);
      pushKeyToSupabaseNow(STORAGE_KEYS.deletedProductIds, next);
      return next;
    });

    const fcfaPrice = formatFCFA(newProduct.price, siteSettings.fcfaRate);
    const badgeHeadline =
      newProduct.allocation === 'hot_deal'
        ? `Hot Deal Alert: ${newProduct.name}`
        : newProduct.allocation === 'new_arrival'
          ? `New Arrival: ${newProduct.name}`
          : newProduct.allocation === 'featured'
            ? `Featured Drop: ${newProduct.name}`
            : `New Product Added: ${newProduct.name}`;

    const badgeMessage =
      newProduct.allocation === 'hot_deal'
        ? `${newProduct.brand} just dropped on Hot Deals${
            newProduct.discountPercent ? ` at ${newProduct.discountPercent}% OFF` : ''
          }! Grab it now for ${fcfaPrice}.`
        : newProduct.allocation === 'new_arrival'
          ? `Just landed in New Arrivals from ${newProduct.brand} — ${
              newProduct.tagline || newProduct.keySpec
            }. Available now for ${fcfaPrice}.`
          : `${newProduct.brand} ${newProduct.name} (${
              newProduct.tagline || newProduct.keySpec
            }) is now live for ${fcfaPrice}.`;

    const newNotifications: NotificationItem[] = customers.map((customer, index) => ({
      id: `notif-${nowMs}-${index}-${Math.random().toString(36).slice(2, 6)}`,
      customerId: customer.id,
      productId: newProduct.id,
      productImage: newProduct.image,
      productName: newProduct.name,
      productPrice: newProduct.price,
      productOriginalPrice: newProduct.originalPrice,
      productDiscountPercent: newProduct.discountPercent,
      productBadge: newProduct.allocation,
      title: badgeHeadline,
      message: badgeMessage,
      time: nowTime,
      createdAt: nowMs,
      read: false,
      type: 'product',
    }));

    setNotifications((prev) => [...newNotifications, ...prev]);
    void sendAdminPushNotification(adminSession?.token, {
      audience: 'customers',
      title: badgeHeadline,
      body: badgeMessage,
      url: `/product/${encodeURIComponent(newProduct.id)}`,
      image: newProduct.image,
      tag: `product-${newProduct.id}`,
    });
    const buildProductIndexNowUrls = (prod: Pick<Product, 'id' | 'name' | 'category' | 'brand'>): string[] => {
      const urls = [buildProductSeoPath(prod), '/all-products', '/'];
      if (prod.category) {
        urls.push(`/category/${encodeURIComponent(String(prod.category))}`);
      }
      const brandClean = String(prod.brand || '').trim();
      if (brandClean && brandClean.toLowerCase() !== 'unbranded') {
        const brandSlug = brandClean.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        if (brandSlug) urls.push(`/brand/${encodeURIComponent(brandSlug)}`);
      }
      return urls;
    };

    if (adminSession?.token) {
      void pingIndexNow(adminSession.token, { urls: buildProductIndexNowUrls(newProduct) });
    }
    recordActivity({
      source: 'admin',
      category: 'product',
      action: 'Published New Product',
      details: `${newProduct.brand} ${newProduct.name} (${fcfaPrice})`,
      actorName: 'Store Admin',
      actorId: 'ADMIN',
    });
    showToast(`Published "${newProduct.name}" · Shoppers & search engines notified!`);
  };

  const collectExclusiveCloudinaryImages = (
    candidateUrls: string[],
    excludeProductId: string,
    keepUrls: string[] = []
  ): string[] => {
    const keepSet = new Set(keepUrls.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(Boolean));
    const usedElsewhere = new Set<string>();
    for (const prod of allProducts) {
      if (prod.id === excludeProductId) continue;
      if (prod.image) usedElsewhere.add(prod.image.trim());
      if (Array.isArray(prod.gallery)) {
        for (const g of prod.gallery) {
          if (typeof g === 'string' && g.trim()) usedElsewhere.add(g.trim());
        }
      }
    }
    return Array.from(
      new Set(
        candidateUrls
          .map((u) => (typeof u === 'string' ? u.trim() : ''))
          .filter((u) => isCloudinaryAssetUrl(u) && !keepSet.has(u) && !usedElsewhere.has(u))
      )
    );
  };

  const handleUpdateProduct = (productId: string, updated: Product) => {
    const previousProd = allProducts.find((p) => p.id === productId);
    const prevLinkedIds = Array.isArray(previousProd?.linkedProductIds)
      ? previousProd.linkedProductIds
      : [];
    const nextLinkedIds = Array.isArray(updated.linkedProductIds)
      ? updated.linkedProductIds
      : [];

    if (customProductIds.has(productId)) {
      setCustomProducts((prev) => {
        const next = prev.map((p) => (p.id === productId ? updated : p));
        writeStorage(STORAGE_KEYS.customProducts, next);
        pushKeyToSupabaseNow(STORAGE_KEYS.customProducts, next);
        return next;
      });
    } else {
      setProductOverrides((prev) => {
        const next = { ...prev, [productId]: updated };
        writeStorage(STORAGE_KEYS.productOverrides, next);
        pushKeyToSupabaseNow(STORAGE_KEYS.productOverrides, next);
        return next;
      });
    }
    syncBidirectionalProductLinks(productId, nextLinkedIds, prevLinkedIds);
    setStockOverrides((prev) => ({
      ...prev,
      [productId]: updated.inStock && updated.stockCount > 0,
    }));
    setStockQuantities((prev) => ({
      ...prev,
      [productId]: updated.inStock ? Math.max(0, updated.stockCount) : 0,
    }));

    // Automatically remove any replaced/removed Cloudinary photos that no other product references
    if (previousProd && adminSession?.token) {
      const prevUrls = [previousProd.image, ...(previousProd.gallery || [])];
      const nextUrls = [updated.image, ...(updated.gallery || [])];
      const orphanedUrls = collectExclusiveCloudinaryImages(prevUrls, productId, nextUrls);
      if (orphanedUrls.length > 0) {
        void deleteCloudinaryImages(orphanedUrls, adminSession.token);
      }
    }

    if (adminSession?.token) {
      const updateUrls = [buildProductSeoPath(updated), '/all-products', '/'];
      if (updated.category) updateUrls.push(`/category/${encodeURIComponent(String(updated.category))}`);
      const brandSlug = String(updated.brand || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      if (brandSlug && brandSlug !== 'unbranded') updateUrls.push(`/brand/${encodeURIComponent(brandSlug)}`);
      void pingIndexNow(adminSession.token, { urls: updateUrls });
    }

    recordActivity({
      source: 'admin',
      category: 'product',
      action: 'Updated Product',
      details: `${updated.brand} ${updated.name} (${formatFCFA(updated.price, siteSettings.fcfaRate)} · ${updated.stockCount} in stock)`,
      actorName: 'Store Admin',
      actorId: 'ADMIN',
    });
    showToast(`Saved updates to "${updated.name}"`);
  };

  const handleDeleteCustomProduct = (productId: string) => {
    const target = allProducts.find((p) => p.id === productId);
    const isCustom = customProductIds.has(productId);
    if (isCustom) {
      setCustomProducts((prev) => {
        const next = prev.filter((p) => p.id !== productId);
        writeStorage(STORAGE_KEYS.customProducts, next);
        pushKeyToSupabaseNow(STORAGE_KEYS.customProducts, next);
        return next;
      });
    } else {
      setDeletedProductIds((prev) => {
        if (prev.includes(productId)) return prev;
        const next = [...prev, productId];
        writeStorage(STORAGE_KEYS.deletedProductIds, next);
        pushKeyToSupabaseNow(STORAGE_KEYS.deletedProductIds, next);
        return next;
      });
    }
    setProductOverrides((prev) => {
      if (!Object.prototype.hasOwnProperty.call(prev, productId)) return prev;
      const next = { ...prev };
      delete next[productId];
      writeStorage(STORAGE_KEYS.productOverrides, next);
      pushKeyToSupabaseNow(STORAGE_KEYS.productOverrides, next);
      return next;
    });
    if (target) {
      const exclusiveCloudUrls = collectExclusiveCloudinaryImages(
        [target.image, ...(target.gallery || [])],
        productId
      );
      recordActivity({
        source: 'admin',
        category: 'product',
        action: 'Deleted Product',
        details: `Removed ${target.brand} ${target.name} from catalog`,
        actorName: 'Store Admin',
        actorId: 'ADMIN',
      });
      showToast(`Removed "${target.name}" from live catalog`);

      if (adminSession?.token) {
        const deletedUrls = [buildProductSeoPath(target), '/all-products', '/'];
        if (target.category) deletedUrls.push(`/category/${encodeURIComponent(String(target.category))}`);
        void pingIndexNow(adminSession.token, { urls: deletedUrls });
      }
      if (exclusiveCloudUrls.length > 0 && adminSession?.token) {
        void deleteCloudinaryImages(exclusiveCloudUrls, adminSession.token).then((result) => {
          if (result.ok && result.deletedCount > 0) {
            showToast(
              `Removed "${target.name}" · ${result.deletedCount} image${
                result.deletedCount === 1 ? '' : 's'
              } deleted from Cloudinary`
            );
          }
        });
      }
    }
  };

  // Bulk Category & Sub-Category Transfer Handler (Moves 1..N selected products in one click)
  const handleBulkTransferCategory = (
    productIds: string[],
    targetCategory: CategoryInfo,
    targetSubCategory?: { slug: string; name: string } | null
  ) => {
    if (productIds.length === 0) return;
    const idSet = new Set(productIds);
    const productLookup = new Map(allProducts.map((p) => [p.id, p]));

    const buildUpdatedSpecs = (specs: { label: string; value: string }[] = []) => {
      const filtered = specs.filter((s) => {
        const l = s.label.toLowerCase();
        return l !== 'category' && l !== 'sub-category';
      });
      const out = [...filtered, { label: 'Category', value: targetCategory.name }];
      if (targetSubCategory) {
        out.push({ label: 'Sub-Category', value: targetSubCategory.name });
      }
      return out;
    };

    const customTargets = productIds.filter((id) => customProductIds.has(id));
    const builtInTargets = productIds.filter((id) => !customProductIds.has(id));

    if (customTargets.length > 0) {
      setCustomProducts((prev) => {
        const next = prev.map((p) =>
          idSet.has(p.id)
            ? {
                ...p,
                category: targetCategory.slug,
                categoryName: targetCategory.name,
                subCategory: targetSubCategory ? targetSubCategory.slug : undefined,
                subCategoryName: targetSubCategory ? targetSubCategory.name : undefined,
                specs: buildUpdatedSpecs(p.specs),
              }
            : p
        );
        writeStorage(STORAGE_KEYS.customProducts, next);
        return next;
      });
    }

    if (builtInTargets.length > 0) {
      setProductOverrides((prev) => {
        const next = { ...prev };
        for (const id of builtInTargets) {
          const current = productLookup.get(id);
          next[id] = {
            ...(prev[id] || {}),
            category: targetCategory.slug,
            categoryName: targetCategory.name,
            subCategory: targetSubCategory ? targetSubCategory.slug : undefined,
            subCategoryName: targetSubCategory ? targetSubCategory.name : undefined,
            specs: buildUpdatedSpecs(current?.specs || prev[id]?.specs || []),
          };
        }
        writeStorage(STORAGE_KEYS.productOverrides, next);
        return next;
      });
    }

    const destLabel = targetSubCategory
      ? `${targetCategory.name} › ${targetSubCategory.name}`
      : targetCategory.name;

    recordActivity({
      source: 'admin',
      category: 'product',
      action: `Bulk Transferred ${productIds.length} ${productIds.length === 1 ? 'Product' : 'Products'}`,
      details: `Moved ${productIds.length} items to ${destLabel}`,
      actorName: 'Store Admin',
      actorId: 'ADMIN',
    });
    showToast(
      `Transferred ${productIds.length} ${productIds.length === 1 ? 'product' : 'products'} to "${destLabel}"`
    );
  };

  // Stock Management Handlers
  const triggerRestockNotifications = (product: Product) => {
    const nowMs = Date.now();
    const nowTime = formatStepTimestamp(nowMs);
    const subscribedCustomerIds = customers
      .map((c) => c.id)
      .filter((cid) => (restockAlertsByCustomer[cid] ?? []).includes(product.id));

    if (subscribedCustomerIds.length > 0) {
      const restockNotifications: NotificationItem[] = subscribedCustomerIds.map((cid, idx) => ({
        id: `notif-${nowMs}-restock-${idx}-${Math.random().toString(36).slice(2, 6)}`,
        customerId: cid,
        productId: product.id,
        productImage: product.image,
        productName: product.name,
        productPrice: product.price,
        productOriginalPrice: product.originalPrice,
        productDiscountPercent: product.discountPercent,
        productBadge: product.allocation,
        title: `Back in Stock: ${product.name}`,
        message: `Good news! ${product.brand} ${product.name} is back in stock now for ${formatFCFA(
          product.price,
          siteSettings.fcfaRate
        )}. Order before it sells out again.`,
        time: nowTime,
        createdAt: nowMs,
        read: false,
        type: 'product',
      }));

      setNotifications((prev) => [...restockNotifications, ...prev]);
      void sendAdminPushNotification(adminSession?.token, {
        audience: 'customers_list',
        customerIds: subscribedCustomerIds,
        title: `Back in Stock: ${product.name}`,
        body: `Good news! ${product.brand} ${product.name} is back in stock now for ${formatFCFA(
          product.price,
          siteSettings.fcfaRate
        )}.`,
        url: `/product/${encodeURIComponent(product.id)}`,
        image: product.image,
        tag: `restock-${product.id}-${nowMs}`,
      });
      setRestockAlertsByCustomer((prev) => {
        const updated: Record<string, string[]> = { ...prev };
        for (const cid of subscribedCustomerIds) {
          updated[cid] = (updated[cid] ?? []).filter((id) => id !== product.id);
        }
        return updated;
      });
    }

    return subscribedCustomerIds.length;
  };

  const handleSetProductStockQty = (product: Product, nextQty: number) => {
    const cleanQty = Math.max(0, Math.floor(nextQty));
    const wasOutOfStock = !product.inStock || product.stockCount <= 0;

    setStockQuantities((prev) => ({ ...prev, [product.id]: cleanQty }));
    setStockOverrides((prev) => ({ ...prev, [product.id]: cleanQty > 0 }));

    if (wasOutOfStock && cleanQty > 0) {
      const notified = triggerRestockNotifications(product);
      showToast(
        notified > 0
          ? `Restocked "${product.name}" (${cleanQty} units) · Notified ${notified} waiting ${
              notified === 1 ? 'client' : 'clients'
            }`
          : `Restocked "${product.name}" to ${cleanQty} units`
      );
    } else if (cleanQty === 0) {
      showToast(`"${product.name}" set to 0 units · Moved to Unavailable`);
    } else {
      showToast(`Updated "${product.name}" stock to ${cleanQty} units`);
    }
  };

  const handleToggleProductStock = (product: Product, makeInStock: boolean) => {
    handleSetProductStockQty(product, makeInStock ? Math.max(product.stockCount, 20) : 0);
  };

  const handleUpdateProductCostAndPrice = (
    product: Product,
    updates: { costPrice?: number | null; price?: number }
  ) => {
    const nextProduct: Product = {
      ...product,
      ...(updates.costPrice === null
        ? { costPrice: undefined }
        : typeof updates.costPrice === 'number'
          ? { costPrice: updates.costPrice }
          : {}),
      ...(typeof updates.price === 'number' && updates.price > 0
        ? { price: updates.price }
        : {}),
    };

    if (customProductIds.has(product.id)) {
      setCustomProducts((prev) => {
        const next = prev.map((p) => (p.id === product.id ? nextProduct : p));
        writeStorage(STORAGE_KEYS.customProducts, next);
        pushKeyToSupabaseNow(STORAGE_KEYS.customProducts, next);
        return next;
      });
    } else {
      setProductOverrides((prev) => {
        const existingOverride = prev[product.id] || {};
        const mergedOverride: Partial<Product> = {
          ...existingOverride,
          ...(updates.costPrice === null
            ? { costPrice: undefined }
            : typeof updates.costPrice === 'number'
              ? { costPrice: updates.costPrice }
              : {}),
          ...(typeof updates.price === 'number' && updates.price > 0
            ? { price: updates.price }
            : {}),
        };
        const next = { ...prev, [product.id]: mergedOverride };
        writeStorage(STORAGE_KEYS.productOverrides, next);
        pushKeyToSupabaseNow(STORAGE_KEYS.productOverrides, next);
        return next;
      });
    }

    const costLabel =
      typeof nextProduct.costPrice === 'number' && nextProduct.costPrice > 0
        ? `Cost ${formatFCFA(nextProduct.costPrice, siteSettings.fcfaRate)}`
        : 'Cost cleared';
    const sellLabel = `Sell ${formatFCFA(nextProduct.price, siteSettings.fcfaRate)}`;
    showToast(`Saved "${product.name}" · ${costLabel} · ${sellLabel}`);
  };

  const handleBulkRestockLowStock = () => {
    const targets = allProducts.filter((p) => !p.inStock || p.stockCount <= 10);
    if (targets.length === 0) return;
    const qtyPatch: Record<string, number> = {};
    const boolPatch: Record<string, boolean> = {};
    let totalNotified = 0;

    for (const p of targets) {
      const wasOut = !p.inStock || p.stockCount <= 0;
      const nextQty = wasOut ? 20 : p.stockCount + 20;
      qtyPatch[p.id] = nextQty;
      boolPatch[p.id] = true;
      if (wasOut) {
        totalNotified += triggerRestockNotifications(p);
      }
    }

    setStockQuantities((prev) => ({ ...prev, ...qtyPatch }));
    setStockOverrides((prev) => ({ ...prev, ...boolPatch }));
    showToast(
      totalNotified > 0
        ? `Replenished ${targets.length} low/sold-out SKUs (+20 units) · ${totalNotified} restock alerts sent`
        : `Replenished ${targets.length} low/sold-out SKUs (+20 units each)`
    );
  };

  // Brand Handlers
  const handleSaveBrand = (brand: BrandInfo, originalName?: string) => {
    setManagedBrands((prev) => {
      let next: BrandInfo[];
      if (originalName) {
        next = prev.map((b) => (b.name === originalName ? brand : b));
      } else {
        const exists = prev.some((b) => b.name.toLowerCase() === brand.name.toLowerCase());
        next = exists
          ? prev.map((b) => (b.name.toLowerCase() === brand.name.toLowerCase() ? brand : b))
          : [brand, ...prev];
      }
      writeStorage(STORAGE_KEYS.brands, next);
      return next;
    });
    showToast(originalName ? `Updated brand "${brand.name}"` : `Added brand "${brand.name}"`);
  };

  const handleDeleteBrand = (brandName: string) => {
    setManagedBrands((prev) => {
      const next = prev.filter((b) => b.name !== brandName);
      writeStorage(STORAGE_KEYS.brands, next);
      return next;
    });
    showToast(`Removed brand "${brandName}"`);
  };

  // Category Handlers
  const handleSaveCategory = (category: CategoryInfo, originalSlug?: string) => {
    setManagedCategories((prev) => {
      let next: CategoryInfo[];
      if (originalSlug) {
        next = prev.map((c) => (c.slug === originalSlug ? category : c));
      } else {
        const exists = prev.some((c) => c.slug === category.slug);
        next = exists
          ? prev.map((c) => (c.slug === category.slug ? category : c))
          : [category, ...prev];
      }
      writeStorage(STORAGE_KEYS.categories, next);
      return next;
    });
    showToast(
      originalSlug ? `Updated category "${category.name}"` : `Added category "${category.name}"`
    );
  };

  const handleDeleteCategory = (slug: string) => {
    const target = managedCategories.find((c) => c.slug === slug);
    setManagedCategories((prev) => {
      const next = prev.filter((c) => c.slug !== slug);
      writeStorage(STORAGE_KEYS.categories, next);
      return next;
    });
    if (target) showToast(`Removed category "${target.name}"`);
  };

  // Hero Ads Handlers
  const handleSaveHeroAd = (ad: HeroAdItem) => {
    setHeroAds((prev) => {
      const exists = prev.some((item) => item.id === ad.id);
      const next = exists ? prev.map((item) => (item.id === ad.id ? ad : item)) : [ad, ...prev];
      writeStorage(STORAGE_KEYS.heroAds, next);
      return next;
    });
    showToast(`Saved Hero Short Ad "${ad.headline}" — synced live!`);
  };

  const handleToggleHeroAdActive = (id: string) => {
    setHeroAds((prev) => {
      const next = prev.map((ad) => (ad.id === id ? { ...ad, active: !ad.active } : ad));
      writeStorage(STORAGE_KEYS.heroAds, next);
      return next;
    });
    showToast('Updated Hero Banner ad playback state');
  };

  const handleDeleteHeroAd = (id: string) => {
    setHeroAds((prev) => {
      const next = prev.filter((ad) => ad.id !== id);
      writeStorage(STORAGE_KEYS.heroAds, next);
      return next;
    });
    showToast('Removed Hero Banner ad');
  };

  const handleMoveHeroAd = (id: string, dir: 'up' | 'down') => {
    setHeroAds((prev) => {
      const idx = prev.findIndex((a) => a.id === id);
      if (idx === -1) return prev;
      const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  // Brand Section Handlers (Create / Edit / Toggle / Reorder / Delete)
  const handleSaveBrandSection = (section: CustomBrandSection, isEdit: boolean) => {
    setBrandSections((prev) =>
      isEdit ? prev.map((s) => (s.id === section.id ? section : s)) : [...prev, section]
    );
    recordActivity({
      source: 'admin',
      category: 'admin',
      action: isEdit ? 'Updated Home Brand Section' : 'Published Home Brand Section',
      details: `${section.brand} — "${section.title}" (${section.banners?.length || 1} banner${
        (section.banners?.length || 1) === 1 ? '' : 's'
      }, 2 products/row)`,
      actorName: 'Store Admin',
      actorId: 'ADMIN',
    });
    showToast(
      isEdit
        ? `Updated "${section.title}" on Home page`
        : `Published "${section.title}" to Home page`
    );
  };

  const handleToggleBrandSectionActive = (sectionId: string) => {
    const target = brandSections.find((s) => s.id === sectionId);
    setBrandSections((prev) =>
      prev.map((s) => (s.id === sectionId ? { ...s, active: s.active === false } : s))
    );
    if (target) {
      showToast(
        target.active === false
          ? `"${target.title}" is now visible on Home page`
          : `"${target.title}" hidden from Home page`
      );
    }
  };

  const handleDeleteBrandSection = (sectionId: string) => {
    const target = brandSections.find((s) => s.id === sectionId);
    setBrandSections((prev) => prev.filter((s) => s.id !== sectionId));
    if (target) {
      showToast(`Removed "${target.title}" from Home page`);
    }
  };

  const handleMoveBrandSection = (sectionId: string, direction: 'up' | 'down') => {
    setBrandSections((prev) => {
      const idx = prev.findIndex((s) => s.id === sectionId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return copy;
    });
  };

  // Reviews Moderation Handlers
  const handleUpdateReviewStatus = (reviewId: string, status: ReviewStatus) => {
    const target = managedReviews.find((r) => r.id === reviewId);
    setManagedReviews((prev) =>
      prev.map((r) => (r.id === reviewId ? { ...r, status } : r))
    );
    if (target) {
      recordActivity({
        source: 'admin',
        category: 'review',
        action: `Review Marked ${status.charAt(0).toUpperCase() + status.slice(1)}`,
        details: `${target.author}'s ${target.rating}★ review on ${target.productName}`,
        actorName: 'Store Admin',
        actorId: 'ADMIN',
      });
      showToast(`Review by ${target.author} marked ${status}`);
    }
  };

  const handleReplyReview = (reviewId: string, replyText: string) => {
    const target = managedReviews.find((r) => r.id === reviewId);
    const today = new Date().toISOString().slice(0, 10);
    setManagedReviews((prev) =>
      prev.map((r) =>
        r.id === reviewId
          ? {
              ...r,
              adminReply: replyText.trim() || undefined,
              adminReplyDate: replyText.trim() ? today : undefined,
            }
          : r
      )
    );
    if (target) {
      recordActivity({
        source: 'admin',
        category: 'review',
        action: replyText.trim() ? 'Posted Official Review Reply' : 'Removed Review Reply',
        details: `On ${target.author}'s review for ${target.productName}`,
        actorName: 'Store Admin',
        actorId: 'ADMIN',
      });
      showToast(replyText.trim() ? 'Official store reply published' : 'Store reply removed');
    }
  };

  const handleDeleteReview = (reviewId: string) => {
    const target = managedReviews.find((r) => r.id === reviewId);
    setManagedReviews((prev) => prev.filter((r) => r.id !== reviewId));
    if (target) {
      recordActivity({
        source: 'admin',
        category: 'review',
        action: 'Deleted Review',
        details: `Deleted ${target.author}'s ${target.rating}★ review on ${target.productName}`,
        actorName: 'Store Admin',
        actorId: 'ADMIN',
      });
      showToast(`Deleted review by ${target.author}`);
    }
  };

  const handleCreateVerifiedReview = (input: {
    productId: string;
    author: string;
    rating: number;
    comment: string;
    status: ReviewStatus;
  }) => {
    const prod = allProducts.find((p) => p.id === input.productId);
    if (!prod) return;
    const now = Date.now();
    const created: ManagedReview = {
      id: `rev-admin-${now}-${Math.random().toString(36).slice(2, 6)}`,
      productId: prod.id,
      productName: prod.name,
      productBrand: prod.brand,
      productImage: prod.image,
      author: input.author.trim(),
      rating: input.rating,
      date: new Date(now).toISOString().slice(0, 10),
      comment: input.comment.trim(),
      status: input.status,
      createdAt: now,
    };
    setManagedReviews((prev) => [created, ...prev]);
    recordActivity({
      source: 'admin',
      category: 'review',
      action: 'Added Verified Review',
      details: `${created.rating}★ by ${created.author} on ${prod.brand} ${prod.name}`,
      actorName: 'Store Admin',
      actorId: 'ADMIN',
    });
    showToast(`Added verified review for "${prod.name}"`);
  };

  // Activity Log Controls
  const handleRefreshActivityLogs = useCallback(() => {
    setActivityLogs(loadActivityLogs());
    showToast('Activity log refreshed');
  }, [showToast]);

  const handleClearActivityLogs = () => {
    clearActivityLogs();
    setActivityLogs([]);
    showToast('Activity log cleared');
  };

  // Settings Save Handler (writes immediately so cloud sync fires without waiting for next render)
  const handleSaveSiteSettings = (next: SiteSettings) => {
    writeStorage(STORAGE_KEYS.siteSettings, next);
    setSiteSettings(next);
    recordActivity({
      source: 'admin',
      category: 'admin',
      action: 'Saved Storefront Settings',
      details: `Updated settings for ${next.storeName} (${next.currencySymbol || 'FCFA'} · ${next.country})`,
      actorName: 'Store Admin',
      actorId: 'ADMIN',
    });
  };

  // Sync browser URL + page title live for every Admin section, order, receipt, or customer view
  const activeOrderParam =
    activeSection === 'orders'
      ? selectedOrderId
      : activeSection === 'receipts'
        ? initialReceiptOrderId
        : null;

  useEffect(() => {
    const liveName = (siteSettings.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
    const meta = SECTION_META[activeSection];
    if (activeSection === 'orders' && selectedOrderId) {
      document.title = `Order #${selectedOrderId} — ${liveName} Admin`;
    } else if (activeSection === 'receipts' && initialReceiptOrderId) {
      document.title = `Receipt #${initialReceiptOrderId} — ${liveName} Admin`;
    } else if (activeSection === 'customers' && selectedCustomerId) {
      const cust = customers.find((c) => c.id === selectedCustomerId);
      document.title = `${cust?.fullName || selectedCustomerId} — ${liveName} Admin`;
    } else {
      document.title = `${meta.label} — ${liveName} Admin`;
    }
  }, [
    siteSettings.storeName,
    activeSection,
    selectedOrderId,
    initialReceiptOrderId,
    selectedCustomerId,
    customers,
  ]);

  useEffect(() => {
    syncAdminHistory(
      {
        tab: activeSection,
        orderId: activeOrderParam,
        customerId: activeSection === 'customers' ? selectedCustomerId : null,
      },
      'replace'
    );
    // Normalize initial admin URL once on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const handlePopState = () => {
      const parsed = parseAdminUrlParams(window.location.search, window.location.pathname);
      setActiveSection(parsed.tab);
      setSelectedOrderId(parsed.orderId);
      setInitialReceiptOrderId(parsed.receiptOrderId);
      setSelectedCustomerId(parsed.customerId);
      setSidebarOpen(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleCopyAdminLink = async () => {
    const ok = await copyTextToClipboard(window.location.href);
    if (ok) {
      setAdminLinkCopied(true);
      showToast('Direct page link copied to clipboard');
      setTimeout(() => setAdminLinkCopied(false), 2000);
    }
  };

  // Navigation Helpers with History Stack + Live Browser URL Sync
  const selectSection = (
    id: AdminSectionId,
    opts?: {
      openCreateProduct?: boolean;
      initialProductName?: string;
      initialProductSearch?: string;
      preserveDraft?: boolean;
      skipHistory?: boolean;
    }
  ) => {
    if (!opts?.skipHistory && id !== activeSection) {
      setSectionHistory((prev) => [...prev.slice(-14), activeSection]);
    }
    setActiveSection(id);
    setSelectedOrderId(null);
    setInitialReceiptOrderId(null);
    setSelectedCustomerId(null);
    if (!opts?.preserveDraft) {
      setReturnToProductMode(null);
      if (id !== 'products') {
        setPendingProductDraft(null);
      }
    }
    if (id === 'products') {
      if (!opts?.preserveDraft) {
        setPendingProductDraft(null);
      }
      setProductsInitialMode(opts?.openCreateProduct ? 'create' : 'list');
      setProductsInitialName(opts?.initialProductName ?? '');
      setProductsInitialSearch(opts?.initialProductSearch ?? '');
      setProductsStudioKey((k) => k + 1);
    }
    if (id === 'brands' && !opts?.preserveDraft) {
      setBrandsInitialMode('list');
      setBrandsStudioKey((k) => k + 1);
    }
    if (id === 'categories' && !opts?.preserveDraft) {
      setCategoriesInitialMode('list');
      setCategoriesInitialEditSlug(null);
      setCategoriesFocusSub(false);
      setCategoriesStudioKey((k) => k + 1);
    }
    syncAdminHistory({ tab: id }, 'push');
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Instant Round-Trip Helpers: Product Studio -> Create Brand / Category / Sub-Category -> Return to Product Studio
  const handleQuickAddBrandFromProduct = (draft: ProductFormDraft) => {
    setPendingProductDraft(draft);
    setReturnToProductMode('brand');
    setBrandsInitialMode('create');
    setBrandsStudioKey((k) => k + 1);
    setSectionHistory((prev) => [...prev.slice(-14), 'products']);
    setActiveSection('brands');
    syncAdminHistory({ tab: 'brands' }, 'push');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAddCategoryFromProduct = (draft: ProductFormDraft) => {
    setPendingProductDraft(draft);
    setReturnToProductMode('category');
    setCategoriesInitialMode('create');
    setCategoriesInitialEditSlug(null);
    setCategoriesFocusSub(false);
    setCategoriesStudioKey((k) => k + 1);
    setSectionHistory((prev) => [...prev.slice(-14), 'products']);
    setActiveSection('categories');
    syncAdminHistory({ tab: 'categories' }, 'push');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickAddSubCategoryFromProduct = (
    draft: ProductFormDraft,
    categorySlug: string
  ) => {
    setPendingProductDraft(draft);
    setReturnToProductMode('subcategory');
    setCategoriesInitialMode('edit');
    setCategoriesInitialEditSlug(categorySlug);
    setCategoriesFocusSub(true);
    setCategoriesStudioKey((k) => k + 1);
    setSectionHistory((prev) => [...prev.slice(-14), 'products']);
    setActiveSection('categories');
    syncAdminHistory({ tab: 'categories' }, 'push');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReturnToProductFromBrand = (createdBrandName?: string) => {
    setPendingProductDraft((prev) => {
      if (!prev) return null;
      if (!createdBrandName) {
        return { ...prev, returnBannerMessage: undefined };
      }
      return {
        ...prev,
        prodBrand: createdBrandName,
        prodSku: prev.editingProductId
          ? prev.prodSku
          : generateStructuredSKU(createdBrandName, prev.prodCategory),
        returnBannerMessage: `Brand "${createdBrandName}" created & selected — continue adding your product!`,
      };
    });
    setReturnToProductMode(null);
    setBrandsInitialMode('list');
    setSectionHistory((prev) =>
      prev[prev.length - 1] === 'products' ? prev.slice(0, -1) : prev
    );
    setActiveSection('products');
    setProductsInitialMode('create');
    setProductsStudioKey((k) => k + 1);
    syncAdminHistory({ tab: 'products' }, 'push');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReturnToProductFromCategory = (
    savedCategorySlug?: string,
    latestSubCategorySlug?: string
  ) => {
    const modeWas = returnToProductMode;
    setPendingProductDraft((prev) => {
      if (!prev) return null;
      if (!savedCategorySlug) {
        return { ...prev, returnBannerMessage: undefined };
      }
      const nextCat = savedCategorySlug;
      const nextSub = latestSubCategorySlug ?? (nextCat === prev.prodCategory ? prev.prodSubCategory : '');
      const nextTpl = prev.manualTemplateOverride
        ? prev.specTemplateId
        : detectProductSpecTemplate(prev.prodName, nextCat, nextSub);
      return {
        ...prev,
        prodCategory: nextCat,
        prodSubCategory: nextSub,
        specTemplateId: nextTpl,
        prodSku: prev.editingProductId
          ? prev.prodSku
          : generateStructuredSKU(prev.prodBrand, nextCat),
        returnBannerMessage:
          modeWas === 'subcategory'
            ? 'Sub-category saved & selected — continue adding your product!'
            : 'New category created & selected — continue adding your product!',
      };
    });
    setReturnToProductMode(null);
    setCategoriesInitialMode('list');
    setCategoriesInitialEditSlug(null);
    setCategoriesFocusSub(false);
    setSectionHistory((prev) =>
      prev[prev.length - 1] === 'products' ? prev.slice(0, -1) : prev
    );
    setActiveSection('products');
    setProductsInitialMode('create');
    setProductsStudioKey((k) => k + 1);
    syncAdminHistory({ tab: 'products' }, 'push');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openOrderDetail = (orderId: string) => {
    if (activeSection !== 'orders') {
      setSectionHistory((prev) => [...prev.slice(-14), activeSection]);
    }
    setSelectedOrderId(orderId);
    setActiveSection('orders');
    syncAdminHistory({ tab: 'orders', orderId }, 'push');
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openReceiptByOrderId = (orderId: string) => {
    if (activeSection !== 'receipts') {
      setSectionHistory((prev) => [...prev.slice(-14), activeSection]);
    }
    setInitialReceiptOrderId(orderId);
    setActiveSection('receipts');
    syncAdminHistory({ tab: 'receipts', orderId }, 'push');
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openCustomerProfile = (customerId: string) => {
    if (activeSection !== 'customers') {
      setSectionHistory((prev) => [...prev.slice(-14), activeSection]);
    }
    setSelectedCustomerId(customerId);
    setActiveSection('customers');
    syncAdminHistory({ tab: 'customers', customerId }, 'push');
    setSidebarOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSelectCustomer = (customerId: string | null) => {
    setSelectedCustomerId(customerId);
    syncAdminHistory({ tab: 'customers', customerId }, 'push');
  };

  const handleAdminBack = () => {
    if (returnToProductMode === 'brand' && activeSection === 'brands') {
      handleReturnToProductFromBrand();
      return;
    }
    if (
      (returnToProductMode === 'category' || returnToProductMode === 'subcategory') &&
      activeSection === 'categories'
    ) {
      handleReturnToProductFromCategory();
      return;
    }
    if (activeSection === 'orders' && selectedOrder) {
      setSelectedOrderId(null);
      syncAdminHistory({ tab: 'orders' }, 'push');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (activeSection === 'receipts' && initialReceiptOrderId) {
      setInitialReceiptOrderId(null);
      syncAdminHistory({ tab: 'receipts' }, 'push');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (activeSection === 'customers' && selectedCustomerId) {
      setSelectedCustomerId(null);
      syncAdminHistory({ tab: 'customers' }, 'push');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (sectionHistory.length > 0) {
      const prevSection = sectionHistory[sectionHistory.length - 1];
      setSectionHistory((prev) => prev.slice(0, -1));
      selectSection(prevSection, { skipHistory: true });
      return;
    }
    if (activeSection !== 'overview') {
      selectSection('overview', { skipHistory: true });
      return;
    }
    navigateToStorefront('/');
  };

  const selectedCustomerObj = useMemo(
    () => (selectedCustomerId ? customers.find((c) => c.id === selectedCustomerId) || null : null),
    [customers, selectedCustomerId]
  );

  const backButtonLabel =
    returnToProductMode && (activeSection === 'brands' || activeSection === 'categories')
      ? 'Product Draft'
      : activeSection === 'orders' && selectedOrder
      ? 'Orders'
      : activeSection === 'receipts' && initialReceiptOrderId
        ? 'Receipts'
        : activeSection === 'customers' && selectedCustomerId
          ? 'Customers'
          : sectionHistory.length > 0
            ? SECTION_META[sectionHistory[sectionHistory.length - 1]].label
            : activeSection !== 'overview'
              ? 'Overview'
              : 'Storefront';

  const currentMeta = SECTION_META[activeSection];

  const missingSearchCount = useMemo(
    () => searchAnalytics.filter((s) => !s.found && !s.dismissed).length,
    [searchAnalytics]
  );

  const pendingReviewsCount = useMemo(
    () => managedReviews.filter((r) => r.status === 'pending').length,
    [managedReviews]
  );

  // Live Actionable Admin Notifications for Header Bell Dropdown
  const adminAlerts = useMemo(() => {
    const items: {
      id: string;
      title: string;
      subtitle: string;
      count: number;
      tone: 'rose' | 'amber' | 'blue' | 'emerald';
      onAction: () => void;
    }[] = [];

    if (countsByStage['Order Placed'] > 0) {
      const latestPending = orders.find((o) => o.status === 'Order Placed');
      items.push({
        id: `pending-orders-${countsByStage['Order Placed']}-${latestPending?.id || ''}`,
        title: `${countsByStage['Order Placed']} Pending ${
          countsByStage['Order Placed'] === 1 ? 'Order' : 'Orders'
        }`,
        subtitle: latestPending
          ? `Latest: #${latestPending.id} by ${latestPending.customerName}`
          : 'Awaiting admin confirmation & dispatch',
        count: countsByStage['Order Placed'],
        tone: 'rose',
        onAction: () => {
          setStageFilter('Order Placed');
          selectSection('orders');
        },
      });
    }

    if (inventoryStats.soldOut > 0) {
      items.push({
        id: `sold-out-${inventoryStats.soldOut}`,
        title: `${inventoryStats.soldOut} Sold-Out ${
          inventoryStats.soldOut === 1 ? 'Product' : 'Products'
        }`,
        subtitle: 'Out of stock on the storefront — restock now',
        count: inventoryStats.soldOut,
        tone: 'rose',
        onAction: () => selectSection('stock'),
      });
    }

    if (inventoryStats.lowStock > 0) {
      items.push({
        id: `low-stock-${inventoryStats.lowStock}`,
        title: `${inventoryStats.lowStock} Low-Stock ${
          inventoryStats.lowStock === 1 ? 'Item' : 'Items'
        }`,
        subtitle: '10 units or fewer remaining in warehouse',
        count: inventoryStats.lowStock,
        tone: 'amber',
        onAction: () => selectSection('stock'),
      });
    }

    if (pendingReviewsCount > 0) {
      items.push({
        id: `pending-reviews-${pendingReviewsCount}`,
        title: `${pendingReviewsCount} Pending ${
          pendingReviewsCount === 1 ? 'Review' : 'Reviews'
        }`,
        subtitle: 'Customer reviews waiting for moderation',
        count: pendingReviewsCount,
        tone: 'blue',
        onAction: () => selectSection('reviews'),
      });
    }

    if (missingSearchCount > 0) {
      items.push({
        id: `missing-searches-${missingSearchCount}`,
        title: `${missingSearchCount} Unmatched ${
          missingSearchCount === 1 ? 'Search' : 'Searches'
        }`,
        subtitle: 'Shoppers searched for items not yet in catalog',
        count: missingSearchCount,
        tone: 'emerald',
        onAction: () => selectSection('insights'),
      });
    }

    return items;
  }, [
    countsByStage,
    orders,
    inventoryStats.soldOut,
    inventoryStats.lowStock,
    pendingReviewsCount,
    missingSearchCount,
  ]);

  const unreadAdminAlertsCount = useMemo(
    () => adminAlerts.filter((a) => !readAdminAlertIds.includes(a.id)).length,
    [adminAlerts, readAdminAlertIds]
  );

  const totalStoreViews = useMemo(
    () => Object.values(productViews).reduce((sum, rec) => sum + (rec?.views ?? 0), 0),
    [productViews]
  );

  const primaryNavItems: {
    id: AdminSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
    urgent?: boolean;
  }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'insights',
      label: 'Views & Search',
      icon: Eye,
      count:
        missingSearchCount > 0
          ? missingSearchCount
          : totalStoreViews > 0
            ? totalStoreViews
            : undefined,
      urgent: missingSearchCount > 0,
    },
    {
      id: 'orders',
      label: 'Orders',
      icon: ShoppingBag,
      count:
        countsByStage['Order Placed'] > 0
          ? countsByStage['Order Placed']
          : orders.length > 0
            ? orders.length
            : undefined,
      urgent: countsByStage['Order Placed'] > 0,
    },
    {
      id: 'products',
      label: 'Products',
      icon: Package,
      count: allProducts.length,
    },
    {
      id: 'stock',
      label: 'Stock',
      icon: Boxes,
      count:
        inventoryStats.soldOut + inventoryStats.lowStock > 0
          ? inventoryStats.soldOut + inventoryStats.lowStock
          : undefined,
      urgent: inventoryStats.soldOut > 0,
    },
    {
      id: 'customers',
      label: 'Customers',
      icon: Users,
      count: customers.length,
    },
    {
      id: 'reviews',
      label: 'Reviews',
      icon: MessageSquare,
      count: managedReviews.length,
      urgent: managedReviews.some((r) => r.status === 'pending'),
    },
    {
      id: 'activity',
      label: 'Activity Log',
      icon: Activity,
      count: activityLogs.length > 0 ? activityLogs.length : undefined,
    },
    {
      id: 'receipts',
      label: 'Receipts',
      icon: Receipt,
      count: orders.length > 0 ? orders.length : undefined,
    },
  ];

  const storefrontNavItems: {
    id: AdminSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    count?: number;
  }[] = [
    {
      id: 'hero-ads',
      label: 'Hero Ads',
      icon: Megaphone,
      count: activeHeroAdsCount > 0 ? activeHeroAdsCount : undefined,
    },
    {
      id: 'brands',
      label: 'Brands',
      icon: Award,
      count: managedBrands.length,
    },
    {
      id: 'categories',
      label: 'Categories',
      icon: FolderKanban,
      count: managedCategories.length,
    },
    {
      id: 'sections',
      label: 'Brand Sections',
      icon: Layers,
      count: brandSections.length > 0 ? brandSections.length : undefined,
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings,
    },
  ];

  // SVG Pipeline Chart Metrics
  const pipelineStages = [
    { label: 'Placed', status: 'Order Placed' as OrderStatus, color: '#E11D48' },
    { label: 'Confirmed', status: 'Confirmed' as OrderStatus, color: '#1D4ED8' },
    { label: 'Processing', status: 'Processing' as OrderStatus, color: '#D97706' },
    { label: 'Shipping', status: 'Shipping' as OrderStatus, color: '#2563EB' },
    { label: 'Delivered', status: 'Done' as OrderStatus, color: '#059669' },
  ];
  const maxStageCount = Math.max(1, ...pipelineStages.map((s) => countsByStage[s.status] || 0));

  const renderSidebarContent = (isCompact = false) => (
    <div className="flex flex-col h-full bg-white text-slate-700 select-none">
      {/* Clean Minimal Brand Header */}
      <div
        className={`h-16 flex items-center border-b border-slate-100 shrink-0 ${
          isCompact ? 'justify-center px-2' : 'justify-between px-4'
        }`}
      >
        <button
          type="button"
          onClick={() => selectSection('overview')}
          title={`${siteSettings.storeName || 'Gladyns Marketplace'} Admin`}
          className="flex items-center gap-2.5 text-left cursor-pointer min-w-0"
        >
          <span className="w-8 h-8 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-4.5 h-4.5" />
          </span>
          {!isCompact && (
            <div className="min-w-0">
              <p className="font-display text-[14px] font-extrabold text-slate-900 tracking-tight leading-none truncate">
                {siteSettings.storeName || 'Gladyns Marketplace'}
              </p>
              <p className="text-[11px] font-medium text-slate-400 mt-1 leading-none truncate">
                {siteSettings.city || 'Abidjan'} · {siteSettings.currencySymbol || 'FCFA'}
              </p>
            </div>
          )}
        </button>

        {!isCompact && (
          <>
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              className="hidden lg:flex w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close admin menu"
              className="lg:hidden w-8 h-8 rounded-lg text-slate-400 hover:text-slate-800 hover:bg-slate-100 flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Expand button when collapsed on desktop */}
      {isCompact && (
        <div className="pt-3 px-2 flex justify-center shrink-0">
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            title="Expand sidebar"
            aria-label="Expand sidebar"
            className="w-9 h-9 rounded-lg text-slate-400 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Simple, Airy Flat Navigation */}
      <nav className={`flex-1 overflow-y-auto py-4 space-y-4 ${isCompact ? 'px-2' : 'px-3'}`}>
        <div className="space-y-0.5">
          {primaryNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={isCompact ? item.label : undefined}
                onClick={() => selectSection(item.id)}
                className={`w-full flex items-center rounded-xl transition-colors cursor-pointer ${
                  isCompact
                    ? 'justify-center h-10 px-0 relative'
                    : 'justify-between gap-2.5 h-10 px-3'
                } ${
                  active
                    ? 'bg-[#1D4ED8]/[0.08] text-[#1D4ED8] font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      active ? 'text-[#1D4ED8]' : 'text-slate-400'
                    }`}
                  />
                  {!isCompact && <span className="text-[13.5px] truncate">{item.label}</span>}
                </span>

                {!isCompact && typeof item.count === 'number' && (
                  <span
                    className={`text-xs font-mono tabular-nums shrink-0 ${
                      item.urgent
                        ? 'text-[#E11D48] font-bold'
                        : active
                          ? 'text-[#1D4ED8] font-semibold'
                          : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Single Quiet Hairline Divider */}
        <div className="border-t border-slate-100 mx-1" />

        <div className="space-y-0.5">
          {storefrontNavItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                title={isCompact ? item.label : undefined}
                onClick={() => selectSection(item.id)}
                className={`w-full flex items-center rounded-xl transition-colors cursor-pointer ${
                  isCompact ? 'justify-center h-10 px-0' : 'justify-between gap-2.5 h-10 px-3'
                } ${
                  active
                    ? 'bg-[#1D4ED8]/[0.08] text-[#1D4ED8] font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80 font-medium'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      active ? 'text-[#1D4ED8]' : 'text-slate-400'
                    }`}
                  />
                  {!isCompact && <span className="text-[13.5px] truncate">{item.label}</span>}
                </span>

                {!isCompact && typeof item.count === 'number' && (
                  <span
                    className={`text-xs font-mono tabular-nums shrink-0 ${
                      active ? 'text-[#1D4ED8] font-semibold' : 'text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Sidebar-Only Language Switcher + Admin PWA Install + Bottom Storefront Link */}
      <div className={`border-t border-slate-100 shrink-0 space-y-2 ${isCompact ? 'p-2' : 'p-3'}`}>
        <div className={isCompact ? 'flex justify-center' : ''}>
          <PwaInstallButton
            variant="admin"
            layout={isCompact ? 'icon-only' : 'sidebar-card'}
          />
        </div>
        <div
          className={`flex items-center ${
            isCompact
              ? 'justify-center'
              : 'justify-between px-3 py-2 rounded-xl bg-[#F4F8FF] border border-slate-200/70'
          }`}
        >
          {!isCompact && (
            <span className="text-[11px] font-bold text-slate-600">Language / Langue</span>
          )}
          <LanguageToggle compact={isCompact} />
        </div>
        <a
          href={getStorefrontBaseUrl()}
          title="Back to Storefront"
          className={`w-full flex items-center rounded-xl text-slate-600 hover:text-[#1D4ED8] hover:bg-slate-100/80 transition-colors ${
            isCompact ? 'justify-center h-10' : 'justify-between gap-2 px-3 h-10 text-xs font-semibold'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <Store className="w-[17px] h-[17px] text-slate-400 shrink-0" />
            {!isCompact && <span>Visit Storefront</span>}
          </span>
          {!isCompact && <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />}
        </a>
        <button
          type="button"
          onClick={() => handleLockAdmin()}
          title="Lock Admin Portal"
          className={`w-full flex items-center rounded-xl text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer ${
            isCompact ? 'justify-center h-10' : 'justify-between gap-2 px-3 h-10 text-xs font-bold'
          }`}
        >
          <span className="flex items-center gap-2.5">
            <LogOut className="w-[17px] h-[17px] shrink-0" />
            {!isCompact && <span>Lock Admin</span>}
          </span>
          {!isCompact && <Lock className="w-3.5 h-3.5 opacity-70" />}
        </button>
      </div>
    </div>
  );

  // Require verified Admin Login (Email & Password or Fingerprint) before showing dashboard
  if (!adminSession) {
    return (
      <AdminAuthGate
        storeName={siteSettings.storeName || 'Gladyns Marketplace'}
        lockReason={lockReason}
        onAuthenticated={(session) => {
          setSupabaseAdminAuthToken(session.token);
          setAdminSession(session);
          setLockReason(null);
          recordActivity({
            source: 'admin',
            category: 'admin',
            action:
              session.method === 'fingerprint'
                ? 'Admin Unlocked via Fingerprint'
                : 'Admin Signed In via Email & Password',
            details: `Authenticated ${session.email}`,
            actorName: session.email,
            actorId: 'ADMIN',
          });
          showToast(
            session.method === 'fingerprint'
              ? 'Admin unlocked with Fingerprint'
              : `Signed in as ${session.email}`
          );
        }}
      />
    );
  }

  return (
    <div className="min-h-screen flex bg-[#F4F8FF]/45 text-slate-900">
      {/* Desktop Fixed Light Minimalist Sidebar */}
      <aside
        className={`hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 z-40 bg-white border-r border-blue-100 transition-[width] duration-200 ${
          sidebarCollapsed ? 'lg:w-[72px]' : 'lg:w-[240px]'
        }`}
      >
        {renderSidebarContent(sidebarCollapsed)}
      </aside>

      {/* Mobile / Tablet Slide-Over Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/40 backdrop-blur-[2px]"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="relative z-10 w-[260px] max-w-[85vw] h-full shadow-2xl border-r border-slate-200">
            {renderSidebarContent(false)}
          </aside>
        </div>
      )}

      {/* Main Standalone Admin Column */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ${
          sidebarCollapsed ? 'lg:pl-[72px]' : 'lg:pl-[240px]'
        }`}
      >
        {/* CLEAN EXECUTIVE ADMIN HEADER (Uncrowded, Branded — Notifications + Settings + Account) */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-[0_4px_24px_-16px_rgba(15,23,42,0.16)] px-3.5 sm:px-6 lg:px-8 flex items-center justify-between gap-2.5 sm:gap-4">
          {/* LEFT ZONE: Menu + Clean Brand / Section Title */}
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden w-9 h-9 rounded-xl bg-[#F4F8FF] hover:bg-blue-50 text-slate-800 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            {/* Brand Masthead (on overview) OR Current Page Title / Breadcrumb */}
            {activeSection === 'overview' ? (
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="lg:hidden w-8 h-8 rounded-xl bg-gradient-to-br from-[#1D4ED8] to-[#1E40AF] text-white font-display font-extrabold text-sm flex items-center justify-center shrink-0 shadow-xs">
                  {(siteSettings.storeName || 'G').trim().charAt(0).toUpperCase() || 'G'}
                </span>
                <div className="min-w-0">
                  <p className="font-display text-sm sm:text-[15px] font-extrabold text-slate-900 leading-tight truncate">
                    <span className="lg:hidden">{siteSettings.storeName || 'Gladyns Marketplace'}</span>
                    <span className="hidden lg:inline">{currentMeta.label}</span>
                  </p>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] leading-tight truncate">
                    Admin Console
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-[15px] min-w-0">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedOrderId(null);
                    setInitialReceiptOrderId(null);
                    setSelectedCustomerId(null);
                    syncAdminHistory({ tab: activeSection }, 'push');
                  }}
                  className={`font-display font-extrabold truncate cursor-pointer ${
                    selectedOrder || selectedCustomerObj
                      ? 'text-slate-500 hover:text-slate-900'
                      : 'text-slate-900'
                  }`}
                >
                  {currentMeta.label}
                </button>
                {activeSection === 'orders' && selectedOrder && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                    <span className="font-mono font-bold text-[#1D4ED8] truncate">
                      #{selectedOrder.id}
                    </span>
                  </>
                )}
                {activeSection === 'customers' && selectedCustomerObj && (
                  <>
                    <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                    <span className="font-semibold text-[#1D4ED8] truncate">
                      {selectedCustomerObj.fullName}
                    </span>
                  </>
                )}
              </div>
            )}
          </div>

          {/* RIGHT ZONE: Clean Executive Bar (Install Admin App + Notifications + Settings + Admin Profile Menu) */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* 0. Standalone Admin PWA Install Button (auto-hides once opened as installed app) */}
            <PwaInstallButton variant="admin" layout="compact" />

            {/* 1. Admin Notifications Bell Trigger (Opens Full-Height Slide-Over Drawer) */}
            <button
              type="button"
              onClick={() => {
                setAdminMenuOpen(false);
                setAdminNotifOpen(true);
              }}
              aria-label={`Admin notifications (${unreadAdminAlertsCount} unread)`}
              title="Admin Notifications"
              className={`relative w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                adminNotifOpen
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'bg-[#F4F8FF] hover:bg-blue-50 text-slate-700 hover:text-[#1D4ED8]'
              }`}
            >
              <Bell className="w-[18px] h-[18px]" />
              {unreadAdminAlertsCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#E11D48] text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums ring-2 ring-white">
                  {unreadAdminAlertsCount}
                </span>
              )}
            </button>

            {/* 2. Direct Settings Page Button */}
            <button
              type="button"
              onClick={() => {
                setAdminNotifOpen(false);
                setAdminMenuOpen(false);
                setSettingsInitialTab('brand');
                setSettingsTabNonce((n) => n + 1);
                selectSection('settings');
              }}
              aria-label="Open Admin Settings"
              title="Settings"
              className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                activeSection === 'settings'
                  ? 'bg-[#1D4ED8] text-white shadow-sm'
                  : 'bg-[#F4F8FF] hover:bg-blue-50 text-slate-700 hover:text-[#1D4ED8]'
              }`}
            >
              <Settings className="w-[18px] h-[18px]" />
            </button>

            {/* 3. Admin Account Dropdown (Name, Quick Actions, Security, Storefront, Lock) */}
            <div className="relative" ref={adminMenuRef}>
              <button
                type="button"
                data-no-translate="true"
                onClick={() => {
                  setAdminMenuOpen((prev) => !prev);
                  setAdminNotifOpen(false);
                }}
                aria-label="Open admin account menu"
                title={adminDisplayName}
                className={`inline-flex items-center gap-1.5 h-10 pl-1 pr-2 rounded-full transition-colors cursor-pointer ${
                  adminMenuOpen
                    ? 'bg-blue-50 ring-1 ring-[#1D4ED8]/35'
                    : 'bg-[#F4F8FF] hover:bg-blue-50'
                }`}
              >
                <span className="w-8 h-8 rounded-full bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center shrink-0 shadow-xs">
                  {adminDisplayName.charAt(0).toUpperCase()}
                </span>
                <span className="hidden md:inline text-xs font-bold text-slate-800 max-w-[110px] truncate">
                  {adminDisplayName}
                </span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              </button>

              {adminMenuOpen && (
                <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-[0_24px_48px_-12px_rgba(15,23,42,0.22)] border border-slate-200/80 py-2 z-50">
                  {/* Admin Identity + Inline Name Edit */}
                  <div className="px-3.5 py-2.5 mx-2 mb-1.5 rounded-xl bg-[#F4F8FF]">
                    {editingAdminName ? (
                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const saved = saveAdminDisplayName(adminNameDraft);
                          setAdminDisplayName(saved);
                          setAdminNameDraft(saved);
                          setEditingAdminName(false);
                          showToast(`Admin name updated to ${saved}`);
                        }}
                        className="flex items-center gap-1.5"
                      >
                        <input
                          type="text"
                          autoFocus
                          value={adminNameDraft}
                          onChange={(e) => setAdminNameDraft(e.target.value)}
                          placeholder="Admin name"
                          className="flex-1 min-w-0 h-8 px-2.5 rounded-lg bg-white border border-blue-200 text-xs font-bold text-slate-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Save admin name"
                          className="w-7 h-7 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAdminNameDraft(adminDisplayName);
                            setEditingAdminName(false);
                          }}
                          aria-label="Cancel"
                          className="w-7 h-7 rounded-lg text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </form>
                    ) : (
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-extrabold text-slate-900 truncate">
                            {adminDisplayName}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {adminSession.email}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setAdminNameDraft(adminDisplayName);
                            setEditingAdminName(true);
                          }}
                          title="Edit admin display name"
                          className="w-7 h-7 rounded-lg hover:bg-white text-slate-500 hover:text-[#1D4ED8] flex items-center justify-center shrink-0 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setAdminMenuOpen(false);
                      selectSection('products', { openCreateProduct: true });
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Plus className="w-4 h-4 text-[#1D4ED8]" />
                    <span>Add New Product</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAdminMenuOpen(false);
                      setSettingsInitialTab('brand');
                      setSettingsTabNonce((n) => n + 1);
                      selectSection('settings');
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                  >
                    <Settings className="w-4 h-4 text-slate-500" />
                    <span>Settings &amp; Language</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAdminMenuOpen(false);
                      setSettingsInitialTab('security');
                      setSettingsTabNonce((n) => n + 1);
                      selectSection('settings');
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-slate-500" />
                    <span>Admin Security</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      void handleCopyAdminLink();
                      setAdminMenuOpen(false);
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                  >
                    {adminLinkCopied ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Link2 className="w-4 h-4 text-slate-500" />
                    )}
                    <span>{adminLinkCopied ? 'Page Link Copied' : 'Copy Page Link'}</span>
                  </button>

                  <a
                    href={getStorefrontBaseUrl()}
                    className="w-full px-4 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5"
                  >
                    <Store className="w-4 h-4 text-slate-500" />
                    <span>Visit Storefront</span>
                  </a>

                  <div className="my-1.5 border-t border-slate-100" />

                  <button
                    type="button"
                    onClick={() => {
                      setAdminMenuOpen(false);
                      void handleQuickLogoutOtherDevices();
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-600" />
                    <span>Log Out Other Devices</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setAdminMenuOpen(false);
                      handleLockAdmin();
                    }}
                    className="w-full px-4 py-2 text-left text-xs font-bold text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Lock className="w-4 h-4" />
                    <span>Lock Admin Portal</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* WORKSPACE VIEWPORT (Clean, Simple Admin Canvas — Zero Public Hero Banner) */}
        <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Clean Page Section Heading with Contextual Back Link */}
          {!(activeSection === 'orders' && selectedOrder) && (
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 pb-4">
              <div>
                {activeSection !== 'overview' && (
                  <button
                    type="button"
                    onClick={handleAdminBack}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:text-[#1E40AF] mb-2 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to {backButtonLabel}</span>
                  </button>
                )}
                <h1 className="font-display text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight leading-tight">
                  {currentMeta.title}
                </h1>
                <p className="text-xs sm:text-sm text-slate-500 mt-1 max-w-2xl">
                  {currentMeta.subtitle}
                </p>
              </div>

              {activeSection === 'overview' && (
                <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => selectSection('insights')}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Eye className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Views &amp; Search</span>
                    {missingSearchCount > 0 && (
                      <span className="font-mono text-[#E11D48] font-extrabold tabular-nums">
                        ({missingSearchCount})
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => selectSection('receipts')}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Receipt className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Receipts</span>
                  </button>
                </div>
              )}

              {activeSection === 'sections' && (
                <button
                  type="button"
                  onClick={() => navigateToStorefront('/')}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer self-start sm:self-auto"
                >
                  <Store className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>View Live Home Page</span>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              )}
            </div>
          )}

          {/* ============================================================== */}
          {/* SECTION 1: UPGRADED EXECUTIVE OVERVIEW HOMEPAGE                */}
          {/* ============================================================== */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* 4 High-Craft FCFA KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => selectSection('receipts')}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-[#1D4ED8]/40 p-5 text-left transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Gross Revenue (FCFA)
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center">
                      <TrendingUp className="w-4.5 h-4.5" />
                    </span>
                  </div>
                  <p className="font-display text-2xl font-extrabold text-slate-900 mt-3 tabular-nums">
                    {formatFCFA(totalRevenueBase, siteSettings.fcfaRate)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                    Avg. {formatFCFA(avgOrderBase, siteSettings.fcfaRate)} across {orders.length}{' '}
                    {orders.length === 1 ? 'order' : 'orders'}
                  </p>
                  {orderProfitStats.costedItemsCount > 0 && (
                    <p
                      className={`text-[11px] font-extrabold mt-1 tabular-nums ${
                        orderProfitStats.netProfitBase >= 0 ? 'text-emerald-700' : 'text-rose-600'
                      }`}
                    >
                      Net Profit: {orderProfitStats.netProfitBase >= 0 ? '+' : ''}
                      {formatFCFA(orderProfitStats.netProfitBase, siteSettings.fcfaRate)}
                      {orderProfitStats.marginPct !== null ? ` (${orderProfitStats.marginPct}%)` : ''}
                    </p>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setStageFilter('Order Placed');
                    selectSection('orders');
                  }}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-[#E11D48]/40 p-5 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Awaiting Confirmation
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-rose-50 text-[#E11D48] flex items-center justify-center">
                      <ShoppingBag className="w-4.5 h-4.5" />
                    </span>
                  </div>
                  <p className="font-display text-2xl font-extrabold text-[#E11D48] mt-3 tabular-nums">
                    {countsByStage['Order Placed']}
                  </p>
                  <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                    {countsByStage.Confirmed + countsByStage.Processing + countsByStage.Shipping} in
                    active Abidjan dispatch
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => selectSection('stock')}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-amber-400/60 p-5 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Warehouse Valuation
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center">
                      <Boxes className="w-4.5 h-4.5" />
                    </span>
                  </div>
                  <p className="font-display text-2xl font-extrabold text-slate-900 mt-3 tabular-nums">
                    {formatFCFA(inventoryStats.valuationBase, siteSettings.fcfaRate)}
                  </p>
                  <p className="text-xs text-slate-500 mt-1.5 tabular-nums">
                    {inventoryStats.totalUnits.toLocaleString()} units · {inventoryStats.lowStock}{' '}
                    low · {inventoryStats.soldOut} sold out
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => selectSection('customers')}
                  className="bg-white rounded-2xl border border-slate-200 hover:border-emerald-400/60 p-5 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Registered Clients
                    </span>
                    <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center">
                      <Users className="w-4.5 h-4.5" />
                    </span>
                  </div>
                  <p className="font-display text-2xl font-extrabold text-slate-900 mt-3 tabular-nums">
                    {customers.length}
                  </p>
                  <p className="text-xs text-slate-500 mt-1.5">
                    WhatsApp + Email outreach ready
                  </p>
                </button>
              </div>

              {/* Recharts 30-Day Daily Revenue Growth Trend Chart */}
              <AdminRevenueTrendChart orders={orders} fcfaRate={siteSettings.fcfaRate} />

              {/* Main 12-Col Executive Bento Row: Live Orders Feed + Fulfillment Pipeline Visual */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left 7 Cols: Recent Clickable Orders Queue */}
                <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 overflow-hidden">
                  <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-base font-extrabold text-slate-900">
                        Live Orders Feed
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Click any order to open full command view, or reach the client directly on
                        WhatsApp.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => selectSection('orders')}
                      className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer shrink-0"
                    >
                      All Orders →
                    </button>
                  </div>

                  {orders.length === 0 ? (
                    <div className="p-10 text-center space-y-2">
                      <ShoppingBag className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="font-display text-sm font-bold text-slate-900">
                        No live customer orders yet
                      </p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto">
                        Orders placed on the Storefront appear here immediately with FCFA totals and
                        WhatsApp contact actions.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-slate-200">
                      {orders.slice(0, 6).map((order) => {
                        const meta = getOrderStatusMeta(order.status);
                        const StatusIcon = meta.icon;
                        const nextStatus = getNextOrderStatus(order.status);
                        const nextAction =
                          order.status !== 'Done' ? NEXT_STAGE_ACTION[order.status] : null;
                        const waUrl = buildWhatsAppUrl(
                          order.phone,
                          `Bonjour ${order.customerName}, ici ${siteSettings.storeName}. Votre commande #${order.id} (${formatFCFA(
                            order.total,
                            siteSettings.fcfaRate
                          )}) est actuellement : ${order.status}.`
                        );
                        const orderCustomer = customerById.get(order.customerId);
                        return (
                          <div
                            key={order.id}
                            onClick={() => openOrderDetail(order.id)}
                            className="px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 hover:bg-[#F4F8FF] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openCustomerProfile(order.customerId);
                                }}
                                title={`Open ${order.customerName}'s profile`}
                                className="shrink-0 cursor-pointer"
                              >
                                <ProfileAvatar
                                  avatar={orderCustomer?.avatar}
                                  name={order.customerName}
                                  size="sm"
                                  shape="circle"
                                  className="ring-2 ring-blue-100 hover:ring-[#1D4ED8] transition-all"
                                />
                              </button>
                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="font-mono text-sm font-extrabold text-slate-900">
                                    #{order.id}
                                  </span>
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${meta.badgeClass}`}
                                  >
                                    <StatusIcon className="w-3 h-3" />
                                    <span>{order.status}</span>
                                  </span>
                                </div>
                                <p className="text-xs text-slate-500 truncate mt-1">
                                  <span className="font-semibold text-slate-800">
                                    {order.customerName}
                                  </span>{' '}
                                  · {order.city} · {order.items.length}{' '}
                                  {order.items.length === 1 ? 'item' : 'items'}
                                </p>
                              </div>
                            </div>

                            <div
                              className="flex items-center gap-2 shrink-0"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="text-right pr-1">
                                <p className="font-display text-sm font-extrabold text-slate-900 tabular-nums">
                                  {formatFCFA(order.total, siteSettings.fcfaRate)}
                                </p>
                                <p className="text-[10px] text-slate-400">{order.date}</p>
                              </div>

                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="Chat on WhatsApp"
                                className="w-8 h-8 rounded-lg bg-[#25D366]/12 hover:bg-[#25D366] text-[#15803D] hover:text-white flex items-center justify-center transition-colors"
                              >
                                <WhatsAppIcon className="w-4 h-4" />
                              </a>

                              <button
                                type="button"
                                onClick={() => openReceiptByOrderId(order.id)}
                                title="Open Official Receipt"
                                className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8] text-slate-500 hover:text-[#1D4ED8] flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                              </button>

                              {nextStatus && nextAction && (
                                <button
                                  type="button"
                                  onClick={() => handleAdvanceOrderStatus(order.id, nextStatus)}
                                  className={`h-8 px-3 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${nextAction.buttonClass}`}
                                >
                                  {nextAction.label}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* Right 5 Cols: 5-Stage Fulfillment Visual + Stock Watchlist */}
                <div className="lg:col-span-5 space-y-5">
                  {/* Visual 5-Stage Fulfillment Pipeline */}
                  <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <h2 className="font-display text-base font-extrabold text-slate-900">
                          Fulfillment Pipeline
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Live distribution across all 5 dispatch stages
                        </p>
                      </div>
                      <span className="font-mono text-xs font-bold text-[#1D4ED8] bg-blue-50 px-2.5 py-1 rounded-lg tabular-nums">
                        {orders.length} Total
                      </span>
                    </div>

                    <div className="space-y-3 pt-1">
                      {pipelineStages.map((stage) => {
                        const count = countsByStage[stage.status] || 0;
                        const pct = orders.length > 0 ? Math.round((count / maxStageCount) * 100) : 0;
                        return (
                          <button
                            key={stage.status}
                            type="button"
                            onClick={() => {
                              setStageFilter(stage.status);
                              selectSection('orders');
                            }}
                            className="w-full text-left group cursor-pointer"
                          >
                            <div className="flex items-center justify-between text-xs mb-1">
                              <span className="font-semibold text-slate-700 group-hover:text-[#1D4ED8] transition-colors">
                                {stage.label}
                              </span>
                              <span className="font-mono font-bold text-slate-900 tabular-nums">
                                {count}
                              </span>
                            </div>
                            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all duration-500"
                                style={{
                                  width: `${Math.max(count > 0 ? 10 : 0, pct)}%`,
                                  backgroundColor: stage.color,
                                }}
                              />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Declining Inventory Levels Scrollable Dashboard Widget */}
                  <AdminDecliningInventoryWidget
                    products={allProducts}
                    orders={orders}
                    fcfaRate={siteSettings.fcfaRate}
                    restockWatchCountByProduct={restockWatchCountByProduct}
                    onQuickRestock={handleSetProductStockQty}
                    onBulkRestockLowStock={handleBulkRestockLowStock}
                    onOpenStockManager={() => selectSection('stock')}
                  />
                </div>
              </div>

              {/* Active Hero Banner Short Ads Strip + Quick Module Launchers */}
              <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-extrabold text-slate-900">
                      Active Storefront Hero Banner Short Ads ({activeHeroAdsCount})
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      These promotional reels play live inside the Home Page Hero Banner.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => selectSection('hero-ads')}
                    className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Megaphone className="w-3.5 h-3.5" />
                    <span>Open Hero Ads Studio</span>
                  </button>
                </div>

                {heroAds.filter((a) => a.active).length === 0 ? (
                  <div className="p-6 rounded-xl bg-[#F4F8FF] border border-dashed border-slate-200 text-center text-xs text-slate-500">
                    No active custom Hero Ads — default Storefront spots are playing. Open Hero Ads
                    Studio to publish your Côte d&apos;Ivoire promo!
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                    {heroAds
                      .filter((a) => a.active)
                      .slice(0, 3)
                      .map((ad) => (
                        <div
                          key={ad.id}
                          onClick={() => selectSection('hero-ads')}
                          className="relative rounded-2xl overflow-hidden bg-[#1E40AF] text-white h-40 p-4 flex flex-col justify-between cursor-pointer group border border-blue-200/60"
                        >
                          <ResilientImage
                            src={ad.image}
                            alt={ad.headline}
                            className="absolute inset-0 w-full h-full object-cover opacity-55 group-hover:scale-105 transition-transform duration-500"
                          />
                          <div
                            className={`absolute inset-0 bg-gradient-to-r ${ad.themeGradient} opacity-85`}
                          />
                          <div className="relative z-10 flex items-center justify-between gap-2">
                            <span className="px-2 py-0.5 rounded bg-white/15 text-[10px] font-extrabold uppercase tracking-wider">
                              {ad.badge}
                            </span>
                            <span className="font-mono text-[10px] text-blue-200">
                              {ad.durationSec}s
                            </span>
                          </div>
                          <div className="relative z-10">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-blue-200 truncate">
                              {ad.eyebrow}
                            </p>
                            <p className="font-display text-sm font-extrabold text-white line-clamp-2 mt-0.5">
                              {ad.headline}
                            </p>
                          </div>
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* SECTION 2: UPGRADED ORDERS MANAGEMENT + ORDER DETAIL PAGE      */}
          {/* ============================================================== */}
          {activeSection === 'orders' &&
            (selectedOrder ? (
              <AdminOrderDetail
                order={selectedOrder}
                allProducts={allProducts}
                customer={customerById.get(selectedOrder.customerId) || null}
                activeCustomerId={activeCustomerId}
                fcfaRate={siteSettings.fcfaRate}
                storeName={siteSettings.storeName}
                activePromoCode={siteSettings.activePromoCode}
                onBack={() => {
                  setSelectedOrderId(null);
                  syncAdminHistory({ tab: 'orders' }, 'push');
                }}
                onAdvanceOrderStatus={handleAdvanceOrderStatus}
                onUpdateOrderDeliveryFee={handleUpdateOrderDeliveryFee}
                onOpenReceipt={openReceiptByOrderId}
                onOpenCustomer={openCustomerProfile}
              />
            ) : (
              <div className="space-y-5">
                {/* Clean Stage Summary Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setStageFilter('all')}
                    className={`rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                      stageFilter === 'all'
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-white border-slate-200 hover:border-slate-300 text-slate-900'
                    }`}
                  >
                    <p
                      className={`text-[10px] font-bold uppercase tracking-wider ${
                        stageFilter === 'all' ? 'text-blue-200' : 'text-slate-400'
                      }`}
                    >
                      All Orders
                    </p>
                    <p className="font-display text-xl font-extrabold mt-1 tabular-nums">
                      {orders.length}
                    </p>
                  </button>

                  {ORDER_STEPS.map((step) => {
                    const active = stageFilter === step.status;
                    return (
                      <button
                        key={step.status}
                        type="button"
                        onClick={() => setStageFilter(step.status)}
                        className={`rounded-2xl border p-3.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                            : 'bg-white border-slate-200 hover:border-slate-300 text-slate-900'
                        }`}
                      >
                        <p
                          className={`text-[10px] font-bold uppercase tracking-wider truncate ${
                            active ? 'text-blue-200' : 'text-slate-400'
                          }`}
                        >
                          {step.title}
                        </p>
                        <p className="font-display text-xl font-extrabold mt-1 tabular-nums">
                          {countsByStage[step.status]}
                        </p>
                      </button>
                    );
                  })}
                </div>

                {/* Orders Search & Utility Toolbar */}
                <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="relative flex-1 max-w-md">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={orderSearchQuery}
                      onChange={(e) => setOrderSearchQuery(e.target.value)}
                      placeholder="Search by Order #, client name, phone, email, or product..."
                      className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                  <div className="flex items-center gap-3 text-xs text-slate-500">
                    <span className="font-semibold tabular-nums">
                      Showing {filteredOrders.length} {filteredOrders.length === 1 ? 'order' : 'orders'}
                    </span>
                    <button
                      type="button"
                      onClick={() => selectSection('receipts')}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-[#F4F8FF] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      <Receipt className="w-3.5 h-3.5" />
                      <span>All Receipts</span>
                    </button>
                  </div>
                </div>

                {/* Modern Structured Commerce Orders Table */}
                {filteredOrders.length === 0 ? (
                  <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
                    <ShoppingBag className="w-9 h-9 text-slate-300 mx-auto" />
                    <h3 className="font-display text-base font-bold text-slate-900">
                      No matching orders found
                    </h3>
                    <p className="text-xs text-slate-500 max-w-md mx-auto">
                      Clear your filter or place a test order on the Storefront — it will appear
                      here live in FCFA.
                    </p>
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
                    <div className="hidden lg:grid lg:grid-cols-12 gap-4 px-5 py-3 bg-[#F4F8FF] border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      <span className="col-span-3">Order &amp; Items</span>
                      <span className="col-span-3">Customer &amp; Contact</span>
                      <span className="col-span-2">Status &amp; Payment</span>
                      <span className="col-span-2 text-right">Amount (FCFA)</span>
                      <span className="col-span-2 text-right">Actions</span>
                    </div>

                    <div className="divide-y divide-slate-200">
                      {filteredOrders.map((order) => {
                        const meta = getOrderStatusMeta(order.status);
                        const StatusIcon = meta.icon;
                        const nextStatus = getNextOrderStatus(order.status);
                        const nextAction =
                          order.status !== 'Done' ? NEXT_STAGE_ACTION[order.status] : null;
                        const NextIcon = nextAction?.icon;
                        const totalUnits = order.items.reduce((s, i) => s + i.quantity, 0);
                        const firstImg = order.items[0]?.image;
                        const totalFcfaText = formatFCFA(order.total, siteSettings.fcfaRate);
                        const firstProductId = order.items[0]?.productId;
                        const reviewUrl = firstProductId
                          ? `https://gladyns.store/product/${encodeURIComponent(firstProductId)}#reviews`
                          : 'https://gladyns.store/';
                        const itemsShort = order.items
                          .slice(0, 2)
                          .map((it) => `${it.quantity}x ${it.name}`)
                          .join(', ') + (order.items.length > 2 ? ` (+${order.items.length - 2})` : '');
                        const promoCodeClean = (siteSettings.activePromoCode || '').trim().toUpperCase();
                        const waStageLabel =
                          order.status === 'Done'
                            ? 'WhatsApp: Request 5★ Review'
                            : order.status === 'Shipping'
                              ? 'WhatsApp: Courier On The Way'
                              : 'WhatsApp: Confirm Order + ETA';
                        const waStageMessage =
                          order.status === 'Done'
                            ? `Bonjour ${order.customerName} ⭐, merci pour votre commande #${order.id} chez ${siteSettings.storeName} ! Un avis 5★ rapide nous aide beaucoup : ${reviewUrl}${
                                promoCodeClean ? `\n\n🎁 Code promo pour votre prochaine commande : *${promoCodeClean}*` : ''
                              }`
                            : order.status === 'Shipping'
                              ? `Bonjour ${order.customerName} 🚚, votre commande #${order.id} (${itemsShort}) est en route avec notre livreur ${siteSettings.storeName} vers ${order.city}. Total : ${totalFcfaText} (${order.paymentMethod}).`
                              : `Bonjour ${order.customerName} 👋, votre commande #${order.id} (${itemsShort} — ${totalFcfaText}) chez ${siteSettings.storeName} est bien confirmée ✅. Livraison express sous 24h à Abidjan !`;
                        const waUrl = buildWhatsAppUrl(order.phone, waStageMessage);

                        return (
                          <div
                            key={order.id}
                            onClick={() => openOrderDetail(order.id)}
                            className="px-5 py-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center hover:bg-[#F4F8FF]/90 transition-colors cursor-pointer group"
                          >
                            {/* Col 1: Order ID & Product Thumbs */}
                            <div className="lg:col-span-3 flex items-center gap-3.5 min-w-0">
                              <div className="w-12 h-12 rounded-xl bg-[#F4F8FF] border border-slate-200 overflow-hidden shrink-0">
                                {firstImg ? (
                                  <ResilientImage
                                    src={firstImg}
                                    alt={order.items[0]?.name || order.id}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <div className="w-full h-full flex items-center justify-center text-slate-300">
                                    <Package className="w-5 h-5" />
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-mono text-sm font-extrabold text-slate-900 group-hover:text-[#1D4ED8] transition-colors">
                                  #{order.id}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {totalUnits} {totalUnits === 1 ? 'unit' : 'units'} · {order.date}
                                </p>
                              </div>
                            </div>

                            {/* Col 2: Customer Profile + Location + Quick WhatsApp/Email */}
                            <div
                              className="lg:col-span-3 min-w-0 space-y-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <button
                                type="button"
                                onClick={() => openCustomerProfile(order.customerId)}
                                title={`View ${order.customerName}'s full profile`}
                                className="flex items-center gap-2 max-w-full text-left group/cust cursor-pointer"
                              >
                                <ProfileAvatar
                                  avatar={customerById.get(order.customerId)?.avatar}
                                  name={order.customerName}
                                  size="xs"
                                  shape="circle"
                                  className="ring-1 ring-blue-200 group-hover/cust:ring-[#1D4ED8] transition-all shrink-0"
                                />
                                <p className="text-xs font-bold text-slate-900 group-hover/cust:text-[#1D4ED8] truncate">
                                  {order.customerName}
                                </p>
                                <span className="font-mono text-[10px] font-bold text-[#1D4ED8] bg-blue-50 px-1.5 py-0.5 rounded shrink-0">
                                  {order.customerId}
                                </span>
                              </button>
                              <div className="flex items-center gap-2 text-[11px] text-slate-500">
                                <span className="inline-flex items-center gap-1 truncate">
                                  <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                  <span className="truncate">{order.city}</span>
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 pt-0.5">
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#25D366]/12 hover:bg-[#25D366] text-[#15803D] hover:text-white text-[10px] font-bold transition-colors"
                                >
                                  <WhatsAppIcon className="w-3 h-3" />
                                  <span>{order.phone}</span>
                                </a>
                                {order.email && (
                                  <a
                                    href={`mailto:${order.email}?subject=${encodeURIComponent(
                                      `${siteSettings.storeName} — Order #${order.id}`
                                    )}`}
                                    title={order.email}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 hover:bg-[#1D4ED8] text-slate-600 hover:text-white text-[10px] font-bold transition-colors"
                                  >
                                    <Mail className="w-3 h-3" />
                                    <span>Email</span>
                                  </a>
                                )}
                              </div>
                            </div>

                            {/* Col 3: Status & Payment */}
                            <div className="lg:col-span-2 space-y-1">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}
                              >
                                <StatusIcon className="w-3.5 h-3.5" />
                                <span>{order.status}</span>
                              </span>
                              <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                                <CreditCard className="w-3 h-3 text-slate-400 shrink-0" />
                                <span className="truncate">{order.paymentMethod}</span>
                              </p>
                            </div>

                            {/* Col 4: FCFA Total */}
                            <div className="lg:col-span-2 lg:text-right">
                              <p className="font-display text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                                {formatFCFA(order.total, siteSettings.fcfaRate)}
                              </p>
                              <p className="text-[11px] text-slate-400">
                                Franc CFA (XOF)
                              </p>
                            </div>

                            {/* Col 5: Quick Stage & Receipt Controls */}
                            <div
                              className="lg:col-span-2 flex items-center lg:justify-end gap-1.5"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                title={waStageLabel}
                                className="w-8 h-8 rounded-lg border border-[#25D366]/40 bg-[#25D366]/10 hover:bg-[#25D366] text-[#15803D] hover:text-white flex items-center justify-center transition-colors shrink-0"
                              >
                                <WhatsAppIcon className="w-3.5 h-3.5" />
                              </a>

                              <button
                                type="button"
                                onClick={() => openReceiptByOrderId(order.id)}
                                title="Official Receipt"
                                className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8] text-slate-500 hover:text-[#1D4ED8] flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Receipt className="w-3.5 h-3.5" />
                              </button>

                              {nextStatus && nextAction && NextIcon ? (
                                <button
                                  type="button"
                                  onClick={() => handleAdvanceOrderStatus(order.id, nextStatus)}
                                  className={`inline-flex items-center gap-1 h-8 px-2.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${nextAction.buttonClass}`}
                                >
                                  <NextIcon className="w-3.5 h-3.5" />
                                  <span>{nextAction.label}</span>
                                </button>
                              ) : (
                                <span className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  <span>Done</span>
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() => openOrderDetail(order.id)}
                                title="Open Order Details"
                                className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-[#1D4ED8] hover:border-[#1D4ED8] text-slate-500 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <ArrowRight className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}

          {/* ============================================================== */}
          {/* SECTION 3: RECEIPT MANAGEMENT                                  */}
          {/* ============================================================== */}
          {activeSection === 'receipts' && (
            <AdminReceiptsWorkspace
              key={initialReceiptOrderId || 'receipts-list'}
              orders={orders}
              settings={siteSettings}
              initialReceiptOrderId={initialReceiptOrderId}
              onSelectReceiptOrder={(orderId) => {
                setInitialReceiptOrderId(orderId);
                syncAdminHistory({ tab: 'receipts', orderId }, 'push');
              }}
              onClearInitialReceipt={() => {
                setInitialReceiptOrderId(null);
                syncAdminHistory({ tab: 'receipts' }, 'push');
              }}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 1B: PRODUCT VIEWS & SEARCH INSIGHTS                    */}
          {/* ============================================================== */}
          {activeSection === 'insights' && (
            <AdminInsightsWorkspace
              products={allProducts}
              productViews={productViews}
              searchAnalytics={searchAnalytics}
              siteTraffic={siteTraffic}
              fcfaRate={siteSettings.fcfaRate}
              onRefresh={() => {
                setProductViews(loadProductViews());
                setSearchAnalytics(loadSearchAnalytics());
                setSiteTraffic(loadSiteTraffic());
                showToast('Refreshed live website views, traffic sources & search insights');
              }}
              onDismissMissingSearch={(key) => {
                setSearchAnalytics(dismissMissingSearch(key));
                showToast('Marked missing search as handled');
              }}
              onDeleteSearchEntry={(key) => {
                setSearchAnalytics(removeSearchAnalytic(key));
                showToast('Removed search entry');
              }}
              onClearAnalytics={() => {
                clearProductViews();
                clearSearchAnalytics();
                clearSiteTraffic();
                setProductViews({});
                setSearchAnalytics([]);
                setSiteTraffic(loadSiteTraffic());
                showToast('Reset website traffic, product views & search insights');
              }}
              onAddMissingProduct={(suggestedName) => {
                selectSection('products', {
                  openCreateProduct: true,
                  initialProductName: suggestedName,
                });
                showToast(`Pre-filled new product form with "${suggestedName}"`);
              }}
              onInspectProduct={(productId) => {
                const found = allProducts.find((p) => p.id === productId);
                selectSection('products', {
                  initialProductSearch: found?.name ?? '',
                });
              }}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 4: PRODUCTS CATALOG MANAGEMENT                         */}
          {/* ============================================================== */}
          {activeSection === 'products' && (
            <AdminProductsWorkspace
              key={productsStudioKey}
              allProducts={allProducts}
              customProductIds={customProductIds}
              brands={managedBrands}
              categories={managedCategories}
              fcfaRate={siteSettings.fcfaRate}
              siteSettings={siteSettings}
              adminToken={adminSession?.token}
              onShowToast={showToast}
              initialMode={productsInitialMode}
              initialProductName={productsInitialName}
              initialSearchQuery={productsInitialSearch}
              initialDraft={pendingProductDraft}
              onCreateProduct={(prod) => {
                setPendingProductDraft(null);
                handleCreateProduct(prod);
              }}
              onUpdateProduct={(pid, prod) => {
                setPendingProductDraft(null);
                handleUpdateProduct(pid, prod);
              }}
              onDeleteCustomProduct={(pid) => {
                setPendingProductDraft(null);
                handleDeleteCustomProduct(pid);
              }}
              onBulkTransferCategory={handleBulkTransferCategory}
              onQuickAddBrand={handleQuickAddBrandFromProduct}
              onQuickAddCategory={handleQuickAddCategoryFromProduct}
              onQuickAddSubCategory={handleQuickAddSubCategoryFromProduct}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 5: INVENTORY & COST PROFIT CONTROL                     */}
          {/* ============================================================== */}
          {activeSection === 'stock' && (
            <AdminStockWorkspace
              allProducts={allProducts}
              fcfaRate={siteSettings.fcfaRate}
              restockWatchCountByProduct={restockWatchCountByProduct}
              onSetProductStockQty={handleSetProductStockQty}
              onToggleProductStock={handleToggleProductStock}
              onUpdateProductCostAndPrice={handleUpdateProductCostAndPrice}
              onBulkRestockLowStock={handleBulkRestockLowStock}
              onDeleteProduct={handleDeleteCustomProduct}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 6: OFFICIAL BRANDS MANAGEMENT                          */}
          {/* ============================================================== */}
          {activeSection === 'brands' && (
            <AdminBrandsWorkspace
              key={`brands-${brandsStudioKey}`}
              brands={managedBrands}
              allProducts={allProducts}
              onSaveBrand={handleSaveBrand}
              onDeleteBrand={handleDeleteBrand}
              initialMode={brandsInitialMode}
              returnToProductContext={
                returnToProductMode === 'brand'
                  ? { productName: pendingProductDraft?.prodName?.trim() || undefined }
                  : null
              }
              onReturnToProduct={
                returnToProductMode === 'brand' ? handleReturnToProductFromBrand : undefined
              }
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 7: STOREFRONT CATEGORIES MANAGEMENT                    */}
          {/* ============================================================== */}
          {activeSection === 'categories' && (
            <AdminCategoriesWorkspace
              key={`categories-${categoriesStudioKey}`}
              categories={managedCategories}
              allProducts={allProducts}
              onSaveCategory={handleSaveCategory}
              onDeleteCategory={handleDeleteCategory}
              initialMode={categoriesInitialMode}
              initialEditSlug={categoriesInitialEditSlug}
              focusSubCategories={categoriesFocusSub}
              returnToProductContext={
                returnToProductMode === 'category' || returnToProductMode === 'subcategory'
                  ? {
                      productName: pendingProductDraft?.prodName?.trim() || undefined,
                      mode: returnToProductMode,
                    }
                  : null
              }
              onReturnToProduct={
                returnToProductMode === 'category' || returnToProductMode === 'subcategory'
                  ? handleReturnToProductFromCategory
                  : undefined
              }
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 8: HERO BANNER SHORT ADS STUDIO                        */}
          {/* ============================================================== */}
          {activeSection === 'hero-ads' && (
            <AdminHeroAdsWorkspace
              heroAds={heroAds}
              onSaveAd={handleSaveHeroAd}
              onToggleAdActive={handleToggleHeroAdActive}
              onDeleteAd={handleDeleteHeroAd}
              onMoveAd={handleMoveHeroAd}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 9: HOME BRAND & CATEGORY SECTIONS STUDIO               */}
          {/* ============================================================== */}
          {activeSection === 'sections' && (
            <AdminBrandSectionsWorkspace
              brandSections={brandSections}
              brands={managedBrands}
              categories={managedCategories}
              allProducts={allProducts}
              onSaveSection={handleSaveBrandSection}
              onToggleSectionActive={handleToggleBrandSectionActive}
              onMoveSection={handleMoveBrandSection}
              onDeleteSection={handleDeleteBrandSection}
              onViewLiveHome={() => navigateToStorefront('/')}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 10: CLICKABLE CUSTOMERS 360° PROFILE & CONTACT HUB     */}
          {/* ============================================================== */}
          {activeSection === 'customers' && (
            <AdminCustomersWorkspace
              customers={customers}
              activeCustomerId={activeCustomerId}
              orders={orders}
              notifications={notifications}
              allProducts={allProducts}
              cartsByCustomer={cartsByCustomer}
              wishlistsByCustomer={wishlistsByCustomer}
              recentByCustomer={recentByCustomer}
              addressesByCustomer={addressesByCustomer}
              restockAlertsByCustomer={restockAlertsByCustomer}
              fcfaRate={siteSettings.fcfaRate}
              storeName={siteSettings.storeName}
              selectedCustomerId={selectedCustomerId}
              onSelectCustomer={handleSelectCustomer}
              onOpenOrder={openOrderDetail}
              onOpenReceipt={openReceiptByOrderId}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 11: CUSTOMER REVIEWS MANAGEMENT                        */}
          {/* ============================================================== */}
          {activeSection === 'reviews' && (
            <AdminReviewsWorkspace
              reviews={managedReviews}
              allProducts={allProducts}
              onUpdateStatus={handleUpdateReviewStatus}
              onReplyReview={handleReplyReview}
              onDeleteReview={handleDeleteReview}
              onCreateVerifiedReview={handleCreateVerifiedReview}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 12: REAL-TIME WEBSITE ACTIVITY & AUDIT TRACKING        */}
          {/* ============================================================== */}
          {activeSection === 'activity' && (
            <AdminActivityWorkspace
              logs={activityLogs}
              onRefresh={handleRefreshActivityLogs}
              onClearLogs={handleClearActivityLogs}
            />
          )}

          {/* ============================================================== */}
          {/* SECTION 13: STOREFRONT SETTINGS & CMS PAGES                    */}
          {/* ============================================================== */}
          {activeSection === 'settings' && (
            <AdminSettingsWorkspace
              key={`settings-${settingsTabNonce}`}
              settings={siteSettings}
              onSaveSettings={handleSaveSiteSettings}
              onShowToast={showToast}
              adminSession={adminSession}
              onUpdateAdminSession={handleUpdateAdminSession}
              onLockAdmin={handleLockAdmin}
              initialTab={settingsInitialTab}
              adminDisplayName={adminDisplayName}
              onUpdateAdminDisplayName={(nextName) => {
                const saved = saveAdminDisplayName(nextName);
                setAdminDisplayName(saved);
                setAdminNameDraft(saved);
                showToast(`Admin name updated to ${saved}`);
              }}
            />
          )}
        </main>
      </div>

      {/* FULL-HEIGHT SLIDE-OVER ADMIN NOTIFICATION DRAWER (Smooth on Mobile & Desktop) */}
      <AnimatePresence>
        {adminNotifOpen && (
          <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Admin Notifications">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setAdminNotifOpen(false)}
              className="fixed inset-0 bg-slate-950/45 backdrop-blur-[2px]"
            />

            <motion.aside
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              className="relative z-10 w-full max-w-[400px] h-full bg-white shadow-2xl border-l border-slate-200/80 flex flex-col"
            >
              {/* Drawer Header */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3 shrink-0 bg-white">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-2xl bg-[#1D4ED8] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Bell className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-extrabold text-slate-900 leading-tight">
                      Notifications
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {unreadAdminAlertsCount > 0
                        ? `${unreadAdminAlertsCount} unread ${unreadAdminAlertsCount === 1 ? 'alert' : 'alerts'}`
                        : 'All alerts reviewed'}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setAdminNotifOpen(false)}
                  aria-label="Close notifications drawer"
                  className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Admin Device Push Alerts & Broadcast Composer */}
              <div className="shrink-0">
                <PushNotificationBanner
                  role="admin"
                  adminToken={adminSession?.token}
                  onStatusMessage={showToast}
                />
              </div>

              {/* Filter Tabs + Mark All Read */}
              <div className="px-5 py-3 border-b border-slate-100 bg-[#F8FAFF] flex items-center justify-between gap-3 shrink-0">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white border border-slate-200/80">
                  <button
                    type="button"
                    onClick={() => setAdminNotifFilter('all')}
                    className={`h-7 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      adminNotifFilter === 'all'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    All ({adminAlerts.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setAdminNotifFilter('unread')}
                    className={`h-7 px-3 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      adminNotifFilter === 'unread'
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Unread ({unreadAdminAlertsCount})
                  </button>
                </div>

                {unreadAdminAlertsCount > 0 && (
                  <button
                    type="button"
                    onClick={() => setReadAdminAlertIds(adminAlerts.map((a) => a.id))}
                    className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer whitespace-nowrap"
                  >
                    Mark all read
                  </button>
                )}
              </div>

              {/* Scrollable Alert Cards + Recent Storefront Activity */}
              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                {(() => {
                  const visibleAlerts =
                    adminNotifFilter === 'unread'
                      ? adminAlerts.filter((a) => !readAdminAlertIds.includes(a.id))
                      : adminAlerts;

                  if (visibleAlerts.length === 0) {
                    return (
                      <div className="rounded-2xl bg-[#F8FAFF] border border-slate-100 px-6 py-10 text-center">
                        <span className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3">
                          <CheckCircle2 className="w-6 h-6" />
                        </span>
                        <p className="font-display text-sm font-extrabold text-slate-900">
                          {adminNotifFilter === 'unread'
                            ? 'No unread notifications'
                            : 'All caught up!'}
                        </p>
                        <p className="text-xs text-slate-500 mt-1 max-w-[240px] mx-auto leading-relaxed">
                          No pending orders, stock warnings, or reviews need your attention right now.
                        </p>
                      </div>
                    );
                  }

                  return (
                    <div className="space-y-2.5">
                      <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                        Action Needed
                      </p>
                      {visibleAlerts.map((alert) => {
                        const isUnread = !readAdminAlertIds.includes(alert.id);
                        const toneClass =
                          alert.tone === 'rose'
                            ? 'bg-rose-50 text-[#E11D48] border-rose-100'
                            : alert.tone === 'amber'
                              ? 'bg-amber-50 text-amber-600 border-amber-100'
                              : alert.tone === 'emerald'
                                ? 'bg-emerald-50 text-emerald-600 border-emerald-100'
                                : 'bg-blue-50 text-[#1D4ED8] border-blue-100';
                        return (
                          <button
                            key={alert.id}
                            type="button"
                            onClick={() => {
                              setReadAdminAlertIds((prev) =>
                                prev.includes(alert.id) ? prev : [...prev, alert.id]
                              );
                              setAdminNotifOpen(false);
                              alert.onAction();
                            }}
                            className={`w-full p-3.5 rounded-2xl text-left transition-all flex items-start gap-3.5 cursor-pointer border ${
                              isUnread
                                ? 'bg-[#F4F8FF]/80 border-blue-200/80 hover:border-[#1D4ED8]/50 shadow-[0_6px_18px_-12px_rgba(29,78,216,0.25)]'
                                : 'bg-white border-slate-200/70 hover:bg-slate-50'
                            }`}
                          >
                            <span
                              className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${toneClass}`}
                            >
                              {alert.tone === 'rose' ? (
                                <AlertTriangle className="w-4.5 h-4.5" />
                              ) : alert.tone === 'amber' ? (
                                <Boxes className="w-4.5 h-4.5" />
                              ) : alert.tone === 'emerald' ? (
                                <Search className="w-4.5 h-4.5" />
                              ) : (
                                <MessageSquare className="w-4.5 h-4.5" />
                              )}
                            </span>

                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-xs sm:text-[13px] font-extrabold text-slate-900 truncate">
                                  {alert.title}
                                </p>
                                {isUnread && (
                                  <span className="w-2 h-2 rounded-full bg-[#1D4ED8] shrink-0" />
                                )}
                              </div>
                              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                                {alert.subtitle}
                              </p>
                            </div>

                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                          </button>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Latest Storefront Events Feed */}
                {activityLogs.length > 0 && (
                  <div className="space-y-2.5 pt-2 border-t border-slate-100">
                    <p className="px-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Recent Store Activity
                    </p>
                    <div className="space-y-2">
                      {activityLogs.slice(0, 4).map((entry) => (
                        <button
                          key={entry.id}
                          type="button"
                          onClick={() => {
                            setAdminNotifOpen(false);
                            selectSection('activity');
                          }}
                          className="w-full p-3 rounded-xl bg-slate-50/80 hover:bg-[#F4F8FF] transition-colors text-left cursor-pointer"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {entry.action}
                            </p>
                            <span className="text-[10px] font-mono text-slate-400 shrink-0">
                              {entry.timeLabel}
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">
                            {entry.details}
                          </p>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Sticky Bottom Drawer Actions */}
              <div className="p-4 border-t border-slate-100 bg-white grid grid-cols-2 gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    setAdminNotifOpen(false);
                    selectSection('orders');
                  }}
                  className="h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Open Orders
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAdminNotifOpen(false);
                    selectSection('activity');
                  }}
                  className="h-10 rounded-xl bg-[#F4F8FF] hover:bg-blue-50 text-slate-800 text-xs font-bold transition-colors cursor-pointer"
                >
                  Activity Log
                </button>
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Admin Background Push Notification Opt-In Prompt */}
      {adminSession?.token && (
        <PushOptInPrompt
          role="admin"
          adminToken={adminSession.token}
          onEnabled={showToast}
        />
      )}

      {/* Floating Admin Toast */}
      {toastMsg && (
        <div className="fixed bottom-5 right-5 z-50 bg-white/95 backdrop-blur-xl text-slate-900 px-4 py-3 rounded-2xl shadow-[0_18px_40px_-10px_rgba(29,78,216,0.22)] border border-blue-200 flex items-center gap-2.5 text-xs sm:text-sm font-semibold max-w-md">
          <span className="w-6 h-6 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Check className="w-3.5 h-3.5" />
          </span>
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
