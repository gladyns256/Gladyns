import React, { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  ShoppingCart,
  Star,
} from 'lucide-react';
import { BRANDS } from '../data/marketplace';
import {
  BrandInfo,
  BrandName,
  BrandSectionBanner,
  CustomBrandSection,
  Product,
} from '../types/marketplace';
import { BrandMark } from './BrandMark';
import { ResilientImage } from './ResilientImage';
import { formatFCFA, loadManagedBrands } from '../utils/marketplaceStorage';

interface BrandSpotlightSectionProps {
  section: CustomBrandSection;
  brandProducts: Product[];
  brands?: BrandInfo[];
  wishlistIds: string[];
  justAddedId: string | null;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickView: (product: Product) => void;
  onSelectBrandPage: (brand: BrandName) => void;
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
    addBtn: 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white',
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
    addBtn: 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white',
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
    addBtn: 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white',
    accentLink: 'text-blue-100 hover:text-white',
  },
} as const;

export const BrandSpotlightSection: React.FC<BrandSpotlightSectionProps> = ({
  section,
  brandProducts,
  brands,
  wishlistIds,
  justAddedId,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onQuickView,
  onSelectBrandPage,
  compactPreview = false,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [selectedCategory, setSelectedCategory] = useState<'all' | string>('all');
  const [bannerIndex, setBannerIndex] = useState(0);
  const [bannerPaused, setBannerPaused] = useState(false);

  const brandInfo = useMemo(() => {
    const pool = brands && brands.length > 0 ? brands : loadManagedBrands();
    const targetLower = section.brand.toLowerCase();
    return (
      pool.find((b) => b.name.toLowerCase() === targetLower) ||
      BRANDS.find((b) => b.name.toLowerCase() === targetLower) ||
      pool[0] ||
      BRANDS[0]
    );
  }, [brands, section.brand]);

  // Strictly enforce brand-only products (ALL products in that brand, zero truncation)
  const strictBrandProducts = useMemo(
    () => brandProducts.filter((p) => p.brand === section.brand),
    [brandProducts, section.brand]
  );

  const brandCategories = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of strictBrandProducts) {
      map.set(p.category, p.categoryName);
    }
    return Array.from(map.entries());
  }, [strictBrandProducts]);

  const displayedProducts = useMemo(() => {
    if (selectedCategory === 'all') return strictBrandProducts;
    return strictBrandProducts.filter((p) => p.category === selectedCategory);
  }, [strictBrandProducts, selectedCategory]);

  // Build resolved banner list: custom admin banners first, or fallback banner from brand flagship photo
  const resolvedBanners = useMemo<BrandSectionBanner[]>(() => {
    const custom = (section.banners || []).filter((b) => b.image && b.image.trim().length > 0);
    if (custom.length > 0) return custom;

    const lead = strictBrandProducts[0];
    return [
      {
        id: `fallback-banner-${section.id}`,
        image: lead?.image || '/src/assets/images/hero_flagship_laptop_1794782507500.jpg',
        headline: section.title || `${section.brand} Official Collection`,
        subtext: section.subtitle || brandInfo?.tagline || `Shop all verified ${section.brand} products.`,
        kicker: `Official ${section.brand} Showcase`,
      },
    ];
  }, [section.banners, section.id, section.title, section.subtitle, section.brand, strictBrandProducts, brandInfo]);

  const safeBannerIdx = resolvedBanners.length > 0 ? bannerIndex % resolvedBanners.length : 0;
  const activeBanner = resolvedBanners[safeBannerIdx] || resolvedBanners[0];

  useEffect(() => {
    setBannerIndex(0);
    setSelectedCategory('all');
  }, [section.id, section.brand]);

  useEffect(() => {
    if (bannerPaused || resolvedBanners.length <= 1) return;
    const timer = window.setInterval(() => {
      setBannerIndex((prev) => (prev + 1) % resolvedBanners.length);
    }, 5500);
    return () => window.clearInterval(timer);
  }, [bannerPaused, resolvedBanners.length]);

  const theme = THEME_TOKENS[section.accentTheme] || THEME_TOKENS.alabaster;

  if (strictBrandProducts.length === 0 && !compactPreview) {
    return null;
  }

  const outerPadding = compactPreview ? 'py-6 px-4 sm:px-5 rounded-3xl' : 'py-12 sm:py-16';
  const containerClass = compactPreview ? 'w-full' : 'max-w-[1360px] mx-auto px-4 sm:px-6';
  const bannerHeight = compactPreview
    ? 'h-[210px] sm:h-[250px]'
    : 'h-[250px] sm:h-[320px] lg:h-[360px]';

  const bannerHeadline = activeBanner?.headline?.trim() || section.title || `${section.brand} Official Store`;
  const bannerSubtext =
    activeBanner?.subtext?.trim() ||
    section.subtitle ||
    brandInfo?.tagline ||
    `Explore every official ${section.brand} item in stock.`;
  const bannerKicker =
    activeBanner?.kicker?.trim() ||
    `Official ${section.brand} Store · ${strictBrandProducts.length} ${
      strictBrandProducts.length === 1 ? 'Product' : 'Products'
    }`;
  const ctaText = section.ctaLabel?.trim() || `Visit ${section.brand} Store`;

  return (
    <section
      aria-label={`${section.brand} Brand Showcase — ${section.title}`}
      className={`w-full overflow-hidden ${theme.sectionBg} ${outerPadding}`}
    >
      <div className={containerClass}>
        {/* 1. DEDICATED BRAND BANNER / MULTI-BANNER SHOWCASE */}
        <div
          onMouseEnter={() => setBannerPaused(true)}
          onMouseLeave={() => setBannerPaused(false)}
          className={`relative w-full ${bannerHeight} rounded-3xl overflow-hidden bg-[#0B1F4D] shadow-[0_22px_50px_-24px_rgba(11,31,77,0.45)] mb-7 sm:mb-9 flex items-end`}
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
                {/* Clean Royal Sapphire Editorial Scrim for WCAG AA Contrast */}
                <div className="absolute inset-0 bg-gradient-to-r from-[#0B1F4D]/88 via-[#1E3A8A]/48 to-transparent" />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F4D]/70 via-transparent to-transparent" />
              </motion.div>
            )}
          </AnimatePresence>

          {/* Banner Copy & Brand Identity */}
          <div className="relative z-10 w-full p-5 sm:p-8 lg:p-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
            <div className="max-w-xl space-y-2">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-blue-100">
                <span className="inline-flex items-center px-2.5 py-1 rounded-lg bg-white/15 backdrop-blur-md ring-1 ring-white/25 text-white">
                  <BrandMark brand={section.brand} className="text-xs sm:text-sm text-white" />
                </span>
                <span className="text-[11px] sm:text-xs font-medium text-blue-100/95 tabular-nums">
                  {bannerKicker}
                </span>
              </div>

              <h2 className="font-display text-xl sm:text-3xl lg:text-[36px] font-extrabold text-white tracking-tight leading-[1.08] text-balance drop-shadow-xs">
                {bannerHeadline}
              </h2>

              {bannerSubtext && (
                <p className="text-xs sm:text-sm text-blue-50/95 leading-relaxed max-w-lg line-clamp-2">
                  {bannerSubtext}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onSelectBrandPage(section.brand)}
                className="h-10 sm:h-11 px-4 sm:px-5 rounded-xl bg-white hover:bg-blue-50 text-[#1D4ED8] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-lg"
              >
                <span>{ctaText}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Multi-Banner Prev / Next & Slide Dots (only shown when 2+ banners are configured) */}
          {resolvedBanners.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous brand banner"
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
                aria-label="Next brand banner"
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

        {/* 2. BRAND COLLECTION SUB-HEADER & OPTIONAL CATEGORY TABS */}
        <div
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-6 border-b ${theme.divider}`}
        >
          <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
            <h3 className="font-display text-base sm:text-lg font-extrabold tracking-tight">
              All {section.brand} Products
            </h3>
            <span className={`text-xs font-medium tabular-nums ${theme.mutedText}`}>
              · Showing {displayedProducts.length} of {strictBrandProducts.length}{' '}
              {strictBrandProducts.length === 1 ? 'item' : 'items'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {brandCategories.length > 1 && (
              <div className={`inline-flex items-center gap-1 p-1 rounded-xl ${theme.tabTrack}`}>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 h-8 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    selectedCategory === 'all' ? theme.tabActive : theme.tabIdle
                  }`}
                >
                  All ({strictBrandProducts.length})
                </button>
                {brandCategories.map(([slug, label]) => (
                  <button
                    key={slug}
                    type="button"
                    onClick={() => setSelectedCategory(slug)}
                    className={`px-3 h-8 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                      selectedCategory === slug ? theme.tabActive : theme.tabIdle
                    }`}
                  >
                    {label.split('&')[0].trim()}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => onSelectBrandPage(section.brand)}
              className={`inline-flex items-center gap-1 text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${theme.accentLink}`}
            >
              <span>Full Brand Page</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 3. STRICT 2-PRODUCTS-PER-LINE GRID SHOWING EVERY PRODUCT IN THIS BRAND */}
        {displayedProducts.length === 0 ? (
          <div
            className={`rounded-2xl border border-dashed ${theme.divider} p-8 text-center text-xs ${theme.mutedText}`}
          >
            No in-stock products found for {section.brand} yet. Add products under {section.brand}{' '}
            in Products Management and they will appear here automatically (2 per row).
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:gap-6">
            {displayedProducts.map((product) => {
              const wishlisted = wishlistIds.includes(product.id);
              const added = justAddedId === product.id;
              return (
                <article
                  key={product.id}
                  className={`group rounded-2xl sm:rounded-3xl overflow-hidden flex flex-col justify-between transition-all duration-200 ${theme.cardSurface}`}
                >
                  <div>
                    {/* Product Photography */}
                    <div
                      onClick={() => onOpenProduct(product)}
                      className={`relative aspect-square sm:aspect-[4/3] overflow-hidden cursor-pointer ${theme.imageFrame}`}
                    >
                      <ResilientImage
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />

                      {product.discountPercent ? (
                        <span className="absolute top-2.5 left-2.5 z-10 bg-[#1D4ED8] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md tabular-nums shadow-xs">
                          -{product.discountPercent}%
                        </span>
                      ) : product.isNewArrival ? (
                        <span className="absolute top-2.5 left-2.5 z-10 bg-[#2563EB] text-white text-[10px] font-extrabold px-2 py-0.5 rounded-md shadow-xs">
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
                          className="hidden sm:flex w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-600 hover:text-[#1D4ED8] backdrop-blur-xs items-center justify-center transition-colors shadow-xs cursor-pointer"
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
                              : 'bg-white/90 hover:bg-white text-slate-600 hover:text-[#E11D48]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                        </button>
                      </div>
                    </div>

                    {/* Product Info */}
                    <div className="p-3.5 sm:p-5 pb-2 sm:pb-3">
                      <div className="flex items-center justify-between gap-2 text-[11px] font-medium">
                        <span className={`truncate ${theme.cardMeta}`}>
                          {product.brand} · {product.categoryName}
                        </span>
                        {product.reviewCount > 0 && product.rating > 0 && (
                          <span className="hidden sm:inline-flex items-center gap-1 text-amber-500 font-semibold tabular-nums shrink-0">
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
                          className={`font-display text-sm sm:text-base lg:text-lg font-bold leading-snug line-clamp-1 transition-colors ${theme.cardTitle}`}
                        >
                          {product.name}
                        </h4>
                      </button>

                      <p className={`text-[11px] sm:text-xs mt-1 line-clamp-1 ${theme.cardMeta}`}>
                        {product.keySpec || product.shortDesc}
                      </p>
                    </div>
                  </div>

                  {/* Price & Add to Cart */}
                  <div className="p-3.5 sm:p-5 pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="flex items-baseline flex-wrap gap-x-2 gap-y-0.5">
                      <span
                        className={`font-display text-sm sm:text-lg font-extrabold tabular-nums ${theme.priceColor}`}
                      >
                        {formatFCFA(product.price)}
                      </span>
                      {product.originalPrice && (
                        <span
                          className={`text-[11px] sm:text-xs line-through tabular-nums ${theme.strikeColor}`}
                        >
                          {formatFCFA(product.originalPrice)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddToCart(product)}
                      className={`group/cart h-10 sm:h-11 px-3.5 sm:px-4 rounded-xl text-xs font-bold tracking-wide inline-flex items-center justify-center gap-2 transition-all duration-200 whitespace-nowrap cursor-pointer ring-1 ring-inset active:scale-[0.98] ${
                        added
                          ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white ring-white/25 shadow-[0_10px_22px_-10px_rgba(5,150,105,0.55)]'
                          : 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#1E3A8A] text-white ring-white/20 shadow-[0_10px_22px_-10px_rgba(29,78,216,0.6)] hover:shadow-[0_14px_26px_-8px_rgba(29,78,216,0.75)] hover:-translate-y-0.5'
                      }`}
                    >
                      <span className="w-5 h-5 rounded-md bg-white/15 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover/cart:scale-105">
                        {added ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
                      </span>
                      <span>{added ? 'Added' : 'Add to Cart'}</span>
                    </button>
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
