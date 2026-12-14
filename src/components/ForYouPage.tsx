import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Eye,
  Heart,
  LayoutGrid,
  Link2,
  List,
  Search,
  SlidersHorizontal,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { BRANDS, CATEGORIES, PRODUCTS } from '../data/marketplace';
import { BrandInfo, BrandName, CategoryInfo, CategorySlug, Product } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { AddToCartButton } from './AddToCartButton';
import { BrandMark } from './BrandMark';
import { CustomSelect } from './CustomSelect';
import { copyTextToClipboard, getShareableStorefrontUrl } from '../utils/urlRouting';
import { formatFCFA } from '../utils/marketplaceStorage';

interface ForYouPageProps {
  products?: Product[];
  brands?: BrandInfo[];
  categories?: CategoryInfo[];
  wishlistIds: string[];
  justAddedId: string | null;
  fcfaRate?: number;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
  onSelectBrand?: (brand: BrandName) => void;
  onSelectCategory?: (slug: CategorySlug) => void;
}

type ForYouFilterMode = 'all' | 'in-stock' | 'hot-deals' | 'new-arrivals';
type ForYouSortMode = 'featured' | 'newest' | 'price-asc' | 'price-desc' | 'rating';
type ForYouViewMode = 'gallery' | 'editorial';

