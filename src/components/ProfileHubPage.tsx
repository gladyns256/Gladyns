import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  User,
  MapPin,
  Plus,
  Check,
  ArrowLeft,
  Package,
  Heart,
  ArrowRight,
  Truck,
  ChevronRight,
  Sparkles,
  Copy,
  Lock,
  LogOut,
  Settings,
  Bell,
  CreditCard,
  Globe,
  Eye,
  EyeOff,
  Trash2,
  AlertCircle,
  Banknote,
  Smartphone,
  Crosshair,
  Loader2,
  Camera,
  Upload,
} from 'lucide-react';
import {
  CustomerPreferences,
  OrderRecord,
  PaymentMethod,
  Product,
  ProfileTab,
  SavedAddress,
  UserProfile,
} from '../types/marketplace';
import { PRODUCTS } from '../data/marketplace';
import { formatFCFA } from '../utils/marketplaceStorage';
import { CatalogProductCard } from './MarketplaceCard';
import { ResilientImage } from './ResilientImage';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { getOrderStatusMeta } from './OrderTimelineStepper';
import { evaluatePasswordStrength } from '../utils/customerAuth';
import { useLanguage } from '../utils/i18n';
import { requestGpsLocation } from '../utils/activityTracker';
import { ProfileAvatar, compressAvatarFile } from './ProfileAvatar';

const PROFILE_HERO_IMAGES: HeroSlideImage[] = [
  { src: '/src/assets/images/prod_laptop_silver_1794953195870.jpg', alt: 'ArcMarket Personal Hub' },
  { src: '/src/assets/images/prod_anc_earbuds_1794953198544.jpg', alt: 'Saved Audio Favorites' },
  { src: '/src/assets/images/prod_smartwatch_titan_1794953199342.jpg', alt: 'Member Wearables' },
  { src: '/src/assets/images/cat_home_bento_1794953199806.jpg', alt: 'Smart Home Collection' },
];

type ShowcaseShelf = 'for-you' | 'saved-again' | 'deals';

