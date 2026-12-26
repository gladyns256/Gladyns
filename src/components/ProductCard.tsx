import React from 'react';
import { ShoppingCart, Heart, Check } from 'lucide-react';
import { Product } from '../types/store';
import { ResilientImage } from './ResilientImage';

interface ProductCardProps {
  product: Product;
  isWishlisted: boolean;
  justAdded: boolean;
  onQuickAdd: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenDetail: (product: Product) => void;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  isWishlisted,
  justAdded,
  onQuickAdd,
  onToggleWishlist,
  onOpenDetail,
}) => {
  return (
    <article className="group bg-white rounded-xl border border-slate-200/80 p-3.5 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md">
      <div>
        {/* Product Image Stage */}
        <button
          type="button"
          onClick={() => onOpenDetail(product)}
          className="relative w-full aspect-square rounded-lg bg-[#F4F6F9] overflow-hidden mb-3.5 block cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
        >
          {product.discountPercent && (
            <span className="absolute top-2.5 left-2.5 z-10 bg-[#EF4444] text-white text-[11px] font-bold px-2 py-0.5 rounded tabular-nums">
              -{product.discountPercent}%
            </span>
          )}
          <ResilientImage
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </button>

        {/* Clean Title & Price */}
        <div className="mb-3">
          <p className="text-[11px] font-medium uppercase tracking-wider text-slate-400 mb-0.5">
            {product.brand} · {product.categoryLabel}
          </p>
          <button
            type="button"
            onClick={() => onOpenDetail(product)}
            className="text-left w-full cursor-pointer"
          >
            <h3 className="text-sm font-semibold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
              {product.name}
            </h3>
          </button>

          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="text-[15px] font-bold text-slate-900 tabular-nums">
              ${product.price.toFixed(2)}
            </span>
            {product.originalPrice && (
              <span className="text-xs text-[#DC2626] decoration-[#DC2626] line-through tabular-nums">
                ${product.originalPrice.toFixed(2)}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Action Row: Add to Cart + Wishlist */}
      <div className="flex items-center gap-2 pt-1">
        <button
          type="button"
          onClick={() => onQuickAdd(product)}
          className={`flex-1 h-9 rounded-lg border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
            justAdded
              ? 'bg-emerald-600 border-emerald-600 text-white'
              : 'border-slate-200 text-slate-800 hover:bg-[#2563EB] hover:border-[#2563EB] hover:text-white'
          }`}
        >
          {justAdded ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Added</span>
            </>
          ) : (
            <>
              <ShoppingCart className="w-3.5 h-3.5" />
              <span>Add to Cart</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={isWishlisted ? `Remove ${product.name} from wishlist` : `Add ${product.name} to wishlist`}
          className={`w-9 h-9 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
            isWishlisted
              ? 'border-rose-200 bg-rose-50 text-rose-600'
              : 'border-slate-200 text-slate-500 hover:border-slate-300 hover:text-rose-500'
          }`}
        >
          <Heart className={`w-4 h-4 ${isWishlisted ? 'fill-current' : ''}`} />
        </button>
      </div>
    </article>
  );
};
