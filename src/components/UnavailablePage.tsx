import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bell,
  BellRing,
  CheckCircle2,
  PackageX,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { CATEGORIES } from '../data/marketplace';
import { CategoryInfo, CategorySlug, Product } from '../types/marketplace';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { ShareLinkButton } from './ShareLinkButton';
import { ResilientImage } from './ResilientImage';
import { CatalogProductCard } from './MarketplaceCard';
import { formatFCFA } from '../utils/marketplaceStorage';

interface UnavailablePageProps {
  products: Product[];
  categories?: CategoryInfo[];
  restockAlertIds: string[];
  wishlistIds: string[];
  justAddedId: string | null;
  onToggleRestockAlert: (product: Product) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onBackHome: () => void;
  onBrowseAvailable: () => void;
}

const UNAVAILABLE_HERO_FALLBACKS: HeroSlideImage[] = [
  { src: '/src/assets/images/prod_oled_monitor_1794782509161.jpg', alt: 'Sold Out Flagships' },
  { src: '/src/assets/images/prod_planar_headphones_1794782512519.jpg', alt: 'Finished Limited Drops' },
  { src: '/src/assets/images/prod_smartwatch_titan_1794953199342.jpg', alt: 'Restocking Soon' },
  { src: '/src/assets/images/prod_phone_titanium_1794953198308.jpg', alt: 'Unavailable Items Archive' },
];

