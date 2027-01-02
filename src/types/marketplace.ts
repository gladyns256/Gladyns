export type CategorySlug =
  | 'laptops-computers'
  | 'audio-headphones'
  | 'phones-parts'
  | 'home-living'
  | 'fashion-watches'
  | 'gadgets-storage'
  | (string & {});

export type BrandName =
  | 'Apple'
  | 'Samsung'
  | 'HP'
  | 'JBL'
  | 'Sony'
  | 'Lenovo'
  | 'Acer'
  | 'Asus'
  | 'Bose'
  | 'Dell'
  | 'LG'
  | 'Logitech'
  | (string & {});

export type ProductAllocation = 'hot_deal' | 'new_arrival' | 'featured' | 'standard';

export interface BrandSectionBanner {
  id: string;
  image: string;
  headline?: string;
  subtext?: string;
  kicker?: string;
}

export type BrandSectionTargetType = 'brand' | 'category' | 'sub-category';

export type BrandSectionStyle =
  | 'pegboard-wall'
  | 'shelf-table'
  | 'classic-grid'
  | 'banner-grid-2'
  | 'atelier-split'
  | 'gallery-showcase'
  | 'editorial-runway';
export type BrandSectionTheme = 'brand-native' | 'obsidian' | 'royal' | 'alabaster';
export type BrandSectionPlacement = 'after-brands' | 'after-deals' | 'after-new-arrivals';

export interface CustomBrandSection {
  id: string;
  /** Defaults to 'brand' for backwards compatibility with existing brand sections */
  targetType?: BrandSectionTargetType;
  brand: BrandName;
  categorySlug?: CategorySlug;
  subCategorySlug?: string;
  subCategoryName?: string;
  title: string;
  subtitle: string;
  banners?: BrandSectionBanner[];
  ctaLabel?: string;
  active?: boolean;
  layoutStyle: BrandSectionStyle;
  accentTheme: BrandSectionTheme;
  /** Optional custom hex color override for this brand/category showcase section */
  customColor?: string;
  placement: BrandSectionPlacement;
  createdAt: number;
}

export type AppView =
  | 'home'
  | 'for-you'
  | 'categories'
  | 'brands'
  | 'brand-store'
  | 'hot-deals'
  | 'new-arrivals'
  | 'product-detail'
  | 'profile'
  | 'orders'
  | 'wishlist'
  | 'checkout'
  | 'about'
  | 'location'
  | 'terms'
  | 'refund-policy'
  | 'unavailable'
  | 'login'
  | 'register'
  | 'admin';

export type ProfileTab = 'info' | 'addresses' | 'settings';

export type OrderStatus =
  | 'Order Placed'
  | 'Confirmed'
  | 'Processing'
  | 'Shipping'
  | 'Done';

export interface CustomerAccount {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatar?: string;
  createdAt: string;
  passwordHash?: string;
  passwordSalt?: string;
  googleId?: string;
  authProvider?: 'password' | 'google' | 'both';
}

export interface SubCategoryInfo {
  slug: string;
  name: string;
  subtitle?: string;
  image?: string;
}

export interface CategoryInfo {
  slug: CategorySlug;
  name: string;
  subtitle: string;
  image: string;
  itemCount: number;
  subCategories?: SubCategoryInfo[];
}

export interface BrandInfo {
  name: BrandName;
  tagline: string;
  description: string;
  heroGradient: string;
  accentColor: string;
  founded: string;
  productCount: number;
  /** Optional custom brand logo image URL (Cloudinary or HTTPS) uploaded in Admin */
  logo?: string;
}

export interface ProductReview {
  id: string;
  author: string;
  rating: number;
  date: string;
  comment: string;
  adminReply?: string;
  adminReplyDate?: string;
}

export type ReviewStatus = 'published' | 'pending' | 'hidden';

