import React, { useState, useMemo, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  SlidersHorizontal,
  X,
  Star,
  Flame,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Clock,
  Check,
  Search,
  ArrowUpDown,
  Layers,
  Link2,
} from 'lucide-react';
import { BRANDS, CATEGORIES, PRODUCTS } from '../data/marketplace';
import {
  BrandInfo,
  BrandName,
  CategoryInfo,
  CategorySlug,
  Product,
  SeasonalEventId,
} from '../types/marketplace';
import { BrandMark, VerifiedBadge } from './BrandMark';
import { CatalogProductCard, HotDealCard, NewArrivalCard } from './MarketplaceCard';
import { ResilientImage } from './ResilientImage';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { CustomSelect } from './CustomSelect';
import { copyTextToClipboard, getShareableStorefrontUrl } from '../utils/urlRouting';
import { ShareLinkButton } from './ShareLinkButton';
import { hexWithAlpha, resolveBrandSignaturePalette } from '../utils/brandThemes';
import { formatFCFA } from '../utils/marketplaceStorage';
import { ProductGridSkeleton } from './StorefrontSkeletons';

interface SharedPageProps {
  products?: Product[];
  brands?: BrandInfo[];
  categories?: CategoryInfo[];
  wishlistIds: string[];
  justAddedId: string | null;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  activeSeasonalEvent?: SeasonalEventId | null;
}

const CATEGORY_COLORS: Record<'all' | CategorySlug, string> = {
  all: 'from-[#1D4ED8] via-blue-700 to-blue-600',
  'laptops-computers': 'from-blue-600 via-blue-700 to-blue-800',
  'audio-headphones': 'from-violet-700 via-purple-600 to-fuchsia-600',
  'phones-parts': 'from-[#E11D48] via-rose-600 to-orange-500',
  'home-living': 'from-emerald-600 via-teal-600 to-cyan-600',
  'fashion-watches': 'from-amber-600 via-orange-600 to-rose-600',
  'gadgets-storage': 'from-slate-800 via-slate-700 to-blue-700',
};

const BRAND_COLORS: Record<'all' | BrandName, string> = {
  all: 'from-[#1D4ED8] via-blue-700 to-blue-700',
  Acer: 'from-emerald-600 via-teal-700 to-slate-900',
  Apple: 'from-slate-900 via-slate-800 to-[#1D4ED8]',
  Asus: 'from-blue-700 via-blue-800 to-slate-950',
  Bose: 'from-zinc-900 via-slate-800 to-neutral-700',
  Dell: 'from-blue-600 via-blue-700 to-slate-900',
  HP: 'from-blue-600 via-blue-700 to-blue-800',
  JBL: 'from-[#E11D48] via-orange-600 to-amber-500',
  Lenovo: 'from-rose-700 via-red-700 to-slate-900',
  LG: 'from-[#E11D48] via-rose-700 to-slate-900',
  Logitech: 'from-cyan-600 via-teal-700 to-slate-900',
  Samsung: 'from-[#1D4ED8] via-blue-700 to-cyan-600',
  Sony: 'from-violet-800 via-blue-900 to-slate-900',
};

// ======================================================
// 1. ALL CATEGORIES PAGE (Colorful Sliding Strip + Settings + A–Z Letter Headers)
// ======================================================
interface CategoryExplorerProps extends SharedPageProps {
  initialCategory: 'all' | CategorySlug;
  initialSubCategory?: 'all' | string;
  onCategoryChange?: (slug: 'all' | CategorySlug, subSlug?: 'all' | string) => void;
  searchQuery: string;
  onClearSearch: () => void;
  onSelectBrand?: (brand: BrandName) => void;
  onBackHome: () => void;
}