export const ForYouPage: React.FC<ForYouPageProps> = ({
  products,
  brands,
  categories,
  wishlistIds,
  justAddedId,
  fcfaRate = 605,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onQuickView,
  onSelectBrand,
}) => {
  const catalogProducts = products ?? PRODUCTS;
  const liveBrands = brands && brands.length > 0 ? brands : BRANDS;
  const liveCategories = categories && categories.length > 0 ? categories : CATEGORIES;

  const [selectedCategory, setSelectedCategory] = useState<'all' | CategorySlug>('all');
  const [selectedSubCategory, setSelectedSubCategory] = useState<'all' | string>('all');
  const [selectedBrand, setSelectedBrand] = useState<'all' | BrandName>('all');
  const [filterMode, setFilterMode] = useState<ForYouFilterMode>('all');
  const [sortBy, setSortBy] = useState<ForYouSortMode>('featured');
  const [viewMode, setViewMode] = useState<ForYouViewMode>('gallery');
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [localQuery, setLocalQuery] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);

  const categoryList = useMemo(() => {
    const counts = new Map<string, number>();
    const sampleImage = new Map<string, string>();
    const labelMap = new Map<string, string>();

    for (const p of catalogProducts) {
      counts.set(p.category, (counts.get(p.category) || 0) + 1);
      if (!sampleImage.has(p.category)) sampleImage.set(p.category, p.image);
      if (!labelMap.has(p.category)) labelMap.set(p.category, p.categoryName);
    }

    const items: { slug: CategorySlug; name: string; image: string; count: number }[] =
      liveCategories.map((c) => ({
        slug: c.slug,
        name: c.name,
        image: c.image || sampleImage.get(c.slug) || '',
        count: counts.get(c.slug) || 0,
      }));

    const knownSlugs = new Set<string>(liveCategories.map((c) => c.slug));
    for (const [slug, count] of counts.entries()) {
      if (!knownSlugs.has(slug)) {
        items.push({
          slug: slug as CategorySlug,
          name: labelMap.get(slug) || slug,
          image: sampleImage.get(slug) || '',
          count,
        });
      }
    }
    return items;
  }, [catalogProducts, liveCategories]);

  const brandList = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of catalogProducts) {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) continue;
      counts.set(p.brand, (counts.get(p.brand) || 0) + 1);
    }

    const orderedNames: BrandName[] = [];
    const seen = new Set<string>();
    for (const b of liveBrands) {
      if ((counts.get(b.name) || 0) > 0 || selectedCategory === 'all') {
        orderedNames.push(b.name);
        seen.add(b.name.toLowerCase());
      }
    }
    for (const bName of counts.keys()) {
      if (!seen.has(bName.toLowerCase())) {
        orderedNames.push(bName as BrandName);
        seen.add(bName.toLowerCase());
      }
    }
    return orderedNames.map((name) => ({
      name,
      count: counts.get(name) || 0,
    }));
  }, [catalogProducts, liveBrands, selectedCategory]);

  const activeForYouCategoryObj = useMemo(
    () =>
      selectedCategory !== 'all'
        ? liveCategories.find((c) => c.slug === selectedCategory) || null
        : null,
    [liveCategories, selectedCategory]
  );

  const displayedProducts = useMemo(() => {
    const q = localQuery.trim().toLowerCase();
    const list = catalogProducts.filter((p) => {
      if (selectedCategory !== 'all' && p.category !== selectedCategory) return false;
      if (
        selectedCategory !== 'all' &&
        selectedSubCategory !== 'all' &&
        (p.subCategory || '') !== selectedSubCategory
      ) {
        return false;
      }
      if (selectedBrand !== 'all' && p.brand !== selectedBrand) return false;
      if (filterMode === 'in-stock' && (!p.inStock || p.stockCount <= 0)) return false;
      if (filterMode === 'hot-deals' && !p.isHotDeal) return false;
      if (filterMode === 'new-arrivals' && !p.isNewArrival) return false;
      if (q) {
        const haystack = `${p.name} ${p.brand} ${p.categoryName} ${p.subCategoryName || ''} ${p.keySpec} ${p.shortDesc}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sortBy === 'rating') {
      return [...list].sort((a, b) => b.rating - a.rating || b.reviewCount - a.reviewCount);
    }
    if (sortBy === 'newest') {
      return [...list].sort((a, b) => Number(b.isNewArrival) - Number(a.isNewArrival));
    }
    return list;
  }, [
    catalogProducts,
    selectedCategory,
    selectedSubCategory,
    selectedBrand,
    filterMode,
    sortBy,
    localQuery,
  ]);

  const extraFilterCount =
    (selectedBrand !== 'all' ? 1 : 0) + (filterMode !== 'all' ? 1 : 0);

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedSubCategory !== 'all' ||
    extraFilterCount > 0 ||
    localQuery.trim().length > 0;

  const resetAllFilters = () => {
    setSelectedCategory('all');
    setSelectedSubCategory('all');
    setSelectedBrand('all');
    setFilterMode('all');
    setLocalQuery('');
  };

  const handleCopyPageLink = async () => {
    const url = getShareableStorefrontUrl({ view: 'for-you' });
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    }
  };

  return (
    <div className="w-full bg-[#FAFBFD] min-h-screen pb-24">
      {/* 1. CLEAN, UNCLUTTERED STOREFRONT HEADER */}
      <section className="w-full bg-white border-b border-slate-100">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-5 pb-5 sm:pt-7 sm:pb-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3.5">
            <div className="flex items-center justify-between sm:justify-start gap-3">
              <div>
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8] mb-0.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Gladyns Storefront</span>
                </div>
                <div className="flex items-baseline gap-2.5">
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
                    For You
                  </h1>
                  <span className="text-xs font-semibold text-slate-400 tabular-nums">
                    {displayedProducts.length} items
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCopyPageLink}
                className={`sm:hidden inline-flex items-center gap-1.5 h-9 px-3 rounded-full border text-xs font-semibold transition-colors cursor-pointer ${
                  linkCopied
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                {linkCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Link2 className="w-3.5 h-3.5 text-[#1D4ED8]" />}
                <span>{linkCopied ? 'Copied' : 'Share'}</span>
              </button>
            </div>

            {/* Clean Search + Share */}
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <div className="relative flex-1 sm:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={localQuery}
                  onChange={(e) => setLocalQuery(e.target.value)}
                  placeholder="Search products, brands..."
                  className="w-full h-10 pl-10 pr-8 rounded-full bg-[#F4F8FF] border border-slate-200/75 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1D4ED8] transition-colors"
                />
                {localQuery && (
                  <button
                    type="button"
                    aria-label="Clear filter search"
                    onClick={() => setLocalQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-200/80 hover:bg-slate-300 text-slate-600 flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleCopyPageLink}
                className={`hidden sm:inline-flex items-center gap-1.5 h-10 px-4 rounded-full border text-xs font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
                  linkCopied
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                {linkCopied ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Link2 className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Share Store</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* 2. SLEEK SINGLE-ROW CATEGORY PILLS (Airy & clean — no heavy stacked boxes) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar snap-x">
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedSubCategory('all');
              }}
              className={`shrink-0 snap-start h-9 px-4 rounded-full text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-[#1D4ED8] text-white shadow-[0_6px_16px_-6px_rgba(29,78,216,0.55)]'
                  : 'bg-[#F4F8FF] hover:bg-blue-50 text-slate-700'
              }`}
            >
              All ({catalogProducts.length})
            </button>

            {categoryList.map((cat) => {
              const active = selectedCategory === cat.slug;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.slug);
                    setSelectedSubCategory('all');
                  }}
                  className={`shrink-0 snap-start h-9 pl-1.5 pr-3.5 rounded-full inline-flex items-center gap-2 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white shadow-[0_6px_16px_-6px_rgba(29,78,216,0.55)] font-bold'
                      : 'bg-[#F4F8FF] hover:bg-blue-50 text-slate-700'
                  }`}
                >
                  {cat.image && (
                    <span
                      className={`w-6 h-6 rounded-full overflow-hidden shrink-0 ring-1 ${
                        active ? 'ring-white/40' : 'ring-white bg-white'
                      }`}
                    >
                      <ResilientImage
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                      />
                    </span>
                  )}
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Sub-Category Pills (Rendered ONCE, only when an active category has sub-categories) */}
          {activeForYouCategoryObj &&
            activeForYouCategoryObj.subCategories &&
            activeForYouCategoryObj.subCategories.length > 0 && (
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1 pb-0.5 no-scrollbar">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
                  Sections:
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedSubCategory('all')}
                  className={`px-3 h-7 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    selectedSubCategory === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All {activeForYouCategoryObj.name}
                </button>
                {activeForYouCategoryObj.subCategories.map((sub) => (
                  <button
                    key={sub.slug}
                    type="button"
                    onClick={() =>
                      setSelectedSubCategory((prev) => (prev === sub.slug ? 'all' : sub.slug))
                    }
                    className={`px-3 h-7 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      selectedSubCategory === sub.slug
                        ? 'bg-slate-900 text-white font-bold'
                        : 'bg-slate-100 text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {sub.name}
                  </button>
                ))}
              </div>
            )}

          {/* 3. SINGLE COMPACT CONTROLS BAR (Filters Drawer Toggle · Sort · View Mode) */}
          <div className="flex items-center justify-between gap-2 pt-1">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setFiltersOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  filtersOpen || extraFilterCount > 0
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-white ring-1 ring-slate-200/85 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
                {extraFilterCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-white/20 text-[10px] font-bold tabular-nums">
                    {extraFilterCount}
                  </span>
                )}
              </button>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetAllFilters}
                  className="text-xs font-semibold text-[#E11D48] hover:underline whitespace-nowrap cursor-pointer"
                >
                  Reset
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <CustomSelect
                ariaLabel="Sort products in FOR YOU"
                sheetKicker="Display Order"
                sheetTitle="Sort Products"
                icon={<ArrowUpDown className="w-3.5 h-3.5" />}
                value={sortBy}
                onChange={(val) => setSortBy(val as ForYouSortMode)}
                options={[
                  { value: 'featured', label: 'Featured', description: 'Curated storefront order' },
                  { value: 'newest', label: 'Newest Drops', description: 'Latest releases first' },
                  { value: 'price-asc', label: 'Price: Low to High', description: 'Most accessible first' },
                  { value: 'price-desc', label: 'Price: High to Low', description: 'Flagship gear first' },
                  { value: 'rating', label: 'Top Rated', description: 'Highest customer ratings' },
                ]}
                className="h-9 px-3 rounded-full bg-white ring-1 ring-slate-200/85 hover:ring-slate-300 text-xs font-semibold text-slate-700"
              />

              <div className="inline-flex items-center p-0.5 rounded-full bg-slate-100 shrink-0">
                <button
                  type="button"
                  aria-label="Gallery grid view"
                  onClick={() => setViewMode('gallery')}
                  className={`h-8 px-2.5 rounded-full inline-flex items-center gap-1 text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'gallery'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Grid</span>
                </button>
                <button
                  type="button"
                  aria-label="Showcase row view"
                  onClick={() => setViewMode('editorial')}
                  className={`h-8 px-2.5 rounded-full inline-flex items-center gap-1 text-xs font-semibold transition-colors cursor-pointer ${
                    viewMode === 'editorial'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-500 hover:text-slate-900'
                  }`}
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">List</span>
                </button>
              </div>
            </div>
          </div>

          {/* Expandable Brand & Collection Filters Panel (Hidden by default so products take center stage) */}
          {filtersOpen && (
            <div className="rounded-2xl bg-[#F4F8FF]/75 ring-1 ring-blue-100 p-4 space-y-3.5">
              {/* Collection Tabs */}
              <div>
                <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                  Collection
                </p>
                <div className="flex flex-wrap items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'All Products' },
                      { id: 'in-stock', label: 'In Stock' },
                      { id: 'hot-deals', label: 'Hot Deals' },
                      { id: 'new-arrivals', label: 'New Arrivals' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setFilterMode(tab.id)}
                      className={`h-8 px-3.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                        filterMode === tab.id
                          ? 'bg-[#1D4ED8] text-white'
                          : 'bg-white text-slate-700 ring-1 ring-slate-200/80 hover:text-[#1D4ED8]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Official Brands */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                    Official Brands
                  </p>
                  {selectedBrand !== 'all' && onSelectBrand && (
                    <button
                      type="button"
                      onClick={() => onSelectBrand(selectedBrand)}
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Visit {selectedBrand} Store &rarr;
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  <button
                    type="button"
                    onClick={() => setSelectedBrand('all')}
                    className={`h-9 px-3.5 rounded-full border text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      selectedBrand === 'all'
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    All Brands
                  </button>

                  {brandList.map((brand) => {
                    const active = selectedBrand === brand.name;
                    return (
                      <button
                        key={brand.name}
                        type="button"
                        onClick={() => setSelectedBrand(brand.name)}
                        className={`h-9 px-3.5 rounded-full border inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                            : 'bg-white border-slate-200/85 text-slate-800 hover:border-slate-300'
                        }`}
                      >
                        <BrandMark brand={brand.name} className="text-xs" />
                        <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                          {brand.count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 4. AIRY, BREATHABLE PRODUCT GALLERY */}
      <section className="max-w-[1360px] mx-auto px-3.5 sm:px-6 pt-5 sm:pt-7">
        {displayedProducts.length === 0 ? (
          <div className="py-16 text-center rounded-3xl bg-white ring-1 ring-slate-100">
            <p className="font-display text-lg font-bold text-slate-900">
              No matching products found
            </p>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Try clearing your filters to browse all {catalogProducts.length} products.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 h-10 px-5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Show All {catalogProducts.length} Products
            </button>
          </div>
        ) : viewMode === 'gallery' ? (
          /* CLEAN AIRY GALLERY GRID (Spacious cards, zero cramped corners on mobile) */
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5 sm:gap-6">
            {displayedProducts.map((product) => {
              const isWishlisted = wishlistIds.includes(product.id);
              const isAdded = justAddedId === product.id;
              const isAvailable = product.inStock && product.stockCount > 0;
              const cornerTag = !isAvailable
                ? { text: 'Sold Out', cls: 'bg-[#0B1F4D] text-white' }
                : product.isHotDeal && product.discountPercent
                  ? { text: `-${product.discountPercent}%`, cls: 'bg-[#E11D48] text-white' }
                  : product.isNewArrival
                    ? { text: 'New', cls: 'bg-[#1D4ED8] text-white' }
                    : null;

              return (
                <article
                  key={product.id}
                  className="group bg-white rounded-2xl sm:rounded-3xl p-2.5 sm:p-3.5 ring-1 ring-slate-100 hover:ring-blue-200 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-22px_rgba(29,78,216,0.22)] transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="relative aspect-square rounded-xl sm:rounded-2xl bg-[#F4F8FF]/70 overflow-hidden mb-2.5 sm:mb-3.5">
                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="w-full h-full block cursor-pointer"
                      >
                        <ResilientImage
                          src={product.image}
                          alt={product.name}
                          className={`w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${
                            !isAvailable ? 'opacity-65 grayscale-[25%]' : ''
                          }`}
                        />
                      </button>

                      {cornerTag && (
                        <span
                          className={`absolute top-2 left-2 sm:top-3 sm:left-3 px-2 py-0.5 rounded-md text-[9.5px] sm:text-[10px] font-bold tracking-wide tabular-nums ${cornerTag.cls}`}
                        >
                          {cornerTag.text}
                        </span>
                      )}

                      <div className="absolute top-2 right-2 sm:top-3 sm:right-3 flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(product.id)}
                          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                          className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
                            isWishlisted
                              ? 'bg-rose-50 text-[#E11D48]'
                              : 'bg-white/90 text-slate-600 hover:text-[#E11D48]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isWishlisted ? 'fill-current' : ''}`} />
                        </button>

                        {onQuickView && (
                          <button
                            type="button"
                            onClick={() => onQuickView(product)}
                            aria-label={`Quick view ${product.name}`}
                            className="hidden sm:flex w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-600 hover:text-[#1D4ED8] backdrop-blur-md items-center justify-center transition-colors shadow-xs cursor-pointer opacity-0 group-hover:opacity-100"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="px-0.5 sm:px-1">
                      <div className="flex items-center justify-between gap-1.5 text-[10.5px] sm:text-[11px] text-slate-400 mb-0.5">
                        <span className="truncate font-semibold text-[#1D4ED8]">{product.brand}</span>
                        {product.reviewCount > 0 && product.rating > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-slate-700 font-semibold tabular-nums shrink-0">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {product.rating.toFixed(1)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="text-left w-full cursor-pointer"
                      >
                        <h3 className="font-display text-[13px] sm:text-[15px] font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-2 leading-snug min-h-[2.25rem] sm:min-h-[2.5rem]">
                          {product.name}
                        </h3>
                      </button>
                    </div>
                  </div>

                  {/* Clean Bottom Price + Classic Animated Add to Cart */}
                  <div className="px-0.5 sm:px-1 mt-2.5 sm:mt-3.5 space-y-2.5">
                    <div className="flex items-baseline gap-1.5 flex-wrap">
                      <span
                        className={`font-display text-sm sm:text-base font-extrabold tabular-nums ${
                          product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
                        }`}
                      >
                        {formatFCFA(product.price, fcfaRate)}
                      </span>
                      {product.originalPrice && (
                        <span className="text-[11px] text-slate-400 line-through tabular-nums">
                          {formatFCFA(product.originalPrice, fcfaRate)}
                        </span>
                      )}
                    </div>

                    <AddToCartButton
                      added={isAdded}
                      disabled={!isAvailable}
                      onClick={() => onAddToCart(product)}
                      disabledLabel="Sold Out"
                      fullWidth
                      size="sm"
                    />
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* LIST / EDITORIAL VIEW */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {displayedProducts.map((product) => {
              const isWishlisted = wishlistIds.includes(product.id);
              const isAdded = justAddedId === product.id;
              const isAvailable = product.inStock && product.stockCount > 0;

              return (
                <article
                  key={product.id}
                  className="group bg-white rounded-2xl ring-1 ring-slate-100 hover:ring-blue-200 hover:shadow-[0_14px_30px_-20px_rgba(29,78,216,0.2)] transition-all overflow-hidden grid grid-cols-12"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="col-span-5 sm:col-span-4 relative bg-[#F4F8FF]/70 overflow-hidden cursor-pointer min-h-[156px]"
                  >
                    <ResilientImage
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                        !isAvailable ? 'opacity-65 grayscale-[25%]' : ''
                      }`}
                    />
                    {product.isHotDeal && product.discountPercent ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#E11D48] text-white text-[10px] font-bold tabular-nums">
                        -{product.discountPercent}%
                      </span>
                    ) : product.isNewArrival ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#1D4ED8] text-white text-[10px] font-bold">
                        New
                      </span>
                    ) : null}
                  </button>

                  <div className="col-span-7 sm:col-span-8 p-3.5 sm:p-5 flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 mb-0.5">
                        <span className="truncate font-semibold text-[#1D4ED8]">
                          {product.brand} · {product.categoryName}
                        </span>
                        {product.reviewCount > 0 && product.rating > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-slate-700 font-semibold tabular-nums shrink-0">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {product.rating.toFixed(1)}
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="text-left w-full cursor-pointer"
                      >
                        <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-2 sm:line-clamp-1">
                          {product.name}
                        </h3>
                      </button>

                      <p className="hidden sm:line-clamp-2 text-xs text-slate-500 mt-1 leading-relaxed">
                        {product.keySpec} — {product.shortDesc}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
                      <div>
                        <div className="flex items-baseline flex-wrap gap-1.5">
                          <span
                            className={`font-display text-sm sm:text-lg font-extrabold tabular-nums ${
                              product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
                            }`}
                          >
                            {formatFCFA(product.price, fcfaRate)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-[11px] sm:text-xs text-slate-400 line-through tabular-nums">
                              {formatFCFA(product.originalPrice, fcfaRate)}
                            </span>
                          )}
                        </div>
                        <p className="text-[10.5px] sm:text-[11px] tabular-nums mt-0.5">
                          <span
                            className={
                              isAvailable ? 'text-emerald-600 font-medium' : 'text-rose-600 font-medium'
                            }
                          >
                            {isAvailable ? `${product.stockCount} in stock` : 'Sold out'}
                          </span>
                        </p>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(product.id)}
                          aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                          className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors cursor-pointer ${
                            isWishlisted
                              ? 'border-rose-200 bg-rose-50 text-[#E11D48]'
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-[#E11D48]'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                        </button>

                        <AddToCartButton
                          added={isAdded}
                          disabled={!isAvailable}
                          onClick={() => onAddToCart(product)}
                          disabledLabel="Sold Out"
                          size="sm"
                        />
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
