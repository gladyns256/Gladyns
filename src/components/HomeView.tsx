import React, { useState, useMemo, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flame,
  Play,
  Pause,
  SkipForward,
} from 'lucide-react';
import { BRANDS, CATEGORIES, PRODUCTS } from '../data/marketplace';
import {
  AppView,
  BrandInfo,
  BrandName,
  CategoryInfo,
  CategorySlug,
  CustomBrandSection,
  HeroAdItem,
  Product,
  SeasonalEventId,
  SiteSettings,
} from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { BrandMark } from './BrandMark';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { buildWhatsAppUrl, formatFCFA, isUnbrandedBrand } from '../utils/marketplaceStorage';
import { CustomSelect } from './CustomSelect';
import {
  CatalogProductCard,
  HotDealCard,
  NewArrivalCard,
} from './MarketplaceCard';
import { BrandSpotlightSection, getProductsForCustomSection } from './BrandSpotlightSection';

interface HomeViewProps {
  products?: Product[];
  brands?: BrandInfo[];
  categories?: CategoryInfo[];
  brandSections?: CustomBrandSection[];
  heroAds?: HeroAdItem[];
  wishlistIds: string[];
  justAddedId: string | null;
  recentProductIds: string[];
  onClearRecentProducts: () => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onNavigate: (view: AppView) => void;
  onSelectCategoryPage: (slug: CategorySlug, subSlug?: string) => void;
  onSelectBrandPage: (brand: BrandName) => void;
  siteSettings?: SiteSettings;
  activeSeasonalEvent?: SeasonalEventId | null;
}

type HeroMotionStyle =
  | 'slide-right'
  | 'drop-top'
  | 'zoom-in'
  | 'zoom-out'
  | 'rise-up'
  | 'flip-3d'
  | 'diagonal-swoop'
  | 'spin-bloom'
  | 'curtain-wipe'
  | 'spring-pop';

interface HeroSlideConfig {
  id: string;
  productIndex: number;
  bannerImage: string;
  style: HeroMotionStyle;
  kicker: string;
  headline: string;
  subtitle: string;
  gradient: string;
  accentGlow: string;
  secondaryLabel: string;
  secondaryView: AppView;
}

const HERO_SLIDE_CONFIGS: HeroSlideConfig[] = [
  {
    id: 'hero-1',
    productIndex: 0,
    bannerImage: '/src/assets/images/cat_laptops_bento_1794953196110.jpg',
    style: 'slide-right',
    kicker: 'Flagship',
    headline: 'Pro Performance, Delivered Today',
    subtitle: 'Factory-sealed workstations, studio audio, and smart gear with cash on delivery.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-blue-400/20',
    secondaryLabel: 'Shop Hot Deals',
    secondaryView: 'hot-deals',
  },
  {
    id: 'hero-2',
    productIndex: 2,
    bannerImage: '/src/assets/images/hero_studio_audio_1794782508381.jpg',
    style: 'drop-top',
    kicker: 'Audio',
    headline: 'Studio Clarity In Every Beat',
    subtitle: 'Immersive noise cancellation and deep acoustic precision built for everyday listening.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-blue-300/20',
    secondaryLabel: 'Browse Categories',
    secondaryView: 'categories',
  },
  {
    id: 'hero-3',
    productIndex: 4,
    bannerImage: '/src/assets/images/cat_phones_bento_1794953197990.jpg',
    style: 'zoom-in',
    kicker: 'Mobile',
    headline: 'Power Built For What Comes Next',
    subtitle: 'Aerospace-grade smartphones and flagship displays ready for express dispatch.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-blue-300/20',
    secondaryLabel: 'Official Brands',
    secondaryView: 'brands',
  },
  {
    id: 'hero-4',
    productIndex: 6,
    bannerImage: '/src/assets/images/hero_keyboard_mouse_1794782506971.jpg',
    style: 'zoom-out',
    kicker: 'New',
    headline: 'Fresh Releases, Zero Waiting',
    subtitle: 'Be the first to unbox the newest hardware drops with official brand warranty.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-cyan-300/20',
    secondaryLabel: 'All New Arrivals',
    secondaryView: 'new-arrivals',
  },
  {
    id: 'hero-5',
    productIndex: 8,
    bannerImage: '/src/assets/images/promo_creator_light_1794782515024.jpg',
    style: 'rise-up',
    kicker: 'Studio',
    headline: 'Elevate Your Studio Setup',
    subtitle: 'Precision visuals, tactile peripherals, and ultra-fast storage for creative minds.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-cyan-300/20',
    secondaryLabel: 'Explore Catalog',
    secondaryView: 'categories',
  },
  {
    id: 'hero-6',
    productIndex: 10,
    bannerImage: '/src/assets/images/hero_cinema_drone_1794782508093.jpg',
    style: 'flip-3d',
    kicker: 'Wearable',
    headline: 'Engineered For Every Mile',
    subtitle: 'Titanium durability meets intelligent health and fitness tracking on your wrist.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-cyan-300/20',
    secondaryLabel: 'Shop Hot Deals',
    secondaryView: 'hot-deals',
  },
  {
    id: 'hero-7',
    productIndex: 12,
    bannerImage: '/src/assets/images/cat_home_bento_1794953199806.jpg',
    style: 'diagonal-swoop',
    kicker: 'Home',
    headline: 'Smarter Comfort For Modern Spaces',
    subtitle: 'Whisper-quiet air care and minimalist lighting crafted to transform your room.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-teal-300/20',
    secondaryLabel: 'Browse Categories',
    secondaryView: 'categories',
  },
  {
    id: 'hero-8',
    productIndex: 15,
    bannerImage: '/src/assets/images/hero_studio_audio_1794782508381.jpg',
    style: 'spin-bloom',
    kicker: 'Flash Deal',
    headline: 'Big Savings On Iconic Brands',
    subtitle: 'Exclusive verified discounts on Apple, Samsung, Sony, JBL, HP, and Lenovo.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-rose-400/20',
    secondaryLabel: 'View Hot Deals',
    secondaryView: 'hot-deals',
  },
  {
    id: 'hero-9',
    productIndex: 18,
    bannerImage: '/src/assets/images/cat_laptops_bento_1794953196110.jpg',
    style: 'curtain-wipe',
    kicker: 'Displays',
    headline: 'Cinema Contrast On Your Desk',
    subtitle: 'Ultra-smooth refresh rates and razor-sharp color accuracy for work and play.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-blue-400/20',
    secondaryLabel: 'Official Brands',
    secondaryView: 'brands',
  },
  {
    id: 'hero-10',
    productIndex: 22,
    bannerImage: '/src/assets/images/hero_cinema_drone_1794782508093.jpg',
    style: 'spring-pop',
    kicker: 'Portable',
    headline: 'Ready Wherever You Go',
    subtitle: 'Compact drones, rugged SSDs, and everyday carry tech with fast doorstep delivery.',
    gradient: 'from-[#0B1F4D]/65 via-[#1E3A8A]/22 to-transparent',
    accentGlow: 'bg-blue-300/20',
    secondaryLabel: 'Shop New Arrivals',
    secondaryView: 'new-arrivals',
  },
];

interface HeroAdvertScene {
  image: string;
  eyebrow: string;
  headline: string;
  caption: string;
  accentPrice?: string;
}

interface HeroAdvertSlide {
  kind: 'advert';
  id: string;
  durationMs: number;
  badge: string;
  ctaLabel: string;
  ctaView: AppView;
  secondaryLabel: string;
  secondaryView: AppView;
  scenes: HeroAdvertScene[];
}

interface HeroImageSlide extends HeroSlideConfig {
  kind: 'image';
  product: Product;
}

type HeroPlaylistItem = HeroImageSlide | HeroAdvertSlide;

const HERO_ADVERTS: [HeroAdvertSlide, HeroAdvertSlide] = [
  {
    kind: 'advert',
    id: 'advert-1',
    durationMs: 9000,
    badge: 'Spot',
    ctaLabel: 'Explore Marketplace',
    ctaView: 'categories',
    secondaryLabel: 'Visit Our Location',
    secondaryView: 'location',
    scenes: [
      {
        image: '/src/assets/images/hero_keyboard_mouse_1794782506971.jpg',
        eyebrow: '01 · 100% FACTORY-SEALED',
        headline: '12 Official Global Brand Stores.',
        caption: 'Apple, Samsung, Sony, Bose, HP, Lenovo & more — serial-verified authentic.',
      },
      {
        image: '/src/assets/images/hero_studio_audio_1794782508381.jpg',
        eyebrow: '02 · STUDIO-GRADE SOUND',
        headline: 'Hear Every Detail. Zero Compromise.',
        caption: 'Test flagship ANC headphones live in our Abidjan listening rooms.',
      },
      {
        image: '/src/assets/images/prod_laptop_silver_1794953195870.jpg',
        eyebrow: '03 · PAY ON YOUR TERMS',
        headline: 'Cash On Delivery Or 30-Min Hub Pickup.',
        caption: 'Inspect your sealed box at your door. Free local delivery on orders over 90 000 FCFA.',
      },
    ],
  },
  {
    kind: 'advert',
    id: 'advert-2',
    durationMs: 9000,
    badge: 'Flash Ad',
    ctaLabel: 'Shop Hot Deals',
    ctaView: 'hot-deals',
    secondaryLabel: 'Official Brands',
    secondaryView: 'brands',
    scenes: [
      {
        image: '/src/assets/images/hero_cinema_drone_1794782508093.jpg',
        eyebrow: 'LIMITED FLASH EVENT',
        headline: 'Unlock Instant Savings With SAVE10.',
        caption: 'Apply code SAVE10 at checkout for an extra 10% off your entire order.',
        accentPrice: 'CODE: SAVE10',
      },
      {
        image: '/src/assets/images/prod_oled_monitor_1794782509161.jpg',
        eyebrow: 'NEXT-GEN CREATOR GEAR',
        headline: 'Upgrade Your Desk & Mobile Setup.',
        caption: 'OLED displays, titanium phones, and NVMe SSDs dispatched same day before 5 PM.',
      },
      {
        image: '/src/assets/images/prod_smartwatch_titan_1794953199342.jpg',
        eyebrow: '14-DAY RETURN GUARANTEE',
        headline: 'Shop With Complete Confidence.',
        caption: 'Backed by official 12-month brand warranties and 24/7 specialist care.',
      },
    ],
  },
];

