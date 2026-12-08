import React, { useState, useMemo } from 'react';
import {
  ArrowLeft,
  Package,
  RotateCcw,
  Search,
  ShoppingBag,
  User,
} from 'lucide-react';
import { PRODUCTS } from '../data/marketplace';
import { OrderRecord, OrderStatus, Product } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { ShareLinkButton } from './ShareLinkButton';
import {
  ORDER_STEPS,
  OrderTimelineStepper,
  getOrderStatusMeta,
} from './OrderTimelineStepper';
import { CatalogProductCard } from './MarketplaceCard';
import { formatFCFA } from '../utils/marketplaceStorage';

const ORDERS_HERO_IMAGES: HeroSlideImage[] = [
  { src: '/src/assets/images/prod_portable_ssd_1794953199269.jpg', alt: 'ArcMarket Express Dispatch' },
  { src: '/src/assets/images/prod_laptop_silver_1794953195870.jpg', alt: 'Order Tracking & History' },
  { src: '/src/assets/images/prod_phone_titanium_1794953198308.jpg', alt: 'Factory-Sealed Deliveries' },
  { src: '/src/assets/images/hero_keyboard_mouse_1794782506971.jpg', alt: 'Verified ArcMarket Shipments' },
];

interface OrdersPageProps {
  products?: Product[];
  orders: OrderRecord[];
  customerId: string;
  wishlistIds?: string[];
  justAddedId?: string | null;
  onAddToCart?: (product: Product) => void;
  onToggleWishlist?: (id: string) => void;
  onReorder: (order: OrderRecord) => void;
  onOpenProduct: (product: Product) => void;
  onOpenTrackOrder: () => void;
  onBackHome: () => void;
  onBrowseDeals: () => void;
}

