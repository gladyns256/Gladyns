import React, { useState, useEffect } from 'react';
import { X, Star, Heart, ShoppingCart, Check, Minus, Plus, ShieldCheck, Truck } from 'lucide-react';
import { Product, ProductVariant } from '../types/store';
import { ResilientImage } from './ResilientImage';

interface ProductModalProps {
  product: Product | null;
  isWishlisted: boolean;
  onClose: () => void;
  onAddToCart: (product: Product, variant: ProductVariant, quantity: number) => void;
  onToggleWishlist: (productId: string) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  isWishlisted,
  onClose,
  onAddToCart,
  onToggleWishlist,
}) => {
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [addedFeedback, setAddedFeedback] = useState(false);

  useEffect(() => {
    if (product) {
      setSelectedVariant(product.variants[0]);
      setQuantity(1);
      setAddedFeedback(false);
    }
  }, [product]);

  if (!product || !selectedVariant) return null;

  const finalUnitPrice = product.price + (selectedVariant.priceDelta || 0);

  const handleAdd = () => {
    onAddToCart(product, selectedVariant, quantity);
    setAddedFeedback(true);
    setTimeout(() => setAddedFeedback(false), 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdp-title"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-4xl w-full max-h-[92vh] overflow-y-auto shadow-2xl border border-slate-200 grid grid-cols-1 md:grid-cols-2"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Product Studio Image */}
        <div className="bg-[#F4F6F9] p-6 sm:p-8 flex items-center justify-center relative min-h-[300px]">
          {product.discountPercent && (
            <span className="absolute top-4 left-4 bg-[#EF4444] text-white text-xs font-bold px-2.5 py-1 rounded tabular-nums">
              Save {product.discountPercent}%
            </span>
          )}
          <ResilientImage
            src={product.image}
            alt={product.name}
            className="w-full max-w-[340px] aspect-square object-contain rounded-xl"
          />
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-4 mb-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-blue-600">
                {product.brand} · {product.categoryLabel}
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close product details"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <h2 id="pdp-title" className="font-display text-2xl font-bold text-slate-900 mb-2">
              {product.name}
            </h2>

            {/* Rating & Availability */}
            <div className="flex items-center gap-3 text-xs text-slate-600 mb-4">
              {product.reviewCount > 0 && product.rating > 0 && (
                <>
                  <span className="inline-flex items-center gap-1 font-semibold text-slate-900 tabular-nums">
                    <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                    {product.rating.toFixed(1)}
                  </span>
                  <span className="text-slate-300">·</span>
                  <span className="tabular-nums">
                    {product.reviewCount} {product.reviewCount === 1 ? 'review' : 'reviews'}
                  </span>
                  <span className="text-slate-300">·</span>
                </>
              )}
              <span className="text-emerald-700 font-semibold">In Stock</span>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-2.5 mb-4">
              <span className="text-2xl font-bold text-slate-900 tabular-nums">
                ${finalUnitPrice.toFixed(2)}
              </span>
              {product.originalPrice && (
                <span className="text-sm text-[#DC2626] decoration-[#DC2626] line-through tabular-nums">
                  ${(product.originalPrice + (selectedVariant.priceDelta || 0)).toFixed(2)}
                </span>
              )}
            </div>

            <p className="text-sm text-slate-600 leading-relaxed mb-5">
              {product.shortDesc}
            </p>

            {/* Variant Selector */}
            <div className="mb-5">
              <p className="text-xs font-semibold text-slate-800 uppercase tracking-wider mb-2">
                Configuration
              </p>
              <div className="flex flex-wrap gap-2">
                {product.variants.map((variant) => {
                  const active = variant.id === selectedVariant.id;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => setSelectedVariant(variant)}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold'
                          : 'border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      {variant.label}
                      {variant.priceDelta ? (
                        <span className="ml-1.5 text-slate-500 tabular-nums">
                          ({variant.priceDelta > 0 ? `+$${variant.priceDelta}` : `-$${Math.abs(variant.priceDelta)}`})
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Technical Specs Grid */}
            <div className="border-t border-slate-100 pt-4 mb-6 grid grid-cols-2 gap-x-4 gap-y-2.5 text-xs">
              {product.specs.map((spec) => (
                <div key={spec.label}>
                  <span className="block text-slate-400">{spec.label}</span>
                  <span className="font-medium text-slate-800">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Purchase Controls */}
          <div className="space-y-3 pt-2 border-t border-slate-100">
            <div className="flex items-center gap-3">
              {/* Quantity Stepper */}
              <div className="flex items-center border border-slate-200 rounded-lg h-11">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-9 h-full flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <Minus className="w-3.5 h-3.5" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() => setQuantity((q) => Math.min(10, q + 1))}
                  className="w-9 h-full flex items-center justify-center text-slate-600 hover:text-slate-900 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleAdd}
                className={`flex-1 h-11 rounded-lg font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                  addedFeedback
                    ? 'bg-emerald-600 text-white'
                    : 'bg-[#2563EB] hover:bg-[#1D4ED8] text-white'
                }`}
              >
                {addedFeedback ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Added to Cart</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="w-4 h-4" />
                    <span>Add to Cart · ${(finalUnitPrice * quantity).toFixed(2)}</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onToggleWishlist(product.id)}
                aria-label="Save to wishlist"
                className={`w-11 h-11 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                  isWishlisted
                    ? 'border-rose-200 bg-rose-50 text-rose-600'
                    : 'border-slate-200 text-slate-500 hover:border-slate-300'
                }`}
              >
                <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
              </button>
            </div>

            <div className="flex items-center justify-between text-[11px] text-slate-500 pt-1">
              <span className="inline-flex items-center gap-1">
                <Truck className="w-3.5 h-3.5 text-slate-400" />
                Free express shipping over $99
              </span>
              <span className="inline-flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-slate-400" />
                2-Year ArcGear Warranty
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
