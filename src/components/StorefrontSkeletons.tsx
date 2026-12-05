import React from 'react';

interface ProductGridSkeletonProps {
  count?: number;
  columnsClass?: string;
}

const DELAY_CLASSES = [
  '',
  'skeleton-delay-1',
  'skeleton-delay-2',
  'skeleton-delay-3',
  'skeleton-delay-4',
];

/** Classic editorial product card skeleton with staggered silk light-wave */
export const ProductCardSkeleton: React.FC<{ index?: number }> = ({ index = 0 }) => {
  const delay = DELAY_CLASSES[index % 4];
  return (
    <div
      aria-hidden="true"
      className="bg-white rounded-2xl border border-slate-100/90 shadow-[0_10px_28px_-22px_rgba(15,23,42,0.16)] p-2.5 sm:p-3 flex flex-col justify-between"
    >
      <div>
        {/* Square pearl product stage */}
        <div
          className={`relative aspect-square rounded-xl skeleton-shimmer ${delay} mb-3.5 ring-1 ring-slate-200/40`}
        >
          {/* Subtle top-left badge & top-right wishlist ghosts */}
          <span className="absolute top-2.5 left-2.5 h-4 w-11 rounded-md bg-white/75" />
          <span className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full bg-white/75" />
        </div>

        {/* Classic refined typography bars */}
        <div className="px-1 space-y-2 mb-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className={`h-2.5 w-16 rounded-full skeleton-shimmer-soft ${delay}`} />
            <div className={`h-2.5 w-10 rounded-full skeleton-shimmer-soft ${delay}`} />
          </div>
          <div className={`h-3.5 w-[88%] rounded-full skeleton-shimmer ${delay}`} />
          <div className={`h-3 w-[62%] rounded-full skeleton-shimmer-soft ${delay}`} />
          <div className="flex items-baseline gap-2 pt-1">
            <div className={`h-4 w-24 rounded-full skeleton-shimmer ${delay}`} />
            <div className={`h-2.5 w-14 rounded-full skeleton-shimmer-soft ${delay}`} />
          </div>
        </div>
      </div>

      {/* Crisp CTA button placeholder */}
      <div className={`h-10 w-full rounded-xl skeleton-shimmer ${delay}`} />
    </div>
  );
};

export const ProductGridSkeleton: React.FC<ProductGridSkeletonProps> = ({
  count = 8,
  columnsClass = 'grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5',
}) => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Loading products"
    className={`grid ${columnsClass}`}
  >
    {Array.from({ length: count }).map((_, idx) => (
      <ProductCardSkeleton key={idx} index={idx} />
    ))}
  </div>
);

