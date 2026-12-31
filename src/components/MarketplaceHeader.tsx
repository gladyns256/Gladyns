import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search,
  Bell,
  Heart,
  ShoppingCart,
  User,
  Home,
  LayoutGrid,
  Flame,
  Store,
  ChevronDown,
  MapPin,
  Package,
  X,
  Check,
  CheckCheck,
  Plus,
  ArrowLeft,
  ArrowUp,
  Menu,
  Sparkles,
  Truck,
  Tag,
  ArrowRight,
  Info,
  FileText,
  RotateCcw,
  Lock,
  LogIn,
  LogOut,
  Star,
  PackageX,
  UserPlus,
  Settings,
  Zap,
} from 'lucide-react';
import { CATEGORIES } from '../data/marketplace';
import {
  AppView,
  BrandInfo,
  BrandName,
  CategoryInfo,
  CategorySlug,
  NotificationItem,
  Product,
  ProfileTab,
  SeasonalEventId,
  SiteSettings,
  UserProfile,
} from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { getOrderStatusMeta } from './OrderTimelineStepper';
import { FullPageSearchOverlay } from './FullPageSearchOverlay';
import { LanguageToggle } from '../utils/i18n';
import { formatFCFA } from '../utils/marketplaceStorage';
import { SantaCap } from './SantaCap';
import { ProfileAvatar } from './ProfileAvatar';
import { PwaInstallButton } from './PwaInstallPrompt';
import {
  ABIDJAN_COMMUNE_OPTIONS,
  LOCATION_UPDATED_EVENT,
  detectClientEnvironment,
  requestGpsLocation,
  setManualCommuneLocation,
} from '../utils/activityTracker';

interface MarketplaceHeaderProps {
  currentView: AppView;
  isCartOpen?: boolean;
  searchQuery: string;
  products: Product[];
  brands?: BrandInfo[];
  categories?: CategoryInfo[];
  wishlistIds: string[];
  onSearchChange: (q: string) => void;
  onSearchSubmit?: (q: string) => void;
  onNavigate: (view: AppView) => void;
  onNavigateBrand: (brand: BrandName) => void;
  onNavigateProduct: (product: Product) => void;
  onSelectCategory: (slug: CategorySlug, subSlug?: string) => void;
  onNavigateProfile: (tab: ProfileTab) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenCart: () => void;
  onOpenTrackOrder: () => void;
  cartCount: number;
  wishlistCount: number;
  notifications: NotificationItem[];
  onMarkAllRead: () => void;
  onMarkNotificationRead?: (id: string) => void;
  userProfile: UserProfile;
  customerId: string;
  isAuthenticated?: boolean;
  onSignOut?: () => void;
  siteSettings?: SiteSettings;
  activeSeasonalEvent?: SeasonalEventId | null;
  showSantaCap?: boolean;
}