export const CategoryExplorerPage: React.FC<CategoryExplorerProps> = ({
  products,
  brands,
  categories,
  initialCategory,
  initialSubCategory = 'all',
  onCategoryChange,
  searchQuery,
  onClearSearch,
  onSelectBrand,
  wishlistIds,
  justAddedId,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  activeSeasonalEvent = null,
}) => {
  const isBlackFriday = activeSeasonalEvent === 'black_friday';
  const catalogProducts = products ?? PRODUCTS;
  const liveBrands = brands ?? BRANDS;
  const liveCategories = categories ?? CATEGORIES;
  const [selectedCategory, setSelectedCategory] = useState<'all' | CategorySlug>(initialCategory);
  const [selectedSubCategory, setSelectedSubCategory] = useState<'all' | string>(
    initialSubCategory || 'all'
  );
  const [selectedBrands, setSelectedBrands] = useState<BrandName[]>([]);
  const [maxPrice, setMaxPrice] = useState<number>(2000);
  const [minRating, setMinRating] = useState<number>(0);
  const [inStockOnly, setInStockOnly] = useState<boolean>(true);
  const [sortBy, setSortBy] = useState<'alpha' | 'price-asc' | 'price-desc' | 'rating'>('alpha');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [activeLetter, setActiveLetter] = useState<string | null>(null);
  const [categoryLinkCopied, setCategoryLinkCopied] = useState(false);
  const [isGridLoading, setIsGridLoading] = useState(false);
  const isFirstFilterMount = useRef(true);
  const isFocusedCategory = selectedCategory !== 'all';

  const sliderRef = useRef<HTMLDivElement>(null);

  const handleCopyCategoryLink = async () => {
    const url = getShareableStorefrontUrl({
      view: 'categories',
      category: selectedCategory,
      subCategory:
        selectedCategory !== 'all' && selectedSubCategory !== 'all'
          ? selectedSubCategory
          : undefined,
    });
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCategoryLinkCopied(true);
      setTimeout(() => setCategoryLinkCopied(false), 2000);
    }
  };

  useEffect(() => {
    setSelectedCategory(initialCategory);
    setSelectedSubCategory(initialCategory === 'all' ? 'all' : initialSubCategory || 'all');
    setActiveLetter(null);
  }, [initialCategory, initialSubCategory]);

  useEffect(() => {
    if (isFirstFilterMount.current) {
      isFirstFilterMount.current = false;
      return;
    }
    setIsGridLoading(true);
    const timer = window.setTimeout(() => setIsGridLoading(false), 440);
    return () => window.clearTimeout(timer);
  }, [selectedCategory, selectedSubCategory, sortBy]);

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of catalogProducts) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [catalogProducts]);

  const toggleBrand = (brand: BrandName) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand]
    );
  };

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = catalogProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (
        selectedCategory !== 'all' &&
        selectedSubCategory !== 'all' &&
        (p.subCategory || '') !== selectedSubCategory
      ) {
        return false;
      }
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false;
      if (p.price > maxPrice) return false;
      if (p.rating < minRating) return false;
      if (inStockOnly && !p.inStock) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.brand.toLowerCase().includes(q) &&
        !p.categoryName.toLowerCase().includes(q) &&
        !(p.subCategoryName || '').toLowerCase().includes(q) &&
        !p.keySpec.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    if (sortBy === 'alpha') list.sort((a, b) => a.name.localeCompare(b.name));
    else if (sortBy === 'price-asc') list.sort((a, b) => a.price - b.price);
    else if (sortBy === 'price-desc') list.sort((a, b) => b.price - a.price);
    else if (sortBy === 'rating') list.sort((a, b) => b.rating - a.rating);
    return list;
  }, [
    catalogProducts,
    selectedCategory,
    selectedSubCategory,
    selectedBrands,
    maxPrice,
    minRating,
    inStockOnly,
    searchQuery,
    sortBy,
  ]);

  // When viewing All Categories: group cleanly A–Z by Category (A: Audio & Headphones, F: Fashion & Watches, etc.)
  const categoryLetterGroups = useMemo(() => {
    const map = new Map<string, { category: CategoryInfo; products: Product[] }[]>();
    const sortedCats = [...liveCategories].sort((a, b) => a.name.localeCompare(b.name));
    for (const cat of sortedCats) {
      const catProducts = filtered
        .filter((p) => p.category === cat.slug)
        .sort((a, b) => a.name.localeCompare(b.name));
      if (catProducts.length === 0) continue;
      const letter = cat.name.charAt(0).toUpperCase();
      const existing = map.get(letter);
      if (existing) existing.push({ category: cat, products: catProducts });
      else map.set(letter, [{ category: cat, products: catProducts }]);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered, liveCategories]);

  // When focused on one Category: group cleanly A–Z by Brand inside that Category
  const focusedBrandLetterGroups = useMemo(() => {
    const map = new Map<string, { brand: BrandInfo; products: Product[] }[]>();
    const sortedBrands = [...liveBrands].sort((a, b) => a.name.localeCompare(b.name));
    for (const brand of sortedBrands) {
      const brandProducts = filtered
        .filter((p) => p.brand === brand.name)
        .sort((a, b) => a.name.localeCompare(b.name));
      if (brandProducts.length === 0) continue;
      const letter = brand.name.charAt(0).toUpperCase();
      const existing = map.get(letter);
      if (existing) existing.push({ brand, products: brandProducts });
      else map.set(letter, [{ brand, products: brandProducts }]);
    }
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered, liveBrands]);

  const activeLettersList = useMemo(() => {
    if (selectedCategory === 'all') {
      return categoryLetterGroups.map(([letter, entries]) => ({
        letter,
        count: entries.reduce((sum, e) => sum + e.products.length, 0),
      }));
    }
    return focusedBrandLetterGroups.map(([letter, entries]) => ({
      letter,
      count: entries.reduce((sum, e) => sum + e.products.length, 0),
    }));
  }, [selectedCategory, categoryLetterGroups, focusedBrandLetterGroups]);

  const jumpToCategoryLetter = (letter: string | null) => {
    setActiveLetter(letter);
    if (!letter) {
      document.getElementById('category-directory-top')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
      return;
    }
    const targetId =
      selectedCategory === 'all' ? `cat-letter-${letter}` : `cat-brand-letter-${letter}`;
    document.getElementById(targetId)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const activeFilterCount =
    (selectedSubCategory !== 'all' ? 1 : 0) +
    selectedBrands.length +
    (maxPrice < 2000 ? 1 : 0) +
    (minRating > 0 ? 1 : 0) +
    (!inStockOnly ? 1 : 0);

  const resetFilters = () => {
    setSelectedCategory('all');
    setSelectedSubCategory('all');
    onCategoryChange?.('all', 'all');
    setSelectedBrands([]);
    setMaxPrice(2000);
    setMinRating(0);
    setInStockOnly(true);
    setActiveLetter(null);
    onClearSearch();
  };

  const scrollSlider = (dir: -1 | 1) => {
    sliderRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const slideCategories: { slug: 'all' | CategorySlug; name: string; count: number; image?: string }[] = [
    { slug: 'all', name: 'All Categories', count: catalogProducts.length },
    ...liveCategories
      .filter((cat) => (categoryCounts[cat.slug] ?? 0) > 0 || selectedCategory === cat.slug)
      .map((cat) => ({
        slug: cat.slug,
        name: cat.name,
        count: categoryCounts[cat.slug] ?? 0,
        image: cat.image,
      })),
  ];

  const activeCategoryInfo =
    selectedCategory === 'all'
      ? null
      : liveCategories.find((c) => c.slug === selectedCategory) || null;

  // Only show brands that actually appear in the active category when inside a focused category page
  const scopedBrands = useMemo(() => {
    if (!activeCategoryInfo) return liveBrands;
    const catBrandSet = new Set(
      catalogProducts
        .filter((p) => p.category === activeCategoryInfo.slug)
        .map((p) => p.brand)
    );
    const matching = liveBrands.filter((b) => catBrandSet.has(b.name));
    return matching.length > 0 ? matching : liveBrands;
  }, [activeCategoryInfo, catalogProducts, liveBrands]);

  // Build dynamic Sub-Categories showcase dock for the focused category (merging Admin sub-categories + any product-assigned sub-categories)
  const activeSubCategoryTiles = useMemo(() => {
    if (!activeCategoryInfo) return [];
    const catProducts = catalogProducts.filter(
      (p) => p.category === activeCategoryInfo.slug && (!inStockOnly || p.inStock)
    );
    const countMap = new Map<string, number>();
    const thumbMap = new Map<string, string>();
    const dynamicNames = new Map<string, string>();

    for (const p of catProducts) {
      if (p.subCategory) {
        countMap.set(p.subCategory, (countMap.get(p.subCategory) || 0) + 1);
        if (!thumbMap.has(p.subCategory) && p.image) {
          thumbMap.set(p.subCategory, p.image);
        }
        if (p.subCategoryName && !dynamicNames.has(p.subCategory)) {
          dynamicNames.set(p.subCategory, p.subCategoryName);
        }
      }
    }

    const definedSubs = activeCategoryInfo.subCategories || [];
    const seen = new Set<string>();
    const out: {
      slug: string;
      name: string;
      subtitle?: string;
      image: string;
      count: number;
    }[] = [];

    for (const sub of definedSubs) {
      seen.add(sub.slug);
      out.push({
        slug: sub.slug,
        name: sub.name,
        subtitle: sub.subtitle,
        image: sub.image || thumbMap.get(sub.slug) || activeCategoryInfo.image,
        count: countMap.get(sub.slug) || 0,
      });
    }

    for (const [subSlug, cnt] of countMap.entries()) {
      if (!seen.has(subSlug)) {
        out.push({
          slug: subSlug,
          name: dynamicNames.get(subSlug) || subSlug,
          image: thumbMap.get(subSlug) || activeCategoryInfo.image,
          count: cnt,
        });
      }
    }

    return out;
  }, [activeCategoryInfo, catalogProducts, inStockOnly]);

  const activeSubCategoryObj = useMemo(
    () =>
      selectedSubCategory !== 'all'
        ? activeSubCategoryTiles.find((s) => s.slug === selectedSubCategory) || null
        : null,
    [selectedSubCategory, activeSubCategoryTiles]
  );

  const categoryHeroImages = useMemo<HeroSlideImage[]>(() => {
    const baseSlides = buildLiveProductHeroSlides(catalogProducts, {
      maxSlides: 6,
      preferredFilter: activeSubCategoryObj
        ? (p) =>
            p.category === activeCategoryInfo?.slug &&
            p.subCategory === activeSubCategoryObj.slug
        : activeCategoryInfo
          ? (p) => p.category === activeCategoryInfo.slug
          : undefined,
      fallbackSlides: activeSubCategoryObj
        ? [{ src: activeSubCategoryObj.image, alt: activeSubCategoryObj.name }]
        : activeCategoryInfo
          ? [{ src: activeCategoryInfo.image, alt: activeCategoryInfo.name }]
          : liveCategories.map((c) => ({ src: c.image, alt: c.name })),
    });
    // Prioritize the Sub-Category's own cover image first when a sub-category is active
    if (activeSubCategoryObj?.image) {
      const rest = baseSlides.filter((s) => s.src !== activeSubCategoryObj.image);
      return [{ src: activeSubCategoryObj.image, alt: activeSubCategoryObj.name }, ...rest].slice(
        0,
        6
      );
    }
    return baseSlides;
  }, [activeCategoryInfo, activeSubCategoryObj, catalogProducts, liveCategories]);

  return (
    <div>
      {/* FULL-BLEED EDGE-TO-EDGE CATEGORIES HERO BANNER (Slide-Left transition) */}
      <section
        className={`relative w-full overflow-hidden text-white ${
          isBlackFriday
            ? 'bg-[#050507] border-b border-[#FACC15]/25'
            : 'bg-[#0B1F4D]'
        }`}
      >
        <HeroBackdropSlider
          images={categoryHeroImages}
          transitionStyle="slide-left"
          intervalMs={4600}
          scrimClassName={
            isBlackFriday
              ? 'bg-gradient-to-r from-[#050507]/92 via-[#09090B]/75 to-[#09090B]/40'
              : 'bg-gradient-to-r from-[#0B1F4D]/88 via-[#0B1F4D]/72 to-[#0B1F4D]/45'
          }
        />

        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 py-7 sm:py-12">
          {activeCategoryInfo && (
            <div className="flex items-center justify-between gap-3 mb-4 sm:mb-5">
              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('all');
                  setSelectedSubCategory('all');
                  onCategoryChange?.('all', 'all');
                  setSelectedBrands([]);
                  setActiveLetter(null);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                  isBlackFriday ? 'text-[#FACC15] hover:text-white' : 'text-blue-200 hover:text-white'
                }`}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Categories</span>
              </button>

              <button
                type="button"
                onClick={handleCopyCategoryLink}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold backdrop-blur-sm transition-colors cursor-pointer ${
                  categoryLinkCopied
                    ? 'bg-emerald-500/90 text-white'
                    : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
                }`}
              >
                {categoryLinkCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Link Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5" />
                    <span>Share</span>
                  </>
                )}
              </button>
            </div>
          )}

          {activeCategoryInfo ? (
            <div className="flex items-center gap-3.5 sm:gap-4 mb-2.5">
              <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-2xl overflow-hidden bg-white/15 ring-2 ring-white/25 shrink-0 shadow-md">
                <ResilientImage
                  src={activeSubCategoryObj?.image || activeCategoryInfo.image}
                  alt={activeSubCategoryObj?.name || activeCategoryInfo.name}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <p
                  className={`text-[10.5px] sm:text-[11px] font-bold uppercase tracking-widest mb-1 ${
                    isBlackFriday ? 'text-[#FACC15]' : 'text-blue-200'
                  }`}
                >
                  {activeSubCategoryObj
                    ? `${activeCategoryInfo.name} · Section`
                    : isBlackFriday
                      ? 'Black Friday Department'
                      : 'Official Department'}
                </p>
                <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight text-balance leading-tight">
                  {searchQuery.trim()
                    ? `Search: "${searchQuery.trim()}"`
                    : activeSubCategoryObj
                      ? activeSubCategoryObj.name
                      : activeCategoryInfo.name}
                </h1>
              </div>
            </div>
          ) : (
            <>
              <p
                className={`text-[11px] font-bold uppercase tracking-widest mb-2 ${
                  isBlackFriday ? 'text-[#FACC15]' : 'text-blue-200'
                }`}
              >
                {isBlackFriday ? 'Black Friday Directory' : 'Marketplace Directory'}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight text-balance mb-2.5">
                {searchQuery.trim()
                  ? `Search: "${searchQuery.trim()}"`
                  : isBlackFriday
                    ? 'Black Friday Categories'
                    : 'Explore All Categories'}
              </h1>
            </>
          )}

          <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
            {activeSubCategoryObj?.subtitle
              ? activeSubCategoryObj.subtitle
              : activeCategoryInfo
                ? activeCategoryInfo.subtitle
                : 'Browse curated departments & sub-categories of factory-sealed laptops, studio audio, flagship phones, screens, batteries, and smart wearables.'}
          </p>
          <div
            className={`mt-3.5 flex flex-wrap items-center gap-2 text-[11px] sm:text-xs tabular-nums ${
              isBlackFriday ? 'text-zinc-300' : 'text-blue-100/90'
            }`}
          >
            {!activeCategoryInfo && (
              <>
                <span>{liveCategories.length} Departments</span>
                <span aria-hidden="true">·</span>
              </>
            )}
            <span>
              {filtered.length} {filtered.length === 1 ? 'Product' : 'Products'}
            </span>
            <span aria-hidden="true">·</span>
            <span>Official Warranty</span>
            <span aria-hidden="true">·</span>
            <span>Cash on Delivery</span>
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 py-5 sm:py-8">
        {/* ALL-CATEGORIES DIRECTORY STRIP (Hidden when viewing a dedicated single category page) */}
        {!isFocusedCategory && (
          <>
            <div className="flex items-center justify-between gap-4 mb-4">
              <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
                Browse Departments
              </h2>

              <div className="hidden sm:flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Slide categories left"
                  onClick={() => scrollSlider(-1)}
                  className="w-9 h-9 rounded-full bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleCopyCategoryLink}
                  className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                    categoryLinkCopied
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  {categoryLinkCopied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>Copy Link</span>
                    </>
                  )}
                </button>
                <button
                  type="button"
                  aria-label="Slide categories right"
                  onClick={() => scrollSlider(1)}
                  className="w-9 h-9 rounded-full bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div
              ref={sliderRef}
              className="flex gap-3 overflow-x-auto py-1.5 px-0.5 mb-7 snap-x snap-mandatory scroll-smooth no-scrollbar"
            >
              {slideCategories.map((item) => {
                const isActive = selectedCategory === item.slug;
                const countLabel =
                  item.count === 1 ? '1 item' : `${item.count} items`;
                return (
                  <button
                    key={item.slug}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(item.slug);
                      setSelectedSubCategory('all');
                      onCategoryChange?.(item.slug, 'all');
                      setActiveLetter(null);
                    }}
                    className={`group shrink-0 w-[176px] sm:w-[196px] rounded-2xl p-2 text-left snap-start transition-all duration-200 cursor-pointer flex flex-col justify-between ${
                      isActive
                        ? 'bg-[#EFF6FF] ring-2 ring-[#1D4ED8] shadow-[0_12px_26px_-14px_rgba(29,78,216,0.4)]'
                        : 'bg-white ring-1 ring-slate-200/85 hover:ring-[#1D4ED8]/45 hover:-translate-y-0.5 shadow-[0_6px_18px_-14px_rgba(15,23,42,0.14)]'
                    }`}
                  >
                    <div className="relative h-[74px] w-full rounded-xl overflow-hidden bg-[#F4F8FF] mb-2.5">
                      {item.image ? (
                        <ResilientImage
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-br from-[#1D4ED8] to-[#0B1F4D] flex items-center justify-center">
                          <span className="font-display text-xs font-extrabold uppercase tracking-wider text-white/90">
                            All
                          </span>
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-950/40 via-transparent to-transparent" />
                      <span className="absolute bottom-1.5 left-2 px-2 py-0.5 rounded-full bg-white/92 backdrop-blur-xs text-[10px] font-bold text-slate-800 tabular-nums shadow-2xs">
                        {countLabel}
                      </span>
                      {isActive && (
                        <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center shadow-xs">
                          <Check className="w-3 h-3 stroke-[3]" />
                        </span>
                      )}
                    </div>
                    <div className="px-1 pb-0.5 flex items-center justify-between gap-1.5">
                      <span
                        className={`font-display text-xs sm:text-[13px] font-bold leading-snug truncate ${
                          isActive ? 'text-[#1D4ED8]' : 'text-slate-900 group-hover:text-[#1D4ED8]'
                        }`}
                      >
                        {item.name}
                      </span>
                      <ArrowRight
                        className={`w-3.5 h-3.5 shrink-0 transition-transform group-hover:translate-x-0.5 ${
                          isActive ? 'text-[#1D4ED8]' : 'text-slate-400 group-hover:text-[#1D4ED8]'
                        }`}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* FOCUSED SUB-CATEGORY STRIP (Sleek & compact on mobile, detailed showcase on larger screens) */}
        <AnimatePresence mode="wait">
          {activeCategoryInfo && activeSubCategoryTiles.length > 0 && (
            <motion.div
              key={`sub-dock-${activeCategoryInfo.slug}`}
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="mb-4 sm:mb-6"
            >
              <div className="flex items-center justify-between gap-2 mb-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <Layers className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <h3 className="font-display text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                    {activeCategoryInfo.name} Sections
                  </h3>
                </div>
                {selectedSubCategory !== 'all' && (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedSubCategory('all');
                      onCategoryChange?.(selectedCategory, 'all');
                      setActiveLetter(null);
                    }}
                    className="inline-flex items-center gap-1 px-2.5 h-7 rounded-full bg-[#F4F8FF] hover:bg-blue-100 text-[11px] font-bold text-[#1D4ED8] transition-colors cursor-pointer shrink-0"
                  >
                    <X className="w-3 h-3" />
                    <span>Show All</span>
                  </button>
                )}
              </div>

              {/* Clean Horizontal Pill/Avatar Scroller */}
              <div className="flex items-center gap-2 overflow-x-auto pb-1.5 no-scrollbar snap-x">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedSubCategory('all');
                    onCategoryChange?.(selectedCategory, 'all');
                    setActiveLetter(null);
                  }}
                  className={`shrink-0 snap-start rounded-full pl-1.5 pr-3.5 py-1.5 flex items-center gap-2 text-left transition-all cursor-pointer ${
                    selectedSubCategory === 'all'
                      ? 'bg-[#1D4ED8] text-white shadow-[0_8px_20px_-8px_rgba(29,78,216,0.65)]'
                      : 'bg-[#F4F8FF] hover:bg-blue-50 ring-1 ring-slate-200/80 text-slate-800'
                  }`}
                >
                  <span
                    className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden shrink-0 ring-1 ${
                      selectedSubCategory === 'all' ? 'ring-white/35' : 'ring-slate-200 bg-white'
                    }`}
                  >
                    <ResilientImage
                      src={activeCategoryInfo.image}
                      alt={activeCategoryInfo.name}
                      className="w-full h-full object-cover"
                    />
                  </span>
                  <span className="font-display text-xs font-bold whitespace-nowrap">
                    All ({categoryCounts[activeCategoryInfo.slug] ?? 0})
                  </span>
                </button>

                {activeSubCategoryTiles.map((sub) => {
                  const isSubActive = selectedSubCategory === sub.slug;
                  return (
                    <button
                      key={sub.slug}
                      type="button"
                      onClick={() => {
                        const next = isSubActive ? 'all' : sub.slug;
                        setSelectedSubCategory(next);
                        onCategoryChange?.(selectedCategory, next);
                        setActiveLetter(null);
                      }}
                      className={`group/sub shrink-0 snap-start rounded-full pl-1.5 pr-3.5 py-1.5 flex items-center gap-2 text-left transition-all cursor-pointer ${
                        isSubActive
                          ? 'bg-[#1D4ED8] text-white shadow-[0_8px_20px_-8px_rgba(29,78,216,0.65)]'
                          : 'bg-[#F4F8FF] hover:bg-blue-50 ring-1 ring-slate-200/80 hover:ring-[#1D4ED8]/45 text-slate-800'
                      }`}
                    >
                      <span
                        className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full overflow-hidden shrink-0 ring-1 ${
                          isSubActive ? 'ring-white/35' : 'ring-slate-200 bg-white'
                        }`}
                      >
                        <ResilientImage
                          src={sub.image}
                          alt={sub.name}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover/sub:scale-108"
                        />
                      </span>
                      <span className="font-display text-xs font-bold whitespace-nowrap">
                        {sub.name}
                      </span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold tabular-nums ${
                          isSubActive
                            ? 'bg-white/20 text-white'
                            : 'bg-white text-[#1D4ED8]'
                        }`}
                      >
                        {sub.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* QUICK SCOPED BRAND FILTER PILLS FOR THIS CATEGORY */}
        {isFocusedCategory && scopedBrands.length > 1 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 mb-4 no-scrollbar">
            <button
              type="button"
              onClick={() => setSelectedBrands([])}
              className={`px-3 h-8 rounded-full text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                selectedBrands.length === 0
                  ? 'bg-slate-900 text-white'
                  : 'bg-white ring-1 ring-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              All Brands
            </button>
            {scopedBrands.map((brand) => {
              const active = selectedBrands.includes(brand.name);
              return (
                <button
                  key={brand.name}
                  type="button"
                  onClick={() => toggleBrand(brand.name)}
                  className={`px-3 h-8 rounded-full text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-white ring-1 ring-slate-200 text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                  }`}
                >
                  {brand.name}
                </button>
              );
            })}
          </div>
        )}

      {/* CLEAN SETTINGS & FILTER BAR */}
      <div className="bg-[#F4F8FF] rounded-2xl p-3.5 sm:p-4 mb-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSettingsOpen((prev) => !prev)}
              className={`inline-flex items-center gap-2 h-9 px-4 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
                settingsOpen || activeFilterCount > 0
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-white text-slate-800 shadow-xs hover:bg-slate-100'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Settings</span>
              {activeFilterCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold tabular-nums">
                  {activeFilterCount}
                </span>
              )}
            </button>

            <span className="text-xs font-medium text-slate-500 tabular-nums">
              {filtered.length} {filtered.length === 1 ? 'product' : 'products'}
            </span>

            {(activeFilterCount > 0 || activeLetter || searchQuery.trim()) && (
              <button
                type="button"
                onClick={resetFilters}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <CustomSelect
            ariaLabel="Sort products"
            sheetKicker="Directory Order"
            sheetTitle="Sort Products"
            icon={<ArrowUpDown className="w-3.5 h-3.5" />}
            value={sortBy}
            onChange={(val) =>
              setSortBy(val as 'alpha' | 'price-asc' | 'price-desc' | 'rating')
            }
            options={[
              { value: 'alpha', label: 'A – Z Directory', description: 'Grouped alphabetically by department' },
              { value: 'price-asc', label: 'Price: Low to High', description: 'Most affordable options first' },
              { value: 'price-desc', label: 'Price: High to Low', description: 'Flagship premium gear first' },
              { value: 'rating', label: 'Top Rated', description: 'Highest customer review scores' },
            ]}
            className="h-9 px-3.5 rounded-xl bg-white shadow-xs hover:bg-slate-50 text-xs font-semibold text-slate-700"
          />
        </div>

        {/* Expandable Settings Panel */}
        {settingsOpen && (
          <div className="pt-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Brands */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Brands
              </p>
              <div className="flex flex-wrap gap-1.5">
                {scopedBrands.map((brand) => {
                  const active = selectedBrands.includes(brand.name);
                  return (
                    <button
                      key={brand.name}
                      type="button"
                      onClick={() => toggleBrand(brand.name)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-white text-slate-700 shadow-xs hover:text-[#1D4ED8]'
                      }`}
                    >
                      {brand.name}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Max Price */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Max Price
                </p>
                <span className="text-xs font-bold text-[#1D4ED8] tabular-nums">
                  {formatFCFA(maxPrice)}
                </span>
              </div>
              <input
                type="range"
                min={100}
                max={2000}
                step={50}
                value={maxPrice}
                onChange={(e) => setMaxPrice(Number(e.target.value))}
                className="w-full accent-[#1D4ED8] cursor-pointer"
              />
            </div>

            {/* Min Rating */}
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Minimum Rating
              </p>
              <div className="flex gap-1.5">
                {[0, 4.7, 4.9].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setMinRating(r)}
                    className={`flex-1 py-1.5 px-2 rounded-lg text-xs font-semibold flex items-center justify-center gap-1 cursor-pointer transition-colors ${
                      minRating === r
                        ? 'bg-[#1D4ED8] text-white'
                        : 'bg-white text-slate-700 shadow-xs'
                    }`}
                  >
                    {r === 0 ? (
                      <span>Any</span>
                    ) : (
                      <>
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        <span className="tabular-nums">{r}+</span>
                      </>
                    )}
                  </button>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div className="flex items-center justify-between sm:justify-start sm:gap-4">
              <span className="text-xs font-semibold text-slate-800">In Stock Only</span>
              <button
                type="button"
                role="switch"
                aria-checked={inStockOnly}
                onClick={() => setInStockOnly((prev) => !prev)}
                className={`w-10 h-5 rounded-full transition-colors p-0.5 cursor-pointer ${
                  inStockOnly ? 'bg-[#1D4ED8]' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                    inStockOnly ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            </div>
          </div>
        )}

        {/* A–Z Letter Quick Jump Bar (All-Categories Directory mode only) */}
        {sortBy === 'alpha' && !isFocusedCategory && activeLettersList.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1 no-scrollbar">
            <button
              type="button"
              onClick={() => jumpToCategoryLetter(null)}
              className={`px-3 h-8 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                activeLetter === null
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-white text-slate-600 hover:text-[#1D4ED8]'
              }`}
            >
              A – Z
            </button>
            {activeLettersList.map(({ letter, count }) => (
              <button
                key={letter}
                type="button"
                onClick={() => jumpToCategoryLetter(letter)}
                className={`min-w-[32px] px-2.5 h-8 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                  activeLetter === letter
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-white text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]'
                }`}
                title={`Jump to ${letter} (${count})`}
              >
                {letter}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* RESULTS AREA */}
      <div id="category-directory-top" className="scroll-mt-24" />
      {isGridLoading ? (
        <div className="pt-2">
          <ProductGridSkeleton count={8} />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#F4F8FF] rounded-3xl p-12 text-center">
          <p className="font-display text-base font-bold text-slate-900">
            {activeSubCategoryObj
              ? `No products in "${activeSubCategoryObj.name}" yet`
              : 'No products match your settings'}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {activeSubCategoryObj && activeCategoryInfo
              ? `New ${activeSubCategoryObj.name.toLowerCase()} items in ${activeCategoryInfo.name} will appear right here as soon as they are added.`
              : 'Try adjusting your price range, brand selection, or category.'}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
            {activeSubCategoryObj && activeCategoryInfo && (
              <button
                type="button"
                onClick={() => {
                  setSelectedSubCategory('all');
                  onCategoryChange?.(selectedCategory, 'all');
                }}
                className="px-5 h-9 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
              >
                View All {activeCategoryInfo.name}
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className={`px-5 h-9 rounded-xl text-xs font-semibold cursor-pointer ${
                activeSubCategoryObj
                  ? 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  : 'bg-[#1D4ED8] text-white'
              }`}
            >
              Reset Settings
            </button>
          </div>
        </div>
      ) : isFocusedCategory ? (
        /* DEDICATED SINGLE-CATEGORY PRODUCT GRID (Clean 2-column mobile & up to 4-column desktop storefront) */
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {filtered.map((product) => (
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
      ) : sortBy === 'alpha' && selectedCategory === 'all' ? (
        /* CLEAN EDITORIAL CATEGORY DIRECTORY (All categories flow cleanly with A–Z jump anchors, zero clunky letter boxes) */
        <div className="space-y-12">
          {categoryLetterGroups.map(([letter, entries], idx) => (
            <section
              key={letter}
              id={`cat-letter-${letter}`}
              className={`space-y-12 scroll-mt-24 ${idx > 0 ? 'pt-2' : ''}`}
            >
              {entries.map(({ category, products }) => (
                <div key={category.slug} className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className="w-12 h-12 rounded-2xl overflow-hidden bg-[#F4F8FF] ring-1 ring-slate-200/80 shrink-0 shadow-2xs">
                        <ResilientImage
                          src={category.image}
                          alt={category.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="font-display text-base sm:text-xl font-extrabold text-slate-900 tracking-tight truncate">
                            {category.name}
                          </h2>
                          <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-bold tabular-nums shrink-0">
                            {products.length} {products.length === 1 ? 'item' : 'items'}
                          </span>
                        </div>
                        {category.subtitle &&
                          category.subtitle.trim().length >= 6 &&
                          !/^(hey|test|todo|none|n\/a)$/i.test(category.subtitle.trim()) && (
                            <p className="text-xs text-slate-500 truncate mt-0.5">{category.subtitle}</p>
                          )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedCategory(category.slug);
                        setSelectedSubCategory('all');
                        onCategoryChange?.(category.slug, 'all');
                        setActiveLetter(null);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#F4F8FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Explore {category.name.split(' ')[0]}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Quick-Jump Sub-Category Chips right inside All Categories Directory */}
                  {category.subCategories && category.subCategories.length > 0 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar -mt-1">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
                        Sections:
                      </span>
                      {category.subCategories.map((sub) => (
                        <button
                          key={sub.slug}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(category.slug);
                            setSelectedSubCategory(sub.slug);
                            onCategoryChange?.(category.slug, sub.slug);
                            setActiveLetter(null);
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }}
                          className="shrink-0 inline-flex items-center gap-1.5 pl-1.5 pr-3 py-1 rounded-full bg-[#F4F8FF] hover:bg-[#1D4ED8] ring-1 ring-blue-100 hover:ring-[#1D4ED8] text-xs font-semibold text-slate-700 hover:text-white transition-all cursor-pointer"
                        >
                          {sub.image && (
                            <span className="w-5 h-5 rounded-full overflow-hidden bg-white ring-1 ring-blue-100 shrink-0">
                              <ResilientImage
                                src={sub.image}
                                alt={sub.name}
                                className="w-full h-full object-cover"
                              />
                            </span>
                          )}
                          <span>{sub.name}</span>
                          <ArrowRight className="w-3 h-3 opacity-60" />
                        </button>
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                    {products.map((product) => (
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
                </div>
              ))}
            </section>
          ))}
        </div>
      ) : sortBy === 'alpha' ? (
        /* FOCUSED CATEGORY VIEW: CLEAN EDITORIAL BRAND SECTIONS (No bulky letter boxes) */
        <div className="space-y-12">
          {focusedBrandLetterGroups.map(([letter, entries], idx) => (
            <section
              key={letter}
              id={`cat-brand-letter-${letter}`}
              className={`space-y-12 scroll-mt-24 ${idx > 0 ? 'pt-2' : ''}`}
            >
              {entries.map(({ brand, products }) => (
                <div key={brand.name} className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0">
                      <BrandMark brand={brand.name} className="text-lg sm:text-xl text-slate-900" />
                      <VerifiedBadge />
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-bold tabular-nums">
                        {products.length} {products.length === 1 ? 'item' : 'items'}
                      </span>
                      <span className="hidden md:inline text-xs text-slate-500 truncate">
                        {brand.tagline}
                      </span>
                    </div>

                    {onSelectBrand && (
                      <button
                        type="button"
                        onClick={() => onSelectBrand(brand.name)}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#F4F8FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <span>Visit Store</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                    {products.map((product) => (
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
                </div>
              ))}
            </section>
          ))}
        </div>
      ) : (
        /* SORTED FLAT GRID (Price / Rating) */
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5">
          {filtered.map((product) => (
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
      )}
      </div>
    </div>
  );
};

// ======================================================
// 2. ALL BRANDS DIRECTORY PAGE (Colorful Sliding Brand Strip + Settings + A–Z Letter Headers Listing Products)
// ======================================================
interface BrandsDirectoryProps extends SharedPageProps {
  searchQuery: string;
  onClearSearch: () => void;
  onSelectBrand: (brand: BrandName) => void;
  onBackHome: () => void;
}

export const BrandsDirectoryPage: React.FC<BrandsDirectoryProps> = ({
  products,
  brands,
  categories,
  searchQuery,
  onClearSearch,
  onSelectBrand,
  wishlistIds,
  justAddedId,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
}) => {
  const catalogProducts = products ?? PRODUCTS;
  const liveBrands = brands ?? BRANDS;
  const liveCategories = categories ?? CATEGORIES;
  const [selectedBrandFilter, setSelectedBrandFilter] = useState<'all' | BrandName>('all');
  const [catFilter, setCatFilter] = useState<'all' | CategorySlug>('all');
  const [activeLetter, setActiveLetter] = useState<string | null>(null);

  const brandSliderRef = useRef<HTMLDivElement>(null);

  const alphaBrands = useMemo(
    () =>
      [...liveBrands]
        .filter((b) => catalogProducts.some((p) => p.brand === b.name))
        .sort((a, b) => a.name.localeCompare(b.name)),
    [liveBrands, catalogProducts]
  );

  // Build A–Z letter groups where each letter contains its matching Brands and each Brand lists its products
  const letterBrandGroups = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const map = new Map<string, { brand: BrandInfo; products: Product[] }[]>();

    for (const brand of alphaBrands) {
      if (selectedBrandFilter !== 'all' && brand.name !== selectedBrandFilter) continue;

      const brandProducts = catalogProducts.filter((p) => {
        if (p.brand !== brand.name) return false;
        if (catFilter !== 'all' && p.category !== catFilter) return false;
        if (
          q &&
          !brand.name.toLowerCase().includes(q) &&
          !p.name.toLowerCase().includes(q) &&
          !p.categoryName.toLowerCase().includes(q)
        ) {
          return false;
        }
        return true;
      }).sort((a, b) => a.name.localeCompare(b.name));

      const brandNameMatchesQuery = !q || brand.name.toLowerCase().includes(q);
      // Show newly added custom brands even before their first product is added (when no category filter excludes them)
      if (brandProducts.length === 0 && (catFilter !== 'all' || !brandNameMatchesQuery)) continue;

      const letter = brand.name.charAt(0).toUpperCase();
      const entry = { brand, products: brandProducts };
      const existing = map.get(letter);
      if (existing) existing.push(entry);
      else map.set(letter, [entry]);
    }

    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [alphaBrands, catalogProducts, selectedBrandFilter, catFilter, searchQuery]);

  const jumpToBrandLetter = (letter: string | null) => {
    setActiveLetter(letter);
    if (!letter) {
      document.getElementById('brands-directory-top')?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
      return;
    }
    document.getElementById(`brand-letter-${letter}`)?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  };

  const scrollBrandSlider = (dir: -1 | 1) => {
    brandSliderRef.current?.scrollBy({ left: dir * 320, behavior: 'smooth' });
  };

  const brandsHeroImages = useMemo<HeroSlideImage[]>(
    () =>
      buildLiveProductHeroSlides(catalogProducts, {
        maxSlides: 6,
      }),
    [catalogProducts]
  );

  return (
    <div>
      {/* FULL-BLEED EDGE-TO-EDGE OFFICIAL BRANDS HERO BANNER (Zoom-Blur-In transition) */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={brandsHeroImages}
          transitionStyle="zoom-blur-in"
          intervalMs={5000}
          scrimClassName="bg-gradient-to-r from-[#0B1F4D]/88 via-[#0B1F4D]/72 to-[#0B1F4D]/45"
        />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 py-10 sm:py-13">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200">
              Verified Flagship Stores
            </p>
            <ShareLinkButton route={{ view: 'brands' }} label="Copy Page Link" variant="glass" />
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white tracking-tight text-balance mb-2.5">
            {searchQuery.trim()
              ? `Brands matching "${searchQuery.trim()}"`
              : 'Official Brand Stores'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 max-w-xl leading-relaxed">
            Shop factory-sealed gear directly from {liveBrands.length} authorized global tech, audio, display, and lifestyle brands with full official warranty.
          </p>
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-blue-100/90 tabular-nums">
            <span>{liveBrands.length} Verified Brands</span>
            <span aria-hidden="true">·</span>
            <span>{catalogProducts.length} Official Products</span>
            <span aria-hidden="true">·</span>
            <span>100% Authentic Guarantee</span>
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-7 sm:py-9">
        {/* Clean Slider Header */}
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900 tracking-tight">
            Browse Brands
          </h2>

          <div className="hidden sm:flex items-center gap-2">
            <button
              type="button"
              aria-label="Slide brands left"
              onClick={() => scrollBrandSlider(-1)}
              className="w-9 h-9 rounded-full bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Slide brands right"
              onClick={() => scrollBrandSlider(1)}
              className="w-9 h-9 rounded-full bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

      {/* REFINED COHESIVE BRAND STRIP (Clean studio tiles, zero garish rainbow clash or clipped rings) */}
      <div
        ref={brandSliderRef}
        className="flex gap-3 overflow-x-auto py-1.5 px-0.5 mb-7 snap-x snap-mandatory scroll-smooth no-scrollbar"
      >
        <button
          type="button"
          onClick={() => {
            setSelectedBrandFilter('all');
            setActiveLetter(null);
          }}
          className={`shrink-0 w-[166px] sm:w-[184px] h-[86px] rounded-2xl px-4 py-3 text-left flex flex-col justify-between snap-start transition-all duration-200 cursor-pointer ${
            selectedBrandFilter === 'all'
              ? 'bg-gradient-to-br from-[#1D4ED8] to-[#0B1F4D] text-white shadow-[0_14px_28px_-12px_rgba(29,78,216,0.5)]'
              : 'bg-white text-slate-900 ring-1 ring-slate-200/85 hover:ring-[#1D4ED8]/45 hover:-translate-y-0.5 shadow-[0_6px_18px_-14px_rgba(15,23,42,0.14)]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[10px] font-bold uppercase tracking-wider tabular-nums ${
                selectedBrandFilter === 'all' ? 'text-blue-100' : 'text-slate-400'
              }`}
            >
              {liveBrands.length} Official Brands
            </span>
            {selectedBrandFilter === 'all' && (
              <span className="w-4 h-4 rounded-full bg-white text-[#1D4ED8] flex items-center justify-center shrink-0">
                <Check className="w-2.5 h-2.5 stroke-[3]" />
              </span>
            )}
          </div>
          <span className="font-display text-sm sm:text-[15px] font-extrabold tracking-tight">
            All Brands
          </span>
        </button>

        {alphaBrands.map((brand) => {
          const isActive = selectedBrandFilter === brand.name;
          const count = catalogProducts.filter((p) => p.brand === brand.name).length;
          const countLabel =
            count === 0 ? 'Official Store' : count === 1 ? '1 item' : `${count} items`;
          return (
            <button
              key={brand.name}
              type="button"
              onClick={() => {
                setSelectedBrandFilter(isActive ? 'all' : brand.name);
                setActiveLetter(null);
              }}
              className={`group shrink-0 w-[166px] sm:w-[184px] h-[86px] rounded-2xl px-4 py-3 text-left flex flex-col justify-between snap-start transition-all duration-200 cursor-pointer ${
                isActive
                  ? 'bg-gradient-to-br from-[#1D4ED8] to-[#0B1F4D] text-white shadow-[0_14px_28px_-12px_rgba(29,78,216,0.5)]'
                  : 'bg-white text-slate-900 ring-1 ring-slate-200/85 hover:ring-[#1D4ED8]/45 hover:-translate-y-0.5 shadow-[0_6px_18px_-14px_rgba(15,23,42,0.14)]'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`text-[10px] font-semibold tabular-nums ${
                    isActive ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {countLabel}
                </span>
                {isActive && (
                  <span className="w-4 h-4 rounded-full bg-white text-[#1D4ED8] flex items-center justify-center shrink-0">
                    <Check className="w-2.5 h-2.5 stroke-[3]" />
                  </span>
                )}
              </div>
              <BrandMark
                brand={brand.name}
                className={`text-base sm:text-[17px] transition-colors ${
                  isActive ? 'text-white' : 'text-slate-900 group-hover:text-[#1D4ED8]'
                }`}
              />
            </button>
          );
        })}
      </div>

      {/* CLEAN SETTINGS BAR + A–Z INDEX */}
      <div className="bg-[#F4F8FF] rounded-2xl p-3.5 sm:p-4 mb-8 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Category Filter Select */}
          <div className="flex items-center gap-2.5">
            <CustomSelect
              ariaLabel="Filter brands by category"
              sheetKicker="Department Filter"
              sheetTitle="Filter by Category"
              value={catFilter}
              onChange={(val) => setCatFilter(val as 'all' | CategorySlug)}
              options={[
                { value: 'all', label: 'All Categories', description: 'Show every official department' },
                ...liveCategories.map((c) => ({
                  value: c.slug,
                  label: c.name,
                  description: c.subtitle,
                })),
              ]}
              className="h-9 px-3.5 rounded-xl bg-white shadow-xs hover:bg-slate-50 text-xs font-semibold text-slate-700"
              align="left"
            />

            {(selectedBrandFilter !== 'all' || catFilter !== 'all' || searchQuery || activeLetter) && (
              <button
                type="button"
                onClick={() => {
                  setSelectedBrandFilter('all');
                  setCatFilter('all');
                  onClearSearch();
                  setActiveLetter(null);
                }}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>

          <span className="text-xs font-medium text-slate-500 tabular-nums">
            {letterBrandGroups.reduce((sum, [, entries]) => sum + entries.length, 0)} official brands
          </span>
        </div>

        {/* A–Z Letter Quick Jump (Smooth-scrolls to letter while keeping ALL letters visible) */}
        {letterBrandGroups.length > 0 && (
          <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
            <button
              type="button"
              onClick={() => jumpToBrandLetter(null)}
              className={`px-3 h-8 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                activeLetter === null
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-white text-slate-600 hover:text-[#1D4ED8]'
              }`}
            >
              A – Z
            </button>
            {letterBrandGroups.map(([letter]) => (
              <button
                key={letter}
                type="button"
                onClick={() => jumpToBrandLetter(letter)}
                className={`min-w-[32px] px-2.5 h-8 rounded-lg text-xs font-bold shrink-0 transition-colors cursor-pointer ${
                  activeLetter === letter
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-white text-slate-700 hover:bg-blue-50 hover:text-[#1D4ED8]'
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* CLEAN EDITORIAL BRAND SHOWCASE SHELVES (A–Z jump anchors preserved, zero clunky letter boxes) */}
      <div id="brands-directory-top" className="scroll-mt-24" />
      {letterBrandGroups.length === 0 ? (
        <div className="bg-[#F4F8FF] rounded-3xl p-12 text-center">
          <p className="font-display text-base font-bold text-slate-900">
            No matching brands or products found
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedBrandFilter('all');
              setCatFilter('all');
              onClearSearch();
              setActiveLetter(null);
            }}
            className="mt-4 px-5 h-9 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
          >
            Show All Brands
          </button>
        </div>
      ) : (
        <div className="space-y-12">
          {letterBrandGroups.map(([letter, entries], idx) => (
            <section
              key={letter}
              id={`brand-letter-${letter}`}
              className={`space-y-12 scroll-mt-24 ${idx > 0 ? 'pt-2' : ''}`}
            >
              {entries.map(({ brand, products }) => (
                <div key={brand.name} className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 border-b border-slate-100">
                    <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 min-w-0">
                      <BrandMark brand={brand.name} className="text-lg sm:text-xl text-slate-900" />
                      <VerifiedBadge />
                      <span className="px-2.5 py-0.5 rounded-full bg-[#EFF6FF] text-[#1D4ED8] text-[11px] font-bold tabular-nums">
                        {products.length === 0
                          ? 'New Store'
                          : products.length === 1
                            ? '1 item'
                            : `${products.length} items`}
                      </span>
                      <span className="hidden md:inline text-xs text-slate-500 truncate">
                        {brand.tagline}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectBrand(brand.name)}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full bg-[#F4F8FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <span>Visit Store</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {products.length > 0 ? (
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                      {products.map((product) => (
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
                  ) : (
                    <div className="rounded-2xl bg-[#F8FAFF] border border-slate-100 px-5 py-6 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-slate-500">
                        Official <strong className="text-slate-800">{brand.name}</strong> storefront is live — new arrivals coming soon.
                      </p>
                      <button
                        type="button"
                        onClick={() => onSelectBrand(brand.name)}
                        className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Open Brand Page
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </section>
          ))}
        </div>
      )}
      </div>
    </div>
  );
};

// ======================================================
// 3. DEDICATED BRAND STOREFRONT PAGE
// ======================================================
interface BrandStorefrontProps extends SharedPageProps {
  brandName: BrandName;
  onBackBrands: () => void;
}

export const BrandStorefrontPage: React.FC<BrandStorefrontProps> = ({
  products,
  brands,
  categories,
  brandName,
  onBackBrands,
  wishlistIds,
  justAddedId,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
}) => {
  const catalogProducts = products ?? PRODUCTS;
  const liveBrands = brands ?? BRANDS;
  const liveCategories = categories ?? CATEGORIES;
  const brand =
    liveBrands.find((b) => b.name.toLowerCase() === brandName.toLowerCase()) ||
    liveBrands[0] || {
      name: brandName,
      tagline: `Official ${brandName} Storefront`,
      description: `Shop verified factory-sealed ${brandName} products with official warranty.`,
      heroGradient: 'from-[#0F2A6B] via-[#1D4ED8] to-[#3B82F6]',
      accentColor: '#1D4ED8',
      founded: 'Official Flagship Store',
      productCount: 0,
    };
  const [catFilter, setCatFilter] = useState<'all' | CategorySlug>('all');

  const brandProducts = useMemo(() => {
    const all = catalogProducts.filter((p) => p.brand === brand.name);
    return catFilter === 'all' ? all : all.filter((p) => p.category === catFilter);
  }, [brand.name, catFilter, catalogProducts]);

  const availableCats = useMemo(() => {
    const slugs = new Set(catalogProducts.filter((p) => p.brand === brand.name).map((p) => p.category));
    return liveCategories.filter((c) => slugs.has(c.slug));
  }, [brand.name, catalogProducts, liveCategories]);

  const brandMoreToLove = useMemo(() => {
    const others = catalogProducts.filter((p) => p.brand !== brand.name);
    const inStock = others.filter((p) => p.inStock && p.stockCount > 0);
    const rest = others.filter((p) => !p.inStock || p.stockCount <= 0);
    return [...inStock, ...rest].slice(0, 24);
  }, [brand.name, catalogProducts]);

  const brandStoreHeroImages = useMemo<HeroSlideImage[]>(
    () =>
      buildLiveProductHeroSlides(catalogProducts, {
        maxSlides: 6,
        preferredFilter: (p) => p.brand.toLowerCase() === brand.name.toLowerCase(),
      }),
    [brand.name, catalogProducts]
  );

  const [brandLinkCopied, setBrandLinkCopied] = useState(false);

  const brandPalette = useMemo(
    () =>
      resolveBrandSignaturePalette(brand.name, {
        brandAccentColor: brand.accentColor,
      }),
    [brand.name, brand.accentColor]
  );

  const handleCopyBrandLink = async () => {
    const url = getShareableStorefrontUrl({ view: 'brand-store', brand: brand.name });
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setBrandLinkCopied(true);
      setTimeout(() => setBrandLinkCopied(false), 2000);
    }
  };

  return (
    <div>
      {/* Full-Bleed Edge-to-Edge Brand Hero Banner (Flip-3D transition + Signature Brand Color) */}
      <section
        style={{ backgroundColor: brandPalette.darkHex }}
        className="relative w-full overflow-hidden text-white"
      >
        <div
          aria-hidden="true"
          style={{
            background: `linear-gradient(90deg, ${brandPalette.accentHex}, ${brandPalette.primaryHex})`,
          }}
          className="h-1 w-full relative z-20"
        />
        <HeroBackdropSlider
          images={brandStoreHeroImages}
          transitionStyle="flip-3d"
          intervalMs={4800}
          scrimClassName="bg-black/45"
        />
        <div
          aria-hidden="true"
          style={{
            background: `linear-gradient(90deg, ${hexWithAlpha(
              brandPalette.darkHex,
              0.9
            )} 0%, ${hexWithAlpha(brandPalette.primaryHex, 0.45)} 55%, transparent 100%)`,
          }}
          className="absolute inset-0 pointer-events-none"
        />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 py-9 sm:py-12">
          <div className="flex items-center justify-between gap-3 mb-5">
            <button
              type="button"
              onClick={onBackBrands}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/85 hover:text-white cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>All Official Brands</span>
            </button>

            <button
              type="button"
              onClick={handleCopyBrandLink}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold backdrop-blur-sm transition-colors cursor-pointer ${
                brandLinkCopied
                  ? 'bg-emerald-500/90 text-white'
                  : 'bg-white/15 hover:bg-white/25 text-white border border-white/20'
              }`}
            >
              {brandLinkCopied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Link Copied</span>
                </>
              ) : (
                <>
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Copy Store Link</span>
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3 mb-3">
            <BrandMark brand={brand.name} className="text-2xl sm:text-3xl text-white" />
            <span className="px-2.5 py-0.5 rounded-md bg-white/15 text-[11px] font-semibold">
              {brand.founded}
            </span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white mb-2">
            {brand.tagline}
          </h1>
          <p className="text-xs sm:text-sm text-slate-200 max-w-2xl leading-relaxed">
            {brand.description}
          </p>
        </div>
      </section>

      <section
        style={{
          background: `linear-gradient(180deg, ${brandPalette.darkHex} 0%, ${hexWithAlpha(
            brandPalette.primaryHex,
            0.16
          )} 36%, #ffffff 100%)`,
        }}
        className="w-full py-8"
      >
        <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6">
          {/* Category Filter Tabs inside Brand Storefront */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
              <button
                type="button"
                onClick={() => setCatFilter('all')}
                style={
                  catFilter === 'all'
                    ? { backgroundColor: brandPalette.primaryHex }
                    : undefined
                }
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap ${
                  catFilter === 'all'
                    ? 'text-white shadow-sm ring-1 ring-white/25'
                    : 'bg-white/12 text-white hover:bg-white/20 ring-1 ring-white/15'
                }`}
              >
                All {brand.name} ({catalogProducts.filter((p) => p.brand === brand.name).length})
              </button>
              {availableCats.map((cat) => (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setCatFilter(cat.slug)}
                  style={
                    catFilter === cat.slug
                      ? { backgroundColor: brandPalette.primaryHex }
                      : undefined
                  }
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold cursor-pointer whitespace-nowrap ${
                    catFilter === cat.slug
                      ? 'text-white shadow-sm ring-1 ring-white/25'
                      : 'bg-white/12 text-white hover:bg-white/20 ring-1 ring-white/15'
                  }`}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {brandProducts.map((product) => (
              <CatalogProductCard
                key={product.id}
                product={product}
                brandTheme={brandPalette}
                isWishlisted={wishlistIds.includes(product.id)}
                justAdded={justAddedId === product.id}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
                onOpenProduct={onOpenProduct}
              />
            ))}
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pb-8">

        {/* More to Love — 24 Products Across Other Brands */}
        {brandMoreToLove.length > 0 && (
          <section className="mt-14 pt-10 border-t border-slate-100">
            <div className="flex items-end justify-between gap-3 mb-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                  More to Love
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  Explore More From Our Official Storefront
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-400 tabular-nums">
                {brandMoreToLove.length} picks
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {brandMoreToLove.map((product) => (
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
      </div>
    </div>
  );
};

// ======================================================
// 4. HOT DEALS PAGE (With Live Countdown Timer)
// ======================================================
interface HotDealsPageProps extends SharedPageProps {
  onBackHome: () => void;
}

export const HotDealsPage: React.FC<HotDealsPageProps> = ({
  products,
  onBackHome,
  wishlistIds,
  justAddedId,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  activeSeasonalEvent = null,
}) => {
  const isBlackFriday = activeSeasonalEvent === 'black_friday';
  const catalogProducts = products ?? PRODUCTS;
  const [minDiscount, setMinDiscount] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'discount' | 'price-asc' | 'price-desc'>('discount');
  const [secondsLeft, setSecondsLeft] = useState(5 * 3600 + 42 * 60 + 19);

  useEffect(() => {
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 5 * 3600));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const hh = String(Math.floor(secondsLeft / 3600)).padStart(2, '0');
  const mm = String(Math.floor((secondsLeft % 3600) / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');

  const deals = useMemo(() => {
    const list = catalogProducts.filter(
      (p) =>
        p.allocation === 'hot_deal' &&
        p.isHotDeal &&
        (p.discountPercent || 0) >= minDiscount
    );
    if (sortBy === 'discount') {
      list.sort((a, b) => (b.discountPercent || 0) - (a.discountPercent || 0));
    } else if (sortBy === 'price-asc') {
      list.sort((a, b) => a.price - b.price);
    } else {
      list.sort((a, b) => b.price - a.price);
    }
    return list;
  }, [catalogProducts, minDiscount, sortBy]);

  const hotDealsHeroImages = useMemo<HeroSlideImage[]>(
    () =>
      buildLiveProductHeroSlides(catalogProducts, {
        maxSlides: 8,
        preferredFilter: (p) => p.allocation === 'hot_deal' && p.isHotDeal,
      }),
    [catalogProducts]
  );

  return (
    <div>
      {/* Full-Bleed Edge-to-Edge Flash Sale Hero Banner (Diagonal-Swoop transition) */}
      <section
        className={`relative w-full overflow-hidden text-white ${
          isBlackFriday
            ? 'bg-[#050507] border-b border-[#FACC15]/30'
            : 'bg-[#0B1F4D]'
        }`}
      >
        <HeroBackdropSlider
          images={hotDealsHeroImages}
          transitionStyle="diagonal-swoop"
          intervalMs={4400}
          scrimClassName={
            isBlackFriday
              ? 'bg-gradient-to-r from-[#050507]/94 via-[#09090B]/74 to-transparent'
              : 'bg-gradient-to-r from-[#0B1F4D]/72 via-[#1E3A8A]/32 to-transparent'
          }
        />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 py-9 sm:py-11">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <button
              type="button"
              onClick={onBackHome}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                isBlackFriday
                  ? 'text-[#FACC15] hover:text-white'
                  : 'text-rose-100 hover:text-white'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <ShareLinkButton route={{ view: 'hot-deals' }} label="Copy Deals Link" variant="glass" />
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider mb-1.5 ${
                  isBlackFriday ? 'text-[#FACC15]' : 'text-rose-100'
                }`}
              >
                <Flame className="w-4 h-4" />
                {isBlackFriday ? 'Black Friday Mega Event' : 'Limited Flash Deals'}
              </span>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold">
                {isBlackFriday ? (
                  <>
                    Black Friday <span className="text-[#FACC15]">Hot Deals</span>
                  </>
                ) : (
                  'Hot Deals Markdown Event'
                )}
              </h1>
              <p
                className={`text-xs sm:text-sm mt-1.5 ${
                  isBlackFriday ? 'text-zinc-300' : 'text-rose-100'
                }`}
              >
                {isBlackFriday
                  ? 'Massive Black Friday price drops across official Apple, Samsung, JBL, Sony & Lenovo gear.'
                  : 'Save up to 32% on official Apple, Samsung, JBL, Sony & Lenovo gear.'}
              </p>
            </div>

            <div
              className={`backdrop-blur-xs rounded-2xl px-6 py-3.5 text-center shrink-0 ${
                isBlackFriday
                  ? 'bg-black/80 border border-[#FACC15]/45 shadow-[0_12px_30px_-10px_rgba(250,204,21,0.28)]'
                  : 'bg-slate-950/45'
              }`}
            >
              <span
                className={`text-[10px] uppercase tracking-wider flex items-center justify-center gap-1 mb-1 ${
                  isBlackFriday ? 'text-[#FACC15] font-bold' : 'text-rose-200'
                }`}
              >
                <Clock className="w-3 h-3" />
                {isBlackFriday ? 'Black Friday Ends In' : 'Ends In'}
              </span>
              <span
                className={`font-mono text-2xl font-bold tabular-nums tracking-wider ${
                  isBlackFriday ? 'text-[#FDE047]' : 'text-white'
                }`}
              >
                {hh}:{mm}:{ss}
              </span>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8">
        {/* Discount Filter & Sort */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-2">
            {[
              { label: isBlackFriday ? 'All Black Friday Deals' : 'All Hot Deals', val: 0 },
              { label: '20%+ Off', val: 20 },
              { label: '30%+ Off', val: 30 },
            ].map((tab) => (
              <button
                key={tab.val}
                type="button"
                onClick={() => setMinDiscount(tab.val)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                  minDiscount === tab.val
                    ? isBlackFriday
                      ? 'bg-[#FACC15] text-black font-extrabold'
                      : 'bg-[#E11D48] text-white'
                    : isBlackFriday
                      ? 'bg-zinc-900 text-zinc-200 hover:bg-zinc-800 border border-[#FACC15]/20'
                      : 'bg-[#F4F8FF] text-slate-700 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <CustomSelect
            ariaLabel="Sort hot deals"
            sheetKicker="Flash Deals Order"
            sheetTitle="Sort Hot Deals"
            icon={<ArrowUpDown className="w-3.5 h-3.5" />}
            value={sortBy}
            onChange={(val) => setSortBy(val as 'discount' | 'price-asc' | 'price-desc')}
            options={[
              { value: 'discount', label: 'Biggest Discount', description: 'Highest percentage savings first' },
              { value: 'price-asc', label: 'Price: Low to High', description: 'Lowest deal price first' },
              { value: 'price-desc', label: 'Price: High to Low', description: 'Premium flagship markdowns first' },
            ]}
            className="h-9 px-3.5 rounded-xl text-xs font-semibold text-slate-700 bg-[#F4F8FF] hover:bg-slate-100"
          />
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {deals.map((product) => (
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

        {/* More to Love — 24 Products */}
        {(() => {
          const dealIds = new Set(deals.map((d) => d.id));
          const moreDealsPicks = [
            ...catalogProducts.filter((p) => !dealIds.has(p.id) && p.inStock && p.stockCount > 0),
            ...catalogProducts.filter((p) => dealIds.has(p.id)),
          ].slice(0, 24);
          if (moreDealsPicks.length === 0) return null;
          return (
            <section className="mt-14 pt-10 border-t border-slate-100">
              <div className="flex items-end justify-between gap-3 mb-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                    More to Love
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                    More Great Finds You May Like
                  </h2>
                </div>
                <span className="text-xs font-semibold text-slate-400 tabular-nums">
                  {moreDealsPicks.length} picks
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {moreDealsPicks.map((product) => (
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
          );
        })()}
      </div>
    </div>
  );
};

// ======================================================
// 5. NEW ARRIVALS PAGE
// ======================================================
interface NewArrivalsPageProps extends SharedPageProps {
  onBackHome: () => void;
}

export const NewArrivalsPage: React.FC<NewArrivalsPageProps> = ({
  products,
  categories,
  onBackHome,
  wishlistIds,
  justAddedId,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onQuickView,
  activeSeasonalEvent = null,
}) => {
  const isBlackFriday = activeSeasonalEvent === 'black_friday';
  const catalogProducts = products ?? PRODUCTS;
  const liveCategories = categories ?? CATEGORIES;
  const [catFilter, setCatFilter] = useState<'all' | CategorySlug>('all');

  const arrivals = useMemo(() => {
    return catalogProducts.filter(
      (p) =>
        p.allocation === 'new_arrival' &&
        p.isNewArrival &&
        (catFilter === 'all' || p.category === catFilter)
    );
  }, [catalogProducts, catFilter]);

  const newArrivalsHeroImages = useMemo<HeroSlideImage[]>(
    () =>
      catalogProducts
        .filter((p) => p.allocation === 'new_arrival' && p.isNewArrival)
        .slice(0, 6)
        .map((p) => ({ src: p.image, alt: `${p.brand} ${p.name} New Arrival` })),
    [catalogProducts]
  );

  return (
    <div>
      {/* Full-Bleed Edge-to-Edge New Arrivals Hero Banner (Rise-Up transition) */}
      <section
        className={`relative w-full overflow-hidden text-white ${
          isBlackFriday
            ? 'bg-[#050507] border-b border-[#FACC15]/25'
            : 'bg-[#0B1F4D]'
        }`}
      >
        <HeroBackdropSlider
          images={newArrivalsHeroImages}
          transitionStyle="rise-up"
          intervalMs={4700}
          scrimClassName={
            isBlackFriday
              ? 'bg-gradient-to-r from-[#050507]/90 via-[#09090B]/65 to-transparent'
              : 'bg-gradient-to-r from-[#0B1F4D]/68 via-[#1E3A8A]/28 to-transparent'
          }
        />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 py-9 sm:py-11">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <button
              type="button"
              onClick={onBackHome}
              className={`inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer ${
                isBlackFriday ? 'text-[#FACC15] hover:text-white' : 'text-blue-200 hover:text-white'
              }`}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <ShareLinkButton route={{ view: 'new-arrivals' }} label="Copy Page Link" variant="glass" />
          </div>

          <span
            className={`inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider mb-1.5 ${
              isBlackFriday ? 'text-[#FACC15]' : 'text-blue-200'
            }`}
          >
            <Sparkles className="w-4 h-4" />
            {isBlackFriday ? 'Black Friday Drops' : 'Just Landed'}
          </span>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold">
            {isBlackFriday ? 'Black Friday New Arrivals' : 'New Arrivals Showcase'}
          </h1>
          <p className={`text-xs sm:text-sm mt-1.5 ${isBlackFriday ? 'text-zinc-300' : 'text-blue-100'}`}>
            The newest generation hardware drops directly from official brand warehouses.
          </p>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-3.5 sm:px-6 py-6 sm:py-8">
        <div className="flex flex-nowrap sm:flex-wrap items-center gap-2 mb-5 sm:mb-7 overflow-x-auto pb-1.5 sm:pb-0">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
              catFilter === 'all'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-[#F4F8FF] text-slate-700 hover:bg-slate-100'
            }`}
          >
            All New Arrivals
          </button>
          {liveCategories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setCatFilter(cat.slug)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                catFilter === cat.slug
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#F4F8FF] text-slate-700 hover:bg-slate-100'
              }`}
            >
              {cat.name}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-6 lg:gap-7">
          {arrivals.map((product) => (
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

        {/* More to Love — 24 Products */}
        {(() => {
          const arrivalIds = new Set(arrivals.map((a) => a.id));
          const moreArrivalPicks = [
            ...catalogProducts.filter((p) => !arrivalIds.has(p.id) && p.inStock && p.stockCount > 0),
            ...catalogProducts.filter((p) => arrivalIds.has(p.id)),
          ].slice(0, 24);
          if (moreArrivalPicks.length === 0) return null;
          return (
            <section className="mt-14 pt-10 border-t border-slate-100">
              <div className="flex items-end justify-between gap-3 mb-6">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                    More to Love
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                    More Favorites Across The Store
                  </h2>
                </div>
                <span className="text-xs font-semibold text-slate-400 tabular-nums">
                  {moreArrivalPicks.length} picks
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                {moreArrivalPicks.map((product) => (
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
          );
        })()}
      </div>
    </div>
  );
};
