import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Heart,
  ShoppingCart,
  Trash2,
  Sparkles,
} from 'lucide-react';
import { PRODUCTS } from '../data/marketplace';
import { CategorySlug, Product } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { CatalogProductCard } from './MarketplaceCard';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { formatFCFA } from '../utils/marketplaceStorage';

const WISHLIST_HERO_IMAGES: HeroSlideImage[] = [
  { src: '/src/assets/images/prod_anc_earbuds_1794953198544.jpg', alt: 'Saved Audio Favorites' },
  { src: '/src/assets/images/prod_smartwatch_titan_1794953199342.jpg', alt: 'Curated Wearables' },
  { src: '/src/assets/images/prod_planar_headphones_1794782512519.jpg', alt: 'Wishlisted Studio Headphones' },
  { src: '/src/assets/images/prod_oled_monitor_1794782509161.jpg', alt: 'Saved Desk Setups' },
];

interface WishlistPageProps {
  products?: Product[];
  wishlistIds: string[];
  justAddedId: string | null;
  onAddToCart: (product: Product) => void;
  onMoveToCart: (product: Product) => void;
  onMoveAllToCart: (products: Product[]) => void;
  onRemoveWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onBackHome: () => void;
  onBrowseCategories: () => void;
}

type DiscoveryTab = 'recommended' | 'hot-deals' | 'new-arrivals';