export const MarketplaceHeader: React.FC<MarketplaceHeaderProps> = ({
  currentView,
  isCartOpen = false,
  searchQuery,
  products,
  brands,
  categories,
  wishlistIds,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  onNavigateBrand,
  onNavigateProduct,
  onSelectCategory,
  onNavigateProfile,
  onAddToCart,
  onToggleWishlist,
  onOpenCart,
  onOpenTrackOrder,
  cartCount,
  wishlistCount,
  notifications,
  onMarkAllRead,
  onMarkNotificationRead,
  userProfile,
  customerId,
  isAuthenticated = false,
  onSignOut,
  siteSettings,
  activeSeasonalEvent = null,
  showSantaCap = false,
}) => {
  const isBlackFriday = activeSeasonalEvent === 'black_friday';
  const displayStoreName = (siteSettings?.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const nameWords = displayStoreName.split(/\s+/);
  const brandPrimary = nameWords[0] || 'Gladyns';
  const brandSecondary = nameWords.slice(1).join(' ');
  const brandInitial = brandPrimary.charAt(0).toUpperCase() || 'G';
  const [searchOverlayOpen, setSearchOverlayOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifFilter, setNotifFilter] = useState<'all' | 'unread' | 'order' | 'deals'>('all');
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [moreMenuOpen, setMoreMenuOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [expandedSidebarCat, setExpandedSidebarCat] = useState<string | null>('phones-parts');
  const [sidebarProductTab, setSidebarProductTab] = useState<'deals' | 'new' | 'featured'>('deals');
  const [sidebarAddedId, setSidebarAddedId] = useState<string | null>(null);
  const [isMobileScrolled, setIsMobileScrolled] = useState(false);
  const [isAtExploreProducts, setIsAtExploreProducts] = useState(false);
  const [isDownHeaderVisible, setIsDownHeaderVisible] = useState(true);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());

  const notifRef = useRef<HTMLDivElement>(null);
  const mobileNotifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLDivElement>(null);
  const downHeaderHoverRef = useRef(false);
  const idleTimerRef = useRef<number | null>(null);
  const lastScrollYRef = useRef(0);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const availableProducts = products.filter((p) => p.inStock && p.stockCount > 0);
  const unavailableCount = products.filter((p) => !p.inStock || p.stockCount <= 0).length;

  const sidebarProducts = (() => {
    let list: Product[] = [];
    if (sidebarProductTab === 'deals') {
      list = availableProducts.filter((p) => p.isHotDeal || p.allocation === 'hot_deal');
    } else if (sidebarProductTab === 'new') {
      list = availableProducts.filter((p) => p.isNewArrival || p.allocation === 'new_arrival');
    } else {
      list = availableProducts.filter((p) => p.isFeatured || p.allocation === 'featured');
    }
    return (list.length > 0 ? list : availableProducts).slice(0, 4);
  })();

  const handleSidebarQuickAdd = (prod: Product) => {
    onAddToCart(prod);
    setSidebarAddedId(prod.id);
    window.setTimeout(() => {
      setSidebarAddedId((prev) => (prev === prod.id ? null : prev));
    }, 1200);
  };

  const isHomePage = currentView === 'home';

  // Hide mobile header, mobile search box, and mobile bottom bar on Cart & Checkout views
  const hideMobileHeaderAndSearch = currentView === 'checkout' || isCartOpen;

  useEffect(() => {
    setSearchOverlayOpen(false);
    setMobileMenuOpen(false);
    setMoreMenuOpen(false);
    onSearchChange('');
  }, [currentView, onSearchChange]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileMenuOpen(false);
    };
    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [mobileMenuOpen]);

  useEffect(() => {
    if (!notifOpen) return;
    setNowMs(Date.now());
    const interval = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(interval);
  }, [notifOpen]);

  const formatRealTimeLabel = (item: NotificationItem): string => {
    if (typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)) {
      const dateObj = new Date(item.createdAt);
      const clockTime = dateObj.toLocaleTimeString([], {
        hour: 'numeric',
        minute: '2-digit',
      });
      const diffSec = Math.max(1, Math.floor((nowMs - item.createdAt) / 1000));
      if (diffSec < 60) {
        return `${diffSec}s ago · ${clockTime}`;
      }
      const diffMin = Math.floor(diffSec / 60);
      if (diffMin < 60) {
        return `${diffMin}m ago · ${clockTime}`;
      }
      const diffHr = Math.floor(diffMin / 60);
      if (diffHr < 24) {
        return `${diffHr}h ago · ${clockTime}`;
      }
      const dateStr = dateObj.toLocaleDateString([], { month: 'short', day: 'numeric' });
      return `${dateStr}, ${clockTime}`;
    }
    return item.time;
  };

  useEffect(() => {
    const IDLE_HIDE_MS = 20000; // Hide mobile down header only after 20s of inactivity

    const clearIdleTimer = () => {
      if (idleTimerRef.current !== null) {
        window.clearTimeout(idleTimerRef.current);
        idleTimerRef.current = null;
      }
    };

    const scheduleIdleHide = () => {
      clearIdleTimer();
      idleTimerRef.current = window.setTimeout(() => {
        if (!downHeaderHoverRef.current) {
          setIsDownHeaderVisible(false);
        }
      }, IDLE_HIDE_MS);
    };

    const handleUserActivity = () => {
      setIsDownHeaderVisible(true);
      scheduleIdleHide();
    };

    const checkExploreProductsPosition = () => {
      if (currentView !== 'home') {
        setIsAtExploreProducts(false);
        return;
      }
      const target =
        document.getElementById('home-explore-sticky-bar') ||
        document.getElementById('home-explore-all-products');
      if (!target) {
        setIsAtExploreProducts(false);
        return;
      }
      const rect = target.getBoundingClientRect();
      setIsAtExploreProducts(rect.top <= 115);
    };

    const handleScroll = () => {
      const currentY = window.scrollY;
      const scrolled = currentY >= 60;
      setIsMobileScrolled(scrolled);
      checkExploreProductsPosition();
      setShowBackToTop(currentY > 240);
      if (scrolled) {
        setNotifOpen(false);
      }

      if (Math.abs(currentY - lastScrollYRef.current) > 2) {
        lastScrollYRef.current = currentY;
        // Keep the down header sticky & visible during scrolling; reset the 20s inactivity timer
        setIsDownHeaderVisible(true);
        scheduleIdleHide();
      }
    };

    lastScrollYRef.current = window.scrollY;
    setIsMobileScrolled(window.scrollY >= 60);
    checkExploreProductsPosition();
    setShowBackToTop(window.scrollY > 240);
    setIsDownHeaderVisible(true);
    scheduleIdleHide();

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('pointerdown', handleUserActivity, { passive: true });
    window.addEventListener('touchstart', handleUserActivity, { passive: true });
    window.addEventListener('touchmove', handleUserActivity, { passive: true });
    window.addEventListener('mousemove', handleUserActivity, { passive: true });
    window.addEventListener('keydown', handleUserActivity);

    return () => {
      clearIdleTimer();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('pointerdown', handleUserActivity);
      window.removeEventListener('touchstart', handleUserActivity);
      window.removeEventListener('touchmove', handleUserActivity);
      window.removeEventListener('mousemove', handleUserActivity);
      window.removeEventListener('keydown', handleUserActivity);
    };
  }, [currentView]);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktopNotif = notifRef.current?.contains(target);
      const inMobileNotif = mobileNotifRef.current?.contains(target);
      if (!inDesktopNotif && !inMobileNotif) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileMenuOpen(false);
      }
      if (moreRef.current && !moreRef.current.contains(target)) {
        setMoreMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    if (window.innerWidth < 768) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [notifOpen]);

  const openFullPageSearch = () => {
    setNotifOpen(false);
    setProfileMenuOpen(false);
    setMoreMenuOpen(false);
    setMobileMenuOpen(false);
    setSearchOverlayOpen(true);
  };

  const filteredNotifications = notifications.filter((item) => {
    if (notifFilter === 'unread') return !item.read;
    if (notifFilter === 'order') return item.type === 'order';
    if (notifFilter === 'deals') {
      return item.type === 'product' || item.type === 'promo' || item.type === 'price_drop';
    }
    return true;
  });

  const handleNotificationAction = (item: NotificationItem) => {
    onMarkNotificationRead?.(item.id);
    setNotifOpen(false);
    if (item.productId) {
      const targetProduct = products.find((p) => p.id === item.productId);
      if (targetProduct) {
        onNavigateProduct(targetProduct);
        return;
      }
    }
    if (item.type === 'product') {
      if (item.productBadge === 'hot_deal') {
        onNavigate('hot-deals');
      } else {
        onNavigate('new-arrivals');
      }
    } else if (item.type === 'order') {
      onNavigate('orders');
    } else if (item.type === 'promo') {
      onNavigate('hot-deals');
    } else {
      onOpenCart();
    }
  };

  const renderNotificationDropdown = (isMobile = false) => (
    <AnimatePresence>
      {notifOpen && (
        <motion.div
          key={isMobile ? 'mobile-notif-fullscreen' : 'desktop-notif-panel'}
          initial={isMobile ? { opacity: 0.6, y: '100%' } : { opacity: 0, y: -12, scale: 0.96 }}
          animate={isMobile ? { opacity: 1, y: 0 } : { opacity: 1, y: 0, scale: 1 }}
          exit={isMobile ? { opacity: 0.6, y: '100%' } : { opacity: 0, y: -10, scale: 0.96 }}
          transition={
            isMobile
              ? { type: 'spring', stiffness: 360, damping: 34, mass: 0.9 }
              : { type: 'spring', stiffness: 400, damping: 30 }
          }
          className={
            isMobile
              ? 'fixed inset-0 z-[60] w-screen h-[100dvh] bg-white flex flex-col overflow-hidden'
              : 'absolute right-0 top-full mt-3 w-[410px] bg-white rounded-3xl shadow-[0_28px_64px_-14px_rgba(15,23,42,0.28)] ring-1 ring-slate-900/6 z-50 overflow-hidden'
          }
        >
          {/* Editorial Deep Royal Header Band */}
          <div
            className={`relative bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-slate-950 text-white overflow-hidden shrink-0 ${
              isMobile ? 'px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-4' : 'px-5 py-4'
            }`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-8 w-36 h-36 rounded-full bg-blue-400/25 blur-2xl"
            />
            <div className="relative flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                {isMobile ? (
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Back from notifications"
                    className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                ) : (
                  <div className="w-9 h-9 rounded-2xl bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
                    <Bell className="w-4 h-4 text-white" />
                  </div>
                )}
                <div>
                  <div className="flex items-center gap-2">
                    <h3
                      className={`font-display font-extrabold tracking-tight text-white leading-tight ${
                        isMobile ? 'text-base' : 'text-sm'
                      }`}
                    >
                      Notifications
                    </h3>
                    {isAuthenticated && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-mono font-bold text-blue-100">
                        <Lock className="w-2.5 h-2.5" />
                        <span>{customerId}</span>
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-blue-100/85 mt-0.5 tabular-nums">
                    {!isAuthenticated
                      ? 'Sign in to receive private order updates'
                      : unreadCount > 0
                        ? `${unreadCount} private unread ${unreadCount === 1 ? 'update' : 'updates'}`
                        : "Private inbox · You're all caught up"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={onMarkAllRead}
                    className="inline-flex items-center gap-1 px-3 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>Read all</span>
                  </button>
                )}
                {!isMobile && (
                  <button
                    type="button"
                    onClick={() => setNotifOpen(false)}
                    aria-label="Close notifications"
                    className="w-7 h-7 rounded-full bg-white/12 hover:bg-white/22 text-white flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Clean Segmented Filter Strip */}
          <div
            className={`bg-[#F4F8FF] flex items-center gap-2 overflow-x-auto shrink-0 ${
              isMobile ? 'px-4 py-3' : 'px-4 py-2.5'
            }`}
          >
            {(
              [
                { id: 'all', label: 'All' },
                { id: 'unread', label: unreadCount > 0 ? `Unread (${unreadCount})` : 'Unread' },
                { id: 'order', label: 'Orders' },
                { id: 'deals', label: 'Products & Deals' },
              ] as const
            ).map((tab) => {
              const active = notifFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setNotifFilter(tab.id)}
                  className={`rounded-full font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    isMobile ? 'px-3.5 py-1.5 text-xs' : 'px-3 py-1 text-[11px]'
                  } ${
                    active
                      ? 'bg-[#1D4ED8] text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          {/* Dressed Notification Cards List */}
          <div
            className={`bg-white overflow-y-auto ${
              isMobile
                ? 'flex-1 px-4 py-4 space-y-3'
                : 'max-h-[360px] p-3 space-y-2'
            }`}
          >
            {filteredNotifications.length === 0 ? (
              <div className={`${isMobile ? 'py-20' : 'py-10'} px-4 text-center`}>
                <div className="w-14 h-14 rounded-2xl bg-[#F4F8FF] text-slate-400 flex items-center justify-center mx-auto mb-3.5">
                  <Bell className="w-6 h-6" />
                </div>
                <p className="font-display text-base font-bold text-slate-900">
                  Nothing here yet
                </p>
                <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
                  {notifFilter === 'unread'
                    ? 'All your notifications have been read.'
                    : 'No notifications match this filter right now.'}
                </p>
              </div>
            ) : (
              filteredNotifications.map((item) => {
                const isOrder = item.type === 'order';
                const isProduct = item.type === 'product';
                const isPromo = item.type === 'promo';
                const stageMeta = isOrder && item.stage ? getOrderStatusMeta(item.stage) : null;

                const productBadgeMeta = isProduct
                  ? item.productBadge === 'hot_deal'
                    ? {
                        label: item.productDiscountPercent
                          ? `-${item.productDiscountPercent}%`
                          : 'Deal',
                        pillClass: 'bg-[#E11D48] text-white shadow-xs',
                        cornerClass: 'bg-[#E11D48] text-white',
                        icon: Flame,
                      }
                    : item.productBadge === 'new_arrival'
                      ? {
                          label: 'New',
                          pillClass: 'bg-[#16A34A] text-white shadow-xs',
                          cornerClass: 'bg-[#1D4ED8] text-white',
                          icon: Sparkles,
                        }
                      : item.productBadge === 'featured'
                        ? {
                            label: 'Top',
                            pillClass: 'bg-blue-600 text-white shadow-xs',
                            cornerClass: 'bg-blue-600 text-white',
                            icon: Star,
                          }
                        : {
                            label: 'Catalog',
                            pillClass: 'bg-slate-700 text-white',
                            cornerClass: 'bg-slate-700 text-white',
                            icon: Tag,
                          }
                  : null;

                const Icon = productBadgeMeta
                  ? productBadgeMeta.icon
                  : stageMeta
                    ? stageMeta.icon
                    : isOrder
                      ? Truck
                      : isPromo
                        ? Flame
                        : Tag;
                const iconStyle = stageMeta
                  ? stageMeta.notifIconClass
                  : isOrder
                    ? 'bg-emerald-50 text-emerald-600'
                    : isPromo || item.productBadge === 'hot_deal'
                      ? 'bg-rose-50 text-[#E11D48]'
                      : 'bg-[#1D4ED8]/10 text-[#1D4ED8]';
                const actionLabel = isProduct
                  ? 'View Product'
                  : isOrder
                    ? 'View 5-Step Progress'
                    : isPromo
                      ? 'Shop Hot Deals'
                      : 'Open Cart';

                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNotificationAction(item)}
                    className={`group w-full rounded-2xl text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                      isMobile ? 'p-4' : 'p-3.5'
                    } ${
                      item.read
                        ? 'bg-[#F4F8FF]/80 hover:bg-[#F4F8FF]'
                        : item.productBadge === 'hot_deal'
                          ? 'bg-gradient-to-r from-[#E11D48]/[0.07] to-[#F4F8FF]/40 hover:from-[#E11D48]/[0.11] shadow-[0_6px_20px_-12px_rgba(225,29,72,0.28)]'
                          : 'bg-gradient-to-r from-[#1D4ED8]/[0.06] to-[#F4F8FF]/40 hover:from-[#1D4ED8]/[0.09] shadow-[0_6px_20px_-12px_rgba(29,78,216,0.25)]'
                    }`}
                  >
                    {item.productImage ? (
                      <div
                        className={`relative rounded-2xl bg-white ring-1 ring-slate-200/80 overflow-hidden shrink-0 mt-0.5 shadow-xs ${
                          isMobile ? 'w-16 h-16' : 'w-14 h-14'
                        }`}
                      >
                        <ResilientImage
                          src={item.productImage}
                          alt={item.productName || item.title}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        />
                        {productBadgeMeta && (
                          <span
                            className={`absolute bottom-1 right-1 w-5 h-5 rounded-full flex items-center justify-center ring-2 ring-white ${productBadgeMeta.cornerClass}`}
                          >
                            <productBadgeMeta.icon className="w-2.5 h-2.5" />
                          </span>
                        )}
                      </div>
                    ) : (
                      <div
                        className={`rounded-2xl flex items-center justify-center shrink-0 mt-0.5 ${
                          isMobile ? 'w-11 h-11' : 'w-10 h-10'
                        } ${iconStyle}`}
                      >
                        <Icon className={isMobile ? 'w-5 h-5' : 'w-[18px] h-[18px]'} />
                      </div>
                    )}

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center flex-wrap gap-1.5 mb-1">
                        {stageMeta && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${stageMeta.badgeClass}`}
                          >
                            Step {stageMeta.stepNumber} · {stageMeta.title}
                          </span>
                        )}
                        {productBadgeMeta && (
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wide ${productBadgeMeta.pillClass}`}
                          >
                            <productBadgeMeta.icon className="w-2.5 h-2.5" />
                            <span>{productBadgeMeta.label}</span>
                          </span>
                        )}
                      </div>

                      <div className="flex items-start justify-between gap-2">
                        <p
                          className={`leading-snug ${isMobile ? 'text-[13px]' : 'text-xs'} ${
                            item.read
                              ? 'font-semibold text-slate-700'
                              : 'font-bold text-slate-900'
                          }`}
                        >
                          {item.title}
                        </p>
                        <div className="flex items-center gap-1.5 shrink-0 pt-0.5">
                          {!item.read && (
                            <span
                              aria-label="Unread"
                              className={`w-2 h-2 rounded-full ${
                                item.productBadge === 'hot_deal' ? 'bg-[#E11D48]' : 'bg-[#1D4ED8]'
                              }`}
                            />
                          )}
                          <span className="text-[10px] font-medium text-slate-400 whitespace-nowrap tabular-nums">
                            {formatRealTimeLabel(item)}
                          </span>
                        </div>
                      </div>

                      <p
                        className={`text-slate-500 mt-1.5 leading-relaxed ${
                          isMobile ? 'text-xs' : 'text-[11px] line-clamp-3'
                        }`}
                      >
                        {item.message}
                      </p>

                      {typeof item.productPrice === 'number' && (
                        <div className="flex items-baseline gap-2 mt-2">
                          <span
                            className={`font-display font-extrabold text-sm tabular-nums ${
                              item.productBadge === 'hot_deal' ? 'text-[#E11D48]' : 'text-slate-950'
                            }`}
                          >
                            {formatFCFA(item.productPrice)}
                          </span>
                          {typeof item.productOriginalPrice === 'number' &&
                            item.productOriginalPrice > item.productPrice && (
                              <span className="text-[11px] text-[#DC2626] decoration-[#DC2626] line-through tabular-nums">
                                {formatFCFA(item.productOriginalPrice)}
                              </span>
                            )}
                        </div>
                      )}

                      <span
                        className={`inline-flex items-center gap-1 mt-2 text-xs font-bold group-hover:translate-x-0.5 transition-transform ${
                          item.productBadge === 'hot_deal' ? 'text-[#E11D48]' : 'text-[#1D4ED8]'
                        }`}
                      >
                        <span>{actionLabel}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Crisp Quick Footer Links */}
          <div
            className={`bg-[#F4F8FF] flex items-center justify-between gap-3 shrink-0 ${
              isMobile
                ? 'px-5 pt-3.5 pb-[max(1rem,env(safe-area-inset-bottom))]'
                : 'px-4 py-3'
            }`}
          >
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                onNavigate('orders');
              }}
              className={`font-semibold text-slate-600 hover:text-[#1D4ED8] transition-colors cursor-pointer ${
                isMobile ? 'text-xs' : 'text-[11px]'
              }`}
            >
              My Orders
            </button>
            <button
              type="button"
              onClick={() => {
                setNotifOpen(false);
                onNavigate('hot-deals');
              }}
              className={`inline-flex items-center gap-1 font-bold text-[#1D4ED8] hover:underline cursor-pointer ${
                isMobile ? 'text-xs' : 'text-[11px]'
              }`}
            >
              <span>Explore Hot Deals</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );

  const mobileNavTabs = [
    {
      id: 'home' as const,
      label: 'Home',
      icon: Home,
      active: currentView === 'home',
      badge: 0,
      onClick: () => onNavigate('home'),
    },
    {
      id: 'categories' as const,
      label: 'Category',
      icon: LayoutGrid,
      active: currentView === 'categories',
      badge: 0,
      onClick: () => onNavigate('categories'),
    },
    {
      id: 'brands' as const,
      label: 'Brands',
      icon: Tag,
      active: currentView === 'brands' || currentView === 'brand-store',
      badge: 0,
      onClick: () => onNavigate('brands'),
    },
    {
      id: 'my-store' as const,
      label: 'My Store',
      icon: Store,
      active: currentView === 'for-you',
      badge: 0,
      onClick: () => onNavigate('for-you'),
    },
    {
      id: 'wishlist' as const,
      label: 'Wishlist',
      icon: Heart,
      active: currentView === 'wishlist',
      badge: wishlistCount,
      onClick: () => onNavigate('wishlist'),
    },
    {
      id: 'profile' as const,
      label: isAuthenticated ? 'Profile' : 'Sign In',
      icon: isAuthenticated ? User : LogIn,
      active: isAuthenticated
        ? currentView === 'profile' || currentView === 'orders'
        : currentView === 'login' || currentView === 'register',
      badge: 0,
      onClick: () => (isAuthenticated ? onNavigateProfile('info') : onNavigate('login')),
    },
  ];

  return (
    <>
      {currentView === 'for-you' ? (
        /* DEDICATED "FOR YOU" PAGE HEADER (Desktop & Mobile) */
        <header
          className={`sticky top-0 z-40 w-full bg-white/95 backdrop-blur-md border-b border-slate-100 no-print ${
            hideMobileHeaderAndSearch ? 'hidden md:block' : ''
          }`}
        >
          <div className="w-full px-4 lg:px-6 xl:px-8 h-[60px] sm:h-[66px] grid grid-cols-3 items-center gap-3">
            {/* Left: Menu + Back */}
            <div className="flex items-center gap-2 justify-self-start">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation sidebar"
                className="w-9 h-9 rounded-full bg-[#F4F8FF] hover:bg-slate-100 ring-1 ring-slate-200/70 text-slate-800 hover:text-[#1D4ED8] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <Menu className="w-[18px] h-[18px] stroke-[2.1]" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('home')}
                aria-label="Back to Home"
                className="w-9 h-9 rounded-full bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 hover:text-[#1D4ED8] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>

            {/* Center: Prominent FOR YOU Header Title */}
            <div className="justify-self-center text-center">
              <span className="font-display text-lg sm:text-xl font-extrabold tracking-[0.14em] text-slate-900 uppercase whitespace-nowrap">
                FOR YOU
              </span>
            </div>

            {/* Right: Search + Wishlist + Cart */}
            <div className="flex items-center gap-2 justify-self-end">
              <button
                type="button"
                onClick={openFullPageSearch}
                aria-label="Search products"
                className="w-9 h-9 rounded-full bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 hover:text-[#1D4ED8] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Search className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('wishlist')}
                aria-label={`Wishlist (${wishlistCount})`}
                className="hidden sm:flex relative w-9 h-9 rounded-full bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 hover:text-[#1D4ED8] items-center justify-center transition-colors cursor-pointer"
              >
                <Heart className="w-4 h-4" />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#1D4ED8] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {wishlistCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={onOpenCart}
                aria-label={`Open cart (${cartCount} items)`}
                className="relative inline-flex items-center gap-1.5 h-9 px-3 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors cursor-pointer"
              >
                <ShoppingCart className="w-4 h-4" />
                <span className="hidden sm:inline">Cart</span>
                {cartCount > 0 && (
                  <span className="min-w-[17px] h-[17px] px-1 rounded-full bg-[#E11D48] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {cartCount}
                  </span>
                )}
              </button>
            </div>
          </div>
        </header>
      ) : (
        <>
          {/* DESKTOP UNIFIED STICKY HEADER (All pages: wide search bar on Homepage, compact Search button on other pages) */}
          <header
            className={`hidden md:block sticky top-0 z-40 w-full backdrop-blur-md border-b no-print transition-colors ${
              isBlackFriday
                ? 'bg-[#09090B]/95 border-[#FACC15]/25'
                : 'bg-white/98 border-slate-100'
            }`}
          >
            <div className="w-full px-4 lg:px-6 xl:px-8 h-[64px] flex items-center justify-between gap-3 lg:gap-5">
              {/* Sidebar Menu Trigger + Brand Logo */}
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(true)}
                  aria-label="Open navigation sidebar"
                  className={`w-9 h-9 rounded-full ring-1 flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isBlackFriday
                      ? 'bg-[#18181B] hover:bg-[#27272A] ring-[#FACC15]/30 text-white hover:text-[#FACC15]'
                      : 'bg-[#F4F8FF] hover:bg-slate-100 ring-slate-200/70 text-slate-800 hover:text-[#1D4ED8]'
                  }`}
                >
                  <Menu className="w-[18px] h-[18px] stroke-[2.1]" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  aria-label={`${displayStoreName} Home`}
                  className="group/brand font-display text-lg xl:text-xl font-extrabold tracking-tight whitespace-nowrap shrink-0 cursor-pointer flex items-center gap-2"
                >
                  <span
                    className={`brand-badge-float relative w-7 h-7 rounded-lg text-sm font-black flex items-center justify-center shrink-0 transition-transform duration-300 group-hover/brand:scale-110 group-hover/brand:-rotate-6 ${
                      isBlackFriday ? 'bg-[#FACC15] text-black' : 'bg-[#1D4ED8] text-white'
                    }`}
                  >
                    {showSantaCap && <SantaCap size="sm" />}
                    {brandInitial}
                  </span>
                  <span
                    className={`transition-transform duration-300 group-hover/brand:translate-x-0.5 ${
                      isBlackFriday ? 'brand-wordmark-shimmer-bf' : 'brand-wordmark-shimmer'
                    }`}
                  >
                    {brandPrimary}
                    {brandSecondary ? ` ${brandSecondary}` : ''}
                  </span>
                  {isBlackFriday && (
                    <span className="hidden 2xl:inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#FACC15]/15 border border-[#FACC15]/40 text-[#FACC15] text-[9px] font-black uppercase tracking-wider">
                      <Zap className="w-2.5 h-2.5 fill-current" />
                      <span>Black Friday</span>
                    </span>
                  )}
                </button>
              </div>

              {/* Elevated Pill-Shaped Visual Search Trigger (Homepage Only) */}
              {isHomePage && (
                <div className="flex-1 min-w-[180px] xl:min-w-[210px] max-w-lg relative">
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={openFullPageSearch}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        openFullPageSearch();
                      }
                    }}
                    aria-label="Open visual product search"
                    className={`group w-full min-w-0 flex items-center rounded-full h-10 xl:h-11 pl-1.5 pr-1.5 transition-all cursor-pointer ${
                      isBlackFriday
                        ? 'bg-[#141418] ring-1 ring-[#FACC15]/35 hover:ring-[#FACC15]/70'
                        : 'bg-white ring-1 ring-slate-200/85 hover:ring-[#1D4ED8]/45 shadow-[0_4px_18px_-12px_rgba(15,23,42,0.14)] hover:shadow-[0_10px_28px_-12px_rgba(29,78,216,0.22)]'
                    }`}
                  >
                    <span
                      className={`w-7 h-7 xl:w-8 xl:h-8 rounded-full flex items-center justify-center shrink-0 mr-2 group-hover:scale-105 transition-transform ${
                        isBlackFriday
                          ? 'bg-[#FACC15] text-black'
                          : 'bg-gradient-to-tr from-[#1D4ED8] to-[#2563EB] text-white shadow-[0_6px_14px_-4px_rgba(29,78,216,0.5)]'
                      }`}
                    >
                      <Search className="w-3.5 h-3.5 xl:w-4 xl:h-4" />
                    </span>
                    <span
                      className={`flex-1 min-w-0 truncate text-left text-xs xl:text-sm ${
                        searchQuery
                          ? isBlackFriday
                            ? 'font-semibold text-white'
                            : 'font-semibold text-slate-900'
                          : isBlackFriday
                            ? 'text-zinc-400'
                            : 'text-slate-400'
                      }`}
                    >
                      {searchQuery || 'Search Apple, Samsung, laptops, headphones, watches...'}
                    </span>
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSearchChange('');
                        }}
                        className="w-7 h-7 rounded-full bg-slate-200/70 hover:bg-slate-200 text-slate-600 flex items-center justify-center mr-1 cursor-pointer shrink-0"
                        aria-label="Clear search"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <span
                      className={`hidden 2xl:inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-bold transition-colors whitespace-nowrap shrink-0 ml-1.5 ${
                        isBlackFriday
                          ? 'bg-[#FACC15] group-hover:bg-[#FDE047] text-black'
                          : 'bg-[#1D4ED8] group-hover:bg-[#1E40AF] text-white'
                      }`}
                    >
                      <span>Search</span>
                    </span>
                  </div>
                </div>
              )}

              {/* Right Action Cluster */}
              <div className="flex items-center gap-2 lg:gap-3 shrink-0">
                {/* Primary Storefront Nav Links */}
                <nav
                  aria-label="Primary navigation"
                  className="hidden lg:flex items-center gap-2.5 xl:gap-3.5 mr-0.5"
                >
                  <button
                    type="button"
                    onClick={() => onNavigate('brands')}
                    className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isBlackFriday
                        ? currentView === 'brands' || currentView === 'brand-store'
                          ? 'text-[#FACC15]'
                          : 'text-zinc-200 hover:text-[#FACC15]'
                        : currentView === 'brands' || currentView === 'brand-store'
                          ? 'text-[#1D4ED8]'
                          : 'text-slate-700 hover:text-[#1D4ED8]'
                    }`}
                  >
                    <Store className="w-3.5 h-3.5 shrink-0" />
                    <span>Brands</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('hot-deals')}
                    className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isBlackFriday
                        ? 'text-[#FACC15] font-extrabold'
                        : currentView === 'hot-deals'
                          ? 'text-[#1D4ED8]'
                          : 'text-slate-700 hover:text-[#1D4ED8]'
                    }`}
                  >
                    <Flame className={`w-3.5 h-3.5 shrink-0 ${isBlackFriday ? 'text-[#FACC15]' : 'text-[#2563EB]'}`} />
                    <span>{isBlackFriday ? 'BF Deals' : 'Deals'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onNavigate('orders')}
                    className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      isBlackFriday
                        ? currentView === 'orders'
                          ? 'text-[#FACC15]'
                          : 'text-zinc-200 hover:text-[#FACC15]'
                        : currentView === 'orders'
                          ? 'text-[#1D4ED8]'
                          : 'text-slate-700 hover:text-[#1D4ED8]'
                    }`}
                  >
                    <Package className="w-3.5 h-3.5 shrink-0" />
                    <span>Orders</span>
                  </button>

                  {/* More Info & Legal Dropdown (About, Location, Terms, Refunds) */}
                  <div className="hidden xl:block relative" ref={moreRef}>
                    <button
                      type="button"
                      onClick={() => setMoreMenuOpen((prev) => !prev)}
                      aria-expanded={moreMenuOpen}
                      aria-haspopup="menu"
                      className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        isBlackFriday
                          ? currentView === 'about' ||
                            currentView === 'location' ||
                            currentView === 'terms' ||
                            currentView === 'refund-policy' ||
                            moreMenuOpen
                            ? 'text-[#FACC15]'
                            : 'text-zinc-200 hover:text-[#FACC15]'
                          : currentView === 'about' ||
                              currentView === 'location' ||
                              currentView === 'terms' ||
                              currentView === 'refund-policy' ||
                              moreMenuOpen
                            ? 'text-[#1D4ED8]'
                            : 'text-slate-700 hover:text-[#1D4ED8]'
                      }`}
                    >
                      <span>More</span>
                      <ChevronDown
                        className={`w-3.5 h-3.5 transition-transform ${
                          moreMenuOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    {moreMenuOpen && (
                      <div
                        role="menu"
                        className={`absolute right-0 top-full mt-2.5 w-52 rounded-2xl shadow-2xl py-1.5 z-50 ring-1 ${
                          isBlackFriday
                            ? 'bg-[#121217] ring-[#FACC15]/25 text-zinc-200'
                            : 'bg-white ring-slate-200/80 text-slate-700'
                        }`}
                      >
                        {(
                          [
                            { view: 'about' as AppView, label: 'About Us', icon: Info },
                            { view: 'location' as AppView, label: 'Our Location', icon: MapPin },
                            { view: 'terms' as AppView, label: 'Terms & Conditions', icon: FileText },
                            { view: 'refund-policy' as AppView, label: 'Refund Policy', icon: RotateCcw },
                          ] as const
                        ).map((link) => {
                          const LinkIcon = link.icon;
                          const isActive = currentView === link.view;
                          return (
                            <button
                              key={link.view}
                              type="button"
                              role="menuitem"
                              onClick={() => {
                                setMoreMenuOpen(false);
                                onNavigate(link.view);
                              }}
                              className={`w-full px-4 py-2 text-left text-xs font-medium flex items-center gap-2.5 transition-colors cursor-pointer ${
                                isBlackFriday
                                  ? isActive
                                    ? 'bg-[#FACC15]/15 text-[#FACC15] font-semibold'
                                    : 'text-zinc-200 hover:bg-white/5 hover:text-[#FACC15]'
                                  : isActive
                                    ? 'bg-[#F4F8FF] text-[#1D4ED8] font-semibold'
                                    : 'text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8]'
                              }`}
                            >
                              <LinkIcon className="w-3.5 h-3.5 shrink-0" />
                              <span>{link.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </nav>

                {/* Utility & Account Actions */}
                <div className="flex items-center gap-1.5 lg:gap-2">
                {/* Customer PWA Install Trigger (Gladyns Marketplace — auto-hides inside installed app) */}
                <PwaInstallButton
                  variant="storefront"
                  layout="compact"
                  darkSurface={isBlackFriday}
                  className="hidden 2xl:inline-flex"
                />
                {/* Compact Search Icon Button (Non-Homepage Pages Only) */}
                {!isHomePage && (
                  <button
                    type="button"
                    onClick={openFullPageSearch}
                    aria-label="Search products"
                    title="Search products"
                    className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      isBlackFriday
                        ? 'bg-zinc-900 hover:bg-zinc-800 ring-1 ring-[#FACC15]/35 text-[#FACC15]'
                        : 'bg-[#F4F8FF] hover:bg-blue-50 ring-1 ring-slate-200/80 hover:ring-[#1D4ED8]/40 text-[#1D4ED8]'
                    }`}
                  >
                    <Search className="w-4 h-4" />
                    {searchQuery && (
                      <span
                        className={`absolute top-0.5 right-0.5 w-2 h-2 rounded-full ring-2 ${
                          isBlackFriday ? 'bg-[#FACC15] ring-[#09090B]' : 'bg-[#1D4ED8] ring-white'
                        }`}
                      />
                    )}
                  </button>
                )}

                {/* Notification Bell */}
                <div className="relative" ref={notifRef}>
                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-label={`Notifications (${unreadCount} unread)`}
                    className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      isBlackFriday
                        ? 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-[#FACC15] ring-1 ring-white/10'
                        : 'bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 hover:text-[#1D4ED8]'
                    }`}
                  >
                    <Bell className="w-4 h-4" />
                    {unreadCount > 0 && (
                      <span
                        className={`absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ring-2 ${
                          isBlackFriday
                            ? 'bg-[#FACC15] text-black ring-[#09090B]'
                            : 'bg-[#2563EB] text-white ring-white'
                        }`}
                      >
                        {unreadCount}
                      </span>
                    )}
                  </button>
                  {renderNotificationDropdown()}
                </div>

                {/* Wishlist Trigger */}
                <button
                  type="button"
                  onClick={() => onNavigate('wishlist')}
                  aria-label={`Saved wishlist (${wishlistCount} items)`}
                  className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                    isBlackFriday
                      ? currentView === 'wishlist'
                        ? 'bg-[#FACC15]/20 text-[#FACC15] ring-1 ring-[#FACC15]/40'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-200 hover:text-[#FACC15] ring-1 ring-white/10'
                      : currentView === 'wishlist'
                        ? 'bg-[#1D4ED8]/10 text-[#1D4ED8]'
                        : 'bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 hover:text-[#1D4ED8]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${currentView === 'wishlist' ? 'fill-current' : ''}`} />
                  {wishlistCount > 0 && (
                    <span
                      className={`absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center tabular-nums ${
                        isBlackFriday ? 'bg-[#FACC15] text-black' : 'bg-[#1D4ED8] text-white'
                      }`}
                    >
                      {wishlistCount}
                    </span>
                  )}
                </button>

                {/* Cart Trigger */}
                <button
                  type="button"
                  onClick={onOpenCart}
                  aria-label={`Open cart (${cartCount} items)`}
                  className={`relative inline-flex items-center gap-1.5 h-9 px-3 xl:px-3.5 rounded-full text-xs font-bold whitespace-nowrap transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer ${
                    isBlackFriday
                      ? 'bg-[#FACC15] hover:bg-[#FDE047] text-black shadow-[0_8px_18px_-6px_rgba(250,204,21,0.5)]'
                      : 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#1E3A8A] text-white shadow-[0_8px_18px_-6px_rgba(29,78,216,0.6)] ring-1 ring-inset ring-white/20'
                  }`}
                >
                  <ShoppingCart className="w-4 h-4 shrink-0" />
                  <span>Cart</span>
                  {cartCount > 0 && (
                    <span
                      className={`min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-extrabold flex items-center justify-center tabular-nums ${
                        isBlackFriday ? 'bg-black text-[#FACC15]' : 'bg-white text-[#1D4ED8]'
                      }`}
                    >
                      {cartCount}
                    </span>
                  )}
                </button>

                {/* Customer Auth Actions OR Signed-In Profile Avatar Dropdown */}
                {!isAuthenticated ? (
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('login')}
                      className={`h-9 px-3 rounded-full text-xs font-bold whitespace-nowrap inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isBlackFriday
                          ? currentView === 'login'
                            ? 'bg-[#FACC15]/20 text-[#FACC15] border border-[#FACC15]/40'
                            : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-100 ring-1 ring-white/10'
                          : currentView === 'login'
                            ? 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                            : 'bg-[#F4F8FF] hover:bg-slate-100 text-slate-700'
                      }`}
                    >
                      <LogIn className={`w-3.5 h-3.5 shrink-0 ${isBlackFriday ? 'text-[#FACC15]' : 'text-[#1D4ED8]'}`} />
                      <span>Sign In</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('register')}
                      className={`hidden lg:inline-flex h-9 px-3 rounded-full text-xs font-bold whitespace-nowrap items-center gap-1.5 transition-colors cursor-pointer ${
                        isBlackFriday
                          ? 'bg-white hover:bg-zinc-200 text-black'
                          : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                      }`}
                    >
                      <UserPlus className="w-3.5 h-3.5 shrink-0" />
                      <span>Register</span>
                    </button>
                  </div>
                ) : (
                <div className="relative" ref={profileRef}>
                  <button
                    type="button"
                    onClick={() => setProfileMenuOpen((prev) => !prev)}
                    aria-label={`${userProfile.fullName || 'Account'} profile menu`}
                    className={`inline-flex items-center gap-1.5 pl-1 pr-2 py-1 rounded-full transition-colors cursor-pointer ${
                      isBlackFriday
                        ? 'bg-zinc-900 hover:bg-zinc-800 ring-1 ring-[#FACC15]/25'
                        : 'bg-[#F4F8FF] hover:bg-slate-100 ring-1 ring-slate-200/70'
                    }`}
                  >
                    <ProfileAvatar
                      avatar={userProfile.avatar}
                      name={userProfile.fullName || 'Customer'}
                      size="xs"
                      shape="circle"
                      dark={isBlackFriday}
                    />
                    <ChevronDown className={`w-3.5 h-3.5 ${isBlackFriday ? 'text-zinc-300' : 'text-slate-500'}`} />
                  </button>

                  {profileMenuOpen && (
                    <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-2xl py-2 z-50">
                      <div className="px-3.5 py-2.5 bg-[#F4F8FF] mx-2 rounded-xl mb-1 flex items-center gap-3">
                        <ProfileAvatar
                          avatar={userProfile.avatar}
                          name={userProfile.fullName || 'Customer'}
                          size="md"
                          shape="circle"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {userProfile.fullName}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{userProfile.email}</p>
                          <p className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-mono font-bold text-[#1D4ED8]">
                            <Lock className="w-2.5 h-2.5" />
                            <span>ID: {customerId}</span>
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onNavigateProfile('info');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                      >
                        <User className="w-3.5 h-3.5" />
                        <span>My Profile</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onNavigate('orders');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Package className="w-3.5 h-3.5" />
                        <span>My Orders</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onNavigate('wishlist');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Heart className="w-3.5 h-3.5" />
                        <span>Saved Wishlist</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onNavigate('unavailable');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F4F8FF] hover:text-[#E11D48] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="flex items-center gap-2.5">
                          <PackageX className="w-3.5 h-3.5 text-[#E11D48]" />
                          <span>Sold Out &amp; Unavailable</span>
                        </span>
                        {unavailableCount > 0 && (
                          <span className="min-w-[18px] h-[18px] px-1.5 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold flex items-center justify-center tabular-nums">
                            {unavailableCount}
                          </span>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onNavigateProfile('addresses');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Saved Addresses</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onNavigateProfile('settings');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        <span>Account Settings</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onNavigate('terms');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        <span>Terms &amp; Conditions</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onNavigate('refund-policy');
                        }}
                        className="w-full px-4 py-2 text-left text-xs font-medium text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8] flex items-center gap-2.5 cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Refund Policy</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setProfileMenuOpen(false);
                          onOpenTrackOrder();
                        }}
                        className="w-full px-4 py-2 mt-1 text-left text-xs font-semibold text-[#1D4ED8] hover:bg-blue-50/60 cursor-pointer"
                      >
                        Track Order
                      </button>

                      <div className="my-1.5 border-t border-slate-100" />

                      {onSignOut && (
                        <button
                          type="button"
                          onClick={() => {
                            setProfileMenuOpen(false);
                            onSignOut();
                          }}
                          className="w-full px-4 py-2 text-left text-xs font-bold text-[#E11D48] hover:bg-rose-50 flex items-center gap-2.5 cursor-pointer"
                        >
                          <LogOut className="w-3.5 h-3.5" />
                          <span>Sign Out</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>
                )}
                </div>
              </div>
            </div>
          </header>

          {/* MOBILE HEADER: Homepage starts with a compact Search button fitted cleanly inside the header, and enlarges into the full sticky Search Bar + horizontal category row on scroll */}
          {!hideMobileHeaderAndSearch && (
            isHomePage ? (
              <header
                className={`md:hidden sticky top-0 z-40 w-full flex items-center no-print transition-all duration-200 ${
                  isBlackFriday
                    ? isMobileScrolled
                      ? isAtExploreProducts
                        ? 'bg-[#09090B]/95 backdrop-blur-md px-3.5 py-2 text-white'
                        : 'bg-[#09090B]/95 backdrop-blur-md shadow-lg px-3.5 py-2 text-white'
                      : 'bg-[#09090B] h-[64px] px-3.5 text-white'
                    : isMobileScrolled
                      ? isAtExploreProducts
                        ? 'bg-white/95 backdrop-blur-md px-3.5 py-2'
                        : 'bg-white/95 backdrop-blur-md shadow-[0_8px_24px_-14px_rgba(15,23,42,0.16)] px-3.5 py-2'
                      : 'bg-white h-[64px] px-3.5'
                }`}
              >
                <div className="w-full relative flex items-center" ref={mobileNotifRef}>
                  <AnimatePresence mode="popLayout" initial={false}>
                    {!isMobileScrolled ? (
                      <motion.div
                        key="mobile-home-compact-header"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
                        className="w-full grid grid-cols-3 items-center"
                      >
                        {/* Left: Hamburger Menu + Compact Search Button fitted inside header */}
                        <div className="justify-self-start flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            aria-label="Open navigation menu"
                            className={`w-9 h-9 -ml-1 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                              isBlackFriday
                                ? 'hover:bg-white/10 text-white'
                                : 'hover:bg-[#F4F8FF] text-slate-900'
                            }`}
                          >
                            <Menu className="w-[22px] h-[22px] stroke-[2]" />
                          </button>

                          <motion.button
                            layoutId="mobile-home-search-morph"
                            type="button"
                            onClick={openFullPageSearch}
                            aria-label="Search products, brands & deals"
                            className={`relative w-9 h-9 rounded-full flex items-center justify-center active:scale-95 transition-colors cursor-pointer ${
                              isBlackFriday
                                ? 'bg-zinc-900 hover:bg-zinc-800 ring-1 ring-[#FACC15]/35 text-[#FACC15]'
                                : 'bg-[#F4F8FF] hover:bg-blue-50 ring-1 ring-slate-200/85 text-[#1D4ED8]'
                            }`}
                          >
                            <Search className="w-4 h-4 stroke-[2.2]" />
                            {searchQuery && (
                              <span
                                className={`absolute top-1 right-1 w-2 h-2 rounded-full ring-2 ${
                                  isBlackFriday ? 'bg-[#FACC15] ring-[#09090B]' : 'bg-[#1D4ED8] ring-white'
                                }`}
                              />
                            )}
                          </motion.button>
                        </div>

                        {/* Center: Stacked Editorial Store Masthead */}
                        <button
                          type="button"
                          onClick={() => onNavigate('home')}
                          aria-label={`${displayStoreName} Home`}
                          className="justify-self-center flex flex-col items-center justify-center cursor-pointer"
                        >
                          <span
                            className={`relative w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center mb-0.5 shadow-xs ${
                              isBlackFriday ? 'bg-[#FACC15] text-black' : 'bg-[#1D4ED8] text-white'
                            }`}
                          >
                            {showSantaCap && <SantaCap size="xs" />}
                            {brandInitial}
                          </span>
                          <span
                            className={`font-display text-[15px] font-extrabold tracking-tight leading-none whitespace-nowrap ${
                              isBlackFriday ? 'text-white' : 'text-slate-900'
                            }`}
                          >
                            {brandPrimary}
                            {brandSecondary && (
                              <>
                                {' '}
                                <span className={isBlackFriday ? 'text-[#FACC15]' : 'text-[#1D4ED8]'}>
                                  {brandSecondary}
                                </span>
                              </>
                            )}
                          </span>
                          <span className="flex items-center gap-1.5 mt-0.5">
                            <span
                              className={`w-2.5 h-px ${isBlackFriday ? 'bg-[#FACC15]/50' : 'bg-slate-300'}`}
                            />
                            <span
                              className={`text-[8px] font-bold tracking-[0.2em] uppercase whitespace-nowrap ${
                                isBlackFriday ? 'text-[#FACC15]' : 'text-slate-400'
                              }`}
                            >
                              {isBlackFriday ? 'BLACK FRIDAY' : siteSettings?.city || 'ABIDJAN'}
                            </span>
                            <span
                              className={`w-2.5 h-px ${isBlackFriday ? 'bg-[#FACC15]/50' : 'bg-slate-300'}`}
                            />
                          </span>
                        </button>

                        {/* Right: Clean Airy Bell + Cart Icons with Corner Count Badges */}
                        <div className="justify-self-end flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => setNotifOpen((prev) => !prev)}
                            aria-label={`Notifications (${unreadCount} unread)`}
                            className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                              isBlackFriday
                                ? 'hover:bg-white/10 text-white'
                                : 'hover:bg-[#F4F8FF] text-slate-900'
                            }`}
                          >
                            <Bell className="w-[21px] h-[21px] stroke-[1.9]" />
                            {unreadCount > 0 && (
                              <span
                                className={`absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums ring-2 ${
                                  isBlackFriday
                                    ? 'bg-[#FACC15] text-black ring-[#09090B]'
                                    : 'bg-[#2563EB] text-white ring-white'
                                }`}
                              >
                                {unreadCount}
                              </span>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={onOpenCart}
                            aria-label={`Open cart (${cartCount} items)`}
                            className={`relative w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                              isBlackFriday
                                ? 'hover:bg-white/10 text-white'
                                : 'hover:bg-[#F4F8FF] text-slate-900'
                            }`}
                          >
                            <ShoppingCart className="w-[21px] h-[21px] stroke-[1.9]" />
                            {cartCount > 0 && (
                              <span
                                className={`absolute top-0.5 right-0.5 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-bold flex items-center justify-center tabular-nums ring-2 ${
                                  isBlackFriday
                                    ? 'bg-[#FACC15] text-black ring-[#09090B]'
                                    : 'bg-[#1D4ED8] text-white ring-white'
                                }`}
                              >
                                {cartCount}
                              </span>
                            )}
                          </button>
                        </div>
                      </motion.div>
                    ) : (
                      /* ENLARGED SEARCH HEADER ON SCROLL: The compact search button expands to become the full sticky header with the horizontal category strip right underneath */
                      <motion.div
                        key="mobile-home-enlarged-search-header"
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 6 }}
                        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                        className="w-full flex flex-col"
                      >
                        <div className="w-full flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setMobileMenuOpen(true)}
                            aria-label="Open navigation sidebar"
                            className={`w-9 h-9 -ml-1 rounded-full active:scale-95 flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                              isBlackFriday
                                ? 'hover:bg-white/10 text-[#FACC15]'
                                : 'hover:bg-[#F4F8FF] text-slate-800 hover:text-[#1D4ED8]'
                            }`}
                          >
                            <Menu className="w-[21px] h-[21px] stroke-[2] shrink-0" />
                          </button>

                          <motion.div
                            layoutId="mobile-home-search-morph"
                            role="button"
                            tabIndex={0}
                            onClick={openFullPageSearch}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                openFullPageSearch();
                              }
                            }}
                            aria-label="Open full-page visual search"
                            className={`flex-1 min-w-0 group flex items-center rounded-full h-10 pl-4 pr-1 active:scale-[0.99] transition-all cursor-pointer ${
                              isBlackFriday
                                ? 'bg-zinc-900 ring-1 ring-zinc-700/90 hover:ring-[#FACC15]/50'
                                : 'bg-[#F4F8FF]/90 ring-1 ring-slate-200/90 hover:bg-white hover:ring-[#1D4ED8]/40'
                            }`}
                          >
                            <span
                              className={`flex-1 min-w-0 truncate text-left text-[13px] ${
                                isBlackFriday
                                  ? searchQuery
                                    ? 'font-semibold text-white'
                                    : 'text-zinc-400'
                                  : searchQuery
                                    ? 'font-semibold text-slate-900'
                                    : 'text-slate-400'
                              }`}
                            >
                              {searchQuery ||
                                (isBlackFriday ? 'Search Black Friday deals...' : 'Search Gladyns...')}
                            </span>

                            {searchQuery && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onSearchChange('');
                                }}
                                aria-label="Clear search"
                                className={`w-7 h-7 mr-1 rounded-full flex items-center justify-center shrink-0 cursor-pointer ${
                                  isBlackFriday
                                    ? 'bg-zinc-800 text-zinc-300 hover:text-white'
                                    : 'bg-slate-200/70 text-slate-500 hover:text-slate-800'
                                }`}
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}

                            <span
                              className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-transform group-hover:scale-[1.03] ${
                                isBlackFriday
                                  ? 'bg-[#FACC15] text-black'
                                  : 'bg-[#1D4ED8] text-white shadow-[0_4px_12px_-3px_rgba(29,78,216,0.5)]'
                              }`}
                            >
                              <Search className="w-4 h-4 stroke-[2.2]" />
                            </span>
                          </motion.div>
                        </div>

                        {/* Horizontal scrollable category pills directly under the enlarged search header (auto-hides once Explore All Products sticky bar takes over) */}
                        {!isAtExploreProducts && (
                          <nav
                            aria-label="Quick categories"
                            className="w-full flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2 pb-0.5"
                          >
                            <button
                              type="button"
                              onClick={() => onNavigate('categories')}
                              className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                                isBlackFriday
                                  ? 'bg-zinc-800 text-white'
                                  : 'bg-[#EFF6FF] text-[#1D4ED8]'
                              }`}
                            >
                              All
                            </button>
                            {(categories && categories.length > 0 ? categories : CATEGORIES).map((cat) => (
                              <button
                                key={cat.slug}
                                type="button"
                                onClick={() => onSelectCategory(cat.slug)}
                                className={`shrink-0 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                                  isBlackFriday
                                    ? 'text-zinc-200 hover:bg-zinc-800 hover:text-white'
                                    : 'text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8]'
                                }`}
                              >
                                {cat.name}
                              </button>
                            ))}
                          </nav>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {renderNotificationDropdown(true)}
                </div>
              </header>
            ) : (
              /* STICKY MOBILE MAIN WEB HEADER FOR ALL NON-HOME PAGES (Category, Brands, Product, Deals, etc.) WITH SMALL SEARCH BUTTON */
              <header
                className={`md:hidden sticky top-0 z-40 w-full backdrop-blur-md border-b h-[62px] px-3 flex items-center justify-between gap-1.5 transition-shadow no-print ${
                  isBlackFriday
                    ? 'bg-[#09090B]/95 border-[#FACC15]/25 text-white'
                    : 'bg-white/95 border-slate-100'
                } ${isMobileScrolled ? 'shadow-[0_6px_20px_-14px_rgba(15,23,42,0.18)]' : ''}`}
              >
                {/* Left: Hamburger Menu + Quick Back to Home */}
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(true)}
                    aria-label="Open navigation menu"
                    className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      isBlackFriday
                        ? 'hover:bg-white/10 text-white'
                        : 'hover:bg-[#F4F8FF] text-slate-900'
                    }`}
                  >
                    <Menu className="w-[22px] h-[22px] stroke-[2]" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('home')}
                    aria-label="Back to Home"
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      isBlackFriday
                        ? 'bg-[#18181B] hover:bg-[#27272A] text-white'
                        : 'bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 hover:text-[#1D4ED8]'
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>

                {/* Center: Main Web Store Masthead */}
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  aria-label={`${displayStoreName} Home`}
                  className="group/brand min-w-0 flex flex-col items-center justify-center cursor-pointer"
                >
                  <span
                    className={`brand-badge-float relative w-5 h-5 rounded-md text-[10px] font-black flex items-center justify-center mb-0.5 shadow-xs transition-transform duration-300 group-hover/brand:scale-110 group-hover/brand:-rotate-6 ${
                      isBlackFriday ? 'bg-[#FACC15] text-black' : 'bg-[#1D4ED8] text-white'
                    }`}
                  >
                    {showSantaCap && <SantaCap size="xs" />}
                    {brandInitial}
                  </span>
                  <span
                    className={`font-display text-[14px] font-extrabold tracking-tight leading-none truncate max-w-[155px] ${
                      isBlackFriday ? 'brand-wordmark-shimmer-bf' : 'brand-wordmark-shimmer'
                    }`}
                  >
                    {brandPrimary}
                    {brandSecondary ? ` ${brandSecondary}` : ''}
                  </span>
                  <span className="flex items-center gap-1 mt-0.5">
                    <span
                      className={`w-2 h-px ${isBlackFriday ? 'bg-[#FACC15]/50' : 'bg-slate-300'}`}
                    />
                    <span
                      className={`text-[7.5px] font-bold tracking-[0.18em] uppercase whitespace-nowrap ${
                        isBlackFriday ? 'text-[#FACC15]' : 'text-slate-400'
                      }`}
                    >
                      {isBlackFriday ? 'BLACK FRIDAY' : siteSettings?.city || 'ABIDJAN'}
                    </span>
                    <span
                      className={`w-2 h-px ${isBlackFriday ? 'bg-[#FACC15]/50' : 'bg-slate-300'}`}
                    />
                  </span>
                </button>

                {/* Right: Small Round Search Button + Bell + Cart */}
                <div className="flex items-center gap-1 shrink-0" ref={mobileNotifRef}>
                  <button
                    type="button"
                    onClick={openFullPageSearch}
                    aria-label="Search products"
                    className="relative w-[34px] h-[34px] rounded-full bg-[#F4F8FF] hover:bg-blue-50 ring-1 ring-slate-200/80 text-[#1D4ED8] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Search className="w-4 h-4 stroke-[2.2]" />
                    {searchQuery && (
                      <span className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full bg-[#1D4ED8] ring-2 ring-white" />
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-label={`Notifications (${unreadCount} unread)`}
                    className="relative w-[34px] h-[34px] rounded-full hover:bg-[#F4F8FF] flex items-center justify-center text-slate-900 transition-colors cursor-pointer"
                  >
                    <Bell className="w-[19px] h-[19px] stroke-[1.9]" />
                    {unreadCount > 0 && (
                      <span className="absolute top-0 right-0 min-w-[15px] h-[15px] px-1 rounded-full bg-[#2563EB] text-white text-[9px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white">
                        {unreadCount}
                      </span>
                    )}
                  </button>
                  {renderNotificationDropdown(true)}

                  <button
                    type="button"
                    onClick={onOpenCart}
                    aria-label={`Open cart (${cartCount} items)`}
                    className="relative w-[34px] h-[34px] rounded-full hover:bg-[#F4F8FF] flex items-center justify-center text-slate-900 transition-colors cursor-pointer"
                  >
                    <ShoppingCart className="w-[19px] h-[19px] stroke-[1.9]" />
                    {cartCount > 0 && (
                      <span className="absolute top-0 right-0 min-w-[15px] h-[15px] px-1 rounded-full bg-[#1D4ED8] text-white text-[9px] font-bold flex items-center justify-center tabular-nums ring-2 ring-white">
                        {cartCount}
                      </span>
                    )}
                  </button>
                </div>
              </header>
            )
          )}
        </>
      )}

      {/* GLOBAL SLIDE-OUT NAVIGATION SIDEBAR DRAWER (Accessible on all pages & viewports) */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 flex no-print">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setMobileMenuOpen(false)}
                  className="fixed inset-0 bg-[#0B1F4D]/45 backdrop-blur-xs"
                />
                <motion.aside
                  initial={{ x: '-100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '-100%' }}
                  transition={{ type: 'spring', stiffness: 360, damping: 32 }}
                  className="relative z-10 w-[88vw] max-w-[360px] h-full bg-white shadow-[0_24px_64px_-12px_rgba(11,31,77,0.45)] flex flex-col overflow-hidden"
                >
                  {/* 1. ROYAL BLUE EDITORIAL SIDEBAR HEADER */}
                  <div className="relative shrink-0 bg-gradient-to-br from-[#0B1F4D] via-[#1E40AF] to-[#2563EB] text-white px-5 pt-5 pb-4 overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-12 -right-12 w-36 h-36 rounded-full bg-white/10 blur-2xl"
                    />
                    <div className="relative flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-xl bg-white text-[#1D4ED8] text-sm font-black flex items-center justify-center shadow-sm shrink-0">
                          {brandInitial}
                        </span>
                        <div className="min-w-0">
                          <span className="font-display text-base font-extrabold text-white truncate block leading-tight">
                            {brandPrimary}
                            {brandSecondary && (
                              <>
                                {' '}
                                <span className="text-blue-200">{brandSecondary}</span>
                              </>
                            )}
                          </span>
                          <span className="text-[10px] font-medium text-blue-100/90 block truncate">
                            {siteSettings?.city || 'Abidjan'} · Official Storefront
                          </span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setMobileMenuOpen(false)}
                        aria-label="Close menu"
                        className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white ring-1 ring-white/20 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Glass Profile / Auth Card integrated inside Royal Header */}
                    {isAuthenticated ? (
                      <div className="relative mt-4 p-3 rounded-2xl bg-white/12 backdrop-blur-md ring-1 ring-white/20 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            onNavigateProfile('info');
                          }}
                          className="w-full flex items-center gap-3 text-left cursor-pointer"
                        >
                          <ProfileAvatar
                            avatar={userProfile.avatar}
                            name={userProfile.fullName || 'Customer'}
                            size="md"
                            shape="circle"
                            className="ring-2 ring-white/40 shadow-xs"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-white truncate">
                              {userProfile.fullName}
                            </p>
                            <p className="text-[11px] text-blue-100/85 truncate">{userProfile.email}</p>
                            <p className="inline-flex items-center gap-1 mt-0.5 text-[10px] font-mono font-bold text-blue-200">
                              <Lock className="w-2.5 h-2.5" />
                              <span>ID: {customerId}</span>
                            </p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 text-blue-200 shrink-0" />
                        </button>
                        {onSignOut && (
                          <div className="pt-0.5">
                            <button
                              type="button"
                              onClick={() => {
                                setMobileMenuOpen(false);
                                onSignOut();
                              }}
                              className="w-full h-8 rounded-xl bg-white text-[#1D4ED8] hover:bg-blue-50 text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <LogOut className="w-3.5 h-3.5" />
                              <span>Sign Out</span>
                            </button>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="relative mt-4 p-3 rounded-2xl bg-white/12 backdrop-blur-md ring-1 ring-white/20 space-y-2.5">
                        <div>
                          <p className="text-xs font-extrabold text-white">Customer Account</p>
                          <p className="text-[11px] text-blue-100/90 mt-0.5">
                            Sign in or register to track orders &amp; save favorites.
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              onNavigate('login');
                            }}
                            className="h-9 rounded-xl bg-white hover:bg-blue-50 text-[#1D4ED8] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-xs"
                          >
                            <LogIn className="w-3.5 h-3.5" />
                            <span>Sign In</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              onNavigate('register');
                            }}
                            className="h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white ring-1 ring-white/25 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Register</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* 2. SCROLLABLE BODY: LANGUAGE + LIVE QUICK SHOP PRODUCTS + STRUCTURED NAV */}
                  <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5">
                    {/* Sidebar-Only Language Switcher */}
                    <div className="px-3.5 py-2.5 rounded-2xl bg-[#F4F8FF] border border-blue-100 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Language / Langue</span>
                      <LanguageToggle />
                    </div>

                    {/* STANDALONE CUSTOMER PWA INSTALL CARD */}
                    <PwaInstallButton
                      variant="storefront"
                      layout="sidebar-card"
                      onActionDone={() => setMobileMenuOpen(false)}
                    />

                    {/* LIVE SHOPPABLE PRODUCTS INSIDE SIDEBAR */}
                    <section className="rounded-2xl bg-[#F4F8FF]/85 border border-blue-100 p-3.5 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-display text-xs font-extrabold text-slate-900">
                          Quick Shop Products
                        </h3>
                        <button
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            onNavigate(
                              sidebarProductTab === 'deals'
                                ? 'hot-deals'
                                : sidebarProductTab === 'new'
                                  ? 'new-arrivals'
                                  : 'categories'
                            );
                          }}
                          className="text-[11px] font-bold text-[#1D4ED8] hover:underline inline-flex items-center gap-0.5 cursor-pointer"
                        >
                          <span>See All</span>
                          <ArrowRight className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Segmented Filter Tabs */}
                      <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-white ring-1 ring-blue-100">
                        {[
                          { id: 'deals' as const, label: 'Hot Deals' },
                          { id: 'new' as const, label: 'New' },
                          { id: 'featured' as const, label: 'Top Picks' },
                        ].map((tab) => (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => setSidebarProductTab(tab.id)}
                            className={`h-7 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                              sidebarProductTab === tab.id
                                ? 'bg-[#1D4ED8] text-white shadow-xs'
                                : 'text-slate-600 hover:text-[#1D4ED8]'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      {/* 2-Column Live Product Grid inside Sidebar */}
                      <div className="grid grid-cols-2 gap-2.5">
                        {sidebarProducts.map((prod) => {
                          const isQuickAdded = sidebarAddedId === prod.id;
                          return (
                            <article
                              key={prod.id}
                              className="group bg-white rounded-xl overflow-hidden ring-1 ring-blue-100/90 hover:ring-blue-300 shadow-[0_6px_16px_-12px_rgba(29,78,216,0.22)] flex flex-col justify-between transition-all"
                            >
                              <div>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setMobileMenuOpen(false);
                                    onNavigateProduct(prod);
                                  }}
                                  className="relative aspect-[4/3] w-full block overflow-hidden bg-[#F4F8FF] cursor-pointer"
                                >
                                  <ResilientImage
                                    src={prod.image}
                                    alt={prod.name}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />
                                  {prod.discountPercent ? (
                                    <span className="absolute top-1.5 left-1.5 bg-[#DC2626] text-white text-[9px] font-extrabold px-1.5 py-0.5 rounded tabular-nums">
                                      -{prod.discountPercent}%
                                    </span>
                                  ) : null}
                                </button>
                                <div className="px-2.5 pt-2 pb-1">
                                  <p className="text-[10px] font-medium text-slate-400 truncate">
                                    {prod.brand}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setMobileMenuOpen(false);
                                      onNavigateProduct(prod);
                                    }}
                                    className="text-left block w-full cursor-pointer"
                                  >
                                    <h4 className="text-[11px] font-bold text-slate-900 group-hover:text-[#1D4ED8] line-clamp-1 leading-snug transition-colors">
                                      {prod.name}
                                    </h4>
                                  </button>
                                  <p className="text-[11px] font-extrabold text-[#1D4ED8] tabular-nums mt-0.5">
                                    {formatFCFA(prod.price)}
                                  </p>
                                </div>
                              </div>

                              <div className="px-2 pb-2 pt-1">
                                <button
                                  type="button"
                                  onClick={() => handleSidebarQuickAdd(prod)}
                                  className={`w-full h-7 rounded-lg text-[10px] font-bold inline-flex items-center justify-center gap-1 transition-all duration-200 cursor-pointer active:scale-[0.97] ${
                                    isQuickAdded
                                      ? 'bg-emerald-600 text-white'
                                      : 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:from-[#1E40AF] hover:to-[#1D4ED8] text-white shadow-xs'
                                  }`}
                                >
                                  {isQuickAdded ? (
                                    <>
                                      <Check className="w-3 h-3" />
                                      <span>Added</span>
                                    </>
                                  ) : (
                                    <>
                                      <Plus className="w-3 h-3" />
                                      <span>Add to Cart</span>
                                    </>
                                  )}
                                </button>
                              </div>
                            </article>
                          );
                        })}
                      </div>
                    </section>

                    {/* ORGANIZED NAVIGATION GROUPS */}
                    <nav className="space-y-4">
                      {/* Group 1: Shop & Explore */}
                      <div className="space-y-1">
                        <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Shop &amp; Explore
                        </p>
                        {[
                          { label: 'Home', icon: Home, view: 'home' as AppView },
                          { label: 'FOR YOU (My Store)', icon: Store, view: 'for-you' as AppView },
                          { label: 'Shop Categories', icon: LayoutGrid, view: 'categories' as AppView },
                          { label: 'Official Brands', icon: Tag, view: 'brands' as AppView },
                          { label: 'Hot Deals', icon: Flame, view: 'hot-deals' as AppView, hot: true },
                          { label: 'New Arrivals', icon: Sparkles, view: 'new-arrivals' as AppView },
                          {
                            label: 'Sold Out / Unavailable',
                            icon: PackageX,
                            view: 'unavailable' as AppView,
                            count: unavailableCount,
                          },
                        ].map((item) => {
                          const Icon = item.icon;
                          const active = currentView === item.view;
                          return (
                            <button
                              key={item.label}
                              type="button"
                              onClick={() => {
                                setMobileMenuOpen(false);
                                onNavigate(item.view);
                              }}
                              className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                                active
                                  ? 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white shadow-[0_8px_18px_-8px_rgba(29,78,216,0.65)]'
                                  : 'text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8]'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span
                                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                    active
                                      ? 'bg-white/18 text-white'
                                      : item.hot
                                        ? 'bg-blue-50 text-[#2563EB]'
                                        : 'bg-[#F4F8FF] text-[#1D4ED8]'
                                  }`}
                                >
                                  <Icon className="w-3.5 h-3.5" />
                                </span>
                                <span>{item.label}</span>
                              </span>
                              {item.count ? (
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                                    active
                                      ? 'bg-white text-[#1D4ED8]'
                                      : 'bg-blue-50 text-[#1D4ED8]'
                                  }`}
                                >
                                  {item.count}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}
                      </div>

                      {/* Group 1B: Expandable Departments & Sub-Categories Tree */}
                      <div className="space-y-1.5 pt-2 border-t border-blue-100">
                        <div className="px-2.5 flex items-center justify-between">
                          <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400">
                            Departments &amp; Sub-Categories
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              setMobileMenuOpen(false);
                              onNavigate('categories');
                            }}
                            className="text-[10.5px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                          >
                            All
                          </button>
                        </div>

                        <div className="space-y-1">
                          {(categories && categories.length > 0 ? categories : CATEGORIES).map(
                            (cat) => {
                              const subs = cat.subCategories || [];
                              const isExpanded = expandedSidebarCat === cat.slug;
                              return (
                                <div
                                  key={cat.slug}
                                  className="rounded-xl bg-[#F8FAFF] border border-blue-100/80 overflow-hidden"
                                >
                                  <div className="flex items-center justify-between">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setMobileMenuOpen(false);
                                        onSelectCategory(cat.slug);
                                      }}
                                      className="flex-1 min-w-0 px-3 py-2 flex items-center gap-2.5 text-left hover:text-[#1D4ED8] transition-colors cursor-pointer"
                                    >
                                      <span className="w-7 h-7 rounded-lg overflow-hidden bg-white ring-1 ring-blue-100 shrink-0">
                                        <ResilientImage
                                          src={cat.image}
                                          alt={cat.name}
                                          className="w-full h-full object-cover"
                                        />
                                      </span>
                                      <div className="min-w-0">
                                        <p className="text-xs font-bold text-slate-800 truncate">
                                          {cat.name}
                                        </p>
                                        {subs.length > 0 && (
                                          <p className="text-[10px] text-slate-400 truncate">
                                            {subs.length} sub-categories
                                          </p>
                                        )}
                                      </div>
                                    </button>
                                    {subs.length > 0 && (
                                      <button
                                        type="button"
                                        aria-label={`Toggle ${cat.name} sub-categories`}
                                        onClick={() =>
                                          setExpandedSidebarCat((prev) =>
                                            prev === cat.slug ? null : cat.slug
                                          )
                                        }
                                        className="w-9 h-9 mr-1 rounded-lg hover:bg-blue-100/60 text-slate-500 hover:text-[#1D4ED8] flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                      >
                                        <ChevronDown
                                          className={`w-4 h-4 transition-transform duration-200 ${
                                            isExpanded ? 'rotate-180 text-[#1D4ED8]' : ''
                                          }`}
                                        />
                                      </button>
                                    )}
                                  </div>

                                  <AnimatePresence initial={false}>
                                    {isExpanded && subs.length > 0 && (
                                      <motion.div
                                        initial={{ height: 0, opacity: 0 }}
                                        animate={{ height: 'auto', opacity: 1 }}
                                        exit={{ height: 0, opacity: 0 }}
                                        transition={{ duration: 0.2 }}
                                        className="overflow-hidden"
                                      >
                                        <div className="px-3 pb-2.5 pt-1 border-t border-blue-100/70 bg-white flex flex-wrap gap-1.5">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setMobileMenuOpen(false);
                                              onSelectCategory(cat.slug);
                                            }}
                                            className="px-2.5 py-1 rounded-lg bg-[#EFF6FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-[11px] font-bold transition-colors cursor-pointer"
                                          >
                                            All {cat.name.split(' ')[0]}
                                          </button>
                                          {subs.map((sub) => (
                                            <button
                                              key={sub.slug}
                                              type="button"
                                              onClick={() => {
                                                setMobileMenuOpen(false);
                                                onSelectCategory(cat.slug, sub.slug);
                                              }}
                                              className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-1 rounded-lg bg-[#F4F8FF] hover:bg-[#1D4ED8] ring-1 ring-slate-200/80 hover:ring-[#1D4ED8] text-slate-700 hover:text-white text-[11px] font-semibold transition-colors cursor-pointer"
                                            >
                                              {sub.image && (
                                                <span className="w-4 h-4 rounded overflow-hidden bg-white shrink-0">
                                                  <ResilientImage
                                                    src={sub.image}
                                                    alt={sub.name}
                                                    className="w-full h-full object-cover"
                                                  />
                                                </span>
                                              )}
                                              <span>{sub.name}</span>
                                            </button>
                                          ))}
                                        </div>
                                      </motion.div>
                                    )}
                                  </AnimatePresence>
                                </div>
                              );
                            }
                          )}
                        </div>
                      </div>

                      {/* Group 2: Account & Services */}
                      <div className="space-y-1 pt-2 border-t border-blue-100">
                        <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Account &amp; Orders
                        </p>
                        {[
                          { label: 'My Orders', icon: Package, view: 'orders' as AppView },
                          {
                            label: 'Saved Wishlist',
                            icon: Heart,
                            view: 'wishlist' as AppView,
                            count: wishlistCount,
                          },
                        ].map((item) => {
                          const Icon = item.icon;
                          const active = currentView === item.view;
                          return (
                            <button
                              key={item.label}
                              type="button"
                              onClick={() => {
                                setMobileMenuOpen(false);
                                onNavigate(item.view);
                              }}
                              className={`w-full px-3 py-2.5 rounded-xl flex items-center justify-between text-xs sm:text-[13px] font-semibold transition-all cursor-pointer ${
                                active
                                  ? 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] text-white shadow-[0_8px_18px_-8px_rgba(29,78,216,0.65)]'
                                  : 'text-slate-700 hover:bg-[#F4F8FF] hover:text-[#1D4ED8]'
                              }`}
                            >
                              <span className="flex items-center gap-2.5">
                                <span
                                  className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                    active
                                      ? 'bg-white/18 text-white'
                                      : 'bg-[#F4F8FF] text-[#1D4ED8]'
                                  }`}
                                >
                                  <Icon className="w-3.5 h-3.5" />
                                </span>
                                <span>{item.label}</span>
                              </span>
                              {item.count ? (
                                <span
                                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                                    active
                                      ? 'bg-white text-[#1D4ED8]'
                                      : 'bg-blue-50 text-[#1D4ED8]'
                                  }`}
                                >
                                  {item.count}
                                </span>
                              ) : null}
                            </button>
                          );
                        })}

                        <button
                          type="button"
                          onClick={() => {
                            setMobileMenuOpen(false);
                            onOpenTrackOrder();
                          }}
                          className="w-full px-3 py-2.5 rounded-xl flex items-center gap-2.5 text-xs sm:text-[13px] font-semibold text-[#1D4ED8] hover:bg-[#F4F8FF] transition-colors cursor-pointer"
                        >
                          <span className="w-7 h-7 rounded-lg bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                            <Truck className="w-3.5 h-3.5" />
                          </span>
                          <span>Track an Order</span>
                        </button>
                      </div>

                      {/* Group 3: Store Information */}
                      <div className="space-y-1 pt-2 border-t border-blue-100">
                        <p className="px-2.5 text-[10px] font-bold uppercase tracking-[0.14em] text-slate-400 mb-1.5">
                          Store Info
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {[
                            { label: 'About Us', icon: Info, view: 'about' as AppView },
                            { label: 'Our Location', icon: MapPin, view: 'location' as AppView },
                            { label: 'Terms', icon: FileText, view: 'terms' as AppView },
                            { label: 'Refund Policy', icon: RotateCcw, view: 'refund-policy' as AppView },
                          ].map((item) => {
                            const Icon = item.icon;
                            const active = currentView === item.view;
                            return (
                              <button
                                key={item.label}
                                type="button"
                                onClick={() => {
                                  setMobileMenuOpen(false);
                                  onNavigate(item.view);
                                }}
                                className={`px-3 py-2 rounded-xl flex items-center gap-2 text-[11px] font-semibold transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[#1D4ED8] text-white'
                                    : 'bg-[#F4F8FF] text-slate-700 hover:bg-blue-100/70 hover:text-[#1D4ED8]'
                                }`}
                              >
                                <Icon className="w-3.5 h-3.5 shrink-0" />
                                <span className="truncate">{item.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </nav>
                  </div>

                  {/* 3. STICKY BEAUTIFIED CART CTA FOOTER */}
                  <div className="shrink-0 p-4 bg-white/95 backdrop-blur-md border-t border-blue-100">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMenuOpen(false);
                        onOpenCart();
                      }}
                      className="group/cart w-full h-11 rounded-xl bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#1E3A8A] text-white text-xs font-bold tracking-wide flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer ring-1 ring-inset ring-white/20 shadow-[0_12px_24px_-10px_rgba(29,78,216,0.65)] hover:shadow-[0_16px_28px_-8px_rgba(29,78,216,0.8)] hover:-translate-y-0.5 active:scale-[0.98]"
                    >
                      <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover/cart:scale-105">
                        <ShoppingCart className="w-3.5 h-3.5" />
                      </span>
                      <span>View Shopping Cart ({cartCount})</span>
                    </button>
                  </div>
                </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* IMMEDIATE SCROLL-TO-TOP ARROW UP BUTTON */}
      <AnimatePresence>
        {showBackToTop && currentView !== 'product-detail' && (
          <motion.button
            key="back-to-top-arrow"
            type="button"
            aria-label="Back to top"
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            initial={{ opacity: 0, scale: 0.72, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.72, y: 16 }}
            whileHover={{ y: -2, scale: 1.06 }}
            whileTap={{ scale: 0.9 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            className={`fixed right-3.5 md:right-6 z-40 w-10 h-10 md:w-11 md:h-11 rounded-full bg-gradient-to-tr from-[#1D4ED8] via-[#2563EB] to-[#60A5FA] text-white shadow-[0_12px_28px_-6px_rgba(29,78,216,0.65)] ring-1 ring-white/25 flex items-center justify-center cursor-pointer transition-[bottom] duration-300 no-print ${
              isDownHeaderVisible
                ? 'bottom-[calc(132px+env(safe-area-inset-bottom))] md:bottom-[84px]'
                : 'bottom-[74px] md:bottom-[84px]'
            }`}
          >
            <ArrowUp className="w-5 h-5 stroke-[2.4]" />
          </motion.button>
        )}
      </AnimatePresence>

      {/* MOBILE EDGE-TO-EDGE ANIMATED GLASS DOWN HEADER (Hidden on Cart & Checkout on mobile) */}
      {!hideMobileHeaderAndSearch && (
      <motion.div
        initial={false}
        animate={
          isDownHeaderVisible
            ? { y: 0, opacity: 1 }
            : { y: '100%', opacity: 0 }
        }
        transition={{
          type: 'spring',
          stiffness: 380,
          damping: 34,
          mass: 0.85,
        }}
        onPointerEnter={() => {
          downHeaderHoverRef.current = true;
          setIsDownHeaderVisible(true);
        }}
        onPointerLeave={() => {
          downHeaderHoverRef.current = false;
        }}
        aria-hidden={!isDownHeaderVisible}
        className={`md:hidden fixed inset-x-0 bottom-0 w-full z-40 no-print ${
          isDownHeaderVisible ? 'pointer-events-auto' : 'pointer-events-none'
        }`}
      >
        <nav
          aria-label="Mobile quick navigation"
          className="relative w-full bg-[#0B1F4D]/95 backdrop-blur-xl px-1.5 pt-1.5 pb-[max(0.45rem,env(safe-area-inset-bottom))] shadow-[0_-12px_34px_-8px_rgba(29,78,216,0.45)] overflow-hidden"
        >
          {/* Subtle top specular edge sheen */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-white/10 via-white/35 to-white/10"
          />

          <div className="relative w-full grid grid-cols-6 items-center gap-0.5">
            {mobileNavTabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  whileTap={{ scale: 0.86 }}
                  onClick={tab.onClick}
                  className={`relative min-w-0 h-[50px] flex flex-col items-center justify-center gap-0.5 rounded-2xl transition-colors cursor-pointer select-none ${
                    tab.active ? 'text-white' : 'text-blue-200/75 hover:text-white'
                  }`}
                >
                  {/* Liquid spring-gliding active royal blue pill */}
                  {tab.active && (
                    <motion.span
                      layoutId="mobile-dock-active-pill"
                      transition={{
                        type: 'spring',
                        stiffness: 430,
                        damping: 30,
                        mass: 0.8,
                      }}
                      className="absolute inset-0.5 rounded-[14px] bg-gradient-to-tr from-[#1D4ED8] via-[#2563EB] to-[#60A5FA] shadow-[0_8px_20px_-4px_rgba(37,99,235,0.75)]"
                    />
                  )}

                  {/* Animated icon with subtle active lift */}
                  <motion.span
                    animate={tab.active ? { y: -1, scale: 1.12 } : { y: 0, scale: 1 }}
                    transition={{ type: 'spring', stiffness: 450, damping: 24 }}
                    className="relative z-10 flex items-center justify-center"
                  >
                    <Icon
                      className={`w-[18px] h-[18px] ${
                        tab.active
                          ? 'stroke-[2.3] text-white'
                          : tab.id === 'my-store'
                            ? 'stroke-[1.9] text-blue-300'
                            : 'stroke-[1.9]'
                      }`}
                    />
                    {tab.badge > 0 && (
                      <motion.span
                        initial={{ scale: 0.6 }}
                        animate={{ scale: 1 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 20 }}
                        className="absolute -top-1.5 -right-2.5 min-w-[15px] h-[15px] px-1 rounded-full bg-white text-[#1D4ED8] text-[9px] font-extrabold flex items-center justify-center tabular-nums ring-2 ring-[#0B1F4D]"
                      >
                        {tab.badge}
                      </motion.span>
                    )}
                  </motion.span>

                  <span
                    className={`relative z-10 text-[9.5px] leading-tight whitespace-nowrap truncate max-w-[92%] tracking-tight transition-opacity ${
                      tab.active ? 'font-bold text-white opacity-100' : 'font-medium opacity-80'
                    }`}
                  >
                    {tab.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </nav>
      </motion.div>
      )}

      {/* FULL-PAGE VISUAL SEARCH EXPERIENCE */}
      <FullPageSearchOverlay
        isOpen={searchOverlayOpen}
        searchQuery={searchQuery}
        products={products}
        brands={brands}
        categories={categories}
        wishlistIds={wishlistIds}
        customerId={customerId}
        onSearchChange={onSearchChange}
        onSearchSubmit={(q) => onSearchSubmit?.(q)}
        onClose={() => setSearchOverlayOpen(false)}
        onOpenProduct={(product) => {
          setSearchOverlayOpen(false);
          onNavigateProduct(product);
        }}
        onSelectBrand={(brand) => {
          setSearchOverlayOpen(false);
          onNavigateBrand(brand);
        }}
        onSelectCategory={(slug, subSlug) => {
          setSearchOverlayOpen(false);
          onSelectCategory(slug, subSlug);
        }}
        onOpenUnavailable={() => {
          setSearchOverlayOpen(false);
          onNavigate('unavailable');
        }}
        onAddToCart={onAddToCart}
        onToggleWishlist={onToggleWishlist}
      />
    </>
  );
};