interface ProfileHubPageProps {
  products?: Product[];
  activeTab: ProfileTab;
  onChangeTab: (tab: ProfileTab) => void;
  profile: UserProfile;
  customerId: string;
  hasPassword?: boolean;
  preferences?: CustomerPreferences;
  onSaveProfile: (profile: UserProfile) => void;
  onUpdatePreferences?: (next: CustomerPreferences) => void;
  onChangePassword?: (
    currentPassword: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  onClearRecentProducts?: () => void;
  onDeleteAccount?: () => void;
  onSignOut?: () => void;
  ordersCount: number;
  wishlistCount: number;
  wishlistIds: string[];
  recentProductIds: string[];
  orders: OrderRecord[];
  justAddedId: string | null;
  addresses: SavedAddress[];
  onAddAddress: (addr: Omit<SavedAddress, 'id'>) => void;
  onSetDefaultAddress: (id: string) => void;
  onOpenOrders: () => void;
  onOpenWishlist: () => void;
  onOpenTrackOrder: () => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onBrowseMarketplace: () => void;
  onBackHome: () => void;
}

const DEFAULT_PREFERENCES: CustomerPreferences = {
  orderUpdates: true,
  restockAlerts: true,
  dealOffers: true,
  defaultPaymentMethod: 'Payment on Delivery (Cash)',
};

export const ProfileHubPage: React.FC<ProfileHubPageProps> = ({
  products,
  activeTab,
  onChangeTab,
  profile,
  customerId,
  hasPassword = false,
  preferences,
  onSaveProfile,
  onUpdatePreferences,
  onChangePassword,
  onClearRecentProducts,
  onDeleteAccount,
  onSignOut,
  ordersCount,
  wishlistCount,
  wishlistIds,
  recentProductIds,
  orders,
  justAddedId,
  addresses,
  onAddAddress,
  onSetDefaultAddress,
  onOpenOrders,
  onOpenWishlist,
  onOpenTrackOrder,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onBrowseMarketplace,
  onBackHome,
}) => {
  const { lang, setLang } = useLanguage();
  const activePrefs = preferences ?? DEFAULT_PREFERENCES;

  const [formState, setFormState] = useState<UserProfile>(profile);
  const [savedNotice, setSavedNotice] = useState(false);
  const [copiedId, setCopiedId] = useState(false);
  const avatarInputRef = useRef<HTMLInputElement>(null);
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [avatarFeedback, setAvatarFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const handleAvatarFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setAvatarUploading(true);
    setAvatarFeedback(null);
    try {
      const dataUrl = await compressAvatarFile(file);
      const nextProfile: UserProfile = {
        ...formState,
        fullName: formState.fullName || profile.fullName,
        email: formState.email || profile.email,
        phone: formState.phone || profile.phone,
        avatar: dataUrl,
      };
      setFormState(nextProfile);
      onSaveProfile(nextProfile);
      setAvatarFeedback({ type: 'ok', text: 'Profile photo updated!' });
    } catch (err) {
      setAvatarFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to upload photo.',
      });
    } finally {
      setAvatarUploading(false);
    }
  };

  const handleRemoveAvatar = () => {
    const nextProfile: UserProfile = {
      ...formState,
      fullName: formState.fullName || profile.fullName,
      email: formState.email || profile.email,
      phone: formState.phone || profile.phone,
      avatar: undefined,
    };
    setFormState(nextProfile);
    onSaveProfile(nextProfile);
    setAvatarFeedback({ type: 'ok', text: 'Profile photo removed.' });
  };

  const [showAddrForm, setShowAddrForm] = useState(false);
  const [addrLabel, setAddrLabel] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrStreet, setAddrStreet] = useState('');
  const [addrPhone, setAddrPhone] = useState(profile.phone);
  const [locatingAddr, setLocatingAddr] = useState(false);
  const [addrGeoMsg, setAddrGeoMsg] = useState<string | null>(null);

  const handleDetectAddressGps = async () => {
    setLocatingAddr(true);
    setAddrGeoMsg(null);
    const result = await requestGpsLocation();
    setLocatingAddr(false);
    if (!result.ok || !result.location) {
      setAddrGeoMsg(result.error || 'Could not detect your location.');
      return;
    }
    const loc = result.location;
    const resolvedCity =
      loc.neighborhood && loc.neighborhood.toLowerCase() !== loc.city.toLowerCase()
        ? `${loc.city} · ${loc.neighborhood}`
        : loc.city;
    if (resolvedCity) setAddrCity(resolvedCity);
    if (loc.street || loc.formattedAddress) {
      setAddrStreet(loc.street || loc.formattedAddress || '');
    }
    setAddrGeoMsg(`GPS detected: ${resolvedCity}${loc.country ? `, ${loc.country}` : ''}`);
  };

  // Settings Tab State
  const [currentPwd, setCurrentPwd] = useState('');
  const [newPwd, setNewPwd] = useState('');
  const [confirmPwd, setConfirmPwd] = useState('');
  const [showPwdFields, setShowPwdFields] = useState(false);
  const [pwdBusy, setPwdBusy] = useState(false);
  const [pwdError, setPwdError] = useState<string | null>(null);
  const [pwdSuccess, setPwdSuccess] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const [activeShelf, setActiveShelf] = useState<ShowcaseShelf>('for-you');

  const pwdStrength = evaluatePasswordStrength(newPwd);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onChangePassword) return;
    setPwdError(null);
    setPwdSuccess(false);

    if (hasPassword && !currentPwd) {
      setPwdError('Please enter your current password.');
      return;
    }
    if (newPwd.length < 8) {
      setPwdError('New password must be at least 8 characters.');
      return;
    }
    if (newPwd !== confirmPwd) {
      setPwdError('New passwords do not match.');
      return;
    }

    setPwdBusy(true);
    try {
      const res = await onChangePassword(currentPwd, newPwd);
      if (!res.ok) {
        setPwdError(res.error || 'Could not update password.');
        return;
      }
      setCurrentPwd('');
      setNewPwd('');
      setConfirmPwd('');
      setPwdSuccess(true);
      window.setTimeout(() => setPwdSuccess(false), 3000);
    } finally {
      setPwdBusy(false);
    }
  };

  const togglePref = (key: 'orderUpdates' | 'restockAlerts' | 'dealOffers') => {
    onUpdatePreferences?.({
      ...activePrefs,
      [key]: !activePrefs[key],
    });
  };

  const setPreferredPayment = (method: PaymentMethod) => {
    onUpdatePreferences?.({
      ...activePrefs,
      defaultPaymentMethod: method,
    });
  };

  useEffect(() => {
    setFormState(profile);
    setAddrPhone(profile.phone);
  }, [profile.fullName, profile.email, profile.phone, profile.avatar]);

  const handleCopyCustomerId = () => {
    navigator.clipboard?.writeText(customerId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
  };

  const defaultAddress = useMemo(
    () => addresses.find((a) => a.isDefault) || addresses[0],
    [addresses]
  );

  const latestOrder = orders[0] || null;

  const catalogProducts = products ?? PRODUCTS;

  // Curated product shelves so shoppers can seamlessly discover or revisit products right from Profile
  const shelfProducts = useMemo<Product[]>(() => {
    const productById = new Map(catalogProducts.map((p) => [p.id, p]));
    const uniqueAdd = (list: Product[], item: Product | undefined) => {
      if (item && !list.some((p) => p.id === item.id)) {
        list.push(item);
      }
    };

    if (activeShelf === 'deals') {
      const deals = catalogProducts.filter((p) => p.isHotDeal);
      if (deals.length >= 24) return deals.slice(0, 24);
      const padded = [...deals];
      catalogProducts.filter((p) => p.discountPercent && !p.isHotDeal).forEach((p) =>
        uniqueAdd(padded, p)
      );
      catalogProducts.filter((p) => p.isFeatured).forEach((p) => uniqueAdd(padded, p));
      catalogProducts.forEach((p) => uniqueAdd(padded, p));
      return padded.slice(0, 24);
    }

    if (activeShelf === 'saved-again') {
      const curated: Product[] = [];
      // 1. Saved wishlist items first
      wishlistIds.forEach((id) => uniqueAdd(curated, productById.get(id)));
      // 2. Previously ordered items (Buy Again)
      orders.forEach((order) => {
        order.items.forEach((item) => uniqueAdd(curated, productById.get(item.productId)));
      });
      // 3. Pad cleanly with top-rated favorites and catalog picks so the shelf shows 24 products
      catalogProducts.filter((p) => p.isFeatured || p.rating >= 4.8).forEach((p) =>
        uniqueAdd(curated, p)
      );
      catalogProducts.forEach((p) => uniqueAdd(curated, p));
      return curated.slice(0, 24);
    }

    // Default: "For You" — recently viewed + matching categories from history + featured top picks
    const picked: Product[] = [];
    recentProductIds.forEach((id) => uniqueAdd(picked, productById.get(id)));

    const preferredCategories = new Set<string>();
    picked.forEach((p) => preferredCategories.add(p.category));
    wishlistIds.forEach((id) => {
      const found = productById.get(id);
      if (found) preferredCategories.add(found.category);
    });

    if (preferredCategories.size > 0) {
      catalogProducts.filter((p) => preferredCategories.has(p.category)).forEach((p) =>
        uniqueAdd(picked, p)
      );
    }

    catalogProducts.filter((p) => p.isFeatured || p.isNewArrival).forEach((p) =>
      uniqueAdd(picked, p)
    );
    catalogProducts.forEach((p) => uniqueAdd(picked, p));
    return picked.slice(0, 24);
  }, [activeShelf, catalogProducts, recentProductIds, wishlistIds, orders]);

  const handleProfileSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      fullName: formState.fullName.trim() || profile.fullName,
      email: formState.email.trim() || profile.email,
      phone: formState.phone.trim() || profile.phone,
      avatar: formState.avatar,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2400);
  };

  const handleCreateAddress = (e: React.FormEvent) => {
    e.preventDefault();
    if (!addrLabel.trim() || !addrCity.trim() || !addrStreet.trim()) return;
    onAddAddress({
      label: addrLabel.trim(),
      fullName: formState.fullName,
      phone: addrPhone.trim() || formState.phone,
      city: addrCity.trim(),
      street: addrStreet.trim(),
      isDefault: addresses.length === 0,
    });
    setAddrLabel('');
    setAddrCity('');
    setAddrStreet('');
    setAddrPhone(profile.phone);
    setShowAddrForm(false);
  };

  const profileHeroImages = useMemo(
    () =>
      buildLiveProductHeroSlides(catalogProducts, {
        maxSlides: 6,
        fallbackSlides: PROFILE_HERO_IMAGES,
      }),
    [catalogProducts]
  );

  return (
    <div className="w-full bg-white">
      {/* FULL-BLEED EDGE-TO-EDGE PROFILE HERO BANNER (Ken-Burns-Crossfade transition) */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={profileHeroImages}
          transitionStyle="ken-burns-crossfade"
          intervalMs={5400}
          scrimClassName="bg-gradient-to-r from-[#0B1F4D]/66 via-[#1E3A8A]/30 to-transparent"
        />
        {/* Soft ambient depth */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-blue-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 left-1/3 w-80 h-80 rounded-full bg-blue-500/15 blur-3xl"
        />

        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 pb-8 sm:pt-8 sm:pb-10">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Marketplace</span>
            </button>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => onChangeTab('settings')}
                className={`inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'bg-white/15 hover:bg-white/25 text-white backdrop-blur-sm'
                }`}
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Settings</span>
              </button>
              {onSignOut && (
                <button
                  type="button"
                  onClick={onSignOut}
                  className="inline-flex items-center gap-1.5 px-3.5 h-8 rounded-lg bg-rose-500/85 hover:bg-rose-600 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            {/* Hidden Shared Avatar File Picker */}
            <input
              ref={avatarInputRef}
              type="file"
              accept="image/*"
              onChange={handleAvatarFileChange}
              className="hidden"
              aria-label="Upload profile photo"
            />

            {/* Identity Block */}
            <div className="flex items-center gap-4 sm:gap-5">
              <button
                type="button"
                disabled={avatarUploading}
                onClick={() => avatarInputRef.current?.click()}
                title="Change profile photo"
                aria-label="Upload or change profile photo"
                className="group relative shrink-0 rounded-full cursor-pointer focus:outline-none focus:ring-2 focus:ring-white/80"
              >
                <ProfileAvatar
                  avatar={formState.avatar ?? profile.avatar}
                  name={profile.fullName || 'Customer'}
                  size="lg"
                  shape="circle"
                  className="ring-4 ring-white/25 shadow-lg group-hover:brightness-90 transition-all"
                />
                <span className="absolute -bottom-0.5 -right-0.5 w-7 h-7 rounded-full bg-white text-[#1D4ED8] shadow-md ring-2 ring-[#1D4ED8] flex items-center justify-center group-hover:scale-105 transition-transform">
                  {avatarUploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Camera className="w-3.5 h-3.5" />
                  )}
                </span>
              </button>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-blue-200">
                    Private Customer Account
                  </p>
                  <button
                    type="button"
                    onClick={handleCopyCustomerId}
                    title="Copy Customer ID"
                    className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm text-[11px] font-mono font-bold text-white transition-colors cursor-pointer"
                  >
                    <Lock className="w-3 h-3 text-blue-200" />
                    <span>ID: {customerId}</span>
                    {copiedId ? (
                      <Check className="w-3 h-3 text-emerald-300" />
                    ) : (
                      <Copy className="w-3 h-3 text-blue-200" />
                    )}
                  </button>
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white truncate mt-0.5">
                  {profile.fullName}
                </h1>
                <p className="text-xs sm:text-sm text-blue-100/85 mt-1 truncate">
                  {profile.email} · {profile.phone}
                  {defaultAddress ? ` · ${defaultAddress.city}` : ''}
                </p>
              </div>
            </div>

            {/* Clean Interactive Summary Metrics */}
            <div className="grid grid-cols-3 gap-2.5 sm:gap-3 lg:w-auto">
              <button
                type="button"
                onClick={onOpenOrders}
                className="group text-left px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/16 backdrop-blur-sm transition-colors cursor-pointer min-w-[100px] sm:min-w-[126px]"
              >
                <div className="flex items-center justify-between text-blue-200 mb-1">
                  <Package className="w-4 h-4" />
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-white tabular-nums leading-none">
                  {ordersCount}
                </p>
                <p className="text-[11px] font-medium text-blue-100/80 mt-1">Orders</p>
              </button>

              <button
                type="button"
                onClick={onOpenWishlist}
                className="group text-left px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/16 backdrop-blur-sm transition-colors cursor-pointer min-w-[100px] sm:min-w-[126px]"
              >
                <div className="flex items-center justify-between text-rose-300 mb-1">
                  <Heart className="w-4 h-4" />
                  <ChevronRight className="w-3.5 h-3.5 text-blue-200 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-white tabular-nums leading-none">
                  {wishlistCount}
                </p>
                <p className="text-[11px] font-medium text-blue-100/80 mt-1">Wishlist</p>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('addresses')}
                className="group text-left px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/16 backdrop-blur-sm transition-colors cursor-pointer min-w-[100px] sm:min-w-[126px]"
              >
                <div className="flex items-center justify-between text-blue-200 mb-1">
                  <MapPin className="w-4 h-4" />
                  <ChevronRight className="w-3.5 h-3.5 opacity-60 group-hover:translate-x-0.5 transition-transform" />
                </div>
                <p className="font-display text-xl sm:text-2xl font-extrabold text-white tabular-nums leading-none">
                  {addresses.length}
                </p>
                <p className="text-[11px] font-medium text-blue-100/80 mt-1">Addresses</p>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* SIMPLE, BALANCED 2-COLUMN ACCOUNT WORKSPACE */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-9 sm:py-11">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
          {/* LEFT SIDEBAR: Clean Account Navigation + Latest Order Glance */}
          <aside className="lg:col-span-4 space-y-5">
            <nav
              aria-label="Account sections"
              className="bg-[#F4F8FF] rounded-3xl p-2.5 space-y-1"
            >
              <button
                type="button"
                onClick={() => onChangeTab('info')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'info'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <span className="flex items-center gap-3">
                  <User className="w-4 h-4" />
                  <span>Personal Details</span>
                </span>
                <ChevronRight
                  className={`w-4 h-4 ${
                    activeTab === 'info' ? 'text-[#1D4ED8]' : 'text-slate-300'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('addresses')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'addresses'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <span className="flex items-center gap-3">
                  <MapPin className="w-4 h-4" />
                  <span>Saved Addresses</span>
                </span>
                <span className="text-xs font-bold tabular-nums text-slate-400">
                  {addresses.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => onChangeTab('settings')}
                className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold transition-all cursor-pointer ${
                  activeTab === 'settings'
                    ? 'bg-white text-[#1D4ED8] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Settings className="w-4 h-4" />
                  <span>Account Settings</span>
                </span>
                <ChevronRight
                  className={`w-4 h-4 ${
                    activeTab === 'settings' ? 'text-[#1D4ED8]' : 'text-slate-300'
                  }`}
                />
              </button>

              <div className="pt-2 mt-2 space-y-1">
                <button
                  type="button"
                  onClick={onOpenOrders}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-white/70 transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Package className="w-4 h-4 text-[#1D4ED8]" />
                    <span>My Orders</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 tabular-nums">
                    {ordersCount}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenWishlist}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-white/70 transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Heart className="w-4 h-4 text-[#E11D48]" />
                    <span>Saved Wishlist</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400 tabular-nums">
                    {wishlistCount}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={onOpenTrackOrder}
                  className="w-full flex items-center justify-between px-4 py-3 rounded-2xl text-sm font-semibold text-slate-600 hover:text-slate-900 hover:bg-white/70 transition-all cursor-pointer"
                >
                  <span className="flex items-center gap-3">
                    <Truck className="w-4 h-4 text-slate-500" />
                    <span>Track an Order</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            </nav>

            {/* Compact Latest Order Snapshot */}
            {latestOrder && (() => {
              const latestMeta = getOrderStatusMeta(latestOrder.status);
              return (
                <div className="bg-[#F4F8FF] rounded-3xl p-5">
                  <div className="flex items-center justify-between mb-3.5">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                      Latest Order
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${latestMeta.badgeClass}`}
                    >
                      {latestOrder.status}
                    </span>
                  </div>

                  <div className="flex items-center gap-3.5">
                    {latestOrder.items[0] && (
                      <div className="w-14 h-14 rounded-2xl overflow-hidden bg-white shrink-0">
                        <ResilientImage
                          src={latestOrder.items[0].image}
                          alt={latestOrder.items[0].name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {latestOrder.items[0]?.name || latestOrder.id}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {latestOrder.id} · {formatFCFA(latestOrder.total)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenOrders}
                    className="mt-4 w-full h-10 rounded-xl bg-white hover:bg-slate-100 text-xs font-semibold text-[#1D4ED8] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>View Order History</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })()}
          </aside>

          {/* RIGHT MAIN PANEL: Personal Details OR Saved Addresses */}
          <div className="lg:col-span-8">
            {activeTab === 'info' && (
              <form
                onSubmit={handleProfileSubmit}
                className="bg-[#F4F8FF] rounded-3xl p-6 sm:p-8"
              >
                <div className="mb-6">
                  <h2 className="font-display text-xl font-extrabold text-slate-900">
                    Personal Details
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Keep your profile photo, name, and contact info up to date for smooth checkout and delivery updates.
                  </p>
                </div>

                {/* Profile Photo Upload Card */}
                <div className="mb-6 p-4 sm:p-5 rounded-2xl bg-white border border-blue-100/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <ProfileAvatar
                      avatar={formState.avatar ?? profile.avatar}
                      name={profile.fullName || 'Customer'}
                      size="lg"
                      shape="circle"
                      className="shadow-sm"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900">Profile Photo</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Upload a JPG, PNG, or WebP photo. Automatically cropped &amp; optimized.
                      </p>
                      {avatarFeedback && (
                        <p
                          className={`text-[11px] font-semibold mt-1 ${
                            avatarFeedback.type === 'ok' ? 'text-emerald-600' : 'text-[#E11D48]'
                          }`}
                        >
                          {avatarFeedback.text}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={avatarUploading}
                      onClick={() => avatarInputRef.current?.click()}
                      className="h-9 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      {avatarUploading ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {formState.avatar || profile.avatar ? 'Change Photo' : 'Upload Photo'}
                      </span>
                    </button>
                    {(formState.avatar || profile.avatar) && (
                      <button
                        type="button"
                        onClick={handleRemoveAvatar}
                        className="h-9 px-3.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#E11D48] text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                  <div className="sm:col-span-2">
                    <label
                      htmlFor="profile-fullname"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Full Name
                    </label>
                    <input
                      id="profile-fullname"
                      type="text"
                      required
                      value={formState.fullName}
                      onChange={(e) => setFormState({ ...formState, fullName: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] transition-shadow"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-email"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Email Address
                    </label>
                    <input
                      id="profile-email"
                      type="email"
                      required
                      value={formState.email}
                      onChange={(e) => setFormState({ ...formState, email: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] transition-shadow"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="profile-phone"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Phone Number
                    </label>
                    <input
                      id="profile-phone"
                      type="tel"
                      required
                      value={formState.phone}
                      onChange={(e) => setFormState({ ...formState, phone: e.target.value })}
                      className="w-full h-11 px-4 rounded-xl bg-white text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] transition-shadow"
                    />
                  </div>
                </div>

                {/* Primary Default Delivery Snapshot inside Personal Details for convenience */}
                {defaultAddress && (
                  <div className="mt-6 rounded-2xl bg-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 rounded-xl bg-[#1D4ED8]/8 text-[#1D4ED8] flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin className="w-4 h-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          Default Delivery · {defaultAddress.label}
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {defaultAddress.street}, {defaultAddress.city}
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onChangeTab('addresses')}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline self-start sm:self-center shrink-0 cursor-pointer"
                    >
                      Manage addresses
                    </button>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center gap-3.5">
                  <button
                    type="submit"
                    className="px-6 h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
                  >
                    Save Changes
                  </button>
                  {savedNotice && (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <Check className="w-4 h-4" />
                      Profile updated
                    </span>
                  )}
                </div>
              </form>
            )}

            {activeTab === 'addresses' && (
              <div className="bg-[#F4F8FF] rounded-3xl p-6 sm:p-8 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="font-display text-xl font-extrabold text-slate-900">
                      Delivery Addresses
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      Choose your default destination for faster checkout.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowAddrForm((prev) => !prev)}
                    className="inline-flex items-center gap-1.5 px-4 h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{showAddrForm ? 'Close Form' : 'Add Address'}</span>
                  </button>
                </div>

                {showAddrForm && (
                  <form
                    onSubmit={handleCreateAddress}
                    className="bg-white rounded-2xl p-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5"
                  >
                    <input
                      type="text"
                      required
                      value={addrLabel}
                      onChange={(e) => setAddrLabel(e.target.value)}
                      placeholder="Label (e.g. Home, Office)"
                      className="h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <input
                      type="tel"
                      required
                      value={addrPhone}
                      onChange={(e) => setAddrPhone(e.target.value)}
                      placeholder="Phone number"
                      className="h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <input
                      type="text"
                      required
                      value={addrCity}
                      onChange={(e) => setAddrCity(e.target.value)}
                      placeholder="City / Neighborhood"
                      className="h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <input
                      type="text"
                      required
                      value={addrStreet}
                      onChange={(e) => setAddrStreet(e.target.value)}
                      placeholder="Street address & apartment"
                      className="h-10 px-3.5 rounded-xl bg-[#F4F8FF] text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2 pt-1">
                      <div className="flex flex-col gap-0.5">
                        <button
                          type="button"
                          disabled={locatingAddr}
                          onClick={handleDetectAddressGps}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:text-[#1E40AF] disabled:opacity-60 cursor-pointer"
                        >
                          {locatingAddr ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Crosshair className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {locatingAddr ? 'Detecting GPS...' : 'Auto-Fill with Current GPS Location'}
                          </span>
                        </button>
                        {addrGeoMsg && (
                          <span className="text-[11px] font-medium text-emerald-700">
                            {addrGeoMsg}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowAddrForm(false)}
                          className="px-4 h-9 rounded-xl bg-[#F4F8FF] hover:bg-slate-100 text-xs font-semibold text-slate-600 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-5 h-9 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                        >
                          Save Address
                        </button>
                      </div>
                    </div>
                  </form>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className={`p-5 rounded-2xl flex flex-col justify-between transition-all ${
                        addr.isDefault
                          ? 'bg-white ring-2 ring-[#1D4ED8] shadow-xs'
                          : 'bg-white/80 hover:bg-white'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-display text-sm font-bold text-slate-900">
                            {addr.label}
                          </span>
                          {addr.isDefault && (
                            <span className="text-[11px] font-bold text-[#1D4ED8]">Default</span>
                          )}
                        </div>
                        <p className="text-xs font-semibold text-slate-800">{addr.fullName}</p>
                        <p className="text-xs text-slate-600 mt-1">{addr.street}</p>
                        <p className="text-xs text-slate-600">{addr.city}</p>
                        <p className="text-xs text-slate-400 mt-1.5 tabular-nums">{addr.phone}</p>
                      </div>

                      {!addr.isDefault && (
                        <button
                          type="button"
                          onClick={() => onSetDefaultAddress(addr.id)}
                          className="mt-4 text-xs font-semibold text-[#1D4ED8] hover:underline text-left cursor-pointer"
                        >
                          Set as Default Address
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'settings' && (
              <div className="space-y-6">
                {/* Page Header */}
                <div className="bg-[#F4F8FF] rounded-3xl p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8] mb-1">
                      Customer Settings
                    </p>
                    <h2 className="font-display text-xl font-extrabold text-slate-900">
                      Account Preferences &amp; Security
                    </h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Manage your language, password, alerts, and default checkout payment.
                    </p>
                  </div>
                </div>

                {/* 1. Storefront Language */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                      <Globe className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Storefront Language
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Choose the display language for shopping on this device.
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {[
                      { code: 'en' as const, label: 'English', sub: 'International EN' },
                      { code: 'fr' as const, label: 'Français', sub: "Côte d'Ivoire FR" },
                    ].map((opt) => {
                      const active = lang === opt.code;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => setLang(opt.code)}
                          className={`p-3.5 rounded-2xl border text-left flex items-center justify-between transition-all cursor-pointer ${
                            active
                              ? 'border-[#1D4ED8] bg-[#F4F8FF] ring-2 ring-[#1D4ED8]/15'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div>
                            <p className="text-sm font-bold text-slate-900">{opt.label}</p>
                            <p className="text-[11px] text-slate-500">{opt.sub}</p>
                          </div>
                          {active && (
                            <span className="w-6 h-6 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center shrink-0">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 2. Password & Account Security */}
                <form
                  onSubmit={handlePasswordSubmit}
                  className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                        <Lock className="w-4 h-4" />
                      </span>
                      <div>
                        <h3 className="font-display text-sm font-bold text-slate-900">
                          {hasPassword ? 'Change Password' : 'Set Account Password'}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Protect your account, saved addresses, and order tracking.
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowPwdFields((prev) => !prev)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-[#1D4ED8] cursor-pointer"
                    >
                      {showPwdFields ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      <span>{showPwdFields ? 'Hide' : 'Show'}</span>
                    </button>
                  </div>

                  {pwdError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs font-semibold text-rose-700 flex items-center gap-2"
                    >
                      <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                      <span>{pwdError}</span>
                    </div>
                  )}

                  {pwdSuccess && (
                    <div
                      role="status"
                      className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-700 flex items-center gap-2"
                    >
                      <Check className="w-4 h-4 shrink-0 text-emerald-600" />
                      <span>Your password has been updated securely.</span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {hasPassword && (
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                          Current Password
                        </label>
                        <input
                          type={showPwdFields ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={currentPwd}
                          onChange={(e) => setCurrentPwd(e.target.value)}
                          placeholder="Enter current password"
                          className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200/80 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        New Password
                      </label>
                      <input
                        type={showPwdFields ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={newPwd}
                        onChange={(e) => setNewPwd(e.target.value)}
                        placeholder="At least 8 characters"
                        className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200/80 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                        Confirm New Password
                      </label>
                      <input
                        type={showPwdFields ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={confirmPwd}
                        onChange={(e) => setConfirmPwd(e.target.value)}
                        placeholder="Repeat new password"
                        className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200/80 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>
                  </div>

                  {newPwd && (
                    <div className="flex items-center gap-2.5">
                      <div className="flex-1 grid grid-cols-4 gap-1.5">
                        {[1, 2, 3, 4].map((step) => (
                          <span
                            key={step}
                            className={`h-1.5 rounded-full transition-colors ${
                              pwdStrength.score >= step ? pwdStrength.barClass : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                      <span className={`text-[11px] font-semibold ${pwdStrength.textClass}`}>
                        {pwdStrength.label}
                      </span>
                    </div>
                  )}

                  <div className="pt-1">
                    <button
                      type="submit"
                      disabled={pwdBusy}
                      className="h-11 px-6 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer"
                    >
                      {pwdBusy ? 'Updating Password...' : 'Update Password'}
                    </button>
                  </div>
                </form>

                {/* 3. Notification Preferences */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                      <Bell className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Notification Preferences
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Control which alerts appear in your account inbox.
                      </p>
                    </div>
                  </div>

                  <div className="divide-y divide-slate-100">
                    {(
                      [
                        {
                          key: 'orderUpdates',
                          title: 'Order Status Updates',
                          desc: 'Get notified when Admin confirms, packs, or dispatches your order.',
                        },
                        {
                          key: 'restockAlerts',
                          title: 'Restock Alerts',
                          desc: 'Receive an instant alert when sold-out items you watch return.',
                        },
                        {
                          key: 'dealOffers',
                          title: 'Hot Deals & Seasonal Offers',
                          desc: 'Be first to hear about price drops and holiday promotions.',
                        },
                      ] as const
                    ).map((item) => {
                      const enabled = activePrefs[item.key];
                      return (
                        <div
                          key={item.key}
                          className="py-3.5 first:pt-1 last:pb-0 flex items-center justify-between gap-4"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900">{item.title}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">{item.desc}</p>
                          </div>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={enabled}
                            onClick={() => togglePref(item.key)}
                            className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 cursor-pointer ${
                              enabled ? 'bg-[#1D4ED8]' : 'bg-slate-300'
                            }`}
                          >
                            <span
                              className={`block w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                                enabled ? 'translate-x-5' : 'translate-x-0'
                              }`}
                            />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Preferred Checkout Payment */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4">
                  <div className="flex items-start gap-3">
                    <span className="w-9 h-9 rounded-xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                      <CreditCard className="w-4 h-4" />
                    </span>
                    <div>
                      <h3 className="font-display text-sm font-bold text-slate-900">
                        Default Checkout Payment
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Pre-selected automatically whenever you proceed to checkout.
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {(
                      [
                        {
                          value: 'Payment on Delivery (Cash)' as PaymentMethod,
                          label: 'Cash on Delivery',
                          sub: 'Pay at your doorstep',
                          icon: Banknote,
                        },
                        {
                          value: 'Mobile Money (Wave / Orange / MTN)' as PaymentMethod,
                          label: 'Mobile Money',
                          sub: 'Wave, Orange, MTN MoMo',
                          icon: Smartphone,
                        },
                        {
                          value: 'Card Payment' as PaymentMethod,
                          label: 'Card Payment',
                          sub: 'Visa & Mastercard',
                          icon: CreditCard,
                        },
                      ]
                    ).map((method) => {
                      const Icon = method.icon;
                      const selected = activePrefs.defaultPaymentMethod === method.value;
                      return (
                        <button
                          key={method.value}
                          type="button"
                          onClick={() => setPreferredPayment(method.value)}
                          className={`p-4 rounded-2xl border text-left transition-all cursor-pointer ${
                            selected
                              ? 'border-[#1D4ED8] bg-[#F4F8FF] ring-2 ring-[#1D4ED8]/15'
                              : 'border-slate-200 bg-white hover:bg-slate-50'
                          }`}
                        >
                          <div className="flex items-center justify-between mb-2">
                            <Icon
                              className={`w-4 h-4 ${
                                selected ? 'text-[#1D4ED8]' : 'text-slate-500'
                              }`}
                            />
                            {selected && (
                              <span className="w-5 h-5 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-bold text-slate-900">{method.label}</p>
                          <p className="text-[11px] text-slate-500 mt-0.5">{method.sub}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5. Privacy & Account Actions */}
                <div className="bg-white rounded-3xl border border-slate-200/80 p-6 space-y-4">
                  <div>
                    <h3 className="font-display text-sm font-bold text-slate-900">
                      Privacy &amp; Account
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Manage browsing data or sign out of your customer session.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {onClearRecentProducts && (
                      <button
                        type="button"
                        onClick={onClearRecentProducts}
                        className="h-10 px-4 rounded-xl bg-[#F4F8FF] hover:bg-blue-50 text-xs font-bold text-slate-800 transition-colors cursor-pointer"
                      >
                        Clear Recently Viewed ({recentProductIds.length})
                      </button>
                    )}

                    {onSignOut && (
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="h-10 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Sign Out</span>
                      </button>
                    )}

                    {onDeleteAccount && !confirmDeleteOpen && (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteOpen(true)}
                        className="h-10 px-4 rounded-xl border border-rose-200 hover:bg-rose-50 text-xs font-bold text-rose-600 inline-flex items-center gap-1.5 transition-colors cursor-pointer ml-auto"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete Account</span>
                      </button>
                    )}
                  </div>

                  {confirmDeleteOpen && onDeleteAccount && (
                    <div className="rounded-2xl bg-rose-50 border border-rose-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-bold text-rose-900">
                          Permanently delete this customer account?
                        </p>
                        <p className="text-[11px] text-rose-700 mt-0.5">
                          Your saved addresses, wishlist, and cart for {customerId} will be removed.
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteOpen(false)}
                          className="h-9 px-3.5 rounded-xl bg-white border border-rose-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteOpen(false);
                            onDeleteAccount();
                          }}
                          className="h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* PERSONALIZED PRODUCT SHOWCASE ON PROFILE */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-2 pb-14">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-[#1D4ED8] mb-1">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Curated For {profile.fullName.split(' ')[0] || 'You'}</span>
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              {activeShelf === 'for-you'
                ? 'Picked For You'
                : activeShelf === 'saved-again'
                  ? 'Saved & Buy Again'
                  : 'Member Hot Deals'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-3">
            <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#F4F8FF]">
              {(
                [
                  { id: 'for-you', label: 'For You' },
                  { id: 'saved-again', label: 'Saved & Reorder' },
                  { id: 'deals', label: 'Hot Deals' },
                ] as const
              ).map((shelf) => {
                const active = activeShelf === shelf.id;
                return (
                  <button
                    key={shelf.id}
                    type="button"
                    onClick={() => setActiveShelf(shelf.id)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1D4ED8] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {shelf.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={onBrowseMarketplace}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              <span>Explore All</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {shelfProducts.map((product) => (
            <CatalogProductCard
              key={product.id}
              product={product}
              isWishlisted={wishlistIds.includes(product.id)}
              justAdded={justAddedId === product.id}
              onAddToCart={onAddToCart}
              onToggleWishlist={onToggleWishlist}
              onOpenProduct={onOpenProduct}
            />
          ))}
        </div>
      </section>
    </div>
  );
};
