import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  Layers,
  Star,
} from 'lucide-react';
import { BRANDS, CATEGORIES } from '../data/marketplace';
import {
  BrandInfo,
  BrandName,
  BrandSectionBanner,
  BrandSectionStyle,
  CategoryInfo,
  CategorySlug,
  CustomBrandSection,
  Product,
} from '../types/marketplace';
import { BrandMark } from './BrandMark';
import { ResilientImage } from './ResilientImage';
import { AddToCartButton } from './AddToCartButton';
import { formatFCFA, isUnbrandedBrand, loadManagedBrands } from '../utils/marketplaceStorage';
import { hexWithAlpha, resolveBrandSignaturePalette } from '../utils/brandThemes';

/**
 * Shared filter helper so HomeView, BrandSpotlightSection, and Admin Preview
 * all show the exact same matching products for Brand, Category, or Sub-Category sections.
 */
export function getProductsForCustomSection(
  section: CustomBrandSection,
  products: Product[]
): Product[] {
  const targetType = section.targetType || 'brand';
  if (targetType === 'sub-category' && section.categorySlug && section.subCategorySlug) {
    const subLower = section.subCategorySlug.toLowerCase();
    return products.filter(
      (p) =>
        p.category === section.categorySlug &&
        (p.subCategory || '').toLowerCase() === subLower
    );
  }
  if (targetType === 'category' && section.categorySlug) {
    return products.filter((p) => p.category === section.categorySlug);
  }
  return products.filter((p) => p.brand === section.brand);
}

/** Normalize legacy layoutStyle values so existing sections upgrade gracefully to Pegboard Wall */
export function resolveDisplayMode(
  layoutStyle?: BrandSectionStyle
): 'pegboard-wall' | 'shelf-table' | 'classic-grid' {
  if (layoutStyle === 'shelf-table') return 'shelf-table';
  if (layoutStyle === 'classic-grid') return 'classic-grid';
  return 'pegboard-wall';
}

interface BrandSpotlightSectionProps {
  section: CustomBrandSection;
  brandProducts: Product[];
  brands?: BrandInfo[];
  categories?: CategoryInfo[];
  wishlistIds: string[];
  justAddedId: string | null;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onSelectBrandPage: (brand: BrandName) => void;
  onSelectCategoryPage?: (slug: CategorySlug, subSlug?: string) => void;
  compactPreview?: boolean;
}

const THEME_TOKENS = {
  alabaster: {
    sectionBg: 'bg-white border-t border-blue-100 text-slate-900',
    subText: 'text-slate-600',
    mutedText: 'text-slate-500',
    divider: 'border-blue-100',
    tabTrack: 'bg-[#F4F8FF] ring-1 ring-blue-100',
    tabActive: 'bg-[#1D4ED8] text-white shadow-xs',
    tabIdle: 'text-slate-600 hover:text-[#1D4ED8]',
    cardSurface:
      'bg-white ring-1 ring-blue-100/90 hover:ring-blue-300 hover:shadow-[0_18px_36px_-18px_rgba(29,78,216,0.18)]',
    imageFrame: 'bg-[#F4F8FF]/70',
    cardTitle: 'text-slate-900 group-hover:text-[#1D4ED8]',
    cardMeta: 'text-slate-500',
    priceColor: 'text-[#1D4ED8]',
    strikeColor: 'text-slate-400',
    accentLink: 'text-[#1D4ED8] hover:text-[#1E40AF]',
  },
  royal: {
    sectionBg: 'bg-gradient-to-br from-[#1D4ED8] via-[#1E40AF] to-[#0F2A6B] text-white',
    subText: 'text-blue-100',
    mutedText: 'text-blue-200/90',
    divider: 'border-white/15',
    tabTrack: 'bg-white/12 ring-1 ring-white/15',
    tabActive: 'bg-white text-[#1D4ED8] shadow-xs',
    tabIdle: 'text-blue-100 hover:text-white',
    cardSurface:
      'bg-white text-slate-900 ring-1 ring-white/20 shadow-[0_18px_38px_-18px_rgba(11,31,77,0.45)] hover:-translate-y-1',
    imageFrame: 'bg-[#F4F8FF]',
    cardTitle: 'text-slate-900 group-hover:text-[#1D4ED8]',
    cardMeta: 'text-slate-500',
    priceColor: 'text-[#1D4ED8]',
    strikeColor: 'text-slate-400',
    accentLink: 'text-white hover:text-blue-100',
  },
  obsidian: {
    sectionBg: 'bg-gradient-to-br from-[#0B1F4D] via-[#172554] to-[#1E3A8A] text-white',
    subText: 'text-blue-100/90',
    mutedText: 'text-blue-200/80',
    divider: 'border-white/15',
    tabTrack: 'bg-white/10 ring-1 ring-white/15',
    tabActive: 'bg-white text-[#0B1F4D] shadow-xs',
    tabIdle: 'text-blue-200 hover:text-white',
    cardSurface:
      'bg-white text-slate-900 ring-1 ring-white/15 shadow-[0_18px_38px_-18px_rgba(0,0,0,0.4)] hover:-translate-y-1',
    imageFrame: 'bg-[#F4F8FF]',
    cardTitle: 'text-slate-900 group-hover:text-[#1D4ED8]',
    cardMeta: 'text-slate-500',
    priceColor: 'text-[#1D4ED8]',
    strikeColor: 'text-slate-400',
    accentLink: 'text-blue-100 hover:text-white',
  },
} as const;

