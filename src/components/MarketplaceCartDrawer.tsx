import React, { useState, useMemo } from 'react';
import {
  X,
  Trash2,
  Minus,
  Plus,
  ShoppingBag,
  ArrowRight,
  Truck,
  Tag,
  Heart,
  Lock,
} from 'lucide-react';
import { PRODUCTS } from '../data/marketplace';
import { CartItem, Product, SiteSettings } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { formatFCFA, isUnbrandedBrand } from '../utils/marketplaceStorage';

interface MarketplaceCartDrawerProps {
  products?: Product[];
  isOpen: boolean;
  isAuthenticated?: boolean;
  items: CartItem[];
  wishlistIds: string[];
  promoCode: string;
  onApplyPromo: (code: string) => void;
  onClose: () => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onUpdateQuantity: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onProceedToCheckout: () => void;
  siteSettings?: SiteSettings;
}

export const MarketplaceCartDrawer: React.FC<MarketplaceCartDrawerProps> = ({
  products,
  isOpen,
  isAuthenticated = false,
  items,
  wishlistIds,
  promoCode,
  onApplyPromo,
  onClose,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onUpdateQuantity,
  onRemoveItem,
  onProceedToCheckout,
  siteSettings,
}) => {
  const catalogProducts = products ?? PRODUCTS;
  const [promoInput, setPromoInput] = useState(promoCode);
  const [promoMsg, setPromoMsg] = useState('');

  const suggestedProducts = useMemo(() => {
    const cartIds = new Set(items.map((i) => i.product.id));
    return [
      ...catalogProducts.filter((p) => !cartIds.has(p.id) && p.inStock && p.stockCount > 0),
      ...catalogProducts.filter((p) => !cartIds.has(p.id) && (!p.inStock || p.stockCount <= 0)),
    ].slice(0, 24);
  }, [catalogProducts, items]);

  if (!isOpen) return null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const freeThreshold = siteSettings?.freeDeliveryThresholdUsd ?? 150;
  const standardDeliveryFee = siteSettings?.standardDeliveryFeeUsd ?? 12;
  const activePromo = (siteSettings?.activePromoCode ?? 'SAVE10').trim().toUpperCase();
  const qualifiesFree =
    subtotal === 0 ||
    standardDeliveryFee <= 0 ||
    (freeThreshold > 0 && subtotal >= freeThreshold);
  const deliveryFee = qualifiesFree ? 0 : standardDeliveryFee;
  const discountRate =
    activePromo && promoCode.trim().toUpperCase() === activePromo ? 0.1 : 0;
  const discountAmount = subtotal * discountRate;
  const total = Math.max(0, subtotal - discountAmount + deliveryFee);
  const remainingForFree = freeThreshold > 0 ? Math.max(0, freeThreshold - subtotal) : 0;

  const handlePromoSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (activePromo && code === activePromo) {
      onApplyPromo(activePromo);
      setPromoMsg(`${activePromo} applied — 10% off!`);
    } else if (!code) {
      onApplyPromo('');
      setPromoMsg('');
    } else {
      setPromoMsg(activePromo ? `Try code ${activePromo} for 10% off.` : 'Invalid promo code.');
    }
  };

  const handleInspectProduct = (product: Product) => {
    onClose();
    onOpenProduct(product);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end bg-slate-950/55 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Shopping Cart"
      onClick={onClose}
    >
      <div
        className="w-full max-w-full sm:max-w-md bg-white h-full shadow-2xl flex flex-col justify-between"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#F4F8FF] flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Your Cart ({items.reduce((s, i) => s + i.quantity, 0)})
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close cart"
            className="p-1.5 rounded-full bg-white text-slate-500 hover:text-slate-900 shadow-xs cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center text-center py-6">
              <div className="w-14 h-14 rounded-full bg-[#F4F8FF] text-slate-400 flex items-center justify-center mb-3.5">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-base font-bold text-slate-900">Your cart is empty</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs">
                Add any of our popular picks below or keep browsing official brand stores.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Free Delivery Progress Bar */}
              {(freeThreshold > 0 || standardDeliveryFee <= 0) && (
                <div className="p-3.5 rounded-2xl bg-[#F4F8FF]">
                  <div className="flex items-center justify-between text-xs mb-2">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
                      <Truck className="w-4 h-4 text-[#1D4ED8]" />
                      {qualifiesFree
                        ? 'Free Local Delivery unlocked!'
                        : `Add ${formatFCFA(remainingForFree, siteSettings?.fcfaRate)} for Free Delivery`}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {freeThreshold > 0
                        ? `${Math.min(100, Math.round((subtotal / freeThreshold) * 100))}%`
                        : '100%'}
                    </span>
                  </div>
                  <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] transition-all duration-300"
                      style={{
                        width: `${
                          freeThreshold > 0 ? Math.min(100, (subtotal / freeThreshold) * 100) : 100
                        }%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {/* Clickable Cart Line Items */}
              <div className="space-y-3">
                {items.map((item) => (
                  <div key={item.product.id} className="p-3 rounded-2xl bg-[#F4F8FF] flex gap-3.5">
                    <button
                      type="button"
                      onClick={() => handleInspectProduct(item.product)}
                      className="w-20 h-20 rounded-xl bg-white shrink-0 overflow-hidden cursor-pointer group"
                      aria-label={`View ${item.product.name}`}
                    >
                      <ResilientImage
                        src={item.product.image}
                        alt={item.product.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleInspectProduct(item.product)}
                          className="text-left min-w-0 cursor-pointer group"
                        >
                          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                            {item.product.brand}
                          </p>
                          <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors truncate">
                            {item.product.name}
                          </h3>
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.product.id)}
                          aria-label={`Remove ${item.product.name}`}
                          className="text-slate-400 hover:text-[#E11D48] p-0.5 cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <div className="flex items-center bg-white rounded-lg h-7 shadow-xs">
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.product.id, -1)}
                            aria-label="Decrease quantity"
                            className="w-7 h-full flex items-center justify-center text-slate-600 cursor-pointer"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="w-7 text-center text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => onUpdateQuantity(item.product.id, 1)}
                            aria-label="Increase quantity"
                            className="w-7 h-full flex items-center justify-center text-slate-600 cursor-pointer"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-sm font-extrabold text-slate-900 tabular-nums">
                          {formatFCFA(item.product.price * item.quantity)}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Promo Code Box */}
              <form onSubmit={handlePromoSubmit} className="pt-1">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                  Promo Code
                </label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Enter SAVE10"
                      className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#F4F8FF] text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 h-9 rounded-xl bg-[#1D4ED8]/10 text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Apply
                  </button>
                </div>
                {promoMsg && (
                  <p
                    className={`text-[11px] mt-1 font-medium ${
                      discountRate > 0 ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {promoMsg}
                  </p>
                )}
              </form>
            </div>
          )}

          {/* Curated Products Shelf Inside Cart Drawer */}
          {suggestedProducts.length > 0 && (
            <div className="pt-4 border-t border-slate-100">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  {items.length === 0 ? 'Popular Picks' : 'Complete Your Order'}
                </h3>
                <span className="text-[11px] text-slate-400">Quick add</span>
              </div>

              <div className="space-y-2.5">
                {suggestedProducts.map((product) => {
                  const wishlisted = wishlistIds.includes(product.id);
                  return (
                    <div
                      key={product.id}
                      className="p-2.5 rounded-2xl bg-[#F4F8FF] hover:bg-slate-100/80 transition-colors flex items-center gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => handleInspectProduct(product)}
                        className="w-14 h-14 rounded-xl bg-white shrink-0 overflow-hidden cursor-pointer"
                        aria-label={`View ${product.name}`}
                      >
                        <ResilientImage
                          src={product.image}
                          alt={product.name}
                          className="w-full h-full object-cover"
                        />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleInspectProduct(product)}
                        className="flex-1 min-w-0 text-left cursor-pointer group"
                      >
                        <p className="text-[10px] font-semibold text-slate-400 truncate">
                          {isUnbrandedBrand(product.brand)
                            ? product.subCategoryName || product.categoryName
                            : product.brand}
                        </p>
                        <p className="text-xs font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors truncate">
                          {product.name}
                        </p>
                        <p
                          className={`text-xs font-extrabold tabular-nums mt-0.5 ${
                            product.isHotDeal ? 'text-[#E11D48]' : 'text-slate-800'
                          }`}
                        >
                          {formatFCFA(product.price)}
                        </p>
                      </button>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => onToggleWishlist(product.id)}
                          aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                          className={`w-8 h-8 rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
                            wishlisted
                              ? 'bg-rose-50 text-[#E11D48]'
                              : 'bg-white text-slate-400 hover:text-[#E11D48]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddToCart(product)}
                          className="h-8 px-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold transition-colors cursor-pointer"
                        >
                          + Add
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Footer Totals */}
        {items.length > 0 && (
          <div className="px-6 py-4 bg-[#F4F8FF] space-y-2">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatFCFA(subtotal)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-xs text-emerald-700 font-semibold">
                <span>Promo ({promoCode})</span>
                <span className="tabular-nums">-{formatFCFA(discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-xs text-slate-600">
              <span>Delivery Fee</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {deliveryFee === 0 ? 'Free' : formatFCFA(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between text-sm font-extrabold text-slate-900 pt-2">
              <span>Total</span>
              <span className="tabular-nums">{formatFCFA(total)}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onProceedToCheckout();
              }}
              className="mt-2 w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {!isAuthenticated && <Lock className="w-4 h-4" />}
              <span>{isAuthenticated ? 'Proceed to Checkout' : 'Sign In to Checkout'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            {!isAuthenticated && (
              <p className="text-[11px] text-center text-slate-500 pt-1">
                Sign in or create an account to order & track delivery. Your cart stays saved.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