export interface ManagedReview {
  id: string;
  productId: string;
  productName: string;
  productBrand: string;
  productImage: string;
  author: string;
  customerId?: string;
  rating: number;
  date: string;
  createdAt: number;
  comment: string;
  status: ReviewStatus;
  verifiedPurchase?: boolean;
  adminReply?: string;
  adminReplyDate?: string;
}

export type ActivityCategory =
  | 'auth'
  | 'navigation'
  | 'product'
  | 'cart'
  | 'order'
  | 'review'
  | 'search'
  | 'admin';

export type LocationAccuracySource = 'gps' | 'manual' | 'ip' | 'proxy' | 'timezone';

export interface ActivityLogEntry {
  id: string;
  timestamp: number;
  dateLabel: string;
  timeLabel: string;
  source: 'storefront' | 'admin';
  category: ActivityCategory;
  action: string;
  details: string;
  actorName: string;
  actorId?: string;
  /** Persistent unique visitor ID (e.g. VIS-7K4M9P) assigned to every guest and signed-in user */
  visitorId?: string;
  /** How many separate sessions/visits this visitor has made (1 = new, 2+ = returning) */
  visitNumber?: number;
  isReturningVisitor?: boolean;
  pageUrl: string;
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
  locationSource?: LocationAccuracySource;
  latitude?: number;
  longitude?: number;
  accuracyMeters?: number;
  ipAddress?: string;
}