export const OrdersPage: React.FC<OrdersPageProps> = ({
  products,
  orders,
  customerId,
  wishlistIds = [],
  justAddedId = null,
  onAddToCart,
  onToggleWishlist,
  onReorder,
  onOpenProduct,
  onOpenTrackOrder,
  onBackHome,
  onBrowseDeals,
}) => {
  const catalogProducts = products ?? PRODUCTS;
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [query, setQuery] = useState('');

  const moreToLoveProducts = useMemo(() => {
    const inStock = catalogProducts.filter((p) => p.inStock && p.stockCount > 0);
    const outOfStock = catalogProducts.filter((p) => !p.inStock || p.stockCount <= 0);
    return [...inStock, ...outOfStock].slice(0, 24);
  }, [catalogProducts]);

  const countsByStage = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      'Order Placed': 0,
      Confirmed: 0,
      Processing: 0,
      Shipping: 0,
      Done: 0,
    };
    for (const o of orders) {
      counts[o.status] = (counts[o.status] || 0) + 1;
    }
    return counts;
  }, [orders]);

  const filteredOrders = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (q) {
        const matchesId = order.id.toLowerCase().includes(q);
        const matchesItem = order.items.some((it) => it.name.toLowerCase().includes(q));
        if (!matchesId && !matchesItem) return false;
      }
      return true;
    });
  }, [orders, statusFilter, query]);

  const ordersHeroImages = useMemo(
    () =>
      buildLiveProductHeroSlides(catalogProducts, {
        maxSlides: 6,
        fallbackSlides: ORDERS_HERO_IMAGES,
      }),
    [catalogProducts]
  );

  return (
    <div className="w-full bg-white">
      {/* FULL-BLEED EDGE-TO-EDGE ORDERS HERO BANNER (Rotate-Bloom transition) */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={ordersHeroImages}
          transitionStyle="rotate-bloom"
          intervalMs={4800}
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
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200">
                  Private Order History &amp; 5-Step Tracking
                </p>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 backdrop-blur-sm text-[11px] font-mono font-bold text-white">
                  <User className="w-3 h-3 text-blue-200" />
                  <span>ID: {customerId}</span>
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                My Orders
              </h1>
              <p className="text-xs sm:text-sm text-blue-100/85 mt-1.5 tabular-nums">
                {orders.length} {orders.length === 1 ? 'order' : 'orders'} visible exclusively to
                your private Customer ID
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={onOpenTrackOrder}
                className="inline-flex items-center gap-2 px-5 h-10 rounded-xl bg-white hover:bg-slate-100 text-[#1D4ED8] text-xs font-bold transition-colors cursor-pointer shadow-sm"
              >
                <Package className="w-4 h-4" />
                <span>Track by Order ID</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8">
        {/* 5-Stage Filter Tabs & Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-7">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 lg:pb-0">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-[#1D4ED8] text-white'
                  : 'bg-[#F4F8FF] text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              All ({orders.length})
            </button>
            {ORDER_STEPS.map((step) => (
              <button
                key={step.status}
                type="button"
                onClick={() => setStatusFilter(step.status)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                  statusFilter === step.status
                    ? 'bg-[#1D4ED8] text-white'
                    : 'bg-[#F4F8FF] text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {step.title} ({countsByStage[step.status]})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter by order # or item..."
              className="w-full h-9 pl-9 pr-3.5 rounded-xl bg-[#F4F8FF] text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>
        </div>

        {/* Orders List */}
        {filteredOrders.length === 0 ? (
          <div className="bg-[#F4F8FF] rounded-3xl p-12 text-center">
            <ShoppingBag className="w-9 h-9 text-slate-300 mx-auto mb-3" />
            <h2 className="font-display text-lg font-bold text-slate-900">
              {orders.length === 0 ? 'No orders for this account yet' : 'No matching orders'}
            </h2>
            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
              {orders.length === 0
                ? `Customer ID ${customerId} has no orders yet. Explore today’s hot deals to place your first order.`
                : 'Try clearing your stage filter or search query to view all your orders.'}
            </p>
            <button
              type="button"
              onClick={
                orders.length === 0
                  ? onBrowseDeals
                  : () => {
                      setStatusFilter('all');
                      setQuery('');
                    }
              }
              className="mt-5 px-5 h-10 rounded-xl bg-[#1D4ED8] text-white text-xs font-semibold cursor-pointer"
            >
              {orders.length === 0 ? 'Browse Hot Deals' : 'Show All Orders'}
            </button>
          </div>
        ) : (
          <div className="space-y-5">
            {filteredOrders.map((order) => {
              const meta = getOrderStatusMeta(order.status);
              const StatusIcon = meta.icon;
              return (
                <div key={order.id} className="bg-[#F4F8FF] rounded-3xl p-5 sm:p-6 space-y-5">
                  {/* Top Summary Row */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <span className="font-mono text-sm font-extrabold text-slate-900">
                        #{order.id}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        <StatusIcon className="w-3.5 h-3.5" />
                        <span>{order.status}</span>
                      </span>
                      <span className="text-xs text-slate-400">Placed {order.date}</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                      <span className="text-base font-extrabold text-slate-900 tabular-nums">
                        {formatFCFA(order.total)}
                      </span>
                      <ShareLinkButton
                        route={{ view: 'orders', trackOrderId: order.id }}
                        label="Copy Link"
                        copiedLabel="Copied!"
                        variant="light"
                        className="h-9"
                      />
                      <button
                        type="button"
                        onClick={() => onReorder(order)}
                        className="inline-flex items-center gap-1.5 px-4 h-9 rounded-xl bg-white shadow-xs text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Reorder</span>
                      </button>
                    </div>
                  </div>

                  {/* Live 5-Step Milestone Progress Tracker */}
                  <OrderTimelineStepper status={order.status} timeline={order.timeline} />

                  {/* Ordered Items */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    {order.items.map((item, idx) => {
                      const matchedProduct = catalogProducts.find((p) => p.id === item.productId);
                      return (
                        <button
                          key={`${item.productId}-${idx}`}
                          type="button"
                          onClick={() => matchedProduct && onOpenProduct(matchedProduct)}
                          className="flex items-center gap-3 p-2.5 rounded-2xl bg-white text-left hover:shadow-sm transition-shadow cursor-pointer"
                        >
                          <div className="w-14 h-14 rounded-xl bg-[#F4F8FF] overflow-hidden shrink-0">
                            <ResilientImage
                              src={item.image}
                              alt={item.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                              {item.brand}
                            </p>
                            <p className="text-xs font-bold text-slate-900 truncate">{item.name}</p>
                            <p className="text-[11px] text-slate-500 tabular-nums mt-0.5">
                              {item.quantity} × {formatFCFA(item.price)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Delivery & Payment Metadata */}
                  <div className="text-xs text-slate-500 flex flex-wrap gap-x-6 gap-y-1.5 pt-1">
                    <span>
                      <strong className="text-slate-700">Customer ID:</strong>{' '}
                      <span className="font-mono">{order.customerId}</span>
                    </span>
                    <span>
                      <strong className="text-slate-700">Payment:</strong> {order.paymentMethod}
                    </span>
                    <span>
                      <strong className="text-slate-700">Delivery Address:</strong> {order.street},{' '}
                      {order.city}
                    </span>
                    <span>
                      <strong className="text-slate-700">Recipient:</strong> {order.customerName} (
                      {order.phone})
                    </span>
                    {order.email && (
                      <span>
                        <strong className="text-slate-700">Email:</strong> {order.email}
                      </span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* More to Love — 24 Curated Products */}
        {moreToLoveProducts.length > 0 && onAddToCart && onToggleWishlist && (
          <section className="mt-14 pt-10 border-t border-slate-100">
            <div className="flex items-end justify-between gap-3 mb-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                  More to Love
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
                  Recommended For Your Next Order
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-400 tabular-nums">
                {moreToLoveProducts.length} picks
              </span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
              {moreToLoveProducts.map((product) => (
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
