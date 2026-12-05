import React, { useEffect, useMemo, useState } from 'react';
import {
  X,
  Star,
  ShoppingCart,
  ArrowRight,
  Heart,
  Check,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  Sparkles,
  Flame,
  PackageCheck,
} from 'lucide-react';
import { Product } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { VerifiedBadge } from './BrandMark';
import { formatFCFA } from '../utils/marketplaceStorage';
import { ShareLinkButton } from './ShareLinkButton';

interface QuickViewModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, quantity?: number) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenFullProduct: (product: Product) => void;
}

export const QuickViewModal: React.FC<QuickViewModalProps> = ({
  product,
  isWishlisted,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onOpenFullProduct,
}) => {
  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);

  const galleryImages = useMemo(() => {
    if (!product) return [];
    const list = [product.image, ...(product.gallery || [])].filter(Boolean);
    return Array.from(new Set(list));
  }, [product]);

  useEffect(() => {
    setSelectedImageIdx(0);
    setQuantity(1);
    setJustAdded(false);
  }, [product?.id]);

  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [product, onClose]);

  if (!product) return null;

  const activeImage = galleryImages[selectedImageIdx] || product.image;
  const maxQty = Math.max(1, Math.min(product.stockCount || 10, 10));
  const isAvailable = product.inStock && product.stockCount > 0;
  const savingsAmount =
    product.originalPrice && product.originalPrice > product.price
      ? product.originalPrice - product.price
      : 0;
  const topSpecs = (product.specs || []).slice(0, 4);

  const handleAddClick = () => {
    if (!isAvailable) return;
    onAddToCart(product, quantity);
    setJustAdded(true);
    window.setTimeout(() => {
      setJustAdded(false);
    }, 1600);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-950/65 backdrop-blur-sm animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label={`Quick view ${product.name}`}
      onClick={onClose}
    >
      <div
        className="relative bg-white rounded-3xl max-w-4xl w-full max-h-[92vh] overflow-hidden shadow-[0_32px_70px_-15px_rgba(11,31,77,0.38)] ring-1 ring-blue-100/80 flex flex-col md:grid md:grid-cols-12"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Fixed Top-Right Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close quick view"
          className="absolute top-3.5 right-3.5 z-20 w-9 h-9 rounded-full bg-white/95 hover:bg-[#EFF6FF] text-slate-500 hover:text-[#1D4ED8] ring-1 ring-blue-100 shadow-sm flex items-center justify-center transition-colors cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Left Column: Clean Studio Media Showcase */}
        <div className="md:col-span-6 bg-[#F4F8FF] p-4 sm:p-6 flex flex-col justify-between gap-4 border-b md:border-b-0 md:border-r border-blue-100/80 shrink-0">
          <div className="space-y-3">
            {/* Main Aspect-Locked Product Image */}
            <div className="relative aspect-[4/3] sm:aspect-square w-full rounded-2xl bg-white ring-1 ring-blue-100/80 overflow-hidden shadow-xs">
              {product.isHotDeal && product.discountPercent ? (
                <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 bg-[#1D4ED8] text-white text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-lg shadow-xs tabular-nums">
                  <Flame className="w-3 h-3 shrink-0" />
                  <span>-{product.discountPercent}%</span>
                </span>
              ) : product.isNewArrival ? (
                <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 bg-[#1D4ED8] text-white text-[10px] font-extrabold uppercase tracking-wide px-2.5 py-1 rounded-lg shadow-xs">
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>New Arrival</span>
                </span>
              ) : null}

              <ResilientImage
                src={activeImage}
                alt={product.name}
                className="w-full h-full object-cover transition-transform duration-300"
              />
            </div>

            {/* Interactive Thumbnail Gallery */}
            {galleryImages.length > 1 && (
              <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
                {galleryImages.slice(0, 5).map((imgUrl, idx) => (
                  <button
                    key={`${product.id}-thumb-${idx}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(idx)}
                    aria-label={`View image ${idx + 1}`}
                    className={`w-14 h-14 rounded-xl overflow-hidden bg-white shrink-0 transition-all cursor-pointer ${
                      idx === selectedImageIdx
                        ? 'ring-2 ring-[#2563EB] shadow-xs'
                        : 'ring-1 ring-blue-100 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={imgUrl}
                      alt={`${product.name} preview ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Clean Reassurance Footer (Desktop) */}
          <div className="hidden md:grid grid-cols-2 gap-3 pt-3 border-t border-blue-100/90 text-[11px] text-slate-600">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span className="font-medium leading-tight">100% Authentic Warranty</span>
            </div>
            <div className="flex items-center gap-2">
              <Truck className="w-4 h-4 text-[#2563EB] shrink-0" />
              <span className="font-medium leading-tight">Fast Abidjan Delivery</span>
            </div>
          </div>
        </div>

        {/* Right Column: Structured Product Details & Sticky Purchase Footer */}
        <div className="md:col-span-6 flex flex-col min-h-0 flex-1 bg-white">
          {/* Scrollable Info Body */}
          <div className="p-5 sm:p-6 md:p-7 overflow-y-auto flex-1 space-y-4">
            {/* Brand & Category */}
            <div className="flex items-center flex-wrap gap-2 pr-10">
              <VerifiedBadge label={`${product.brand} Official`} />
              <span className="text-slate-300" aria-hidden="true">
                ·
              </span>
              <span className="text-xs font-medium text-slate-500">
                {product.categoryName}
              </span>
            </div>

            {/* Product Name & Key Spec Subtitle */}
            <div>
              <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight leading-snug">
                {product.name}
              </h3>
              {product.keySpec && (
                <p className="text-xs font-medium text-slate-500 mt-1">
                  {product.keySpec}
                </p>
              )}
            </div>

            {/* Rating & Availability Row */}
            <div className="flex items-center flex-wrap gap-x-2.5 gap-y-1 text-xs text-slate-600">
              {product.reviewCount > 0 && product.rating > 0 && (
                <>
                  <span className="inline-flex items-center gap-1 font-bold text-slate-900 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {product.rating.toFixed(1)}
                  </span>
                  <span className="tabular-nums text-slate-500 inline-flex items-center gap-1">
                    <span>{product.reviewCount}</span>
                    <span>{product.reviewCount === 1 ? 'review' : 'reviews'}</span>
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                </>
              )}
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  isAvailable ? 'text-emerald-700' : 'text-rose-600'
                }`}
              >
                <PackageCheck className="w-3.5 h-3.5 shrink-0" />
                <span>{isAvailable ? 'In Stock' : 'Out of Stock'}</span>
              </span>
            </div>

            {/* Price Summary Block */}
            <div className="rounded-2xl bg-[#F4F8FF]/80 border border-blue-100 px-4 py-3.5">
              <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-1">
                <span className="text-2xl font-extrabold text-[#1D4ED8] tabular-nums tracking-tight">
                  {formatFCFA(product.price)}
                </span>
                {product.originalPrice && product.originalPrice > product.price && (
                  <span className="text-sm text-slate-400 line-through tabular-nums">
                    {formatFCFA(product.originalPrice)}
                  </span>
                )}
              </div>
              {savingsAmount > 0 && (
                <p className="text-[11px] font-semibold text-emerald-700 mt-1 tabular-nums flex items-center gap-1">
                  <span>You save</span>
                  <span>{formatFCFA(savingsAmount)}</span>
                </p>
              )}
            </div>

            {/* Description */}
            <p className="text-[13px] text-slate-600 leading-relaxed">
              {product.shortDesc}
            </p>

            {/* Key Specifications Grid */}
            {topSpecs.length > 0 && (
              <div className="space-y-2 pt-1">
                <p className="text-xs font-bold text-slate-900">Key Specifications</p>
                <div className="grid grid-cols-2 gap-2">
                  {topSpecs.map((spec) => (
                    <div
                      key={`${product.id}-${spec.label}`}
                      className="rounded-xl border border-blue-100/90 bg-white px-3 py-2"
                    >
                      <p className="text-[10.5px] font-medium text-slate-400 truncate">
                        {spec.label}
                      </p>
                      <p className="text-xs font-semibold text-slate-900 truncate mt-0.5">
                        {spec.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Contiguous Purchase Footer */}
          <div className="px-5 py-4 sm:px-6 sm:py-5 border-t border-blue-100 bg-white space-y-2.5 shrink-0">
            <div className="flex items-center gap-2.5">
              {/* Quantity Stepper */}
              {isAvailable && (
                <div
                  className="h-11 rounded-xl border border-blue-100 bg-[#F4F8FF]/70 flex items-center shrink-0"
                  aria-label="Quantity"
                >
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                    className="w-9 h-full flex items-center justify-center text-slate-600 hover:text-[#1D4ED8] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <Minus className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-7 text-center text-xs font-bold text-slate-900 tabular-nums select-none">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(maxQty, q + 1))}
                    disabled={quantity >= maxQty}
                    aria-label="Increase quantity"
                    className="w-9 h-full flex items-center justify-center text-slate-600 hover:text-[#1D4ED8] disabled:opacity-35 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Primary Add to Cart CTA */}
              <button
                type="button"
                disabled={!isAvailable}
                onClick={handleAddClick}
                className={`group/cart flex-1 h-11 rounded-xl text-xs font-bold tracking-wide flex items-center justify-center gap-2 transition-all duration-200 whitespace-nowrap ring-1 ring-inset ${
                  !isAvailable
                    ? 'bg-slate-200 text-slate-500 ring-slate-200 cursor-not-allowed'
                    : justAdded
                      ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white ring-white/25 shadow-[0_10px_22px_-10px_rgba(5,150,105,0.55)] cursor-pointer'
                      : 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#1E3A8A] text-white ring-white/20 shadow-[0_10px_22px_-10px_rgba(29,78,216,0.6)] hover:shadow-[0_14px_26px_-8px_rgba(29,78,216,0.75)] hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer'
                }`}
              >
                <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover/cart:scale-105">
                  {justAdded ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <ShoppingCart className="w-3.5 h-3.5" />
                  )}
                </span>
                <span>
                  {!isAvailable
                    ? 'Out of Stock'
                    : justAdded
                      ? 'Added to Cart'
                      : 'Add to Cart'}
                </span>
              </button>

              {/* Wishlist Toggle */}
              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer border ${
                  isWishlisted
                    ? 'bg-rose-50 border-rose-200 text-[#E11D48]'
                    : 'bg-[#F4F8FF] border-blue-100 text-slate-500 hover:text-[#E11D48] hover:bg-rose-50/60'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            {/* Full Specifications + Shareable Product Link */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenFullProduct(product);
                }}
                className="flex-1 h-10 rounded-xl bg-[#F4F8FF] hover:bg-[#EFF6FF] border border-blue-100/90 text-xs font-semibold text-[#1D4ED8] flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>View Full Specifications</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <ShareLinkButton
                route={{ view: 'product-detail', productId: product.id }}
                label="Copy Link"
                copiedLabel="Copied!"
                variant="subtle"
                className="h-10 px-3.5"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