/** Classic Luxury Storefront Homepage Skeleton */
export const HomePageSkeleton: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Loading storefront"
    className="w-full bg-white"
  >
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 pt-4 sm:pt-6 pb-14 space-y-10 sm:space-y-12">
      {/* Classic Editorial Split Hero Banner Skeleton */}
      <div className="relative w-full h-[250px] sm:h-[360px] lg:h-[430px] rounded-3xl border border-slate-100 bg-gradient-to-br from-[#EEF3FB] via-[#F7FAFF] to-[#E6EFFA] overflow-hidden p-6 sm:p-10 lg:p-12 flex items-center justify-between gap-8">
        {/* Left editorial copy & CTA column */}
        <div className="relative z-10 w-full max-w-md space-y-3.5">
          <div className="h-5 w-24 rounded-full skeleton-shimmer" />
          <div className="h-8 sm:h-11 w-[92%] rounded-xl skeleton-shimmer skeleton-delay-1" />
          <div className="h-8 sm:h-11 w-[70%] rounded-xl skeleton-shimmer skeleton-delay-1" />
          <div className="h-3.5 w-[82%] rounded-full skeleton-shimmer-soft skeleton-delay-2" />
          <div className="flex items-center gap-3 pt-2">
            <div className="h-11 w-32 sm:w-36 rounded-xl skeleton-shimmer skeleton-delay-2" />
            <div className="h-11 w-28 sm:w-32 rounded-xl bg-white/80 border border-slate-200/70 skeleton-shimmer-soft skeleton-delay-3" />
          </div>
        </div>

        {/* Right floating product showcase silhouette (desktop/tablet) */}
        <div className="hidden sm:flex items-center justify-center shrink-0">
          <div className="w-52 h-52 lg:w-72 lg:h-72 rounded-3xl bg-white/75 border border-white shadow-[0_24px_60px_-24px_rgba(29,78,216,0.18)] p-4 flex items-center justify-center">
            <div className="w-full h-full rounded-2xl skeleton-shimmer skeleton-delay-2" />
          </div>
        </div>

        {/* Bottom slide indicator dots */}
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
          <span className="h-1.5 w-7 rounded-full bg-[#1D4ED8]/25" />
          <span className="h-1.5 w-1.5 rounded-full bg-slate-300/70" />
          <span className="h-1.5 w-1.5 rounded-full bg-slate-300/70" />
        </div>
      </div>

      {/* Category Quick Tiles Strip */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="space-y-1.5">
            <div className="h-2.5 w-20 rounded-full skeleton-shimmer-soft" />
            <div className="h-6 w-44 rounded-lg skeleton-shimmer" />
          </div>
          <div className="h-4 w-20 rounded-full skeleton-shimmer-soft" />
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-6 gap-3 sm:gap-4">
          {Array.from({ length: 6 }).map((_, idx) => {
            const delay = DELAY_CLASSES[idx % 4];
            return (
              <div
                key={idx}
                className="rounded-2xl bg-white border border-slate-100 shadow-[0_8px_20px_-18px_rgba(15,23,42,0.15)] p-3 sm:p-4 flex flex-col items-center gap-2.5"
              >
                <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl skeleton-shimmer ${delay}`} />
                <div className={`h-2.5 w-16 rounded-full skeleton-shimmer-soft ${delay}`} />
              </div>
            );
          })}
        </div>
      </div>

      {/* Hot Deals Shelf */}
      <div className="space-y-5">
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <div className="h-2.5 w-24 rounded-full skeleton-shimmer-soft" />
            <div className="h-6 w-48 rounded-lg skeleton-shimmer" />
          </div>
          <div className="h-9 w-24 rounded-xl skeleton-shimmer-soft" />
        </div>
        <ProductGridSkeleton count={4} />
      </div>

      {/* Featured Catalog Shelf */}
      <div className="space-y-5">
        <div className="flex items-end justify-between">
          <div className="space-y-2">
            <div className="h-2.5 w-28 rounded-full skeleton-shimmer-soft" />
            <div className="h-6 w-52 rounded-lg skeleton-shimmer" />
          </div>
          <div className="h-9 w-28 rounded-xl skeleton-shimmer-soft" />
        </div>
        <ProductGridSkeleton count={8} />
      </div>
    </div>
  </div>
);

/** Classic Catalog / Category / Brands / Hot Deals / For You / Wishlist Page Skeleton */
export const CatalogGridSkeleton: React.FC<{ cardCount?: number }> = ({ cardCount = 8 }) => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Loading products"
    className="w-full bg-white"
  >
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Clean Page Title & Controls Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-2 border-b border-slate-100">
        <div className="space-y-2">
          <div className="h-2.5 w-24 rounded-full skeleton-shimmer-soft" />
          <div className="h-7 sm:h-8 w-52 rounded-xl skeleton-shimmer" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-9 w-24 rounded-xl skeleton-shimmer-soft" />
          <div className="h-9 w-32 rounded-xl skeleton-shimmer" />
        </div>
      </div>

      {/* Filter / Category Chips Strip */}
      <div className="flex items-center gap-2.5 overflow-hidden py-0.5">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className={`h-9 w-24 sm:w-28 rounded-full skeleton-shimmer-soft ${DELAY_CLASSES[idx % 4]} shrink-0`}
          />
        ))}
      </div>

      {/* Staggered Product Cards Grid */}
      <ProductGridSkeleton count={cardCount} />
    </div>
  </div>
);

/** Classic Editorial Product Detail Page Skeleton */
export const ProductDetailSkeleton: React.FC = () => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Loading product details"
    className="w-full bg-white"
  >
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-10">
      {/* Minimal Breadcrumb */}
      <div className="flex items-center gap-2">
        <div className="h-3.5 w-14 rounded-full skeleton-shimmer-soft" />
        <span className="text-slate-200">/</span>
        <div className="h-3.5 w-24 rounded-full skeleton-shimmer-soft skeleton-delay-1" />
        <span className="text-slate-200">/</span>
        <div className="h-3.5 w-36 rounded-full skeleton-shimmer skeleton-delay-2" />
      </div>

      {/* Main 2-Column Product Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12">
        {/* Left: Pearl Gallery Stage + Thumbnails */}
        <div className="lg:col-span-6 space-y-3.5">
          <div className="aspect-square w-full rounded-3xl border border-slate-100 bg-white p-3 shadow-[0_14px_38px_-24px_rgba(15,23,42,0.12)]">
            <div className="w-full h-full rounded-2xl skeleton-shimmer" />
          </div>
          <div className="grid grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="aspect-square rounded-2xl border border-slate-100 p-1.5 bg-white"
              >
                <div
                  className={`w-full h-full rounded-xl skeleton-shimmer-soft ${DELAY_CLASSES[idx % 4]}`}
                />
              </div>
            ))}
          </div>
        </div>

        {/* Right: Brand, Title, Price & Action Card */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <div className="h-5 w-28 rounded-full skeleton-shimmer-soft" />
            <div className="h-8 sm:h-9 w-[88%] rounded-xl skeleton-shimmer skeleton-delay-1" />
            <div className="h-4 w-[65%] rounded-full skeleton-shimmer-soft skeleton-delay-2" />
            <div className="flex items-center gap-3 pt-1">
              <div className="h-4 w-24 rounded-full skeleton-shimmer-soft skeleton-delay-2" />
              <div className="h-4 w-20 rounded-full skeleton-shimmer-soft skeleton-delay-3" />
            </div>
          </div>

          {/* Purchase Box Skeleton */}
          <div className="rounded-3xl border border-slate-100 bg-white shadow-[0_14px_40px_-26px_rgba(15,23,42,0.14)] p-5 sm:p-6 space-y-4">
            <div className="flex items-baseline gap-3">
              <div className="h-9 w-44 rounded-xl skeleton-shimmer skeleton-delay-1" />
              <div className="h-4 w-24 rounded-full skeleton-shimmer-soft skeleton-delay-2" />
            </div>
            <div className="h-11 w-36 rounded-2xl skeleton-shimmer-soft skeleton-delay-2" />
            <div className="flex gap-3">
              <div className="flex-1 h-12 rounded-2xl skeleton-shimmer skeleton-delay-2" />
              <div className="w-12 h-12 rounded-2xl skeleton-shimmer-soft skeleton-delay-3 shrink-0" />
            </div>
            <div className="h-12 w-full rounded-2xl skeleton-shimmer skeleton-delay-3" />
          </div>

          {/* Spec Highlights */}
          <div className="space-y-2.5 pt-2">
            <div className="h-4 w-32 rounded-full skeleton-shimmer-soft" />
            <div className="h-3.5 w-full rounded-full skeleton-shimmer-soft skeleton-delay-1" />
            <div className="h-3.5 w-[90%] rounded-full skeleton-shimmer-soft skeleton-delay-2" />
            <div className="h-3.5 w-[76%] rounded-full skeleton-shimmer-soft skeleton-delay-3" />
          </div>
        </div>
      </div>

      {/* Related Products Row */}
      <div className="space-y-5 pt-6 border-t border-slate-100">
        <div className="h-6 w-48 rounded-lg skeleton-shimmer" />
        <ProductGridSkeleton count={4} />
      </div>
    </div>
  </div>
);