/** Retail Pegboard Metal Hook + Cast Shadow sitting directly above each hanging product card */
const PegboardHookPin: React.FC<{ darkBoard: boolean; accentHex?: string }> = ({
  darkBoard,
  accentHex,
}) => (
  <div
    aria-hidden="true"
    className="relative mx-auto flex flex-col items-center justify-end h-7 -mb-2.5 z-20 pointer-events-none select-none"
  >
    {/* Angled soft drop shadow on the pegboard like real showroom lighting */}
    <div
      className={`absolute top-2.5 left-1/2 -translate-x-1/2 w-9 h-3 rounded-full blur-[3px] rotate-[-14deg] ${
        darkBoard ? 'bg-black/55' : 'bg-slate-900/22'
      }`}
    />
    {/* Pegboard dual-prong mounting plate */}
    <div
      className={`relative w-8 h-2.5 rounded-full flex items-center justify-between px-1.5 shadow-xs ${
        darkBoard
          ? 'bg-gradient-to-b from-slate-100 via-slate-300 to-slate-400 ring-1 ring-black/25'
          : 'bg-gradient-to-b from-white via-slate-100 to-slate-300 ring-1 ring-slate-300/90'
      }`}
    >
      <span className="w-1 h-1 rounded-full bg-slate-500/70" />
      <span className="w-1 h-1 rounded-full bg-slate-500/70" />
    </div>
    {/* Vertical steel hook arm going into the retail hang-slot */}
    <div
      style={
        accentHex && darkBoard
          ? {
              background: `linear-gradient(180deg, #ffffff 0%, ${accentHex} 100%)`,
            }
          : undefined
      }
      className={`relative -mt-0.5 w-2 h-5 rounded-b-full shadow-sm ${
        darkBoard
          ? 'bg-gradient-to-b from-white via-slate-200 to-slate-400 ring-1 ring-black/20'
          : 'bg-gradient-to-b from-white via-slate-200 to-slate-400 ring-1 ring-slate-300'
      }`}
    >
      {/* Gleaming specular highlight on hook stem */}
      <span className="absolute top-0.5 left-0.5 w-0.5 h-3.5 rounded-full bg-white/90" />
    </div>
  </div>
);