const getFullBleedMotionSpec = (style: HeroMotionStyle, reduced: boolean) => {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.3 } },
      exit: { opacity: 0, transition: { duration: 0.25 } },
    };
  }

  switch (style) {
    case 'slide-right':
      return {
        initial: { x: '6%', opacity: 0 },
        animate: {
          x: '0%',
          opacity: 1,
          transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: {
          x: '-4%',
          opacity: 0,
          transition: { duration: 0.35, ease: [0.4, 0, 0.2, 1] as const },
        },
      };
    case 'drop-top':
      return {
        initial: { y: '-5%', opacity: 0 },
        animate: {
          y: '0%',
          opacity: 1,
          transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { y: '3%', opacity: 0, transition: { duration: 0.32 } },
      };
    case 'zoom-in':
      return {
        initial: { scale: 0.98, opacity: 0 },
        animate: {
          scale: 1,
          opacity: 1,
          transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0, transition: { duration: 0.35 } },
      };
    case 'zoom-out':
      return {
        initial: { scale: 1.03, opacity: 0 },
        animate: {
          scale: 1,
          opacity: 1,
          transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0, transition: { duration: 0.35 } },
      };
    case 'rise-up':
      return {
        initial: { y: '6%', opacity: 0 },
        animate: {
          y: '0%',
          opacity: 1,
          transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { y: '-4%', opacity: 0, transition: { duration: 0.35 } },
      };
    case 'flip-3d':
      return {
        initial: { x: '4%', opacity: 0 },
        animate: {
          x: '0%',
          opacity: 1,
          transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0, transition: { duration: 0.35 } },
      };
    case 'diagonal-swoop':
      return {
        initial: { x: '4%', y: '-3%', opacity: 0 },
        animate: {
          x: '0%',
          y: '0%',
          opacity: 1,
          transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0, transition: { duration: 0.35 } },
      };
    case 'spin-bloom':
      return {
        initial: { scale: 0.98, opacity: 0 },
        animate: {
          scale: 1,
          opacity: 1,
          transition: { duration: 0.6, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0, transition: { duration: 0.35 } },
      };
    case 'curtain-wipe':
      return {
        initial: { clipPath: 'inset(0 100% 0 0)', opacity: 0.85 },
        animate: {
          clipPath: 'inset(0 0% 0 0)',
          opacity: 1,
          transition: { duration: 0.68, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: {
          clipPath: 'inset(0 0 0 100%)',
          opacity: 0.4,
          transition: { duration: 0.38, ease: [0.4, 0, 0.2, 1] as const },
        },
      };
    case 'spring-pop':
      return {
        initial: { y: '4%', opacity: 0 },
        animate: {
          y: '0%',
          opacity: 1,
          transition: { duration: 0.58, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0, transition: { duration: 0.32 } },
      };
  }
};

const HOME_CATEGORIES_LIMIT = 6;
const HOME_HOT_DEALS_GRID_LIMIT = 4;
const HOME_NEW_ARRIVALS_GRID_LIMIT = 6;

export const HomeView: React.FC<HomeViewProps> = ({
  products,
  brands,
  categories,
  brandSections = [],
  heroAds = [],
  wishlistIds,
  justAddedId,
  recentProductIds,
  onClearRecentProducts,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onQuickView,
  onNavigate,
  onSelectCategoryPage,
  onSelectBrandPage,
  siteSettings,
  activeSeasonalEvent = null,
}) => {
  const isBlackFriday = activeSeasonalEvent === 'black_friday';
  const whatsappStoreName = (siteSettings?.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const floatingWhatsAppHref = buildWhatsAppUrl(
    siteSettings?.whatsappPhone || '+2250500619923',
    `Hello ${whatsappStoreName}! I'm browsing your online store and would like some assistance.`
  );
  const catalogProducts = products ?? PRODUCTS;
  const availableProducts = useMemo(
    () => catalogProducts.filter((p) => p.inStock && p.stockCount > 0),
    [catalogProducts]
  );
  const liveBrands = useMemo(
    () => (brands ?? BRANDS).filter((b) => availableProducts.some((p) => p.brand === b.name)),
    [brands, availableProducts]
  );
  const liveCategories = useMemo(
    () => (categories ?? CATEGORIES).filter((c) => availableProducts.some((p) => p.category === c.slug)),
    [categories, availableProducts]
  );
  const homeCategories = useMemo(
    () => liveCategories.slice(0, Math.max(HOME_CATEGORIES_LIMIT, liveCategories.length)),
    [liveCategories]
  );
  const [heroIndex, setHeroIndex] = useState(0);
  const [isHeroPaused, setIsHeroPaused] = useState(false);
  const [isAdPlaying, setIsAdPlaying] = useState(true);
  const [adElapsedMs, setAdElapsedMs] = useState(0);
  const [mobileCatIndex, setMobileCatIndex] = useState(0);
  const [dealSlideIndex, setDealSlideIndex] = useState(0);
  const [isDealPaused, setIsDealPaused] = useState(false);
  const [dealSecondsLeft, setDealSecondsLeft] = useState(4 * 3600 + 28 * 60 + 45);
  const [brandPageIndex, setBrandPageIndex] = useState(0);
  const [isBrandsPaused, setIsBrandsPaused] = useState(false);

  const prefersReducedMotion = useReducedMotion();

  const heroTouchStartX = useRef<number | null>(null);
  const catTouchStartX = useRef<number | null>(null);
  const dealTouchStartX = useRef<number | null>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement | null>(null);

  const [masterCategory, setMasterCategory] = useState<'all' | CategorySlug>('all');
  const [masterSubCategory, setMasterSubCategory] = useState<'all' | string>('all');
  const [masterSort, setMasterSort] = useState<'featured' | 'price-asc' | 'price-desc' | 'rating'>(
    'featured'
  );
  const [visibleCount, setVisibleCount] = useState(24);

const BUILT_IN_PRODUCT_IDS = new Set<string>(PRODUCTS.map((p) => p.id));

const HERO_MOTION_STYLES: HeroMotionStyle[] = [
  'slide-right',
  'drop-top',
  'zoom-in',
  'zoom-out',
  'rise-up',
  'flip-3d',
  'diagonal-swoop',
  'spin-bloom',
  'curtain-wipe',
  'spring-pop',
];

  // Build playlist: prioritize Admin's newly added products FIRST with their own uploaded Cloudinary photos,
  // exclude deleted/sold-out products, and interleave active Admin Hero Short Ads seamlessly.
  const heroPlaylist = useMemo<HeroPlaylistItem[]>(() => {
    const customLiveProducts = availableProducts.filter((p) => !BUILT_IN_PRODUCT_IDS.has(p.id));
    const builtInLiveProducts = availableProducts.filter((p) => BUILT_IN_PRODUCT_IDS.has(p.id));

    const orderedHeroProducts: Product[] = [...customLiveProducts, ...builtInLiveProducts].slice(0, 10);

    const imageSlides: HeroImageSlide[] =
      orderedHeroProducts.length > 0
        ? orderedHeroProducts.map((prod, idx) => {
            const isAdminAdded = !BUILT_IN_PRODUCT_IDS.has(prod.id);
            const fallbackCfg = HERO_SLIDE_CONFIGS[idx % HERO_SLIDE_CONFIGS.length];
            const kickerLabel =
              prod.allocation === 'hot_deal'
                ? 'Hot Deal'
                : prod.allocation === 'new_arrival'
                  ? 'New Arrival'
                  : prod.allocation === 'featured'
                    ? 'Featured'
                    : prod.brand;
            const secondaryView: AppView =
              prod.allocation === 'hot_deal'
                ? 'hot-deals'
                : prod.allocation === 'new_arrival'
                  ? 'new-arrivals'
                  : fallbackCfg.secondaryView;
            const secondaryLabel =
              prod.allocation === 'hot_deal'
                ? 'Shop Hot Deals'
                : prod.allocation === 'new_arrival'
                  ? 'All New Arrivals'
                  : fallbackCfg.secondaryLabel;

            return {
              id: `hero-prod-${prod.id}`,
              productIndex: idx,
              kind: 'image',
              product: prod,
              bannerImage: prod.image || fallbackCfg.bannerImage,
              style: HERO_MOTION_STYLES[idx % HERO_MOTION_STYLES.length],
              kicker: isAdminAdded ? kickerLabel : fallbackCfg.kicker,
              headline: isAdminAdded ? prod.name : prod.name,
              subtitle:
                prod.shortDesc ||
                prod.keySpec ||
                prod.tagline ||
                fallbackCfg.subtitle,
              gradient: fallbackCfg.gradient,
              accentGlow: fallbackCfg.accentGlow,
              secondaryLabel,
              secondaryView,
            };
          })
        : HERO_SLIDE_CONFIGS.map((cfg) => ({
            ...cfg,
            kind: 'image',
            product: PRODUCTS[cfg.productIndex % PRODUCTS.length],
          }));

    const cleanBrandCopy = (text?: string) =>
      (text || '').replace(/arcmarket/gi, (siteSettings?.storeName || 'Gladyns Marketplace').trim());
    const adminActiveAdverts: HeroAdvertSlide[] = heroAds
      .filter((ad) => ad.active)
      .map((ad) => ({
        kind: 'advert',
        id: ad.id,
        durationMs: Math.max(4, Math.min(20, ad.durationSec || 8)) * 1000,
        badge: cleanBrandCopy(ad.badge) || 'SHORT AD',
        ctaLabel: cleanBrandCopy(ad.ctaLabel) || 'Explore Now',
        ctaView: ad.ctaView || 'hot-deals',
        secondaryLabel: cleanBrandCopy(ad.secondaryLabel) || 'Official Brands',
        secondaryView: ad.secondaryView || 'brands',
        scenes: [
          {
            image: ad.image,
            eyebrow: cleanBrandCopy(ad.eyebrow),
            headline: cleanBrandCopy(ad.headline),
            caption: cleanBrandCopy(ad.caption),
            accentPrice: ad.accentHighlight ? cleanBrandCopy(ad.accentHighlight) : undefined,
          },
        ],
      }));

    if (adminActiveAdverts.length > 0) {
      const merged: HeroPlaylistItem[] = [];
      let adCursor = 0;
      // Show newest product slide first, then Admin's first Short Ad immediately
      if (imageSlides[0]) merged.push(imageSlides[0]);
      merged.push(adminActiveAdverts[adCursor++]);
      for (let i = 1; i < imageSlides.length; i++) {
        merged.push(imageSlides[i]);
        if (i % 3 === 0 && adCursor < adminActiveAdverts.length) {
          merged.push(adminActiveAdverts[adCursor++]);
        }
      }
      while (adCursor < adminActiveAdverts.length) {
        merged.push(adminActiveAdverts[adCursor++]);
      }
      return merged;
    }

    if (imageSlides.length <= 5) {
      return [...imageSlides, HERO_ADVERTS[0]];
    }

    return [
      ...imageSlides.slice(0, 5),
      HERO_ADVERTS[0],
      ...imageSlides.slice(5, 10),
      HERO_ADVERTS[1],
    ];
  }, [heroAds, availableProducts]);

  const brandPages = useMemo(() => {
    const groups: BrandInfo[][] = [];
    for (let i = 0; i < liveBrands.length; i += 6) {
      groups.push(liveBrands.slice(i, i + 6));
    }
    return groups;
  }, [liveBrands]);

  const brandBackdropImages = useMemo<HeroSlideImage[]>(
    () =>
      buildLiveProductHeroSlides(availableProducts, {
        maxSlides: 6,
      }),
    [availableProducts]
  );

  const safeHeroIndex = heroPlaylist.length > 0 ? heroIndex % heroPlaylist.length : 0;
  const currentHeroItem = heroPlaylist[safeHeroIndex] || heroPlaylist[0];

  // Reset advert progress whenever entering a new slide
  useEffect(() => {
    setAdElapsedMs(0);
    setIsAdPlaying(true);
  }, [heroIndex]);

  // Image slides auto-advance every 4.6s (pauses on hover/touch); Advert slides run a smooth 9s playback timeline then advance to the next 5 images
  useEffect(() => {
    if (currentHeroItem.kind === 'advert') {
      if (!isAdPlaying) return;
      const tickMs = 100;
      const timer = window.setInterval(() => {
        setAdElapsedMs((prev) => {
          const next = prev + tickMs;
          if (next >= currentHeroItem.durationMs) {
            setHeroIndex((idx) => (idx + 1) % heroPlaylist.length);
            return 0;
          }
          return next;
        });
      }, tickMs);
      return () => window.clearInterval(timer);
    }

    if (isHeroPaused) return;
    const heroTimer = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % heroPlaylist.length);
    }, 4600);
    return () => window.clearInterval(heroTimer);
  }, [currentHeroItem, isHeroPaused, isAdPlaying, heroPlaylist.length]);

  const BRAND_ROTATION_MS = 10000;

  useEffect(() => {
    if (isBrandsPaused || brandPages.length <= 1) return;
    const brandTimer = setInterval(() => {
      setBrandPageIndex((prev) => (prev + 1) % brandPages.length);
    }, BRAND_ROTATION_MS);
    return () => clearInterval(brandTimer);
  }, [isBrandsPaused, brandPages.length]);

  useEffect(() => {
    const countdown = setInterval(() => {
      setDealSecondsLeft((s) => (s > 0 ? s - 1 : 4 * 3600));
    }, 1000);
    return () => clearInterval(countdown);
  }, []);

  // Strict section-badge partitions for available in-stock items (newest / lastly added products appear first)
  const hotDeals = useMemo(
    () => availableProducts.filter((p) => p.allocation === 'hot_deal' && p.isHotDeal),
    [availableProducts]
  );
  const newArrivals = useMemo(
    () => availableProducts.filter((p) => p.allocation === 'new_arrival' && p.isNewArrival),
    [availableProducts]
  );

  // Full-bleed background images for Today's Deals banner (uses live Hot Deals & live store products only)
  const dealsBannerImages = useMemo<HeroSlideImage[]>(
    () =>
      buildLiveProductHeroSlides(availableProducts, {
        maxSlides: 8,
        preferredFilter: (p) => p.allocation === 'hot_deal' && p.isHotDeal,
      }),
    [availableProducts]
  );

  // Recently searched or clicked products (hides completely if empty; always shows at least 4 when active)
  const recentDisplayProducts = useMemo(() => {
    if (recentProductIds.length === 0) return [];
    const seen = new Set<string>();
    const picked: Product[] = [];

    for (const id of recentProductIds) {
      const found = availableProducts.find((p) => p.id === id);
      if (found && !seen.has(found.id)) {
        seen.add(found.id);
        picked.push(found);
      }
      if (picked.length === 4) break;
    }

    if (picked.length === 0) return [];

    // Pad with related items (same category or brand) so at least 4 products display
    if (picked.length < 4) {
      const anchorCategories = new Set(picked.map((p) => p.category));
      const anchorBrands = new Set(picked.map((p) => p.brand));
      const related = availableProducts.filter(
        (p) => !seen.has(p.id) && (anchorCategories.has(p.category) || anchorBrands.has(p.brand))
      );
      for (const item of related) {
        if (picked.length >= 4) break;
        seen.add(item.id);
        picked.push(item);
      }
    }

    if (picked.length < 4) {
      for (const item of availableProducts) {
        if (picked.length >= 4) break;
        if (!seen.has(item.id)) {
          seen.add(item.id);
          picked.push(item);
        }
      }
    }

    return picked;
  }, [availableProducts, recentProductIds]);

  // UNRESTRICTED Today's Deal sliding 2-product carousel — includes ALL Hot Deal products with no limit
  const todayDealSlides = useMemo(() => {
    const pairs: Product[][] = [];
    for (let i = 0; i < hotDeals.length; i += 2) {
      const pair = hotDeals.slice(i, i + 2);
      if (pair.length === 1 && hotDeals.length > 1) {
        pairs.push([pair[0], hotDeals[0]]);
      } else {
        pairs.push(pair);
      }
    }
    return pairs;
  }, [hotDeals]);

  // Keep dealSlideIndex in bounds & jump to newest Hot Deal slide when deals list updates
  useEffect(() => {
    setDealSlideIndex(0);
  }, [hotDeals.length]);

  // Auto-scroll Today's Deal 2-product grid smoothly every 4 seconds (pauses on hover/touch)
  useEffect(() => {
    if (isDealPaused || todayDealSlides.length <= 1) return;
    const dealTimer = setInterval(() => {
      setDealSlideIndex((prev) => (prev + 1) % todayDealSlides.length);
    }, 4000);
    return () => clearInterval(dealTimer);
  }, [isDealPaused, todayDealSlides.length]);

  // Master Catalog (Complete available inventory)
  const activeMasterCategoryObj = useMemo(
    () =>
      masterCategory !== 'all'
        ? liveCategories.find((c) => c.slug === masterCategory) || null
        : null,
    [liveCategories, masterCategory]
  );

  const masterCatalog = useMemo(() => {
    let base =
      masterCategory === 'all'
        ? [...availableProducts]
        : availableProducts.filter((p) => p.category === masterCategory);

    if (masterCategory !== 'all' && masterSubCategory !== 'all') {
      base = base.filter((p) => (p.subCategory || '') === masterSubCategory);
    }

    if (masterSort === 'price-asc') {
      base.sort((a, b) => a.price - b.price);
    } else if (masterSort === 'price-desc') {
      base.sort((a, b) => b.price - a.price);
    } else if (masterSort === 'rating') {
      base.sort((a, b) => b.rating - a.rating);
    }
    return base;
  }, [availableProducts, masterCategory, masterSubCategory, masterSort]);

  // Smooth infinite scroll: automatically reveals the next 24 products as the shopper scrolls down
  const handleLoadMoreCatalog = () => {
    setVisibleCount((prev) => Math.min(masterCatalog.length, prev + 24));
  };

  useEffect(() => {
    const sentinel = loadMoreSentinelRef.current;
    if (!sentinel || visibleCount >= masterCatalog.length) return;
    if (typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisibleCount((prev) => Math.min(masterCatalog.length, prev + 24));
        }
      },
      { rootMargin: '420px 0px' }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [visibleCount, masterCatalog.length]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of availableProducts) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [availableProducts]);

  const brandCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of availableProducts) {
      map[p.brand] = (map[p.brand] || 0) + 1;
    }
    return map;
  }, [availableProducts]);

  const currentImageSlide = currentHeroItem.kind === 'image' ? currentHeroItem : null;
  const currentAdvertSlide = currentHeroItem.kind === 'advert' ? currentHeroItem : null;
  const heroFullBleedMotion = currentImageSlide
    ? getFullBleedMotionSpec(currentImageSlide.style, Boolean(prefersReducedMotion))
    : null;

  const adSceneCount = currentAdvertSlide?.scenes.length ?? 1;
  const adProgressRatio = currentAdvertSlide
    ? Math.min(1, adElapsedMs / currentAdvertSlide.durationMs)
    : 0;
  const activeAdSceneIndex = currentAdvertSlide
    ? Math.min(adSceneCount - 1, Math.floor(adProgressRatio * adSceneCount))
    : 0;
  const activeAdScene = currentAdvertSlide?.scenes[activeAdSceneIndex] ?? null;
  const adElapsedSec = Math.floor(adElapsedMs / 1000);
  const adTotalSec = currentAdvertSlide ? Math.round(currentAdvertSlide.durationMs / 1000) : 9;

  const dealHH = String(Math.floor(dealSecondsLeft / 3600)).padStart(2, '0');
  const dealMM = String(Math.floor((dealSecondsLeft % 3600) / 60)).padStart(2, '0');
  const dealSS = String(dealSecondsLeft % 60).padStart(2, '0');

  return (
    <div className={`overflow-x-clip ${isBlackFriday ? 'bg-[#09090B]' : 'bg-white'}`}>
      {/* FULL-BLEED EDGE-TO-EDGE HERO BANNER: 5 FULL-IMAGE SLIDES -> SHORT ADVERT VIDEO -> 5 FULL-IMAGE SLIDES */}
      <section
        onMouseEnter={() => {
          if (currentHeroItem.kind === 'image') setIsHeroPaused(true);
        }}
        onMouseLeave={() => setIsHeroPaused(false)}
        onTouchStart={(e) => {
          if (currentHeroItem.kind === 'image') setIsHeroPaused(true);
          heroTouchStartX.current = e.touches[0].clientX;
        }}
        onTouchEnd={(e) => {
          if (heroTouchStartX.current !== null) {
            const diff = heroTouchStartX.current - e.changedTouches[0].clientX;
            if (diff > 40) {
              setHeroIndex((prev) => (prev + 1) % heroPlaylist.length);
            } else if (diff < -40) {
              setHeroIndex((prev) => (prev - 1 + heroPlaylist.length) % heroPlaylist.length);
            }
            heroTouchStartX.current = null;
          }
          setIsHeroPaused(false);
        }}
        className={`relative w-full overflow-hidden h-[470px] sm:h-[520px] lg:h-[570px] flex items-end sm:items-center ${
          isBlackFriday
            ? 'bg-[#050507] border-b border-[#FACC15]/25'
            : 'bg-[#0B1F4D]'
        }`}
      >
        {/* FULL-BLEED BACKGROUND VISUAL LAYER (Crystal-Clear Native Resolution Photography) */}
        <AnimatePresence mode="sync">
          {currentImageSlide && heroFullBleedMotion ? (
            <motion.div
              key={`full-img-${currentImageSlide.id}`}
              initial={heroFullBleedMotion.initial}
              animate={heroFullBleedMotion.animate}
              exit={heroFullBleedMotion.exit}
              className="absolute inset-0 w-full h-full"
            >
              <ResilientImage
                src={currentImageSlide.bannerImage || currentImageSlide.product.image}
                alt={currentImageSlide.product.name}
                darkFallback
                className="w-full h-full object-cover object-center"
              />
              {/* Mobile: Bottom-only scrim so the product photo stays bright & unobstructed; Desktop: Editorial left scrim */}
              <div
                className={`absolute inset-0 ${
                  isBlackFriday
                    ? 'hidden sm:block bg-gradient-to-r from-[#050507]/92 via-[#09090B]/65 to-transparent'
                    : 'hidden sm:block bg-gradient-to-r from-[#0B1F4D]/82 via-[#1E3A8A]/36 to-transparent'
                }`}
              />
              <div
                className={`absolute inset-0 ${
                  isBlackFriday
                    ? 'bg-gradient-to-t from-[#050507]/92 via-[#09090B]/35 to-transparent sm:from-[#09090B]/80 sm:via-transparent'
                    : 'bg-gradient-to-t from-[#0B1F4D]/90 via-[#0B1F4D]/22 to-transparent sm:from-[#0B1F4D]/45 sm:via-transparent'
                }`}
              />
            </motion.div>
          ) : currentAdvertSlide && activeAdScene ? (
            <motion.div
              key={`ad-scene-${currentAdvertSlide.id}-${activeAdSceneIndex}`}
              initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.45 } }}
              exit={{ opacity: 0, transition: { duration: 0.35 } }}
              className="absolute inset-0 w-full h-full"
            >
              <ResilientImage
                src={activeAdScene.image}
                alt={activeAdScene.headline}
                darkFallback
                className="w-full h-full object-cover object-center"
              />
              {/* Mobile: Bottom-only advert scrim; Desktop: Editorial left scrim */}
              <div
                className={`absolute inset-0 ${
                  isBlackFriday
                    ? 'hidden sm:block bg-gradient-to-r from-[#050507]/92 via-[#09090B]/65 to-transparent'
                    : 'hidden sm:block bg-gradient-to-r from-[#0B1F4D]/84 via-[#1E3A8A]/38 to-transparent'
                }`}
              />
              <div
                className={`absolute inset-0 ${
                  isBlackFriday
                    ? 'bg-gradient-to-t from-[#050507]/92 via-[#09090B]/35 to-transparent sm:from-[#09090B]/80 sm:via-transparent'
                    : 'bg-gradient-to-t from-[#0B1F4D]/90 via-[#0B1F4D]/25 to-transparent sm:from-[#0B1F4D]/48 sm:via-transparent'
                }`}
              />
            </motion.div>
          ) : null}
        </AnimatePresence>

        {/* FOREGROUND CONTENT OVERLAY */}
        <div className="relative z-10 max-w-[1360px] mx-auto w-full px-4 sm:px-14 pb-11 pt-6 sm:py-14">
          {currentImageSlide ? (
            <div className="max-w-xl text-left">
              <AnimatePresence mode="wait">
                <motion.div
                  key={`hero-copy-${currentImageSlide.id}`}
                  initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 16 }}
                  animate={{
                    opacity: 1,
                    y: 0,
                    transition: { duration: 0.44, ease: [0.16, 1, 0.3, 1] },
                  }}
                  exit={
                    prefersReducedMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: -10, transition: { duration: 0.24 } }
                  }
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold mb-2 sm:mb-3">
                    {isBlackFriday && (
                      <span className="bf-keep-badge px-2.5 py-0.5 rounded-md bg-[#FACC15] text-black text-[10px] font-black tracking-widest uppercase shadow-xs">
                        BLACK FRIDAY
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-md text-[10px] tracking-wider uppercase ring-1 ${
                        isBlackFriday
                          ? 'bg-black/60 text-[#FDE047] ring-[#FACC15]/40'
                          : 'bg-white/20 backdrop-blur-md text-white ring-white/25'
                      }`}
                    >
                      {isUnbrandedBrand(currentImageSlide.kicker)
                        ? currentImageSlide.product.subCategoryName || currentImageSlide.product.categoryName
                        : currentImageSlide.kicker}
                    </span>
                    {currentImageSlide.product.discountPercent && (
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold tabular-nums ring-1 ${
                          isBlackFriday
                            ? 'bg-[#DC2626] text-white ring-red-400/50'
                            : 'bg-[#DC2626] text-white ring-red-300/40'
                        }`}
                      >
                        -{currentImageSlide.product.discountPercent}%
                      </span>
                    )}
                  </div>

                  <h1 className="font-display text-[22px] sm:text-5xl lg:text-[52px] font-extrabold text-white leading-[1.12] sm:leading-[1.05] tracking-tight text-balance line-clamp-2 sm:line-clamp-none mb-2 sm:mb-3 drop-shadow-xs">
                    {isBlackFriday ? (
                      <>
                        {currentImageSlide.headline}{' '}
                        <span className="text-[#FACC15]">· Black Friday</span>
                      </>
                    ) : (
                      currentImageSlide.headline
                    )}
                  </h1>

                  {/* Hide long product description on mobile so the hero image stays clean & unobstructed */}
                  <p
                    className={`hidden sm:block text-sm leading-relaxed mb-4 max-w-md ${
                      isBlackFriday ? 'text-zinc-200' : 'text-blue-50/95'
                    }`}
                  >
                    {currentImageSlide.subtitle}
                  </p>

                  {/* Featured Product Quick Info Strip — clean price focus on mobile */}
                  <div className="inline-flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5 text-white mb-3.5 sm:mb-6">
                    <span
                      className={`hidden sm:inline text-sm font-semibold ${
                        isBlackFriday ? 'text-zinc-300' : 'text-blue-100'
                      }`}
                    >
                      {isUnbrandedBrand(currentImageSlide.product.brand)
                        ? currentImageSlide.product.name
                        : `${currentImageSlide.product.brand} · ${currentImageSlide.product.name}`}
                    </span>
                    <span
                      className={`font-display text-xl sm:text-2xl font-extrabold tabular-nums ${
                        isBlackFriday ? 'text-[#FACC15]' : 'text-white'
                      }`}
                    >
                      {formatFCFA(currentImageSlide.product.price)}
                    </span>
                    {currentImageSlide.product.originalPrice && (
                      <span
                        className={`text-xs sm:text-sm line-through tabular-nums ${
                          isBlackFriday ? 'text-red-400 decoration-red-400' : 'text-red-300 decoration-red-300'
                        }`}
                      >
                        {formatFCFA(currentImageSlide.product.originalPrice)}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(currentImageSlide.product)}
                      className={`inline-flex items-center gap-2 h-10 sm:h-11 px-4 sm:px-6 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer shadow-lg ${
                        isBlackFriday
                          ? 'bg-[#FACC15] hover:bg-[#FDE047] text-black'
                          : 'bg-white hover:bg-blue-50 text-[#1D4ED8]'
                      }`}
                    >
                      <span>
                        {isBlackFriday
                          ? isUnbrandedBrand(currentImageSlide.product.brand)
                            ? 'Shop Black Friday'
                            : `Shop Black Friday · ${currentImageSlide.product.brand}`
                          : isUnbrandedBrand(currentImageSlide.product.brand)
                            ? 'Shop Now'
                            : `Shop ${currentImageSlide.product.brand}`}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(currentImageSlide.secondaryView)}
                      className={`inline-flex items-center gap-2 h-10 sm:h-11 px-4 sm:px-5 rounded-xl backdrop-blur-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ring-1 ${
                        isBlackFriday
                          ? 'bg-black/55 hover:bg-black/75 text-[#FACC15] ring-[#FACC15]/45'
                          : 'bg-white/18 hover:bg-white/28 text-white ring-white/25'
                      }`}
                    >
                      <span>{currentImageSlide.secondaryLabel}</span>
                    </button>
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          ) : currentAdvertSlide && activeAdScene ? (
            <div className="w-full flex flex-col justify-between gap-6">
              {/* Top Advert Broadcast Header & Controls */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div
                  className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full backdrop-blur-md ring-1 text-[11px] font-bold tracking-wider uppercase ${
                    isBlackFriday
                      ? 'bg-black/65 ring-[#FACC15]/45 text-[#FACC15]'
                      : 'bg-white/18 ring-white/25 text-white'
                  }`}
                >
                  <Play
                    className={`w-3 h-3 fill-current ${
                      isBlackFriday ? 'text-[#FACC15]' : 'text-blue-200'
                    }`}
                  />
                  <span>{isBlackFriday ? 'BLACK FRIDAY SPOTLIGHT' : currentAdvertSlide.badge}</span>
                  <span className={isBlackFriday ? 'text-[#FACC15]/60' : 'text-blue-200'}>·</span>
                  <span
                    className={`font-mono tabular-nums ${
                      isBlackFriday ? 'text-white' : 'text-blue-100'
                    }`}
                  >
                    0:0{Math.min(adTotalSec, adElapsedSec)} / 0:0{adTotalSec}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAdPlaying((p) => !p)}
                    aria-label={isAdPlaying ? 'Pause advert' : 'Play advert'}
                    className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full bg-white/18 hover:bg-white/28 ring-1 ring-white/20 backdrop-blur-md text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    {isAdPlaying ? (
                      <>
                        <Pause className="w-3.5 h-3.5" />
                        <span>Pause</span>
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5 fill-current" />
                        <span>Play</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setHeroIndex((prev) => (prev + 1) % heroPlaylist.length)}
                    className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full bg-white/22 hover:bg-white/32 backdrop-blur-md text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <span>Skip Ad</span>
                    <SkipForward className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Animated Kinetic Commercial Copy */}
              <div className="max-w-2xl">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={`ad-text-${currentAdvertSlide.id}-${activeAdSceneIndex}`}
                    initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, y: 20 }}
                    animate={{
                      opacity: 1,
                      y: 0,
                      transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] },
                    }}
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: -14, transition: { duration: 0.25 } }
                    }
                  >
                    <p
                      className={`text-xs font-bold tracking-[0.2em] uppercase mb-2.5 ${
                        isBlackFriday ? 'text-[#FACC15]' : 'text-blue-100'
                      }`}
                    >
                      {activeAdScene.eyebrow}
                    </p>
                    <h1 className="font-display text-2xl sm:text-5xl lg:text-[54px] font-extrabold text-white leading-[1.1] sm:leading-[1.04] tracking-tight text-balance line-clamp-2 sm:line-clamp-none mb-3.5 sm:mb-3">
                      {activeAdScene.headline}
                    </h1>
                    <p
                      className={`hidden sm:block text-sm sm:text-base leading-relaxed max-w-xl mb-6 ${
                        isBlackFriday ? 'text-zinc-200' : 'text-blue-50/95'
                      }`}
                    >
                      {activeAdScene.caption}
                    </p>
                  </motion.div>
                </AnimatePresence>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => onNavigate(currentAdvertSlide.ctaView)}
                    className={`inline-flex items-center gap-2 h-11 px-6 rounded-xl text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer shadow-lg ${
                      isBlackFriday
                        ? 'bg-[#FACC15] hover:bg-[#FDE047] text-black'
                        : 'bg-white hover:bg-blue-50 text-[#1D4ED8]'
                    }`}
                  >
                    <span>{currentAdvertSlide.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(currentAdvertSlide.secondaryView)}
                    className={`inline-flex items-center gap-2 h-11 px-5 rounded-xl backdrop-blur-md text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ring-1 ${
                      isBlackFriday
                        ? 'bg-black/55 hover:bg-black/75 text-[#FACC15] ring-[#FACC15]/45'
                        : 'bg-white/18 hover:bg-white/28 text-white ring-white/25'
                    }`}
                  >
                    <span>{currentAdvertSlide.secondaryLabel}</span>
                  </button>
                  {activeAdScene.accentPrice && (
                    <span
                      className={`px-3.5 h-11 rounded-xl ring-1 font-mono text-xs font-extrabold inline-flex items-center tracking-wider ${
                        isBlackFriday
                          ? 'bg-[#DC2626] ring-red-400/50 text-white'
                          : 'bg-[#2563EB] ring-white/30 text-white'
                      }`}
                    >
                      {activeAdScene.accentPrice}
                    </span>
                  )}
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Live Advert Scrubber Bar along very bottom edge during Advert Playback */}
        {currentAdvertSlide && (
          <div className="absolute inset-x-0 bottom-0 z-20 h-1 bg-white/25">
            <div
              className={`h-full transition-[width] duration-100 ease-linear ${
                isBlackFriday ? 'bg-[#FACC15]' : 'bg-[#60A5FA]'
              }`}
              style={{ width: `${Math.round(adProgressRatio * 100)}%` }}
            />
          </div>
        )}

        {/* Desktop Previous / Next Controls */}
        <button
          type="button"
          onClick={() =>
            setHeroIndex((prev) => (prev - 1 + heroPlaylist.length) % heroPlaylist.length)
          }
          aria-label="Previous hero banner"
          className={`hidden sm:flex absolute left-4 lg:left-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full backdrop-blur-sm items-center justify-center transition-colors cursor-pointer ${
            isBlackFriday
              ? 'bg-black/55 hover:bg-[#FACC15] text-[#FACC15] hover:text-black ring-1 ring-[#FACC15]/40'
              : 'bg-white/25 hover:bg-white/40 text-white'
          }`}
        >
          <ChevronLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => setHeroIndex((prev) => (prev + 1) % heroPlaylist.length)}
          aria-label="Next hero banner"
          className={`hidden sm:flex absolute right-4 lg:right-5 top-1/2 -translate-y-1/2 z-20 w-10 h-10 rounded-full backdrop-blur-sm items-center justify-center transition-colors cursor-pointer ${
            isBlackFriday
              ? 'bg-black/55 hover:bg-[#FACC15] text-[#FACC15] hover:text-black ring-1 ring-[#FACC15]/40'
              : 'bg-white/25 hover:bg-white/40 text-white'
          }`}
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Playlist Indicator Track (5 Images -> Advert Play Marker -> 5 Images -> Advert Play Marker) */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5">
          {heroPlaylist.map((item, idx) => {
            const active = idx === heroIndex;
            if (item.kind === 'advert') {
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-label="Watch short advert"
                  title="Short Advert Reel"
                  onClick={() => setHeroIndex(idx)}
                  className={`h-4 px-1.5 rounded-full flex items-center justify-center gap-1 transition-all cursor-pointer ${
                    active
                      ? isBlackFriday
                        ? 'bg-[#FACC15] text-black shadow-sm'
                        : 'bg-[#2563EB] text-white shadow-sm ring-1 ring-white/30'
                      : 'bg-white/25 hover:bg-white/45 text-white'
                  }`}
                >
                  <Play className="w-2.5 h-2.5 fill-current" />
                  <span className="text-[9px] font-extrabold uppercase tracking-wider">Ad</span>
                </button>
              );
            }
            return (
              <button
                key={item.id}
                type="button"
                aria-label={`Hero image ${idx + 1}`}
                onClick={() => setHeroIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  active
                    ? isBlackFriday
                      ? 'w-7 bg-[#FACC15]'
                      : 'w-7 bg-white'
                    : 'w-2 bg-white/40 hover:bg-white/75'
                }`}
              />
            );
          })}
        </div>
      </section>

      {/* SECTION A — Shop by Category (Simple uncrowded header, edgeless cards) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-10 pb-12">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Shop by Category
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('categories')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {/* MOBILE: 1-Grid Sliding Category Carousel */}
        <div
          className="sm:hidden relative"
          onTouchStart={(e) => {
            catTouchStartX.current = e.touches[0].clientX;
          }}
          onTouchEnd={(e) => {
            if (catTouchStartX.current === null) return;
            const diff = catTouchStartX.current - e.changedTouches[0].clientX;
            if (diff > 40) {
              setMobileCatIndex((prev) => (prev + 1) % homeCategories.length);
            } else if (diff < -40) {
              setMobileCatIndex((prev) => (prev - 1 + homeCategories.length) % homeCategories.length);
            }
            catTouchStartX.current = null;
          }}
        >
          <div className="overflow-hidden rounded-2xl">
            <div
              className="flex transition-transform duration-300 ease-out"
              style={{ transform: `translateX(-${mobileCatIndex * 100}%)` }}
            >
              {homeCategories.map((cat) => {
                const count = categoryCounts[cat.slug] || cat.itemCount;
                const subs = cat.subCategories || [];
                return (
                  <div
                    key={cat.slug}
                    onClick={() => onSelectCategoryPage(cat.slug)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        onSelectCategoryPage(cat.slug);
                      }
                    }}
                    className="w-full shrink-0 relative h-[245px] text-left overflow-hidden cursor-pointer"
                  >
                    <ResilientImage
                      src={cat.image}
                      alt={cat.name}
                      darkFallback
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F4D]/92 via-[#1D4ED8]/30 to-transparent" />
                    <div className="relative z-10 h-full p-5 flex flex-col justify-end">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-100 tabular-nums">
                        {count} Products
                      </span>
                      <h3 className="font-display text-xl font-bold text-white leading-snug mt-0.5">
                        {cat.name}
                      </h3>
                      {subs.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5">
                          {subs.slice(0, 4).map((sub) => (
                            <button
                              key={sub.slug}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectCategoryPage(cat.slug, sub.slug);
                              }}
                              className="shrink-0 px-2.5 py-1 rounded-full bg-white/18 hover:bg-white hover:text-[#1D4ED8] backdrop-blur-md ring-1 ring-white/25 text-[10.5px] font-bold text-white transition-colors cursor-pointer"
                            >
                              {sub.name}
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            aria-label="Previous category"
            onClick={() =>
              setMobileCatIndex((prev) => (prev - 1 + homeCategories.length) % homeCategories.length)
            }
            className="absolute left-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-900 shadow flex items-center justify-center cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Next category"
            onClick={() => setMobileCatIndex((prev) => (prev + 1) % homeCategories.length)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/90 text-slate-900 shadow flex items-center justify-center cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-center gap-1.5 mt-3">
            {homeCategories.map((cat, idx) => (
              <button
                key={cat.slug}
                type="button"
                aria-label={`Slide to ${cat.name}`}
                onClick={() => setMobileCatIndex(idx)}
                className={`h-1.5 rounded-full transition-all cursor-pointer ${
                  idx === mobileCatIndex ? 'w-6 bg-[#1D4ED8]' : 'w-2 bg-slate-300'
                }`}
              />
            ))}
          </div>
        </div>

        {/* DESKTOP / TABLET: Fixed 6-Card Edgeless Asymmetrical Bento Box */}
        <div className="hidden sm:grid sm:grid-cols-2 lg:grid-cols-4 lg:grid-rows-2 gap-4 lg:h-[500px]">
          {homeCategories.map((cat, index) => {
            const isWide = index === 0 || index === 5;
            const count = categoryCounts[cat.slug] || cat.itemCount;
            const subs = cat.subCategories || [];
            const maxVisibleSubs = isWide ? 4 : 3;

            return (
              <div
                key={cat.slug}
                role="button"
                tabIndex={0}
                onClick={() => onSelectCategoryPage(cat.slug)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectCategoryPage(cat.slug);
                  }
                }}
                className={`group relative rounded-2xl overflow-hidden text-left min-h-[210px] lg:min-h-0 cursor-pointer ${
                  isWide ? 'lg:col-span-2' : 'lg:col-span-1'
                }`}
              >
                <ResilientImage
                  src={cat.image}
                  alt={cat.name}
                  darkFallback
                  className="absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F4D]/92 via-[#1D4ED8]/28 to-transparent transition-opacity duration-300 group-hover:from-[#0B1F4D]/95" />

                <div className="relative z-10 h-full p-5 flex flex-col justify-end">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-blue-100 tabular-nums">
                    {count} Products
                  </span>
                  <h3 className="font-display text-lg sm:text-xl font-bold text-white leading-snug mt-0.5">
                    {cat.name}
                  </h3>
                  {subs.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 pt-2.5">
                      {subs.slice(0, maxVisibleSubs).map((sub) => (
                        <button
                          key={sub.slug}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectCategoryPage(cat.slug, sub.slug);
                          }}
                          className="px-2.5 py-0.5 rounded-full bg-white/16 hover:bg-white hover:text-[#1D4ED8] backdrop-blur-md ring-1 ring-white/25 text-[10px] font-bold text-white transition-all cursor-pointer"
                        >
                          {sub.name}
                        </button>
                      ))}
                      {subs.length > maxVisibleSubs && (
                        <span className="px-2 py-0.5 rounded-full bg-white/12 text-[10px] font-bold text-blue-100">
                          +{subs.length - maxVisibleSubs}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* DYNAMIC SECTION — Recently Searched & Viewed (Hides automatically if no product clicked or searched) */}
      {recentDisplayProducts.length > 0 && (
        <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pb-12">
          <div className="flex items-center justify-between gap-4 mb-6">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Recently Searched &amp; Viewed
            </h2>
            <button
              type="button"
              onClick={onClearRecentProducts}
              className="text-xs font-semibold text-slate-500 hover:text-[#1D4ED8] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Clear
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
            {recentDisplayProducts.map((product) => (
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
      )}

      {/* FULL-BLEED TODAY'S DEAL BANNER + SLIDING 2-PRODUCT GRID (Background image slides once every 1 minute) */}
      <section
        className={`relative w-full overflow-hidden text-white py-12 sm:py-14 ${
          isBlackFriday
            ? 'bg-[#050507] border-y border-[#FACC15]/25'
            : 'bg-[#0B1F4D]'
        }`}
      >
        <HeroBackdropSlider
          images={dealsBannerImages}
          transitionStyle="curtain-wipe"
          intervalMs={60000}
          scrimClassName={
            isBlackFriday
              ? 'bg-gradient-to-r from-[#050507]/95 via-[#09090B]/80 to-[#18181B]/45'
              : 'bg-gradient-to-r from-[#0B1F4D]/86 via-[#1E3A8A]/54 to-[#1D4ED8]/22'
          }
          secondaryScrimClassName={
            isBlackFriday
              ? 'bg-gradient-to-t from-[#09090B]/70 via-transparent to-transparent'
              : 'bg-gradient-to-t from-[#0B1F4D]/45 via-transparent to-transparent'
          }
          dotsPositionClassName="bottom-3.5 left-4 sm:left-6"
        />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-5 max-w-sm">
                <span
                  className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[10px] font-extrabold uppercase tracking-wider shadow-xs ${
                    isBlackFriday
                      ? 'bg-[#FACC15] text-black'
                      : 'bg-white text-[#1D4ED8]'
                  }`}
                >
                  <Flame className="w-3 h-3" />
                  {isBlackFriday ? 'Black Friday Flash' : 'Flash'}
                </span>
                <span
                  className={`inline-flex items-center gap-1.5 font-mono text-xs font-bold px-2.5 py-0.5 rounded-md tabular-nums ${
                    isBlackFriday
                      ? 'bg-[#DC2626] text-white'
                      : 'bg-white/15 text-white'
                  }`}
                >
                  <Clock className={`w-3.5 h-3.5 ${isBlackFriday ? 'text-[#FDE047]' : 'text-blue-100'}`} />
                  {dealHH}:{dealMM}:{dealSS}
                </span>
              </div>

              <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight mb-3">
                {isBlackFriday ? (
                  <>
                    Black Friday <span className="text-[#FACC15]">Super Drops</span>
                  </>
                ) : (
                  '24-Hour Flash Spotlight'
                )}
              </h2>
              <p
                className={`text-xs sm:text-sm leading-relaxed max-w-sm ${
                  isBlackFriday ? 'text-zinc-300' : 'text-blue-50'
                }`}
              >
                {isBlackFriday
                  ? 'Mega Black Friday markdowns up to 50% OFF across flagship phones, laptops & studio audio with Cash on Delivery.'
                  : "Save up to 32% on today's featured drops with cash on delivery and express dispatch."}
              </p>
            </div>

            <div className="mt-7 flex items-center justify-between gap-3 max-w-sm">
              <button
                type="button"
                onClick={() => onNavigate('hot-deals')}
                className={`inline-flex items-center gap-2 px-5 h-10 rounded-xl text-xs font-bold transition-colors whitespace-nowrap cursor-pointer shadow-md ${
                  isBlackFriday
                    ? 'bg-[#FACC15] hover:bg-[#FDE047] text-black'
                    : 'bg-white text-[#1D4ED8] hover:bg-blue-50'
                }`}
              >
                <span>{isBlackFriday ? 'Shop Black Friday Deals' : 'View All Deals'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Previous Today's Deal slide"
                  onClick={() =>
                    setDealSlideIndex(
                      (prev) => (prev - 1 + todayDealSlides.length) % todayDealSlides.length
                    )
                  }
                  className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                    isBlackFriday
                      ? 'bg-black/60 hover:bg-[#FACC15] text-[#FACC15] hover:text-black ring-1 ring-[#FACC15]/40'
                      : 'bg-white/15 hover:bg-white/25'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  aria-label="Next Today's Deal slide"
                  onClick={() =>
                    setDealSlideIndex((prev) => (prev + 1) % todayDealSlides.length)
                  }
                  className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer ${
                    isBlackFriday
                      ? 'bg-black/60 hover:bg-[#FACC15] text-[#FACC15] hover:text-black ring-1 ring-[#FACC15]/40'
                      : 'bg-white/15 hover:bg-white/25'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* Sliding 2-Product Grid */}
          <div
            className="lg:col-span-7 flex flex-col justify-between"
            onMouseEnter={() => setIsDealPaused(true)}
            onMouseLeave={() => setIsDealPaused(false)}
            onTouchStart={(e) => {
              setIsDealPaused(true);
              dealTouchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (dealTouchStartX.current !== null) {
                const diff = dealTouchStartX.current - e.changedTouches[0].clientX;
                if (diff > 40) {
                  setDealSlideIndex((prev) => (prev + 1) % todayDealSlides.length);
                } else if (diff < -40) {
                  setDealSlideIndex(
                    (prev) => (prev - 1 + todayDealSlides.length) % todayDealSlides.length
                  );
                }
                dealTouchStartX.current = null;
              }
              setIsDealPaused(false);
            }}
          >
            <div className="overflow-hidden">
              <div
                className="flex transition-transform duration-500 ease-out"
                style={{ transform: `translateX(-${dealSlideIndex * 100}%)` }}
              >
                {todayDealSlides.map((pair, idx) => (
                  <div
                    key={idx}
                    className="w-full shrink-0 grid grid-cols-2 gap-4 sm:gap-5"
                  >
                    {pair.map((product) => (
                      <div
                        key={product.id}
                        className={`rounded-2xl p-3 ${
                          isBlackFriday
                            ? 'bg-[#111114] text-white border border-[#FACC15]/25'
                            : 'bg-white text-slate-900'
                        }`}
                      >
                        <HotDealCard
                          product={product}
                          isWishlisted={wishlistIds.includes(product.id)}
                          justAdded={justAddedId === product.id}
                          onAddToCart={onAddToCart}
                          onToggleWishlist={onToggleWishlist}
                          onOpenProduct={onOpenProduct}
                        />
                      </div>
                    ))}
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-4">
              <span className="text-[11px] font-semibold text-white/75 tabular-nums">
                Slide {todayDealSlides.length > 0 ? dealSlideIndex + 1 : 0} / {todayDealSlides.length} · All{' '}
                {hotDeals.length} {isBlackFriday ? 'Black Friday Deals' : 'Hot Deals'}
              </span>
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-[60%]">
                {todayDealSlides.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Today's deal pair ${idx + 1}`}
                    onClick={() => setDealSlideIndex(idx)}
                    className={`h-1.5 shrink-0 rounded-full transition-all cursor-pointer ${
                      idx === dealSlideIndex
                        ? isBlackFriday
                          ? 'w-6 bg-[#FACC15]'
                          : 'w-6 bg-white'
                        : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION B — Official Brand Stores (Auto-sliding photography backdrop with frosted glass depth) */}
      <section className="relative overflow-hidden border-t border-slate-100 py-14 bg-[#F4F8FF]">
        {/* Smooth sliding product & editorial background images — clear & unblurred behind frosted brand cards */}
        <HeroBackdropSlider
          images={brandBackdropImages}
          transitionStyle="slide-left"
          intervalMs={4600}
          paused={isBrandsPaused}
          showDots={false}
          imageClassName="opacity-[0.52] scale-[1.02]"
          scrimClassName="bg-gradient-to-br from-white/55 via-[#F4F8FF]/42 to-white/58"
          secondaryScrimClassName=""
        />
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none">
          <div className="absolute -top-24 right-1/4 w-80 h-80 rounded-full bg-[#1D4ED8]/[0.06] blur-3xl" />
          <div className="absolute -bottom-24 left-1/4 w-80 h-80 rounded-full bg-[#60A5FA]/[0.08] blur-3xl" />
        </div>

        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6">
          <div className="flex items-center justify-between gap-4 mb-7">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Official Brand Stores
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('brands')}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View All Brands</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div
            onMouseEnter={() => setIsBrandsPaused(true)}
            onMouseLeave={() => setIsBrandsPaused(false)}
            onTouchStart={() => setIsBrandsPaused(true)}
            onTouchEnd={() => setIsBrandsPaused(false)}
            onFocus={() => setIsBrandsPaused(true)}
            onBlur={() => setIsBrandsPaused(false)}
            className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4"
          >
            {(brandPages[brandPageIndex] || liveBrands.slice(0, 6)).map((brand, slotIdx) => {
              const leadProductImg = availableProducts.find(
                (p) => p.brand.toLowerCase() === brand.name.toLowerCase()
              )?.image;
              return (
              <div
                key={`brand-slot-${slotIdx}`}
                className="group relative h-[116px] rounded-2xl overflow-hidden bg-white/92 backdrop-blur-sm ring-1 ring-slate-200/80 shadow-[0_10px_28px_-16px_rgba(15,23,42,0.12)] hover:ring-[#1D4ED8]/40 hover:shadow-[0_18px_36px_-16px_rgba(29,78,216,0.2)] hover:-translate-y-1 transition-all duration-300"
              >
                {/* Slight brand product silhouette tint inside card */}
                {leadProductImg && (
                  <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
                    <ResilientImage
                      src={leadProductImg}
                      alt=""
                      className="w-full h-full object-cover opacity-[0.07] group-hover:opacity-[0.14] group-hover:scale-105 transition-all duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-white/90 via-white/75 to-white/65" />
                  </div>
                )}
                {/* Subtle stainless specular light sheen on hover */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-700 ease-out bg-gradient-to-r from-transparent via-white/90 to-transparent z-20"
                />
                {/* Soft radial ambient glow on hover */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300 bg-[radial-gradient(circle_at_50%_0%,rgba(29,78,216,0.06),transparent_70%)]"
                />

                <AnimatePresence mode="wait" initial={false}>
                  <motion.button
                    key={`${brandPageIndex}-${brand.name}`}
                    type="button"
                    onClick={() => onSelectBrandPage(brand.name)}
                    initial={
                      prefersReducedMotion
                        ? { opacity: 0 }
                        : { opacity: 0, y: 10, scale: 0.96 }
                    }
                    animate={
                      prefersReducedMotion
                        ? { opacity: 1, transition: { duration: 0.3 } }
                        : {
                            opacity: 1,
                            y: 0,
                            scale: 1,
                            transition: {
                              duration: 0.95,
                              delay: slotIdx * 0.08,
                              ease: [0.16, 1, 0.3, 1],
                            },
                          }
                    }
                    exit={
                      prefersReducedMotion
                        ? { opacity: 0, transition: { duration: 0.3 } }
                        : {
                            opacity: 0,
                            y: -8,
                            scale: 0.97,
                            transition: {
                              duration: 0.65,
                              delay: slotIdx * 0.06,
                              ease: [0.4, 0, 0.2, 1],
                            },
                          }
                    }
                    className="relative z-10 w-full h-full px-2.5 sm:px-3 py-4 flex flex-col items-center justify-center text-center cursor-pointer will-change-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-inset rounded-2xl"
                  >
                    <div className="h-9 max-w-full flex items-center justify-center text-slate-900 group-hover:text-[#1D4ED8] transition-colors duration-200 mb-1.5">
                      <BrandMark brand={brand.name} className="text-sm sm:text-base max-w-full" />
                    </div>
                    <span className="text-[11px] font-medium text-slate-500 tabular-nums">
                      {brandCounts[brand.name] || brand.productCount} Official Items
                    </span>
                  </motion.button>
                </AnimatePresence>
              </div>
              );
            })}
          </div>

          {/* Calm interactive showcase controls & slow progress bar */}
          {brandPages.length > 1 && (
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                type="button"
                aria-label="Previous brand set"
                onClick={() =>
                  setBrandPageIndex((prev) => (prev - 1 + brandPages.length) % brandPages.length)
                }
                className="w-7 h-7 rounded-full bg-white hover:bg-slate-100 text-slate-600 hover:text-[#1D4ED8] shadow-xs flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              <div className="flex items-center gap-2">
                {brandPages.map((_, idx) => {
                  const isActive = idx === brandPageIndex;
                  return (
                    <button
                      key={`brand-page-${idx}`}
                      type="button"
                      aria-label={`Show brand set ${idx + 1}`}
                      onClick={() => setBrandPageIndex(idx)}
                      className={`relative h-1.5 rounded-full overflow-hidden transition-all duration-300 cursor-pointer ${
                        isActive ? 'w-12 bg-slate-200' : 'w-2.5 bg-slate-300/80 hover:bg-slate-400'
                      }`}
                    >
                      {isActive && (
                        <motion.span
                          key={`progress-${brandPageIndex}-${isBrandsPaused ? 'paused' : 'run'}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: isBrandsPaused ? 0.35 : 1 }}
                          transition={{
                            duration: isBrandsPaused ? 0.25 : BRAND_ROTATION_MS / 1000,
                            ease: 'linear',
                          }}
                          style={{ transformOrigin: 'left center' }}
                          className="absolute inset-0 bg-[#1D4ED8] rounded-full"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                aria-label="Next brand set"
                onClick={() => setBrandPageIndex((prev) => (prev + 1) % brandPages.length)}
                className="w-7 h-7 rounded-full bg-white hover:bg-slate-100 text-slate-600 hover:text-[#1D4ED8] shadow-xs flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      </section>

      {/* ADMIN-CREATED BRAND & CATEGORY SHOWCASE SECTIONS — PLACEMENT: AFTER OFFICIAL BRANDS */}
      {brandSections
        .filter((sec) => sec.active !== false && sec.placement === 'after-brands')
        .map((sec) => (
          <BrandSpotlightSection
            key={sec.id}
            section={sec}
            brands={liveBrands}
            categories={liveCategories}
            brandProducts={getProductsForCustomSection(sec, availableProducts)}
            wishlistIds={wishlistIds}
            justAddedId={justAddedId}
            onAddToCart={onAddToCart}
            onToggleWishlist={onToggleWishlist}
            onOpenProduct={onOpenProduct}
            onQuickView={onQuickView}
            onSelectBrandPage={onSelectBrandPage}
            onSelectCategoryPage={onSelectCategoryPage}
          />
        ))}

      {/* SECTION C — Hot Deals (Fixed 4-card grid showing the 4 most recently added Hot Deals) */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
            Hot Deals
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('hot-deals')}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>View All</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
          {hotDeals.slice(0, HOME_HOT_DEALS_GRID_LIMIT).map((product) => (
            <HotDealCard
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

      {/* ADMIN-CREATED BRAND & CATEGORY SHOWCASE SECTIONS — PLACEMENT: AFTER HOT DEALS */}
      {brandSections
        .filter((sec) => sec.active !== false && sec.placement === 'after-deals')
        .map((sec) => (
          <BrandSpotlightSection
            key={sec.id}
            section={sec}
            brands={liveBrands}
            categories={liveCategories}
            brandProducts={getProductsForCustomSection(sec, availableProducts)}
            wishlistIds={wishlistIds}
            justAddedId={justAddedId}
            onAddToCart={onAddToCart}
            onToggleWishlist={onToggleWishlist}
            onOpenProduct={onOpenProduct}
            onQuickView={onQuickView}
            onSelectBrandPage={onSelectBrandPage}
            onSelectCategoryPage={onSelectCategoryPage}
          />
        ))}

      {/* SECTION D — New Arrivals (Pure white gallery grid with hairline divider) */}
      <section className="bg-white border-t border-slate-100 py-10 sm:py-14">
        <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6">
          <div className="flex items-center justify-between gap-4 mb-5 sm:mb-8">
            <h2 className="font-display text-lg sm:text-2xl font-bold text-slate-900 tracking-tight">
              New Arrivals
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('new-arrivals')}
              className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-7">
            {newArrivals.slice(0, HOME_NEW_ARRIVALS_GRID_LIMIT).map((product) => (
              <NewArrivalCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                justAdded={justAddedId === product.id}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
                onOpenProduct={onOpenProduct}
                onQuickView={onQuickView}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ADMIN-CREATED BRAND & CATEGORY SHOWCASE SECTIONS — PLACEMENT: AFTER NEW ARRIVALS */}
      {brandSections
        .filter((sec) => sec.active !== false && sec.placement === 'after-new-arrivals')
        .map((sec) => (
          <BrandSpotlightSection
            key={sec.id}
            section={sec}
            brands={liveBrands}
            categories={liveCategories}
            brandProducts={getProductsForCustomSection(sec, availableProducts)}
            wishlistIds={wishlistIds}
            justAddedId={justAddedId}
            onAddToCart={onAddToCart}
            onToggleWishlist={onToggleWishlist}
            onOpenProduct={onOpenProduct}
            onQuickView={onQuickView}
            onSelectBrandPage={onSelectBrandPage}
            onSelectCategoryPage={onSelectCategoryPage}
          />
        ))}

      {/* SECTION E — Explore All Products (Pure white canvas, sticky mobile filter header right beneath Search Bar) */}
      <section id="home-explore-all-products" className="bg-white border-t border-slate-100 py-14">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-3 md:mb-7">
            <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
              Explore All Products
            </h2>

            {/* Desktop inline controls (on mobile, the sticky bar directly below takes over seamlessly) */}
            <div className="hidden md:flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                <button
                  type="button"
                  onClick={() => {
                    setMasterCategory('all');
                    setMasterSubCategory('all');
                    setVisibleCount(24);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    masterCategory === 'all'
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-white ring-1 ring-slate-200/80 text-slate-600 hover:text-slate-900 hover:ring-slate-300'
                  }`}
                >
                  All
                </button>
                {liveCategories.map((cat) => (
                  <button
                    key={cat.slug}
                    type="button"
                    onClick={() => {
                      setMasterCategory(cat.slug);
                      setMasterSubCategory('all');
                      setVisibleCount(24);
                    }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                      masterCategory === cat.slug
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-white ring-1 ring-slate-200/80 text-slate-600 hover:text-slate-900 hover:ring-slate-300'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>

              <CustomSelect
                ariaLabel="Sort all products"
                sheetKicker="Catalog Order"
                sheetTitle="Sort Products"
                icon={<ArrowUpDown className="w-3.5 h-3.5" />}
                value={masterSort}
                onChange={(val) =>
                  setMasterSort(val as 'featured' | 'price-asc' | 'price-desc' | 'rating')
                }
                options={[
                  { value: 'featured', label: 'Sort: Featured', description: 'Curated Gladyns bestsellers & picks' },
                  { value: 'price-asc', label: 'Price: Low to High', description: 'Most affordable options first' },
                  { value: 'price-desc', label: 'Price: High to Low', description: 'Flagship premium gear first' },
                  { value: 'rating', label: 'Top Rated', description: 'Highest verified customer reviews' },
                ]}
                className="h-9 px-3.5 rounded-xl bg-white ring-1 ring-slate-200/85 hover:ring-slate-300 text-xs font-semibold text-slate-700 shrink-0"
              />
            </div>
          </div>

          {/* Desktop Sub-Category Drilldown Row when a Category is selected in Explore All Products */}
          <AnimatePresence>
            {activeMasterCategoryObj &&
              activeMasterCategoryObj.subCategories &&
              activeMasterCategoryObj.subCategories.length > 0 && (
                <motion.div
                  key={`desktop-master-subs-${activeMasterCategoryObj.slug}`}
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  transition={{ duration: 0.22 }}
                  className="hidden md:flex items-center gap-1.5 overflow-x-auto no-scrollbar mb-6 pb-1"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1.5 shrink-0">
                    {activeMasterCategoryObj.name}:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setMasterSubCategory('all');
                      setVisibleCount(24);
                    }}
                    className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      masterSubCategory === 'all'
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                        : 'bg-[#F4F8FF] text-slate-600 hover:text-[#1D4ED8]'
                    }`}
                  >
                    All {activeMasterCategoryObj.name.split(' ')[0]}
                  </button>
                  {activeMasterCategoryObj.subCategories.map((sub) => (
                    <button
                      key={sub.slug}
                      type="button"
                      onClick={() => {
                        setMasterSubCategory(
                          masterSubCategory === sub.slug ? 'all' : sub.slug
                        );
                        setVisibleCount(24);
                      }}
                      className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                        masterSubCategory === sub.slug
                          ? 'bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#1D4ED8] font-bold'
                          : 'bg-[#F4F8FF] text-slate-600 hover:text-[#1D4ED8]'
                      }`}
                    >
                      {sub.name}
                    </button>
                  ))}
                </motion.div>
              )}
          </AnimatePresence>

          {/* Mobile Sticky Explore All Products Header (Replaces the top quick-category strip when scrolled here) */}
          <div
            id="home-explore-sticky-bar"
            className="md:hidden sticky top-[56px] z-30 -mx-4 px-4 pt-2 pb-2.5 mb-5 bg-white/95 backdrop-blur-md shadow-[0_8px_20px_-14px_rgba(15,23,42,0.14)] space-y-2"
          >
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <button
                type="button"
                onClick={() => {
                  setMasterCategory('all');
                  setMasterSubCategory('all');
                  setVisibleCount(24);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  masterCategory === 'all'
                    ? 'bg-[#1D4ED8] text-white shadow-xs'
                    : 'bg-[#F4F8FF] text-slate-700 hover:text-[#1D4ED8]'
                }`}
              >
                All
              </button>
              {liveCategories.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setMasterCategory(cat.slug);
                    setMasterSubCategory('all');
                    setVisibleCount(24);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    masterCategory === cat.slug
                      ? 'bg-[#1D4ED8] text-white shadow-xs'
                      : 'bg-[#F4F8FF] text-slate-700 hover:text-[#1D4ED8]'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            {activeMasterCategoryObj &&
              activeMasterCategoryObj.subCategories &&
              activeMasterCategoryObj.subCategories.length > 0 && (
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      setMasterSubCategory('all');
                      setVisibleCount(24);
                    }}
                    className={`px-3 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      masterSubCategory === 'all'
                        ? 'bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    All {activeMasterCategoryObj.name.split(' ')[0]}
                  </button>
                  {activeMasterCategoryObj.subCategories.map((sub) => (
                    <button
                      key={sub.slug}
                      type="button"
                      onClick={() => {
                        setMasterSubCategory(
                          masterSubCategory === sub.slug ? 'all' : sub.slug
                        );
                        setVisibleCount(24);
                      }}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                        masterSubCategory === sub.slug
                          ? 'bg-[#EFF6FF] text-[#1D4ED8] ring-1 ring-[#1D4ED8] font-bold'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {sub.name}
                    </button>
                  ))}
                </div>
              )}

            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {masterCatalog.length} {masterCatalog.length === 1 ? 'product' : 'products'}
              </span>
              <CustomSelect
                ariaLabel="Sort all products"
                sheetKicker="Catalog Order"
                sheetTitle="Sort Products"
                icon={<ArrowUpDown className="w-3.5 h-3.5" />}
                value={masterSort}
                onChange={(val) =>
                  setMasterSort(val as 'featured' | 'price-asc' | 'price-desc' | 'rating')
                }
                options={[
                  { value: 'featured', label: 'Sort: Featured', description: 'Curated Gladyns bestsellers & picks' },
                  { value: 'price-asc', label: 'Price: Low to High', description: 'Most affordable options first' },
                  { value: 'price-desc', label: 'Price: High to Low', description: 'Flagship premium gear first' },
                  { value: 'rating', label: 'Top Rated', description: 'Highest verified customer reviews' },
                ]}
                className="h-8 px-3 rounded-full bg-white ring-1 ring-slate-200/85 hover:ring-slate-300 text-[11px] font-semibold text-slate-700 shrink-0"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {masterCatalog.slice(0, visibleCount).map((product) => (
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

          {visibleCount < masterCatalog.length ? (
            <div
              ref={loadMoreSentinelRef}
              className="mt-10 py-3 flex flex-col sm:flex-row items-center justify-center gap-3"
            >
              <button
                type="button"
                onClick={handleLoadMoreCatalog}
                className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold shadow-[0_10px_24px_-8px_rgba(29,78,216,0.5)] transition-colors cursor-pointer"
              >
                <span>
                  Load More Products ({Math.min(visibleCount, masterCatalog.length)} / {masterCatalog.length})
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('categories')}
                className="inline-flex items-center justify-center gap-1.5 h-11 px-5 rounded-full bg-[#F4F8FF] hover:bg-blue-100/80 text-[#1D4ED8] text-xs sm:text-sm font-bold transition-colors cursor-pointer"
              >
                <span>Browse All Categories</span>
              </button>
            </div>
          ) : masterCatalog.length > 0 ? (
            <div className="mt-10 pt-6 border-t border-slate-100 text-center text-xs font-medium text-slate-400 tabular-nums">
              All {masterCatalog.length} available products shown
            </div>
          ) : null}
        </div>
      </section>

      {/* FLOATING WHATSAPP CONCIERGE BUTTON (Portaled to document.body so it always floats on screen while scrolling) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <motion.a
            href={floatingWhatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Chat with ${whatsappStoreName} on WhatsApp`}
            title="Chat on WhatsApp"
            initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 0.8, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            whileHover={{ y: -2, scale: 1.04 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 420, damping: 26 }}
            className="group fixed left-3.5 md:left-6 bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-6 z-40 inline-flex items-center gap-2.5 h-11 sm:h-[50px] pl-3 pr-3 sm:pr-4 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-[0_14px_30px_-8px_rgba(37,211,102,0.7)] ring-2 ring-white/85 transition-colors no-print"
          >
            <span className="relative flex items-center justify-center w-6 h-6 shrink-0">
              <span
                aria-hidden="true"
                className="absolute inset-0 rounded-full bg-white/35 animate-ping"
                style={{ animationDuration: '2.6s' }}
              />
              <svg
                viewBox="0 0 24 24"
                fill="currentColor"
                className="relative w-6 h-6"
                aria-hidden="true"
              >
                <path d="M12.03 2C6.51 2 2.02 6.48 2.02 12c0 1.97.57 3.88 1.65 5.52L2 22l4.64-1.62A9.96 9.96 0 0 0 12.03 22C17.55 22 22 17.52 22 12S17.55 2 12.03 2zm5.82 14.12c-.25.7-1.45 1.35-2.01 1.43-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.05-4.43-5.21-4.64-.15-.21-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.31.61-.39.81-.39.2 0 .41.01.59.01.19.01.44-.07.69.53.25.61.86 2.1.94 2.25.08.15.13.33.03.54-.1.21-.15.33-.31.51-.15.18-.32.4-.46.54-.15.15-.31.32-.13.62.18.31.79 1.3 1.7 2.11 1.17 1.04 2.16 1.36 2.47 1.52.31.15.49.13.67-.08.18-.21.77-.9.98-1.21.2-.31.41-.26.69-.15.28.1 1.78.84 2.09.99.31.15.51.23.59.36.08.13.08.75-.17 1.45z" />
              </svg>
            </span>
            <span className="hidden sm:inline font-display text-xs font-extrabold tracking-tight whitespace-nowrap">
              WhatsApp
            </span>
          </motion.a>,
          document.body
        )}
    </div>
  );
};