export interface Product {
  id: string;
  name: string;
  brand: BrandName;
  category: CategorySlug;
  categoryName: string;
  subCategory?: string;
  subCategoryName?: string;
  allocation: ProductAllocation;
  isHotDeal: boolean;
  isNewArrival: boolean;
  isFeatured: boolean;
  isStandard: boolean;
  price: number;
  /** Private admin-only purchase/wholesale cost price (internal base units, displayed/edited in FCFA). Never exposed to storefront shoppers. */
  costPrice?: number;
  originalPrice?: number;
  discountPercent?: number;
  image: string;
  gallery: string[];
  rating: number;
  reviewCount: number;
  inStock: boolean;
  stockCount: number;
  keySpec: string;
  tagline?: string;
  sku?: string;
  barcode?: string;
  shortDesc: string;
  reviewHighlight?: string;
  specs: { label: string; value: string }[];
  reviews: ProductReview[];
  /** Optional short pill label shown in the Product Page model/variant switcher (e.g. "iPhone 11", "11 Pro", "256GB") */
  variantLabel?: string;
  /** Optional heading shown above the model/variant chips (e.g. "Choose Phone Model") */
  variantGroupTitle?: string;
  /** Manually linked sibling product IDs shown as clickable model chips on the Product Page */
  linkedProductIds?: string[];
  /** When true, only manually linked products appear as chips (disables smart auto-matching) */
  disableAutoVariantLinks?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface NotificationItem {
  id: string;
  customerId: string;
  orderId?: string;
  stage?: OrderStatus;
  productId?: string;
  productImage?: string;
  productName?: string;
  productPrice?: number;
  productOriginalPrice?: number;
  productDiscountPercent?: number;
  productBadge?: ProductAllocation;
  title: string;
  message: string;
  time: string;
  createdAt?: number;
  read: boolean;
  type: 'promo' | 'order' | 'price_drop' | 'product';
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  city: string;
  street: string;
  isDefault: boolean;
}

export interface UserProfile {
  fullName: string;
  email: string;
  phone: string;
  avatar?: string;
}

export type PaymentMethod =
  | 'Payment on Delivery (Cash)'
  | 'Mobile Money (Wave / Orange / MTN)'
  | 'Card Payment';

export interface CustomerPreferences {
  orderUpdates: boolean;
  restockAlerts: boolean;
  dealOffers: boolean;
  defaultPaymentMethod: PaymentMethod;
}

export interface OrderRecord {
  id: string;
  customerId: string;
  date: string;
  status: OrderStatus;
  timeline?: Partial<Record<OrderStatus, string>>;
  customerName: string;
  email?: string;
  phone: string;
  city: string;
  street: string;
  deliveryCommune?: string;
  deliveryLat?: number;
  deliveryLng?: number;
  notes?: string;
  acceptedTerms?: boolean;
  paymentMethod: PaymentMethod;
  promoCode?: string;
  referralSource?: string;
  discountAmount: number;
  deliveryFee: number;
  subtotal: number;
  total: number;
  items: {
    productId: string;
    name: string;
    brand: BrandName;
    image: string;
    quantity: number;
    price: number;
  }[];
}

export interface HeroAdItem {
  id: string;
  active: boolean;
  badge: string;
  eyebrow: string;
  headline: string;
  caption: string;
  accentHighlight?: string;
  image: string;
  ctaLabel: string;
  ctaView: AppView;
  secondaryLabel: string;
  secondaryView: AppView;
  durationSec: number;
  themeGradient: string;
  createdAt: number;
}

export interface SiteContactItem {
  id: string;
  label: string;
  value: string;
  type: 'whatsapp' | 'phone' | 'email' | 'social' | 'info';
}

export interface SiteShowroomHub {
  id: string;
  name: string;
  badge: string;
  neighborhood: string;
  address: string;
  hours: string;
  phone: string;
  email: string;
  lat?: number;
  lng?: number;
  googleMapsUrl?: string;
}

export type SocialPlatform =
  | 'facebook'
  | 'instagram'
  | 'tiktok'
  | 'whatsapp'
  | 'x'
  | 'youtube'
  | 'linkedin'
  | 'snapchat'
  | 'telegram';

export interface SiteSocialLink {
  id: string;
  platform: SocialPlatform;
  label: string;
  url: string;
  active: boolean;
}

export interface SitePolicyClause {
  id: string;
  title: string;
  body: string;
}

export type PolicyDurationUnit = 'days' | 'weeks' | 'months';

export interface SiteSettings {
  settingsVersion?: number;
  storeName: string;
  storeTagline: string;
  country: string;
  city: string;
  currencyCode: string;
  currencySymbol: string;
  fcfaRate: number;
  whatsappPhone: string;
  supportPhone: string;
  supportEmail: string;
  rccmTaxId: string;
  freeDeliveryThresholdUsd: number;
  standardDeliveryFeeUsd: number;
  activePromoCode: string;
  aboutHeadline: string;
  aboutSubtitle: string;
  aboutStory: string;
  locationMainHub: string;
  locationAddress: string;
  locationHours: string;
  locationSecondaryHub: string;
  locationSecondaryAddress: string;
  termsSummary: string;
  refundPolicyDays: number;
  refundPolicyUnit?: PolicyDurationUnit;
  warrantyMonths: number;
  warrantyUnit?: PolicyDurationUnit;
  refundPolicySummary: string;
  customContacts?: SiteContactItem[];
  showroomHubs?: SiteShowroomHub[];
  customPolicyClauses?: SitePolicyClause[];
  socialLinks?: SiteSocialLink[];
  christmasEffectsEnabled?: boolean;
  christmasSnowIntensity?: 'gentle' | 'festive' | 'blizzard';
  christmasShowLights?: boolean;
  christmasBannerText?: string;
  seasonalMode?: SeasonalEventMode;
  seasonalManualEvent?: SeasonalEventId | null;
  seasonalDisabledAutoEvents?: SeasonalEventId[];
  seasonalShowSantaCap?: boolean;
  seasonalBannerOverrides?: Partial<Record<SeasonalEventId, string>>;
}

export type SeasonalEventId =
  | 'new_year'
  | 'valentines'
  | 'easter'
  | 'independence_ci'
  | 'back_to_school'
  | 'halloween'
  | 'black_friday'
  | 'christmas';

export type SeasonalEventMode = 'auto' | 'manual' | 'off';


