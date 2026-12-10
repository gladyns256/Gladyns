import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Check,
  Eye,
  Heart,
  LayoutGrid,
  Link2,
  List,
  Plus,
  Search,
  ShoppingCart,
  Star,
  X,
} from 'lucide-react';
import { BRANDS, CATEGORIES, PRODUCTS } from '../data/marketplace';
import { BrandInfo, BrandName, CategoryInfo, CategorySlug, Product } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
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
  const [localQuery, setLocalQuery] = useState('');
  const [linkCopied, setLinkCopied] = useState(false);

  // Build complete category list (Admin-managed categories + any product-derived custom categories)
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

  // Build complete brand list (Admin-managed brands + any product-derived custom brands)
  const brandList = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of catalogProducts) {
      counts.set(p.brand, (counts.get(p.brand) || 0) + 1);
    }

    const orderedNames: BrandName[] = [];
    const seen = new Set<string>();
    for (const b of liveBrands) {
      orderedNames.push(b.name);
      seen.add(b.name.toLowerCase());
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
  }, [catalogProducts, liveBrands]);

  const activeForYouCategoryObj = useMemo(
    () =>
      selectedCategory !== 'all'
        ? liveCategories.find((c) => c.slug === selectedCategory) || null
        : null,
    [liveCategories, selectedCategory]
  );

  // Filtered + Sorted complete catalog (ALL products in the web displayed here with zero cap)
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

  const hasActiveFilters =
    selectedCategory !== 'all' ||
    selectedSubCategory !== 'all' ||
    selectedBrand !== 'all' ||
    filterMode !== 'all' ||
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
    <div className="w-full bg-white min-h-screen pb-24">
      {/* 1. CLEAN EDITORIAL "FOR YOU" STOREFRONT MASTHEAD */}
      <section className="w-full bg-white border-b border-slate-100">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-7 pb-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500 mb-1.5 tabular-nums">
                <span className="font-semibold text-[#1D4ED8]">Complete Store Directory</span>
                <span aria-hidden="true">·</span>
                <span>{catalogProducts.length} Products</span>
                <span aria-hidden="true">·</span>
                <span>{categoryList.length} Categories</span>
                <span aria-hidden="true">·</span>
                <span>{brandList.length} Official Brands</span>
              </div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                FOR YOU
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-2xl">
                Every product across our entire marketplace curated in one clean gallery — filter by
                category, brand, or collection instantly.
              </p>
            </div>

            {/* Inline Quick Search + Copy Link */}
            <div className="flex items-center gap-2.5 w-full lg:w-auto">
              <div className="relative flex-1 lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={localQuery}
                  onChange={(e) => setLocalQuery(e.target.value)}
                  placeholder="Filter products, brands, specs..."
                  className="w-full h-10 pl-10 pr-8 rounded-xl bg-[#F4F8FF] border border-slate-200/85 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-[#1D4ED8] transition-colors"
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
                className={`inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl border text-xs font-semibold transition-colors shrink-0 cursor-pointer whitespace-nowrap ${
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
                    <span className="hidden sm:inline">Copy Link</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. CATEGORIES VISUAL LOOKBOOK RAIL */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-7 pb-5">
        <div className="flex items-center justify-between gap-3 mb-3.5">
          <h2 className="font-display text-sm font-bold text-slate-900 tracking-tight">
            Browse by Category
          </h2>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setSelectedSubCategory('all');
              }}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Show All Categories
            </button>
          )}
        </div>

        <div className="flex gap-3 overflow-x-auto pb-2 snap-x">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSelectedSubCategory('all');
            }}
            className={`shrink-0 snap-start w-[152px] sm:w-[168px] rounded-2xl border p-3 text-left transition-all cursor-pointer flex flex-col justify-between ${
              selectedCategory === 'all'
                ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8]'
                : 'border-slate-200/80 bg-white hover:border-slate-300 text-slate-800'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/75 flex items-center justify-center mb-3">
              <LayoutGrid className="w-4 h-4 text-[#1D4ED8]" />
            </div>
            <div>
              <p className="font-display text-xs font-bold leading-snug text-slate-900">
                All Categories
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                {catalogProducts.length} items
              </p>
            </div>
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
                className={`group shrink-0 snap-start w-[166px] sm:w-[184px] rounded-2xl border overflow-hidden text-left transition-all cursor-pointer bg-white ${
                  active
                    ? 'border-[#1D4ED8] ring-1 ring-[#1D4ED8]'
                    : 'border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="h-[74px] w-full bg-[#FAFAFA] overflow-hidden">
                  <ResilientImage
                    src={cat.image}
                    alt={cat.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>
                <div className="px-3 py-2.5">
                  <p
                    className={`font-display text-xs font-bold truncate ${
                      active ? 'text-[#1D4ED8]' : 'text-slate-900'
                    }`}
                  >
                    {cat.name}
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                    {cat.count} {cat.count === 1 ? 'item' : 'items'}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {activeForYouCategoryObj &&
          activeForYouCategoryObj.subCategories &&
          activeForYouCategoryObj.subCategories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-3 pb-1 no-scrollbar">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
                {activeForYouCategoryObj.name}:
              </span>
              <button
                type="button"
                onClick={() => setSelectedSubCategory('all')}
                className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  selectedSubCategory === 'all'
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-[#F4F8FF] text-slate-700 hover:text-[#1D4ED8]'
                }`}
              >
                All
              </button>
              {activeForYouCategoryObj.subCategories.map((sub) => (
                <button
                  key={sub.slug}
                  type="button"
                  onClick={() =>
                    setSelectedSubCategory((prev) => (prev === sub.slug ? 'all' : sub.slug))
                  }
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    selectedSubCategory === sub.slug
                      ? 'bg-[#1D4ED8] text-white font-bold'
                      : 'bg-[#F4F8FF] text-slate-700 hover:text-[#1D4ED8]'
                  }`}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}
      </section>

      {/* 3. OFFICIAL BRANDS FILTER STRIP */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pb-6 border-b border-slate-100">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h2 className="font-display text-sm font-bold text-slate-900 tracking-tight">
            Official Brands
          </h2>
          {selectedBrand !== 'all' && (
            <div className="flex items-center gap-3">
              {onSelectBrand && (
                <button
                  type="button"
                  onClick={() => onSelectBrand(selectedBrand)}
                  className="text-xs font-semibold text-slate-600 hover:text-[#1D4ED8] cursor-pointer"
                >
                  Visit {selectedBrand} Store
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedBrand('all')}
                className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                Clear Brand
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedBrand('all')}
            className={`h-10 px-4 rounded-xl border text-xs font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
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
                className={`h-10 px-4 rounded-xl border inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#EFF6FF] border-[#1D4ED8] text-[#1D4ED8]'
                    : 'bg-white border-slate-200/85 text-slate-800 hover:border-slate-300'
                }`}
              >
                <BrandMark brand={brand.name} className="text-sm" />
                <span className="text-[11px] font-medium text-slate-400 tabular-nums">
                  {brand.count}
                </span>
              </button>
            );
          })}
        </div>

        {activeForYouCategoryObj &&
          activeForYouCategoryObj.subCategories &&
          activeForYouCategoryObj.subCategories.length > 0 && (
            <div className="flex items-center gap-1.5 overflow-x-auto pt-3 pb-1 no-scrollbar">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 shrink-0">
                {activeForYouCategoryObj.name}:
              </span>
              <button
                type="button"
                onClick={() => setSelectedSubCategory('all')}
                className={`px-3 py-1 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                  selectedSubCategory === 'all'
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-[#F4F8FF] text-slate-700 hover:text-[#1D4ED8]'
                }`}
              >
                All
              </button>
              {activeForYouCategoryObj.subCategories.map((sub) => (
                <button
                  key={sub.slug}
                  type="button"
                  onClick={() =>
                    setSelectedSubCategory((prev) => (prev === sub.slug ? 'all' : sub.slug))
                  }
                  className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                    selectedSubCategory === sub.slug
                      ? 'bg-[#1D4ED8] text-white font-bold'
                      : 'bg-[#F4F8FF] text-slate-700 hover:text-[#1D4ED8]'
                  }`}
                >
                  {sub.name}
                </button>
              ))}
            </div>
          )}
      </section>

      {/* 4. COLLECTION TOOLBAR & VIEW STYLE SWITCHER */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-6 pb-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3.5">
          {/* Segmented Collection Tabs */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl w-fit overflow-x-auto max-w-full">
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
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  filterMode === tab.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between md:justify-end gap-2.5">
            <span className="text-xs text-slate-500 tabular-nums">
              Showing <strong className="text-slate-900">{displayedProducts.length}</strong> of{' '}
              {catalogProducts.length} products
            </span>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-xs font-semibold text-[#E11D48] hover:underline whitespace-nowrap cursor-pointer"
              >
                Reset
              </button>
            )}

            <CustomSelect
              ariaLabel="Sort products in FOR YOU"
              sheetKicker="Display Order"
              sheetTitle="Sort Products"
              icon={<ArrowUpDown className="w-3.5 h-3.5" />}
              value={sortBy}
              onChange={(val) => setSortBy(val as ForYouSortMode)}
              options={[
                { value: 'featured', label: 'Sort: Featured', description: 'Curated storefront order' },
                { value: 'newest', label: 'Newest Drops', description: 'Latest releases first' },
                { value: 'price-asc', label: 'Price: Low to High', description: 'Most accessible first' },
                { value: 'price-desc', label: 'Price: High to Low', description: 'Flagship gear first' },
                { value: 'rating', label: 'Top Rated', description: 'Highest customer ratings' },
              ]}
              className="h-9 px-3.5 rounded-xl bg-white ring-1 ring-slate-200/85 hover:ring-slate-300 text-xs font-semibold text-slate-700 shrink-0"
            />

            {/* Switch between Boutique Gallery Grid & Editorial Horizontal Showcase */}
            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 shrink-0">
              <button
                type="button"
                aria-label="Gallery grid view"
                onClick={() => setViewMode('gallery')}
                className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'gallery'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <LayoutGrid className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Gallery</span>
              </button>
              <button
                type="button"
                aria-label="Showcase row view"
                onClick={() => setViewMode('editorial')}
                className={`h-7 px-2.5 rounded-lg inline-flex items-center gap-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  viewMode === 'editorial'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <List className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Showcase</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 5. ALL STORE PRODUCTS IN DISTINCTIVE BOUTIQUE GALLERY / EDITORIAL SHOWCASE STYLE */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6">
        {displayedProducts.length === 0 ? (
          <div className="py-20 text-center border border-slate-100 rounded-2xl bg-[#FAFAFA]">
            <p className="font-display text-lg font-bold text-slate-900">
              No matching products found
            </p>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Try clearing your category, brand, or search filter to browse all {catalogProducts.length}{' '}
              products.
            </p>
            <button
              type="button"
              onClick={resetAllFilters}
              className="mt-5 h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Show All {catalogProducts.length} Products
            </button>
          </div>
        ) : viewMode === 'gallery' ? (
          /* STYLE A: BOUTIQUE FRAMED STUDIO GALLERY (Distinctive border-framed architectural cards) */
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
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
                  className="group bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300/90 hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-22px_rgba(29,78,216,0.22)] transition-all duration-200 overflow-hidden flex flex-col"
                >
                  {/* Full-bleed studio image frame */}
                  <div className="relative aspect-[4/3] bg-[#FAFAFA] overflow-hidden">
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
                        className={`absolute top-3 left-3 px-2 py-0.5 rounded-md text-[10px] font-bold tracking-wide tabular-nums ${cornerTag.cls}`}
                      >
                        {cornerTag.text}
                      </span>
                    )}

                    {/* Top-right Quick Action Stack */}
                    <div className="absolute top-2.5 right-2.5 flex flex-col gap-1.5">
                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                        className={`w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-colors shadow-xs cursor-pointer ${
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
                          className="w-8 h-8 rounded-full bg-white/90 hover:bg-white text-slate-600 hover:text-[#1D4ED8] backdrop-blur-md flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Editorial Card Body */}
                  <div className="p-3.5 sm:p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-1">
                        <span className="truncate font-medium">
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
                        <h3 className="font-display text-sm sm:text-[15px] font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-2 leading-snug">
                          {product.name}
                        </h3>
                      </button>

                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                        {product.keySpec}
                      </p>
                    </div>

                    {/* Clean Bottom Price & Cart Row */}
                    <div className="pt-3 border-t border-slate-100 flex items-end justify-between gap-2">
                      <div className="min-w-0">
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
                      </div>

                      <button
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => onAddToCart(product)}
                        className={`h-8 sm:h-9 px-3 rounded-xl text-xs font-bold inline-flex items-center gap-1 transition-colors shrink-0 ${
                          !isAvailable
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                            : isAdded
                              ? 'bg-emerald-600 text-white cursor-pointer'
                              : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white cursor-pointer'
                        }`}
                      >
                        {isAdded ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Added</span>
                          </>
                        ) : !isAvailable ? (
                          <span>Sold Out</span>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Add</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          /* STYLE B: WIDE EDITORIAL SHOWCASE ROWS (2-Column Horizontal Split Cards) */
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5">
            {displayedProducts.map((product) => {
              const isWishlisted = wishlistIds.includes(product.id);
              const isAdded = justAddedId === product.id;
              const isAvailable = product.inStock && product.stockCount > 0;

              return (
                <article
                  key={product.id}
                  className="group bg-white rounded-2xl border border-slate-200/80 hover:border-blue-300/90 hover:shadow-[0_14px_30px_-20px_rgba(29,78,216,0.2)] transition-all overflow-hidden grid grid-cols-12"
                >
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="col-span-5 sm:col-span-4 relative bg-[#FAFAFA] overflow-hidden cursor-pointer min-h-[168px]"
                  >
                    <ResilientImage
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                        !isAvailable ? 'opacity-65 grayscale-[25%]' : ''
                      }`}
                    />
                    {product.isHotDeal && product.discountPercent ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#1D4ED8] text-white text-[10px] font-bold tabular-nums">
                        -{product.discountPercent}%
                      </span>
                    ) : product.isNewArrival ? (
                      <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md bg-[#1D4ED8] text-white text-[10px] font-bold">
                        New
                      </span>
                    ) : null}
                  </button>

                  <div className="col-span-7 sm:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3">
                    <div>
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 mb-1">
                        <span className="truncate font-medium">
                          {product.brand} · {product.categoryName}
                        </span>
                        {product.reviewCount > 0 && product.rating > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-slate-700 font-semibold tabular-nums shrink-0">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {product.rating.toFixed(1)} ({product.reviewCount})
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="text-left w-full cursor-pointer"
                      >
                        <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-1">
                          {product.name}
                        </h3>
                      </button>

                      <p className="text-xs text-slate-600 line-clamp-2 mt-1 leading-relaxed">
                        {product.keySpec} — {product.shortDesc}
                      </p>
                    </div>

                    <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <div className="flex items-baseline flex-wrap gap-2">
                          <span
                            className={`font-display text-base sm:text-lg font-extrabold tabular-nums ${
                              product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
                            }`}
                          >
                            {formatFCFA(product.price, fcfaRate)}
                          </span>
                          {product.originalPrice && (
                            <span className="text-xs text-slate-400 line-through tabular-nums">
                              {formatFCFA(product.originalPrice, fcfaRate)}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] tabular-nums mt-0.5">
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
                          className={`w-9 h-9 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                            isWishlisted
                              ? 'border-rose-200 bg-rose-50 text-[#E11D48]'
                              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-600 hover:text-[#E11D48]'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
                        </button>

                        <button
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => onAddToCart(product)}
                          className={`group/cart h-10 px-4 rounded-xl text-xs font-bold tracking-wide inline-flex items-center gap-2 transition-all duration-200 whitespace-nowrap ring-1 ring-inset active:scale-[0.98] ${
                            !isAvailable
                              ? 'bg-slate-100 text-slate-400 ring-slate-200 cursor-not-allowed'
                              : isAdded
                                ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white ring-white/25 shadow-[0_10px_20px_-10px_rgba(5,150,105,0.55)] cursor-pointer'
                                : 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#1E3A8A] text-white ring-white/20 shadow-[0_10px_22px_-10px_rgba(29,78,216,0.6)] hover:shadow-[0_14px_26px_-8px_rgba(29,78,216,0.75)] hover:-translate-y-0.5 cursor-pointer'
                          }`}
                        >
                          {isAdded ? (
                            <>
                              <span className="w-5 h-5 rounded-md bg-white/15 flex items-center justify-center shrink-0">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                              <span>Added</span>
                            </>
                          ) : !isAvailable ? (
                            <span>Sold Out</span>
                          ) : (
                            <>
                              <span className="w-5 h-5 rounded-md bg-white/15 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover/cart:scale-105">
                                <ShoppingCart className="w-3.5 h-3.5" />
                              </span>
                              <span>Add to Cart</span>
                            </>
                          )}
                        </button>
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