export const UnavailablePage: React.FC<UnavailablePageProps> = ({
  products,
  categories,
  restockAlertIds,
  wishlistIds,
  justAddedId,
  onToggleRestockAlert,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onBackHome,
  onBrowseAvailable,
}) => {
  const liveCategories = categories && categories.length > 0 ? categories : CATEGORIES;
  const [catFilter, setCatFilter] = useState<'all' | CategorySlug>('all');
  const [filterQuery, setFilterQuery] = useState('');

  const unavailableProducts = useMemo(
    () => products.filter((p) => !p.inStock || p.stockCount <= 0),
    [products]
  );

  const availableAlternatives = useMemo(
    () => products.filter((p) => p.inStock && p.stockCount > 0).slice(0, 24),
    [products]
  );

  const filteredUnavailable = useMemo(() => {
    const q = filterQuery.trim().toLowerCase();
    return unavailableProducts.filter((p) => {
      if (catFilter !== 'all' && p.category !== catFilter) return false;
      if (
        q &&
        !p.name.toLowerCase().includes(q) &&
        !p.brand.toLowerCase().includes(q) &&
        !p.categoryName.toLowerCase().includes(q) &&
        !p.keySpec.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [unavailableProducts, catFilter, filterQuery]);

  const heroImages = useMemo<HeroSlideImage[]>(
    () =>
      buildLiveProductHeroSlides(products, {
        maxSlides: 6,
        preferredFilter: (p) => !p.inStock || p.stockCount <= 0,
        fallbackSlides: UNAVAILABLE_HERO_FALLBACKS,
      }),
    [products]
  );

  const activeAlertCount = unavailableProducts.filter((p) =>
    restockAlertIds.includes(p.id)
  ).length;

  return (
    <div className="w-full bg-white">
      {/* FULL-BLEED EDITORIAL UNAVAILABLE / SOLD-OUT HERO BANNER */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={heroImages}
          transitionStyle="zoom-blur-in"
          intervalMs={4800}
          scrimClassName="bg-gradient-to-r from-[#0B1F4D]/68 via-[#1E3A8A]/30 to-transparent"
        />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-8 pb-10 sm:pt-10 sm:pb-12">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>
            <ShareLinkButton route={{ view: 'unavailable' }} label="Copy Page Link" variant="glass" />
          </div>

          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#E11D48] text-white text-[11px] font-extrabold uppercase tracking-wider mb-3">
              <PackageX className="w-3.5 h-3.5" />
              <span>Sold Out &amp; Unavailable Archive</span>
            </span>

            <h1 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-white">
              Finished &amp; Currently Unavailable Items
            </h1>
            <p className="text-xs sm:text-sm text-slate-200/90 mt-2.5 leading-relaxed">
              These products are currently finished or temporarily out of stock. Tap{' '}
              <strong className="text-white">Notify Me</strong> on any item to get an instant
              private notification with its photo as soon as Admin restocks it.
            </p>

            <div className="mt-5 flex flex-wrap items-center gap-3 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/12 text-white tabular-nums">
                <PackageX className="w-3.5 h-3.5 text-rose-300" />
                <span>
                  {unavailableProducts.length}{' '}
                  {unavailableProducts.length === 1 ? 'Item Finished' : 'Items Finished'}
                </span>
              </span>
              {activeAlertCount > 0 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 text-emerald-200 tabular-nums">
                  <BellRing className="w-3.5 h-3.5" />
                  <span>{activeAlertCount} Restock Alert{activeAlertCount === 1 ? '' : 's'} Active</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* MAIN UNAVAILABLE ITEMS DIRECTORY */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-12">
        {/* Filter Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            <button
              type="button"
              onClick={() => setCatFilter('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                catFilter === 'all'
                  ? 'bg-[#0B1F4D] text-white'
                  : 'bg-[#F4F8FF] text-slate-600 hover:text-slate-900'
              }`}
            >
              All Unavailable ({unavailableProducts.length})
            </button>
            {liveCategories.map((cat) => {
              const count = unavailableProducts.filter((p) => p.category === cat.slug).length;
              if (count === 0) return null;
              return (
                <button
                  key={cat.slug}
                  type="button"
                  onClick={() => setCatFilter(cat.slug)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    catFilter === cat.slug
                      ? 'bg-[#1D4ED8] text-white'
                      : 'bg-[#F4F8FF] text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder="Filter unavailable items..."
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-[#F4F8FF] text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
            />
            {filterQuery && (
              <button
                type="button"
                onClick={() => setFilterQuery('')}
                aria-label="Clear filter"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Grid of Sold Out / Finished Products */}
        {filteredUnavailable.length === 0 ? (
          <div className="rounded-3xl bg-[#F4F8FF] py-16 px-6 text-center">
            <div className="w-16 h-16 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="font-display text-xl font-extrabold text-slate-900">
              {unavailableProducts.length === 0
                ? 'Everything Is Currently In Stock!'
                : 'No unavailable items match this filter'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1.5 max-w-md mx-auto">
              {unavailableProducts.length === 0
                ? 'All products in the catalog are currently available for immediate order.'
                : 'Try switching back to All Unavailable or clearing your filter.'}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              {unavailableProducts.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setCatFilter('all');
                    setFilterQuery('');
                  }}
                  className="px-5 h-10 rounded-xl bg-white text-slate-800 hover:text-[#1D4ED8] text-xs font-bold shadow-xs cursor-pointer"
                >
                  Show All Unavailable
                </button>
              )}
              <button
                type="button"
                onClick={onBrowseAvailable}
                className="inline-flex items-center gap-1.5 px-5 h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold cursor-pointer"
              >
                <span>Shop Available Catalog</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {filteredUnavailable.map((product) => {
              const hasAlert = restockAlertIds.includes(product.id);
              return (
                <article
                  key={product.id}
                  className="group rounded-3xl bg-[#F4F8FF] p-3.5 flex flex-col justify-between transition-all hover:shadow-[0_18px_36px_-18px_rgba(15,23,42,0.18)]"
                >
                  <div>
                    <div className="relative aspect-square rounded-2xl bg-white overflow-hidden mb-3.5">
                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="w-full h-full block cursor-pointer"
                      >
                        <ResilientImage
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover grayscale-[35%] opacity-85 group-hover:opacity-100 group-hover:scale-105 transition-all duration-500"
                        />
                      </button>

                      {/* Crisp Sold Out / Finished Ribbon */}
                      <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-slate-950/90 backdrop-blur-xs text-white text-[10px] font-extrabold uppercase tracking-wider">
                        <PackageX className="w-3 h-3 text-rose-400" />
                        <span>Sold Out</span>
                      </span>

                      <span className="absolute bottom-3 inset-x-3 z-10 text-center py-1.5 rounded-xl bg-white/92 backdrop-blur-xs text-[11px] font-bold text-slate-800 shadow-xs">
                        Finished · Out of Stock
                      </span>
                    </div>

                    <div className="px-1">
                      <p className="text-[11px] font-semibold text-slate-400">
                        {product.brand} · {product.categoryName}
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="text-left w-full mt-0.5 cursor-pointer"
                      >
                        <h3 className="font-display text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-1">
                          {product.name}
                        </h3>
                      </button>
                      <p className="text-[11px] text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                        {product.keySpec}
                      </p>

                      <div className="mt-2.5 flex items-baseline gap-2 mb-3.5">
                        <span className="text-base font-extrabold text-slate-500 tabular-nums">
                          {formatFCFA(product.price)}
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#E11D48]">
                          Unavailable
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() => onToggleRestockAlert(product)}
                      className={`w-full h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        hasAlert
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                      }`}
                    >
                      {hasAlert ? (
                        <>
                          <BellRing className="w-3.5 h-3.5" />
                          <span>Restock Alert Active</span>
                        </>
                      ) : (
                        <>
                          <Bell className="w-3.5 h-3.5" />
                          <span>Notify Me When Back</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenProduct(product)}
                      className="w-full h-9 rounded-xl bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                    >
                      View Product Specs
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* In-Stock Available Alternatives */}
        {availableAlternatives.length > 0 && (
          <section className="pt-4">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Ready to Ship Now</span>
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  Available In-Stock Alternatives
                </h2>
              </div>
              <button
                type="button"
                onClick={onBrowseAvailable}
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
              >
                <span>Browse All Available</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
              {availableAlternatives.map((product) => (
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