export const BrandSpotlightSection: React.FC<BrandSpotlightSectionProps> = ({
  section,
  brandProducts,
  brands,
  categories,
  wishlistIds,
  justAddedId,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onQuickView,
  onSelectBrandPage,
  onSelectCategoryPage,
  compactPreview = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedFilter, setSelectedFilter] = useState<'all' | string>('all');
  const [bannerIndex, setBannerIndex] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);

  const targetType = section.targetType || 'brand';
  const displayMode = resolveDisplayMode(section.layoutStyle);

  const brandInfo = useMemo(() => {
    const pool = brands && brands.length > 0 ? brands : loadManagedBrands();
    const targetLower = (section.brand || '').toLowerCase();
    return (
      pool.find((b) => b.name.toLowerCase() === targetLower) ||
      BRANDS.find((b) => b.name.toLowerCase() === targetLower) ||
      pool[0] ||
      BRANDS[0]
    );
  }, [brands, section.brand]);

  const categoryPool = categories && categories.length > 0 ? categories : CATEGORIES;

  const categoryInfo = useMemo(() => {
    if (!section.categorySlug) return undefined;
    return categoryPool.find((c) => c.slug === section.categorySlug);
  }, [categoryPool, section.categorySlug]);

  const subCategoryInfo = useMemo(() => {
    if (!categoryInfo || !section.subCategorySlug) return undefined;
    return (categoryInfo.subCategories || []).find(
      (sub) => sub.slug.toLowerCase() === section.subCategorySlug!.toLowerCase()
    );
  }, [categoryInfo, section.subCategorySlug]);

  const targetDisplayName = useMemo(() => {
    if (targetType === 'sub-category') {
      return (
        section.subCategoryName ||
        subCategoryInfo?.name ||
        section.subCategorySlug ||
        'Sub-Category'
      );
    }
    if (targetType === 'category') {
      return categoryInfo?.name || section.categorySlug || 'Category';
    }
    return section.brand;
  }, [targetType, section, categoryInfo, subCategoryInfo]);

  // Strictly enforce target-matching products (ALL in-stock items for Brand / Category / Sub-Category)
  const strictProducts = useMemo(
    () => getProductsForCustomSection(section, brandProducts),
    [section, brandProducts]
  );

  // Build dynamic sub-filter tabs:
  // - Brand section -> filter by Category
  // - Category section -> filter by Sub-Category (if present), else by Brand
  // - Sub-Category section -> filter by Brand
  const subFilterTabs = useMemo(() => {
    const map = new Map<string, string>();
    if (targetType === 'brand') {
      for (const p of strictProducts) {
        map.set(`cat:${p.category}`, p.categoryName.split('&')[0].trim());
      }
    } else if (targetType === 'category') {
      const hasSubs = strictProducts.some((p) => Boolean(p.subCategory));
      if (hasSubs) {
        for (const p of strictProducts) {
          if (p.subCategory) {
            map.set(`sub:${p.subCategory}`, p.subCategoryName || p.subCategory);
          }
        }
      }
      if (map.size < 2) {
        map.clear();
        for (const p of strictProducts) {
          map.set(`brand:${p.brand}`, p.brand);
        }
      }
    } else {
      for (const p of strictProducts) {
        map.set(`brand:${p.brand}`, p.brand);
      }
    }
    return Array.from(map.entries());
  }, [strictProducts, targetType]);

  const displayedProducts = useMemo(() => {
    if (selectedFilter === 'all') return strictProducts;
    if (selectedFilter.startsWith('cat:')) {
      const slug = selectedFilter.slice(4);
      return strictProducts.filter((p) => p.category === slug);
    }
    if (selectedFilter.startsWith('sub:')) {
      const sub = selectedFilter.slice(4);
      return strictProducts.filter((p) => p.subCategory === sub);
    }
    if (selectedFilter.startsWith('brand:')) {
      const br = selectedFilter.slice(6);
      return strictProducts.filter((p) => p.brand === br);
    }
    return strictProducts;
  }, [strictProducts, selectedFilter]);

  // Build resolved banner list: custom admin banners first, or fallback banner
  const resolvedBanners = useMemo<BrandSectionBanner[]>(() => {
    const custom = (section.banners || []).filter((b) => b.image && b.image.trim().length > 0);
    if (custom.length > 0) return custom;

    const lead = strictProducts[0];
    const fallbackImg =
      subCategoryInfo?.image ||
      categoryInfo?.image ||
      lead?.image ||
      '/src/assets/images/hero_flagship_laptop_1794782507500.jpg';

    return [
      {
        id: `fallback-banner-${section.id}`,
        image: fallbackImg,
        headline:
          section.title ||
          (targetType === 'brand'
            ? `${section.brand} Official Collection`
            : `${targetDisplayName} Collection`),
        subtext:
          section.subtitle ||
          (targetType === 'brand'
            ? brandInfo?.tagline || `Shop all verified ${section.brand} products.`
            : categoryInfo?.subtitle || `Explore every in-stock ${targetDisplayName} item.`),
        kicker:
          targetType === 'brand'
            ? `Official ${section.brand} Showcase`
            : targetType === 'sub-category' && categoryInfo
              ? `${categoryInfo.name} · ${targetDisplayName}`
              : `${targetDisplayName} Showcase`,
      },
    ];
  }, [
    section.banners,
    section.id,
    section.title,
    section.subtitle,
    section.brand,
    targetType,
    targetDisplayName,
    strictProducts,
    brandInfo,
    categoryInfo,
    subCategoryInfo,
  ]);

  const safeBannerIdx = resolvedBanners.length > 0 ? bannerIndex % resolvedBanners.length : 0;
  const activeBanner = resolvedBanners[safeBannerIdx] || resolvedBanners[0];

  useEffect(() => {
    setBannerIndex(0);
    setSelectedFilter('all');
  }, [section.id, section.brand, section.categorySlug, section.subCategorySlug, targetType]);

  useEffect(() => {
    if (bannerPaused || resolvedBanners.length <= 1) return;
    const timer = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % resolvedBanners.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [bannerPaused, resolvedBanners.length]);

  const isBrandNative = section.accentTheme === 'brand-native' || !section.accentTheme;
  const isLightTheme = !isBrandNative && section.accentTheme === 'alabaster';

  const brandPalette = useMemo(
    () =>
      resolveBrandSignaturePalette(targetDisplayName, {
        customSectionColor: section.customColor,
        brandAccentColor: targetType === 'brand' ? brandInfo?.accentColor : undefined,
      }),
    [targetDisplayName, section.customColor, targetType, brandInfo?.accentColor]
  );

  const theme =
    section.accentTheme === 'royal'
      ? THEME_TOKENS.royal
      : section.accentTheme === 'obsidian'
        ? THEME_TOKENS.obsidian
        : THEME_TOKENS.alabaster;

  if (strictProducts.length === 0 && !compactPreview) {
    return null;
  }

  const handleNavigateTarget = () => {
    if (targetType === 'sub-category' && section.categorySlug && onSelectCategoryPage) {
      onSelectCategoryPage(section.categorySlug, section.subCategorySlug);
      return;
    }
    if (targetType === 'category' && section.categorySlug && onSelectCategoryPage) {
      onSelectCategoryPage(section.categorySlug);
      return;
    }
    onSelectBrandPage(section.brand);
  };

  const outerPadding = compactPreview ? 'py-6 px-4 sm:px-5 rounded-3xl' : 'py-12 sm:py-16';
  const containerClass = compactPreview ? 'w-full' : 'max-w-[1360px] mx-auto px-4 sm:px-6';
  const bannerHeight = compactPreview
    ? 'h-[205px] sm:h-[245px]'
    : 'h-[240px] sm:h-[310px] lg:h-[350px]';

  const bannerHeadline =
    activeBanner?.headline?.trim() ||
    section.title ||
    (targetType === 'brand' ? `${section.brand} Official Store` : `${targetDisplayName} Showcase`);
  const bannerSubtext =
    activeBanner?.subtext?.trim() ||
    section.subtitle ||
    (targetType === 'brand'
      ? brandInfo?.tagline || `Explore every official ${section.brand} item in stock.`
      : categoryInfo?.subtitle || `Explore every verified ${targetDisplayName} product in stock.`);
  const bannerKicker =
    activeBanner?.kicker?.trim() ||
    `${
      targetType === 'brand'
        ? `Official ${section.brand} Store`
        : targetType === 'sub-category' && categoryInfo
          ? `${categoryInfo.name} · ${targetDisplayName}`
          : `${targetDisplayName} Department`
    } · ${strictProducts.length} ${strictProducts.length === 1 ? 'Product' : 'Products'}`;

  const ctaText =
    section.ctaLabel?.trim() ||
    (targetType === 'brand'
      ? `Visit ${section.brand} Store`
      : `Explore All ${targetDisplayName}`);

  const fullPageLinkLabel =
    targetType === 'brand'
      ? 'Full Brand Page'
      : targetType === 'sub-category'
        ? `All ${targetDisplayName}`
        : 'Full Category Page';

  const sectionCustomStyle = isBrandNative
    ? {
        background: `linear-gradient(135deg, ${brandPalette.darkHex} 0%, ${hexWithAlpha(
          brandPalette.primaryHex,
          0.92
        )} 55%, ${brandPalette.darkHex} 100%)`,
        color: '#ffffff',
      }
    : undefined;

  const badgeThumb =
    targetType === 'sub-category'
      ? subCategoryInfo?.image || categoryInfo?.image
      : targetType === 'category'
        ? categoryInfo?.image
        : undefined;

  // Dynamic board tint when pegboard-wall is on a dark / brand-native theme
  const darkBoardBgStyle = isBrandNative
    ? {
        backgroundColor: hexWithAlpha(brandPalette.darkHex, 0.88),
        borderColor: hexWithAlpha(brandPalette.accentHex, 0.28),
      }
    : section.accentTheme === 'royal'
      ? { backgroundColor: 'rgba(15, 42, 107, 0.82)', borderColor: 'rgba(255,255,255,0.22)' }
      : { backgroundColor: 'rgba(11, 31, 77, 0.88)', borderColor: 'rgba(255,255,255,0.18)' };

  return (
    <section
      aria-label={`${targetDisplayName} Showcase — ${section.title}`}
      style={sectionCustomStyle}
      className={`relative w-full overflow-hidden ${
        isBrandNative ? 'text-white' : theme.sectionBg
      } ${outerPadding}`}
    >
      {isBrandNative && (
        <>
          <div
            aria-hidden="true"
            style={{ backgroundColor: brandPalette.accentHex, opacity: 0.2 }}
            className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full blur-3xl"
          />
          <div
            aria-hidden="true"
            style={{ backgroundColor: brandPalette.primaryHex, opacity: 0.25 }}
            className="pointer-events-none absolute -bottom-28 left-1/4 w-96 h-96 rounded-full blur-3xl"
          />
        </>
      )}

      <div className={`relative z-10 ${containerClass}`}>
        {/* 1. DEDICATED BANNER / MULTI-BANNER SHOWCASE */}
        <div
          onMouseEnter={() => setBannerPaused(true)}
          onMouseLeave={() => setBannerPaused(false)}
          style={
            isBrandNative
              ? {
                  backgroundColor: brandPalette.darkHex,
                  boxShadow: `0 22px 50px -24px ${hexWithAlpha(brandPalette.darkHex, 0.7)}`,
                }
              : undefined
          }
          className={`relative w-full ${bannerHeight} rounded-3xl overflow-hidden ${
            isBrandNative
              ? 'ring-1 ring-white/20'
              : 'bg-[#0B1F4D] shadow-[0_22px_50px_-24px_rgba(11,31,77,0.45)]'
          } mb-7 sm:mb-9 flex items-end`}
        >
          <AnimatePresence mode="sync" initial={false}>
            {activeBanner && (
              <motion.div
                key={`${activeBanner.id}-${safeBannerIdx}`}
                initial={prefersReducedMotion ? { opacity: 0 } : { opacity: 0, scale: 1.03 }}
                animate={{
                  opacity: 1,
                  scale: 1,
                  transition: { duration: 0.65, ease: [0.16, 1, 0.3, 1] },
                }}
                exit={{ opacity: 0, transition: { duration: 0.45 } }}
                className="absolute inset-0 w-full h-full"
              >
                <ResilientImage
                  src={activeBanner.image}
                  alt={bannerHeadline}
                  darkFallback
                  className="w-full h-full object-cover object-center"
                />
                {isBrandNative ? (
                  <>
                    <div
                      style={{
                        background: `linear-gradient(90deg, ${hexWithAlpha(
                          brandPalette.darkHex,
                          0.92
                        )} 0%, ${hexWithAlpha(brandPalette.primaryHex, 0.48)} 55%, transparent 100%)`,
                      }}
                      className="absolute inset-0"
                    />
                    <div
                      style={{
                        background: `linear-gradient(0deg, ${hexWithAlpha(
                          brandPalette.darkHex,
                          0.82
                        )} 0%, transparent 55%)`,
                      }}
                      className="absolute inset-0"
                    />
                  </>
                ) : (
                  <>
                    <div className="absolute inset-0 bg-gradient-to-r from-[#0B1F4D]/88 via-[#1E3A8A]/48 to-transparent" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F4D]/70 via-transparent to-transparent" />
                  </>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {isBrandNative && (
            <div
              aria-hidden="true"
              style={{
                background: `linear-gradient(90deg, ${brandPalette.accentHex}, ${brandPalette.primaryHex})`,
              }}
              className="absolute top-0 left-0 right-0 h-1 z-20"
            />
          )}

          {/* Banner Copy & Target Identity Badge */}
          <div className="relative z-10 w-full p-5 sm:p-8 lg:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-white/90">
                {targetType === 'brand' ? (
                  <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white/15 backdrop-blur-md ring-1 ring-white/25 text-white">
                    <BrandMark brand={section.brand} className="text-xs sm:text-sm text-white" />
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white/15 backdrop-blur-md ring-1 ring-white/25 text-white text-xs font-extrabold">
                    {badgeThumb ? (
                      <img
                        src={badgeThumb}
                        alt=""
                        className="w-4 h-4 rounded object-cover ring-1 ring-white/30"
                      />
                    ) : (
                      <Layers className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {targetType === 'sub-category' && categoryInfo
                        ? `${categoryInfo.name} › ${targetDisplayName}`
                        : targetDisplayName}
                    </span>
                  </span>
                )}
                <span className="text-[11px] sm:text-xs font-medium text-white/90 tabular-nums">
                  {bannerKicker}
                </span>
              </div>

              <h2 className="font-display text-xl sm:text-3xl lg:text-[36px] font-extrabold text-white tracking-tight leading-[1.08] text-balance drop-shadow-xs">
                {bannerHeadline}
              </h2>

              {bannerSubtext && (
                <p className="text-xs sm:text-sm text-white/90 leading-relaxed max-w-lg line-clamp-2">
                  {bannerSubtext}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleNavigateTarget}
                style={isBrandNative ? { color: brandPalette.primaryHex } : undefined}
                className={`h-10 sm:h-11 px-4 sm:px-5 rounded-xl bg-white hover:bg-white/90 text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg ${
                  isBrandNative ? '' : 'text-[#1D4ED8]'
                }`}
              >
                <span>{ctaText}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Multi-Banner Prev / Next & Slide Dots */}
          {resolvedBanners.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous section banner"
                onClick={() =>
                  setBannerIndex(
                    (prev) => (prev - 1 + resolvedBanners.length) % resolvedBanners.length
                  )
                }
                className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4.5 h-4.5" />
              </button>
              <button
                type="button"
                aria-label="Next section banner"
                onClick={() => setBannerIndex((prev) => (prev + 1) % resolvedBanners.length)}
                className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/20 hover:bg-white/35 backdrop-blur-md text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4.5 h-4.5" />
              </button>

              <div className="absolute top-4 right-4 sm:top-5 sm:right-6 z-20 flex items-center gap-1.5 bg-[#0B1F4D]/45 backdrop-blur-md px-2.5 py-1.5 rounded-full ring-1 ring-white/15">
                {resolvedBanners.map((b, idx) => (
                  <button
                    key={b.id}
                    type="button"
                    aria-label={`Show banner ${idx + 1}`}
                    onClick={() => setBannerIndex(idx)}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      idx === safeBannerIdx
                        ? 'w-5 bg-white'
                        : 'w-1.5 bg-white/45 hover:bg-white/75'
                    }`}
                  />
                ))}
              </div>
            </>
          )}
        </div>

        {/* 2. COLLECTION SUB-HEADER & OPTIONAL FILTER TABS */}
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b ${
            isBrandNative ? 'border-white/15' : theme.divider
          }`}
        >
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h3 className="font-display text-base sm:text-lg font-extrabold tracking-tight">
              All {targetDisplayName} Products
            </h3>
            <span
              className={`text-xs font-medium tabular-nums ${
                isBrandNative ? 'text-white/75' : theme.mutedText
              }`}
            >
              · Showing {displayedProducts.length} of {strictProducts.length}{' '}
              {strictProducts.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {subFilterTabs.length > 1 && (
              <div
                className={`inline-flex items-center gap-1 p-1 rounded-xl overflow-x-auto max-w-full no-scrollbar ${
                  isBrandNative ? 'bg-white/12 ring-1 ring-white/15' : theme.tabTrack
                }`}
              >
                <button
                  type="button"
                  onClick={() => setSelectedFilter('all')}
                  style={
                    isBrandNative && selectedFilter === 'all'
                      ? { color: brandPalette.darkHex }
                      : undefined
                  }
                  className={`px-3 h-8 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isBrandNative
                      ? selectedFilter === 'all'
                        ? 'bg-white shadow-xs font-bold'
                        : 'text-white/85 hover:text-white'
                      : selectedFilter === 'all'
                        ? theme.tabActive
                        : theme.tabIdle
                  }`}
                >
                  All ({strictProducts.length})
                </button>
                {subFilterTabs.map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedFilter(key)}
                    style={
                      isBrandNative && selectedFilter === key
                        ? { color: brandPalette.darkHex }
                        : undefined
                    }
                    className={`px-3 h-8 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      isBrandNative
                        ? selectedFilter === key
                          ? 'bg-white shadow-xs font-bold'
                          : 'text-white/85 hover:text-white'
                        : selectedFilter === key
                          ? theme.tabActive
                          : theme.tabIdle
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={handleNavigateTarget}
              className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                isBrandNative ? 'text-white hover:text-white/80' : theme.accentLink
              }`}
            >
              <span>{fullPageLinkLabel}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3. PRODUCT DISPLAY BOARD (PEGBOARD HOOK WALL / SHOWROOM TABLE / CLASSIC GRID) */}
        {displayedProducts.length === 0 ? (
          <div
            className={`rounded-2xl border border-dashed ${
              isBrandNative ? 'border-white/25 text-white/80' : `${theme.divider} ${theme.mutedText}`
            } p-8 text-center text-xs`}
          >
            No in-stock products found for <strong>{targetDisplayName}</strong> yet. Add products
            under {targetDisplayName} in Products Management and they will appear on this display
            automatically.
          </div>
        ) : displayMode === 'pegboard-wall' ? (
          /* ================================================================
             RETAIL SHOWROOM PEGBOARD HOOK WALL (INSPIRED BY PEGBOARD DISPLAY)
             ================================================================ */
          <div
            style={!isLightTheme ? darkBoardBgStyle : undefined}
            className={`relative rounded-[26px] sm:rounded-[32px] border p-3.5 sm:p-6 lg:p-8 transition-colors ${
              isLightTheme
                ? 'pegboard-wall-light border-slate-200/90'
                : 'pegboard-wall-dark'
            }`}
          >
            {/* Top Architectural Pegboard Mounting Rail & Corner Rivets */}
            <div
              className={`flex items-center justify-between gap-3 pb-4 mb-5 border-b ${
                isLightTheme ? 'border-slate-200/80' : 'border-white/15'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-inner ${
                    isLightTheme
                      ? 'bg-slate-300 ring-1 ring-slate-400/60'
                      : 'bg-white/60 ring-1 ring-black/25'
                  }`}
                />
                <span
                  className={`text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.14em] truncate ${
                    isLightTheme ? 'text-slate-600' : 'text-white/85'
                  }`}
                >
                  {targetDisplayName} Showroom Display Wall
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span
                  className={`text-[10px] sm:text-[11px] font-bold px-2.5 py-0.5 rounded-full tabular-nums ${
                    isLightTheme
                      ? 'bg-white/90 text-slate-700 ring-1 ring-slate-200 shadow-2xs'
                      : 'bg-white/15 text-white ring-1 ring-white/20'
                  }`}
                >
                  {displayedProducts.length} Mounted {displayedProducts.length === 1 ? 'Item' : 'Items'}
                </span>
                <span
                  aria-hidden="true"
                  className={`w-2.5 h-2.5 rounded-full shrink-0 shadow-inner ${
                    isLightTheme
                      ? 'bg-slate-300 ring-1 ring-slate-400/60'
                      : 'bg-white/60 ring-1 ring-black/25'
                  }`}
                />
              </div>
            </div>

            {/* Grid of Hanging Retail Product Cards Mounted on Individual Peg Hooks */}
            <div
              className={`grid grid-cols-2 ${
                compactPreview
                  ? 'sm:grid-cols-2 lg:grid-cols-3'
                  : 'sm:grid-cols-3 lg:grid-cols-4'
              } gap-x-3 gap-y-6 sm:gap-x-5 sm:gap-y-8`}
            >
              {displayedProducts.map((product) => {
                const wishlisted = wishlistIds.includes(product.id);
                const added = justAddedId === product.id;

                return (
                  <div key={product.id} className="group flex flex-col">
                    {/* Realistic Retail Pegboard Hook Stem & Mounting Plate */}
                    <PegboardHookPin
                      darkBoard={!isLightTheme}
                      accentHex={isBrandNative ? brandPalette.accentHex : undefined}
                    />

                    {/* Hanging Blister/Showroom Product Card */}
                    <article
                      style={
                        isBrandNative
                          ? {
                              boxShadow: `0 18px 34px -14px ${hexWithAlpha(
                                brandPalette.darkHex,
                                0.72
                              )}, 0 4px 10px -4px rgba(0,0,0,0.28)`,
                            }
                          : undefined
                      }
                      className={`relative flex-1 flex flex-col justify-between rounded-2xl bg-white text-slate-900 overflow-hidden transition-all duration-300 group-hover:-translate-y-1 ${
                        isLightTheme
                          ? 'ring-1 ring-slate-200/95 shadow-[0_14px_28px_-14px_rgba(15,23,42,0.22),0_3px_6px_-2px_rgba(15,23,42,0.08)] group-hover:ring-blue-300'
                          : 'ring-1 ring-white/30 shadow-[0_18px_36px_-14px_rgba(0,0,0,0.52)]'
                      }`}
                    >
                      {/* Retail Hang-Tab Top Strip with Cutout Slot where Hook Enters */}
                      <div
                        style={
                          isBrandNative
                            ? {
                                background: `linear-gradient(90deg, ${brandPalette.primaryHex}, ${brandPalette.accentHex})`,
                              }
                            : undefined
                        }
                        className={`relative h-5 w-full flex items-center justify-center shrink-0 ${
                          isBrandNative ? '' : 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB]'
                        }`}
                      >
                        {/* Die-cut pill slot where the peg hook locks in */}
                        <span
                          aria-hidden="true"
                          className={`w-7 h-2 rounded-full shadow-inner ${
                            isLightTheme ? 'bg-slate-200/95 ring-1 ring-black/15' : 'bg-[#0B1F4D]/80 ring-1 ring-white/30'
                          }`}
                        />
                      </div>

                      <div>
                        {/* Product Photo Box */}
                        <div
                          onClick={() => onOpenProduct(product)}
                          className="relative aspect-square bg-[#F8FAFC] m-2 sm:m-2.5 rounded-xl overflow-hidden cursor-pointer ring-1 ring-slate-100"
                        >
                          <ResilientImage
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />

                          {product.discountPercent ? (
                            <span
                              style={isBrandNative ? { backgroundColor: brandPalette.primaryHex } : undefined}
                              className={`absolute top-2 left-2 z-10 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-md tabular-nums shadow-xs ${
                                isBrandNative ? '' : 'bg-[#1D4ED8]'
                              }`}
                            >
                              -{product.discountPercent}%
                            </span>
                          ) : product.isNewArrival ? (
                            <span
                              style={isBrandNative ? { backgroundColor: brandPalette.primaryHex } : undefined}
                              className={`absolute top-2 left-2 z-10 text-white text-[10px] font-extrabold px-1.5 py-0.5 rounded-md shadow-xs ${
                                isBrandNative ? '' : 'bg-[#2563EB]'
                              }`}
                            >
                              New
                            </span>
                          ) : null}

                          <div className="absolute top-2 right-2 z-10 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onQuickView(product);
                              }}
                              aria-label={`Quick view ${product.name}`}
                              className="hidden sm:flex w-7 h-7 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 backdrop-blur-xs items-center justify-center transition-colors shadow-xs cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleWishlist(product.id);
                              }}
                              aria-label={`Wishlist ${product.name}`}
                              className={`w-7 h-7 rounded-full backdrop-blur-xs flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
                                wishlisted
                                  ? 'bg-rose-50 text-[#E11D48]'
                                  : 'bg-white/90 hover:bg-white text-slate-700 hover:text-[#E11D48]'
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                        </div>

                        {/* Product Metadata & Title */}
                        <div className="px-2.5 sm:px-3.5 pt-0.5 pb-1.5">
                          <div className="flex items-center justify-between gap-1.5 text-[10px] font-bold text-slate-500">
                            <span
                              style={isBrandNative ? { color: brandPalette.primaryHex } : undefined}
                              className="truncate"
                            >
                              {isUnbrandedBrand(product.brand)
                                ? product.subCategoryName || product.categoryName
                                : `${product.brand}${product.subCategoryName ? ` · ${product.subCategoryName}` : ''}`}
                            </span>
                            {product.reviewCount > 0 && product.rating > 0 && (
                              <span className="hidden sm:inline-flex items-center gap-0.5 text-amber-500 font-bold tabular-nums shrink-0">
                                <Star className="w-2.5 h-2.5 fill-current" />
                                <span>{product.rating.toFixed(1)}</span>
                              </span>
                            )}
                          </div>

                          <button
                            type="button"
                            onClick={() => onOpenProduct(product)}
                            className="text-left block w-full mt-0.5 cursor-pointer"
                          >
                            <h4 className="font-display text-xs sm:text-sm font-extrabold text-slate-900 group-hover:text-[#1D4ED8] leading-snug line-clamp-2 transition-colors">
                              {product.name}
                            </h4>
                          </button>
                        </div>
                      </div>

                      {/* Price Tag Plate & Add to Cart */}
                      <div className="px-2.5 sm:px-3.5 pb-2.5 sm:pb-3.5 pt-2 mt-auto border-t border-slate-100 flex flex-col gap-2">
                        <div className="flex items-baseline flex-wrap gap-x-1.5 gap-y-0.5">
                          <span
                            style={isBrandNative ? { color: brandPalette.primaryHex } : undefined}
                            className={`font-display text-xs sm:text-sm font-extrabold tabular-nums ${
                              isBrandNative ? '' : 'text-[#1D4ED8]'
                            }`}
                          >
                            {formatFCFA(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[10px] line-through text-slate-400 tabular-nums">
                              {formatFCFA(product.originalPrice)}
                            </span>
                          )}
                        </div>

                        <AddToCartButton
                          added={added}
                          onClick={() => onAddToCart(product)}
                          accentHex={isBrandNative ? brandPalette.primaryHex : undefined}
                          size="sm"
                          className="w-full justify-center"
                        />
                      </div>
                    </article>
                  </div>
                );
              })}
            </div>

            {/* Bottom Pegboard Base Ledge */}
            <div
              aria-hidden="true"
              className={`mt-6 pt-3 border-t flex items-center justify-between text-[10px] font-semibold ${
                isLightTheme
                  ? 'border-slate-200/80 text-slate-400'
                  : 'border-white/12 text-white/45'
              }`}
            >
              <span>Gladyns Retail Pegboard Display</span>
              <span className="tabular-nums">In-Stock Verified · Abidjan</span>
            </div>
          </div>
        ) : displayMode === 'shelf-table' ? (
          /* ================================================================
             SHOWROOM DISPLAY TABLE / TIERED SHELF LEDGE LAYOUT
             ================================================================ */
          <div className="space-y-6">
            <div
              className={`grid grid-cols-2 ${
                compactPreview
                  ? 'sm:grid-cols-2 lg:grid-cols-3'
                  : 'sm:grid-cols-3 lg:grid-cols-4'
              } gap-x-3.5 gap-y-7 sm:gap-x-6 sm:gap-y-9`}
            >
              {displayedProducts.map((product) => {
                const wishlisted = wishlistIds.includes(product.id);
                const added = justAddedId === product.id;

                return (
                  <div key={product.id} className="group flex flex-col">
                    {/* Elevated Product Showcase Unit */}
                    <article
                      className={`relative flex-1 flex flex-col justify-between rounded-t-2xl rounded-b-lg overflow-hidden transition-transform duration-300 group-hover:-translate-y-1.5 ${
                        isLightTheme
                          ? 'bg-white ring-1 ring-slate-200/90 shadow-[0_12px_24px_-14px_rgba(15,23,42,0.2)]'
                          : 'bg-white text-slate-900 ring-1 ring-white/25 shadow-[0_18px_36px_-16px_rgba(0,0,0,0.48)]'
                      }`}
                    >
                      <div>
                        <div
                          onClick={() => onOpenProduct(product)}
                          className="relative aspect-[4/3] bg-gradient-to-b from-[#F8FAFC] to-[#EFF6FF]/60 overflow-hidden cursor-pointer"
                        >
                          <ResilientImage
                            src={product.image}
                            alt={product.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          {product.discountPercent ? (
                            <span
                              style={isBrandNative ? { backgroundColor: brandPalette.primaryHex } : undefined}
                              className={`absolute top-2.5 left-2.5 z-10 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md tabular-nums ${
                                isBrandNative ? '' : 'bg-[#1D4ED8]'
                              }`}
                            >
                              -{product.discountPercent}%
                            </span>
                          ) : null}
                          <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleWishlist(product.id);
                              }}
                              aria-label={`Wishlist ${product.name}`}
                              className={`w-7 h-7 rounded-full backdrop-blur-xs flex items-center justify-center shadow-xs cursor-pointer ${
                                wishlisted
                                  ? 'bg-rose-50 text-[#E11D48]'
                                  : 'bg-white/90 text-slate-700 hover:text-[#E11D48]'
                              }`}
                            >
                              <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                            </button>
                          </div>
                        </div>

                        <div className="p-3 sm:p-4 pb-2">
                          <p
                            style={isBrandNative ? { color: brandPalette.primaryHex } : undefined}
                            className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500 truncate"
                          >
                            {isUnbrandedBrand(product.brand)
                              ? product.subCategoryName || product.categoryName
                              : product.brand}
                          </p>
                          <button
                            type="button"
                            onClick={() => onOpenProduct(product)}
                            className="text-left block w-full mt-0.5 cursor-pointer"
                          >
                            <h4 className="font-display text-xs sm:text-sm font-extrabold text-slate-900 group-hover:text-[#1D4ED8] line-clamp-2 leading-snug">
                              {product.name}
                            </h4>
                          </button>
                        </div>
                      </div>

                      {/* Showroom Table Price Plaque & CTA */}
                      <div className="px-3 sm:px-4 pb-3 sm:pb-4 pt-2 flex flex-col gap-2">
                        <div className="flex items-baseline gap-1.5 flex-wrap">
                          <span
                            style={isBrandNative ? { color: brandPalette.primaryHex } : undefined}
                            className={`font-display text-xs sm:text-base font-extrabold tabular-nums ${
                              isBrandNative ? '' : 'text-[#1D4ED8]'
                            }`}
                          >
                            {formatFCFA(product.price)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[10px] line-through text-slate-400 tabular-nums">
                              {formatFCFA(product.originalPrice)}
                            </span>
                          )}
                        </div>
                        <AddToCartButton
                          added={added}
                          onClick={() => onAddToCart(product)}
                          accentHex={isBrandNative ? brandPalette.primaryHex : undefined}
                          size="sm"
                          className="w-full justify-center"
                        />
                      </div>
                    </article>

                    {/* Architectural Showroom Display Table Top / Shelf Ledge */}
                    <div
                      aria-hidden="true"
                      className={`h-3.5 -mt-0.5 mx-[-4px] rounded-b-xl border-x border-b ${
                        isLightTheme
                          ? 'showroom-table-surface border-slate-200'
                          : 'showroom-table-surface-dark border-white/15'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* ================================================================
             CLASSIC 2-PER-ROW EDITORIAL SHOWCASE GRID
             ================================================================ */
          <div className="grid grid-cols-2 gap-3.5 sm:gap-6">
            {displayedProducts.map((product) => {
              const wishlisted = wishlistIds.includes(product.id);
              const added = justAddedId === product.id;
              return (
                <article
                  key={product.id}
                  style={
                    isBrandNative
                      ? {
                          background: `linear-gradient(160deg, ${hexWithAlpha(
                            brandPalette.darkHex,
                            0.94
                          )} 0%, ${hexWithAlpha(brandPalette.primaryHex, 0.38)} 100%)`,
                          border: `1px solid ${hexWithAlpha(brandPalette.accentHex, 0.34)}`,
                          boxShadow: `0 20px 42px -22px ${hexWithAlpha(
                            brandPalette.darkHex,
                            0.85
                          )}, inset 0 1px 0 ${hexWithAlpha(brandPalette.accentHex, 0.22)}`,
                        }
                      : undefined
                  }
                  className={`group relative rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col justify-between transition-all duration-250 hover:-translate-y-1 ${
                    isBrandNative ? 'text-white' : theme.cardSurface
                  }`}
                >
                  {isBrandNative && (
                    <div
                      aria-hidden="true"
                      style={{
                        background: `linear-gradient(90deg, ${brandPalette.accentHex}, ${brandPalette.primaryHex})`,
                      }}
                      className="h-1 w-full shrink-0"
                    />
                  )}
                  <div>
                    <div
                      onClick={() => onOpenProduct(product)}
                      style={
                        isBrandNative
                          ? { backgroundColor: hexWithAlpha(brandPalette.accentHex, 0.12) }
                          : undefined
                      }
                      className={`relative aspect-square sm:aspect-[4/3] overflow-hidden cursor-pointer ${
                        isBrandNative
                          ? 'm-2 sm:m-3 rounded-xl sm:rounded-2xl ring-1 ring-white/15'
                          : theme.imageFrame
                      }`}
                    >
                      <ResilientImage
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />

                      {product.discountPercent ? (
                        <span
                          style={isBrandNative ? { backgroundColor: brandPalette.primaryHex } : undefined}
                          className={`absolute top-2.5 left-2.5 z-10 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md tabular-nums shadow-xs ${
                            isBrandNative ? 'ring-1 ring-white/25' : 'bg-[#1D4ED8]'
                          }`}
                        >
                          -{product.discountPercent}%
                        </span>
                      ) : product.isNewArrival ? (
                        <span
                          style={isBrandNative ? { backgroundColor: brandPalette.primaryHex } : undefined}
                          className={`absolute top-2.5 left-2.5 z-10 text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-xs ${
                            isBrandNative ? 'ring-1 ring-white/25' : 'bg-[#2563EB]'
                          }`}
                        >
                          New
                        </span>
                      ) : null}

                      <div className="absolute top-2.5 right-2.5 z-10 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickView(product);
                          }}
                          aria-label={`Quick view ${product.name}`}
                          className="hidden sm:flex w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-700 hover:text-slate-900 backdrop-blur-xs items-center justify-center transition-colors shadow-xs cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleWishlist(product.id);
                          }}
                          aria-label={`Wishlist ${product.name}`}
                          className={`w-8 h-8 rounded-full backdrop-blur-xs flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
                            wishlisted
                              ? 'bg-rose-50 text-[#E11D48]'
                              : 'bg-white/90 hover:bg-white text-slate-700 hover:text-[#E11D48]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    <div className="px-3.5 sm:px-5 pt-1 sm:pt-1.5 pb-2 sm:pb-3">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                        <span
                          style={isBrandNative ? { color: brandPalette.accentHex } : undefined}
                          className={`truncate font-bold ${isBrandNative ? '' : theme.cardMeta}`}
                        >
                          {isUnbrandedBrand(product.brand)
                            ? product.subCategoryName || product.categoryName
                            : `${product.brand} · ${product.categoryName}`}
                        </span>
                        {product.reviewCount > 0 && product.rating > 0 && (
                          <span className="hidden sm:inline-flex items-center gap-1 text-amber-400 font-semibold tabular-nums shrink-0">
                            <Star className="w-3 h-3 fill-current" />
                            <span>{product.rating.toFixed(1)}</span>
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="text-left block w-full mt-1 cursor-pointer"
                      >
                        <h4
                          className={`font-display text-sm sm:text-base lg:text-lg font-bold leading-snug line-clamp-1 transition-colors ${
                            isBrandNative ? 'text-white group-hover:text-white/90' : theme.cardTitle
                          }`}
                        >
                          {product.name}
                        </h4>
                      </button>

                      <p
                        className={`text-[11px] sm:text-xs mt-1 line-clamp-1 ${
                          isBrandNative ? 'text-white/75' : theme.cardMeta
                        }`}
                      >
                        {product.keySpec || product.shortDesc}
                      </p>
                    </div>
                  </div>

                  <div
                    className={`p-3.5 sm:p-5 pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                      isBrandNative ? 'border-t border-white/10 mt-1' : ''
                    }`}
                  >
                    <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                      <span
                        style={isBrandNative ? { color: brandPalette.accentHex } : undefined}
                        className={`font-display text-sm sm:text-lg font-extrabold tabular-nums ${
                          isBrandNative ? '' : theme.priceColor
                        }`}
                      >
                        {formatFCFA(product.price)}
                      </span>
                      {product.originalPrice && (
                        <span
                          className={`text-[11px] sm:text-xs line-through tabular-nums ${
                            isBrandNative ? 'text-white/45' : theme.strikeColor
                          }`}
                        >
                          {formatFCFA(product.originalPrice)}
                        </span>
                      )}
                    </div>

                    <AddToCartButton
                      added={added}
                      onClick={() => onAddToCart(product)}
                      accentHex={isBrandNative ? brandPalette.primaryHex : undefined}
                      size="sm"
                      className={isBrandNative ? 'w-full sm:w-auto ring-1 ring-white/25' : ''}
                    />
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