export const WishlistPage: React.FC<WishlistPageProps> = ({
  products,
  wishlistIds,
  justAddedId,
  onAddToCart,
  onMoveToCart,
  onMoveAllToCart,
  onRemoveWishlist,
  onOpenProduct,
  onBackHome,
  onBrowseCategories,
}) => {
  const catalogProducts = products ?? PRODUCTS;
  const [catFilter, setCatFilter] = useState<'all' | CategorySlug>('all');
  const [discoveryTab, setDiscoveryTab] = useState<DiscoveryTab>('recommended');

  const wishlistProducts = useMemo(
    () => catalogProducts.filter((p) => wishlistIds.includes(p.id)),
    [catalogProducts, wishlistIds]
  );

  const availableCategories = useMemo(() => {
    const map = new Map<CategorySlug, string>();
    for (const p of wishlistProducts) {
      if (!map.has(p.category)) {
        map.set(p.category, p.categoryName);
      }
    }
    return Array.from(map.entries());
  }, [wishlistProducts]);

  const visibleProducts = useMemo(() => {
    if (catFilter === 'all') return wishlistProducts;
    return wishlistProducts.filter((p) => p.category === catFilter);
  }, [wishlistProducts, catFilter]);

  const discoverProducts = useMemo(() => {
    const notSaved = catalogProducts.filter((p) => !wishlistIds.includes(p.id));
    if (discoveryTab === 'hot-deals') {
      const deals = notSaved.filter((p) => p.isHotDeal);
      const rest = notSaved.filter((p) => !p.isHotDeal);
      return [...deals, ...rest].slice(0, 24);
    }
    if (discoveryTab === 'new-arrivals') {
      const arrivals = notSaved.filter((p) => p.isNewArrival);
      const rest = notSaved.filter((p) => !p.isNewArrival);
      return [...arrivals, ...rest].slice(0, 24);
    }
    return notSaved.slice(0, 24);
  }, [catalogProducts, wishlistIds, discoveryTab]);

  const wishlistHeroImages = useMemo(
    () =>
      buildLiveProductHeroSlides(catalogProducts, {
        maxSlides: 6,
        preferredFilter: (p) => wishlistIds.includes(p.id),
        fallbackSlides: WISHLIST_HERO_IMAGES,
      }),
    [catalogProducts, wishlistIds]
  );

  return (
    <div className="w-full bg-white">
      {/* FULL-BLEED EDGE-TO-EDGE WISHLIST HERO BANNER (Skew-Glide transition) */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={wishlistHeroImages}
          transitionStyle="skew-glide"
          intervalMs={4600}
          scrimClassName="bg-gradient-to-r from-[#0B1F4D]/66 via-[#1E3A8A]/28 to-transparent"
        />
        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-7 pb-9 sm:pt-9 sm:pb-11">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Marketplace</span>
          </button>

          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-rose-200 mb-1.5">
                <Heart className="w-3.5 h-3.5 fill-current" />
                <span>Personal Collection</span>
              </p>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                Saved Wishlist
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/85 mt-1.5 tabular-nums">
                {wishlistProducts.length} {wishlistProducts.length === 1 ? 'item' : 'items'} saved for
                later
              </p>
            </div>

            {wishlistProducts.length > 0 && (
              <button
                type="button"
                onClick={() => onMoveAllToCart(wishlistProducts)}
                className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-white hover:bg-slate-100 text-[#1D4ED8] text-xs font-bold transition-colors cursor-pointer shadow-sm"
              >
                <ShoppingCart className="w-4 h-4" />
                <span>Move All to Cart</span>
              </button>
            )}
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8">

      {/* Category Filter Buttons (when multiple categories saved) */}
      {availableCategories.length > 1 && (
        <div className="flex flex-wrap items-center gap-2 mb-7">
          <button
            type="button"
            onClick={() => setCatFilter('all')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
              catFilter === 'all'
                ? 'bg-[#1D4ED8] text-white'
                : 'bg-[#F4F8FF] text-slate-700 hover:bg-slate-100'
            }`}
          >
            All Saved ({wishlistProducts.length})
          </button>
          {availableCategories.map(([slug, name]) => (
            <button
              key={slug}
              type="button"
              onClick={() => setCatFilter(slug)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold cursor-pointer ${
                catFilter === slug
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#F4F8FF] text-slate-700 hover:bg-slate-100'
              }`}
            >
              {name}
            </button>
          ))}
        </div>
      )}

      {/* Wishlist Grid or Empty State */}
      {wishlistProducts.length === 0 ? (
        <div className="bg-[#F4F8FF] rounded-3xl p-10 sm:p-12 text-center">
          <Heart className="w-9 h-9 text-slate-300 mx-auto mb-3" />
          <h2 className="font-display text-lg font-bold text-slate-900">
            Your wishlist is empty
          </h2>
          <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
            Tap the heart icon on any product below or across the catalog to save your favorites.
          </p>
          <button
            type="button"
            onClick={onBrowseCategories}
            className="mt-5 inline-flex items-center gap-1.5 px-5 h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Explore Full Catalog</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
          {visibleProducts.map((product) => (
            <div
              key={product.id}
              className="group bg-[#F4F8FF] rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div>
                <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                  {product.isHotDeal && product.discountPercent && (
                    <span className="absolute top-3 left-3 z-10 bg-[#E11D48] text-white text-[11px] font-bold px-2.5 py-0.5 rounded-md tabular-nums">
                      -{product.discountPercent}%
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="w-full h-full block cursor-pointer"
                  >
                    <ResilientImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  </button>
                </div>

                <div className="p-4 pb-2">
                  <p className="text-[11px] font-semibold text-slate-400">
                    {product.brand} · {product.categoryName}
                  </p>
                  <button
                    type="button"
                    onClick={() => onOpenProduct(product)}
                    className="text-left w-full cursor-pointer mt-0.5"
                  >
                    <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors truncate">
                      {product.name}
                    </h3>
                  </button>
                  <div className="flex items-baseline flex-wrap gap-2 mt-1.5">
                    <span
                      className={`text-sm font-extrabold tabular-nums ${
                        product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
                      }`}
                    >
                      {formatFCFA(product.price)}
                    </span>
                    {product.originalPrice && (
                      <span className="text-xs text-slate-400 line-through tabular-nums">
                        {formatFCFA(product.originalPrice)}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-4 pt-2 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onMoveToCart(product)}
                  className="flex-1 h-9 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Move to Cart</span>
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveWishlist(product.id)}
                  aria-label={`Remove ${product.name} from wishlist`}
                  className="w-9 h-9 rounded-xl bg-white shadow-xs text-slate-400 hover:text-[#E11D48] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* DISCOVER & SAVE MORE PRODUCTS RIGHT ON THE WISHLIST PAGE */}
      {discoverProducts.length > 0 && (
        <section className="mt-14 pt-10 border-t border-slate-100">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-bold text-[#1D4ED8]">Discover More</p>
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                Products You May Want To Save
              </h2>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-1 p-1 bg-[#F4F8FF] rounded-xl">
                {(
                  [
                    { id: 'recommended', label: 'Top Picks' },
                    { id: 'hot-deals', label: 'Hot Deals' },
                    { id: 'new-arrivals', label: 'New Arrivals' },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setDiscoveryTab(tab.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                      discoveryTab === tab.id
                        ? 'bg-[#1D4ED8] text-white'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={onBrowseCategories}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:underline whitespace-nowrap cursor-pointer"
              >
                <span>View All</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {discoverProducts.map((product) => (
              <CatalogProductCard
                key={product.id}
                product={product}
                isWishlisted={wishlistIds.includes(product.id)}
                justAdded={justAddedId === product.id}
                onAddToCart={onAddToCart}
                onToggleWishlist={onRemoveWishlist}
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
