import React from 'react';
import { Heart, ShoppingCart, Eye, Check, Flame, Sparkles, Star } from 'lucide-react';
import { Product } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { formatFCFA } from '../utils/marketplaceStorage';

interface CardBaseProps {
  product: Product;
  isWishlisted: boolean;
  justAdded: boolean;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickView?: (product: Product) => void;
}

export const HotDealCard: React.FC<CardBaseProps> = ({
  product,
  isWishlisted,
  justAdded,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
}) => (
  <article className="group bg-white rounded-2xl flex flex-col justify-between transition-all duration-300 hover:-translate-y-1">
    <div>
      <div className="relative aspect-square rounded-2xl bg-[#F4F8FF]/70 ring-1 ring-blue-100/80 overflow-hidden mb-3.5">
        <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-0.5 bg-[#1D4ED8] text-white text-[9.5px] leading-none font-extrabold uppercase tracking-wide px-1.5 py-1 rounded-md shadow-xs tabular-nums">
          <Flame className="w-2.5 h-2.5 shrink-0" />
          <span>{product.discountPercent ? `-${product.discountPercent}%` : 'Deal'}</span>
        </span>
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 z-10 w-8 h-8 rounded-full flex items-center justify-center transition-colors cursor-pointer backdrop-blur-xs ${
            isWishlisted
              ? 'bg-rose-50/95 text-[#E11D48]'
              : 'bg-white/85 text-slate-600 hover:text-[#E11D48]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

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

      <div className="px-1">
        <p className="text-[11px] font-medium text-slate-400 truncate">
          {product.brand} · {product.subCategoryName || product.categoryName}
        </p>
        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="text-left w-full cursor-pointer mt-0.5"
        >
          <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-1">
            {product.name}
          </h3>
        </button>

        <div className="mt-1.5 flex items-baseline flex-wrap gap-x-2 gap-y-0.5 mb-3">
          <span className="text-[15px] font-extrabold text-[#1D4ED8] tabular-nums">
            {formatFCFA(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-[11px] text-slate-400 line-through tabular-nums">
              {formatFCFA(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </div>

    <button
      type="button"
      onClick={() => onAddToCart(product)}
      className={`group/cart w-full h-11 rounded-xl text-xs font-bold tracking-wide flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer ring-1 ring-inset active:scale-[0.98] ${
        justAdded
          ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white ring-white/25 shadow-[0_10px_22px_-10px_rgba(5,150,105,0.55)]'
          : 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#1E3A8A] text-white ring-white/20 shadow-[0_10px_22px_-10px_rgba(29,78,216,0.6)] hover:shadow-[0_14px_26px_-8px_rgba(29,78,216,0.75)] hover:-translate-y-0.5'
      }`}
    >
      <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover/cart:scale-105">
        {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
      </span>
      <span>{justAdded ? 'Added to Cart' : 'Add to Cart'}</span>
    </button>
  </article>
);

// Relaxed, spacious, edgeless showcase card for New Arrivals
export const NewArrivalCard: React.FC<CardBaseProps> = ({
  product,
  isWishlisted,
  justAdded,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onQuickView,
}) => (
  <article className="group flex flex-col justify-between transition-all duration-300 hover:-translate-y-1">
    <div>
      <div className="relative aspect-[4/3] rounded-3xl bg-[#F4F8FF]/70 ring-1 ring-blue-100/80 overflow-hidden mb-4">
        <span className="absolute top-3 left-3 z-10 inline-flex items-center gap-1 bg-[#1D4ED8] text-white text-[9.5px] leading-none font-extrabold tracking-wide uppercase px-2 py-1 rounded-md shadow-xs">
          <Sparkles className="w-2.5 h-2.5 shrink-0" />
          <span>New</span>
        </span>

        <div className="absolute top-3.5 right-3.5 z-10 flex items-center gap-1.5">
          {onQuickView && (
            <button
              type="button"
              onClick={() => onQuickView(product)}
              title="Quick View"
              aria-label={`Quick view ${product.name}`}
              className="w-8 h-8 rounded-full bg-white/95 backdrop-blur-xs ring-1 ring-blue-100 text-slate-600 hover:bg-[#1D4ED8] hover:text-white hover:ring-[#1D4ED8] shadow-xs flex items-center justify-center transition-all cursor-pointer"
            >
              <Eye className="w-4 h-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => onToggleWishlist(product.id)}
            aria-label={`Save ${product.name} to wishlist`}
            className={`w-8 h-8 rounded-full backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer ${
              isWishlisted
                ? 'bg-rose-50/95 text-[#E11D48]'
                : 'bg-white/90 text-slate-600 hover:text-[#E11D48]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>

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

      <div className="px-1">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-400 mb-1">
          <span className="font-semibold text-[#1D4ED8]">{product.brand}</span>
          <span className="truncate">{product.keySpec}</span>
        </div>

        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="text-left w-full cursor-pointer"
        >
          <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-1">
            {product.name}
          </h3>
        </button>

        <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
          {product.shortDesc}
        </p>
      </div>
    </div>

    <div className="px-1 mt-4 flex items-center justify-between gap-3">
      <span className="text-base font-extrabold text-slate-900 tabular-nums">
        {formatFCFA(product.price)}
      </span>
      <button
        type="button"
        onClick={() => onAddToCart(product)}
        className={`group/cart px-4 h-10 rounded-xl text-xs font-bold tracking-wide flex items-center gap-2 transition-all duration-200 whitespace-nowrap cursor-pointer ring-1 ring-inset active:scale-[0.98] ${
          justAdded
            ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white ring-white/25 shadow-[0_10px_20px_-10px_rgba(5,150,105,0.55)]'
            : 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#1E3A8A] text-white ring-white/20 shadow-[0_10px_20px_-10px_rgba(29,78,216,0.55)] hover:shadow-[0_14px_24px_-8px_rgba(29,78,216,0.72)] hover:-translate-y-0.5'
        }`}
      >
        <span className="w-5 h-5 rounded-md bg-white/15 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover/cart:scale-105">
          {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
        </span>
        <span>{justAdded ? 'Added' : 'Add to Cart'}</span>
      </button>
    </div>
  </article>
);

export const CatalogProductCard: React.FC<CardBaseProps> = ({
  product,
  isWishlisted,
  justAdded,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
}) => (
  <article className="group flex flex-col justify-between transition-all duration-300 hover:-translate-y-1">
    <div>
      <div className="relative aspect-square rounded-2xl bg-[#F4F8FF]/70 ring-1 ring-blue-100/80 overflow-hidden mb-3.5">
        {product.allocation === 'hot_deal' || product.isHotDeal ? (
          <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-0.5 bg-[#2563EB] text-white text-[9.5px] leading-none font-extrabold uppercase tracking-wide px-1.5 py-1 rounded-md shadow-xs tabular-nums">
            <Flame className="w-2.5 h-2.5 shrink-0" />
            <span>{product.discountPercent ? `-${product.discountPercent}%` : 'Deal'}</span>
          </span>
        ) : product.allocation === 'new_arrival' || product.isNewArrival ? (
          <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-0.5 bg-[#1D4ED8] text-white text-[9.5px] leading-none font-extrabold uppercase tracking-wide px-1.5 py-1 rounded-md shadow-xs">
            <Sparkles className="w-2.5 h-2.5 shrink-0" />
            <span>New</span>
          </span>
        ) : product.allocation === 'featured' || product.isFeatured ? (
          <span className="absolute top-2.5 left-2.5 z-10 inline-flex items-center gap-0.5 bg-blue-600 text-white text-[9.5px] leading-none font-extrabold uppercase tracking-wide px-1.5 py-1 rounded-md shadow-xs">
            <Star className="w-2.5 h-2.5 shrink-0" />
            <span>Top</span>
          </span>
        ) : null}
        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={`Save ${product.name} to wishlist`}
          className={`absolute top-3 right-3 z-10 w-8 h-8 rounded-full backdrop-blur-xs flex items-center justify-center transition-colors cursor-pointer ${
            isWishlisted
              ? 'bg-rose-50/95 text-[#E11D48]'
              : 'bg-white/85 text-slate-600 hover:text-[#E11D48]'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>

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

      <div className="px-1">
        <p className="text-[11px] font-medium text-slate-400 truncate">
          {product.brand} · {product.subCategoryName || product.categoryName}
        </p>

        <button
          type="button"
          onClick={() => onOpenProduct(product)}
          className="text-left w-full cursor-pointer mt-0.5"
        >
          <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-1">
            {product.name}
          </h3>
        </button>

        <div className="mt-1.5 flex items-baseline flex-wrap gap-x-2 gap-y-0.5 mb-3">
          <span
            className={`text-[15px] font-extrabold tabular-nums ${
              product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
            }`}
          >
            {formatFCFA(product.price)}
          </span>
          {product.originalPrice && (
            <span className="text-[11px] text-slate-400 line-through tabular-nums">
              {formatFCFA(product.originalPrice)}
            </span>
          )}
        </div>
      </div>
    </div>

    <button
      type="button"
      onClick={() => onAddToCart(product)}
      className={`group/cart w-full h-11 rounded-xl text-xs font-bold tracking-wide flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer ring-1 ring-inset active:scale-[0.98] ${
        justAdded
          ? 'bg-gradient-to-r from-emerald-600 to-emerald-500 text-white ring-white/25 shadow-[0_10px_22px_-10px_rgba(5,150,105,0.55)]'
          : 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] hover:from-[#1E40AF] hover:via-[#1D4ED8] hover:to-[#1E3A8A] text-white ring-white/20 shadow-[0_10px_22px_-10px_rgba(29,78,216,0.6)] hover:shadow-[0_14px_26px_-8px_rgba(29,78,216,0.75)] hover:-translate-y-0.5'
      }`}
    >
      <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center shrink-0 transition-transform duration-200 group-hover/cart:scale-105">
        {justAdded ? <Check className="w-3.5 h-3.5" /> : <ShoppingCart className="w-3.5 h-3.5" />}
      </span>
      <span>{justAdded ? 'Added' : 'Add to Cart'}</span>
    </button>
  </article>
);
