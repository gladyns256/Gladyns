import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Calendar,
  Check,
  ChevronRight,
  Copy,
  Eye,
  Heart,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Receipt,
  Search,
  ShoppingBag,
  ShoppingCart,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import {
  CartItem,
  CustomerAccount,
  NotificationItem,
  OrderRecord,
  Product,
  SavedAddress,
} from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { ProfileAvatar } from '../components/ProfileAvatar';
import { getOrderStatusMeta } from '../components/OrderTimelineStepper';
import { buildWhatsAppUrl, formatFCFA } from '../utils/marketplaceStorage';

interface AdminCustomersWorkspaceProps {
  customers: CustomerAccount[];
  activeCustomerId: string;
  orders: OrderRecord[];
  notifications: NotificationItem[];
  allProducts: Product[];
  cartsByCustomer: Record<string, CartItem[]>;
  wishlistsByCustomer: Record<string, string[]>;
  recentByCustomer: Record<string, string[]>;
  addressesByCustomer: Record<string, SavedAddress[]>;
  restockAlertsByCustomer: Record<string, string[]>;
  fcfaRate: number;
  storeName: string;
  selectedCustomerId?: string | null;
  onSelectCustomer?: (customerId: string | null) => void;
  onOpenOrder: (orderId: string) => void;
  onOpenReceipt: (orderId: string) => void;
}

type ActivityTab =
  | 'orders'
  | 'cart'
  | 'wishlist'
  | 'recent'
  | 'alerts'
  | 'addresses'
  | 'notifications';

/** Crisp WhatsApp Icon SVG */
export const WhatsAppIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
    <path d="M12.03 2C6.51 2 2.02 6.48 2.02 12c0 1.97.57 3.88 1.65 5.52L2 22l4.64-1.62A9.96 9.96 0 0 0 12.03 22C17.55 22 22 17.52 22 12S17.55 2 12.03 2zm5.82 14.12c-.25.7-1.45 1.35-2.01 1.43-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.05-4.43-5.21-4.64-.15-.21-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.31.61-.39.81-.39.2 0 .41.01.59.01.19.01.44-.07.69.53.25.61.86 2.1.94 2.25.08.15.13.33.03.54-.1.21-.15.33-.31.51-.15.18-.32.4-.46.54-.15.15-.31.32-.13.62.18.31.79 1.3 1.7 2.11 1.17 1.04 2.16 1.36 2.47 1.52.31.15.49.13.67-.08.18-.21.77-.9.98-1.21.2-.31.41-.26.69-.15.28.1 1.78.84 2.09.99.31.15.51.23.59.36.08.13.08.75-.17 1.45z" />
  </svg>
);

export const AdminCustomersWorkspace: React.FC<AdminCustomersWorkspaceProps> = ({
  customers,
  activeCustomerId,
  orders,
  notifications,
  allProducts,
  cartsByCustomer,
  wishlistsByCustomer,
  recentByCustomer,
  addressesByCustomer,
  restockAlertsByCustomer,
  fcfaRate,
  storeName,
  selectedCustomerId: controlledCustomerId,
  onSelectCustomer,
  onOpenOrder,
  onOpenReceipt,
}) => {
  const [internalCustomerId, setInternalCustomerId] = useState<string | null>(null);
  const selectedCustomerId =
    controlledCustomerId !== undefined ? controlledCustomerId : internalCustomerId;
  const setSelectedCustomerId = (id: string | null) => {
    setInternalCustomerId(id);
    onSelectCustomer?.(id);
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [activityTab, setActivityTab] = useState<ActivityTab>('orders');
  const [copiedContact, setCopiedContact] = useState<string | null>(null);
  const [previewAvatarCustomer, setPreviewAvatarCustomer] = useState<{
    name: string;
    avatar: string;
    id: string;
  } | null>(null);

  const productById = useMemo(() => {
    const map = new Map<string, Product>();
    for (const p of allProducts) map.set(p.id, p);
    return map;
  }, [allProducts]);

  const enrichedCustomers = useMemo(() => {
    return customers.map((c) => {
      const custOrders = orders.filter((o) => o.customerId === c.id);
      const totalSpentBase = custOrders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
      const cartItems = cartsByCustomer[c.id] ?? [];
      const cartCount = cartItems.reduce((sum, i) => sum + i.quantity, 0);
      const cartValueBase = cartItems.reduce((sum, i) => sum + i.product.price * i.quantity, 0);
      const wishlistProducts = (wishlistsByCustomer[c.id] ?? [])
        .map((id) => productById.get(id))
        .filter((p): p is Product => Boolean(p));
      const recentProducts = (recentByCustomer[c.id] ?? [])
        .map((id) => productById.get(id))
        .filter((p): p is Product => Boolean(p));
      const restockProducts = (restockAlertsByCustomer[c.id] ?? [])
        .map((id) => productById.get(id))
        .filter((p): p is Product => Boolean(p));
      const addresses = addressesByCustomer[c.id] ?? [];
      const custNotifications = notifications.filter((n) => n.customerId === c.id);

      const totalActivities =
        custOrders.length +
        cartCount +
        wishlistProducts.length +
        recentProducts.length +
        restockProducts.length;

      return {
        ...c,
        orders: custOrders,
        totalSpentBase,
        cartItems,
        cartCount,
        cartValueBase,
        wishlistProducts,
        recentProducts,
        restockProducts,
        addresses,
        notifications: custNotifications,
        totalActivities,
      };
    });
  }, [
    customers,
    orders,
    cartsByCustomer,
    wishlistsByCustomer,
    recentByCustomer,
    restockAlertsByCustomer,
    addressesByCustomer,
    notifications,
    productById,
  ]);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return enrichedCustomers;
    return enrichedCustomers.filter(
      (c) =>
        c.id.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [enrichedCustomers, searchQuery]);

  const selectedCustomer = useMemo(
    () => enrichedCustomers.find((c) => c.id === selectedCustomerId) || null,
    [enrichedCustomers, selectedCustomerId]
  );

  const handleCopy = (value: string) => {
    try {
      navigator.clipboard.writeText(value);
    } catch {
      // Ignore clipboard unavailability
    }
    setCopiedContact(value);
    window.setTimeout(() => setCopiedContact((prev) => (prev === value ? null : prev)), 1500);
  };

  // =========================================================================
  // VIEW B: CLICKED CUSTOMER 360° PROFILE & FULL WEB ACTIVITY HUB
  // =========================================================================
  if (selectedCustomer) {
    const waUrl = buildWhatsAppUrl(
      selectedCustomer.phone,
      `Bonjour ${selectedCustomer.fullName}, ici le service client ${storeName} (ID: ${selectedCustomer.id}). Comment pouvons-nous vous aider aujourd'hui ?`
    );
    const mailUrl = `mailto:${encodeURIComponent(selectedCustomer.email)}?subject=${encodeURIComponent(
      `${storeName} · Customer Support (${selectedCustomer.id})`
    )}`;
    const primaryAddress =
      selectedCustomer.addresses.find((a) => a.isDefault) || selectedCustomer.addresses[0];
    const authLabel =
      selectedCustomer.authProvider === 'google'
        ? 'Google Account'
        : selectedCustomer.authProvider === 'both'
          ? 'Google & Password'
          : 'Email & Password';

    return (
      <div className="space-y-6">
        {previewAvatarCustomer && (
          <div
            onClick={() => setPreviewAvatarCustomer(null)}
            className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-label={`${previewAvatarCustomer.name} profile photo`}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative bg-white rounded-3xl p-4 max-w-sm w-full shadow-2xl space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-display text-sm font-extrabold text-slate-900 truncate">
                    {previewAvatarCustomer.name}
                  </p>
                  <p className="font-mono text-[11px] font-bold text-[#1D4ED8]">
                    {previewAvatarCustomer.id}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewAvatarCustomer(null)}
                  aria-label="Close photo preview"
                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="aspect-square rounded-2xl overflow-hidden bg-[#F4F8FF] border border-slate-200">
                <img
                  src={previewAvatarCustomer.avatar}
                  alt={previewAvatarCustomer.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedCustomerId(null)}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to All Customers</span>
          </button>

          <span className="font-mono text-xs font-bold text-[#1D4ED8]">
            Customer Profile · {selectedCustomer.id}
          </span>
        </div>

        {/* Customer Executive Identity Hero */}
        <div className="bg-white border border-slate-200/80 shadow-[0_12px_32px_-20px_rgba(15,23,42,0.08)] rounded-3xl p-6 sm:p-7 text-slate-900">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              {selectedCustomer.avatar ? (
                <button
                  type="button"
                  onClick={() =>
                    setPreviewAvatarCustomer({
                      name: selectedCustomer.fullName,
                      avatar: selectedCustomer.avatar!,
                      id: selectedCustomer.id,
                    })
                  }
                  title="Click to enlarge customer profile photo"
                  className="relative group shrink-0 cursor-pointer focus:outline-none"
                >
                  <ProfileAvatar
                    avatar={selectedCustomer.avatar}
                    name={selectedCustomer.fullName}
                    size="lg"
                    shape="rounded"
                    className="shadow-sm ring-2 ring-[#1D4ED8]/20 group-hover:ring-[#1D4ED8] transition-all"
                  />
                  <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-white border border-slate-200 shadow-xs text-[#1D4ED8] flex items-center justify-center">
                    <Eye className="w-3 h-3" />
                  </span>
                </button>
              ) : (
                <ProfileAvatar
                  avatar={selectedCustomer.avatar}
                  name={selectedCustomer.fullName}
                  size="lg"
                  shape="rounded"
                  className="shadow-sm"
                />
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                    {selectedCustomer.fullName}
                  </h2>
                  <span className="px-2.5 py-0.5 rounded-lg bg-white border border-blue-200/80 font-mono text-xs font-bold text-[#1D4ED8]">
                    {selectedCustomer.id}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#F4F8FF] border border-blue-100 text-[11px] font-bold text-slate-700">
                    <ShieldCheck className="w-3 h-3 text-[#1D4ED8]" />
                    <span>{authLabel}</span>
                  </span>
                  {selectedCustomer.id === activeCustomerId && (
                    <span className="px-2.5 py-0.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-[11px] font-bold">
                      Active Storefront Session
                    </span>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1.5">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>
                      Member since {selectedCustomer.createdAt} · {selectedCustomer.totalActivities}{' '}
                      tracked web activities
                    </span>
                  </span>
                  {primaryAddress && (
                    <span className="inline-flex items-center gap-1.5 text-slate-500">
                      <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>
                        {primaryAddress.street}, {primaryAddress.city}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Stats Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-white/90 border border-blue-100 px-4 py-3 shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700/75">
                  Lifetime Spend
                </p>
                <p className="font-display text-sm sm:text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">
                  {formatFCFA(selectedCustomer.totalSpentBase, fcfaRate)}
                </p>
              </div>
              <div className="rounded-2xl bg-white/90 border border-blue-100 px-4 py-3 shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700/75">
                  Orders
                </p>
                <p className="font-display text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">
                  {selectedCustomer.orders.length}
                </p>
              </div>
              <div className="rounded-2xl bg-white/90 border border-blue-100 px-4 py-3 shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700/75">
                  Live Cart
                </p>
                <p className="font-display text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">
                  {selectedCustomer.cartCount}
                </p>
              </div>
              <div className="rounded-2xl bg-white/90 border border-blue-100 px-4 py-3 shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700/75">
                  Wishlist
                </p>
                <p className="font-display text-base font-extrabold text-slate-900 mt-0.5 tabular-nums">
                  {selectedCustomer.wishlistProducts.length}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Dedicated Dual Contact Channels: WhatsApp on One Side, Email on the Other */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* WhatsApp Direct Contact Card */}
          <div className="bg-white rounded-2xl border border-emerald-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-[#25D366]/15 text-[#128C7E] flex items-center justify-center shrink-0">
                <WhatsAppIcon className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  WhatsApp &amp; Registered Phone
                </p>
                <p className="font-mono text-sm sm:text-base font-extrabold text-slate-900 truncate mt-0.5">
                  {selectedCustomer.phone}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopy(selectedCustomer.phone)}
                  className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 inline-flex items-center gap-1 mt-0.5 cursor-pointer"
                >
                  {copiedContact === selectedCustomer.phone ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-600">Number Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy number</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-extrabold transition-colors shrink-0"
            >
              <WhatsAppIcon className="w-4 h-4" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>

          {/* Email Direct Contact Card */}
          <div className="bg-white rounded-2xl border border-blue-200 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#1D4ED8] flex items-center justify-center shrink-0">
                <Mail className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                  Registered Email Address
                </p>
                <p className="text-sm sm:text-base font-extrabold text-slate-900 truncate mt-0.5">
                  {selectedCustomer.email}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopy(selectedCustomer.email)}
                  className="text-[11px] font-semibold text-slate-400 hover:text-slate-700 inline-flex items-center gap-1 mt-0.5 cursor-pointer"
                >
                  {copiedContact === selectedCustomer.email ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-600" />
                      <span className="text-emerald-600">Email Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copy email</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <a
              href={mailUrl}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-extrabold transition-colors shrink-0"
            >
              <Mail className="w-4 h-4" />
              <span>Send Email</span>
            </a>
          </div>
        </div>

        {/* Full Customer Web Activity Console */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          {/* Activity Navigation Tabs */}
          <div className="px-4 py-3 border-b border-slate-200 flex items-center gap-1.5 overflow-x-auto bg-[#F4F8FF]">
            {(
              [
                {
                  id: 'orders',
                  label: 'Orders',
                  count: selectedCustomer.orders.length,
                  icon: ShoppingBag,
                },
                {
                  id: 'cart',
                  label: 'Live Cart',
                  count: selectedCustomer.cartCount,
                  icon: ShoppingCart,
                },
                {
                  id: 'wishlist',
                  label: 'Wishlist',
                  count: selectedCustomer.wishlistProducts.length,
                  icon: Heart,
                },
                {
                  id: 'recent',
                  label: 'Browsed Products',
                  count: selectedCustomer.recentProducts.length,
                  icon: Eye,
                },
                {
                  id: 'alerts',
                  label: 'Restock Alerts',
                  count: selectedCustomer.restockProducts.length,
                  icon: Bell,
                },
                {
                  id: 'addresses',
                  label: 'Addresses',
                  count: selectedCustomer.addresses.length,
                  icon: MapPin,
                },
                {
                  id: 'notifications',
                  label: 'Alerts Sent',
                  count: selectedCustomer.notifications.length,
                  icon: MessageCircle,
                },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = activityTab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActivityTab(t.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white'
                      : 'text-slate-600 hover:bg-white hover:text-slate-900'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{t.label}</span>
                  <span
                    className={`px-1.5 py-0.5 rounded-md text-[10px] tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-slate-200/80 text-slate-600'
                    }`}
                  >
                    {t.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="p-5">
            {/* TAB 1: ORDERS */}
            {activityTab === 'orders' && (
              selectedCustomer.orders.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">
                  This customer has not placed any orders yet.
                </p>
              ) : (
                <div className="space-y-3">
                  {selectedCustomer.orders.map((order) => {
                    const meta = getOrderStatusMeta(order.status);
                    const StatusIcon = meta.icon;
                    return (
                      <div
                        key={order.id}
                        className="rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-[#1D4ED8]/40 transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-xs font-extrabold text-[#1D4ED8]">
                              #{order.id}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${meta.badgeClass}`}
                            >
                              <StatusIcon className="w-3 h-3" />
                              <span>{order.status}</span>
                            </span>
                            <span className="text-[11px] text-slate-400">{order.date}</span>
                          </div>
                          <p className="text-xs text-slate-600 truncate">
                            {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                          </p>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0">
                          <span className="font-display text-sm font-extrabold text-slate-900 tabular-nums">
                            {formatFCFA(order.total, fcfaRate)}
                          </span>
                          <button
                            type="button"
                            onClick={() => onOpenReceipt(order.id)}
                            className="h-8 px-2.5 rounded-lg border border-slate-200 bg-[#F4F8FF] hover:bg-slate-100 text-[11px] font-bold text-slate-700 inline-flex items-center gap-1 cursor-pointer"
                          >
                            <Receipt className="w-3 h-3" />
                            <span>Receipt</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onOpenOrder(order.id)}
                            className="h-8 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                          >
                            <span>Open Order</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}

            {/* TAB 2: LIVE CART */}
            {activityTab === 'cart' && (
              selectedCustomer.cartItems.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">
                  Shopping cart is currently empty.
                </p>
              ) : (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs bg-blue-50/60 border border-blue-100 rounded-xl px-4 py-2.5">
                    <span className="font-semibold text-slate-700">
                      Active Cart Value ({selectedCustomer.cartCount} items)
                    </span>
                    <span className="font-display font-extrabold text-[#1D4ED8] tabular-nums">
                      {formatFCFA(selectedCustomer.cartValueBase, fcfaRate)}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedCustomer.cartItems.map((ci) => (
                      <div
                        key={ci.product.id}
                        className="flex items-center gap-3 p-3 rounded-xl border border-slate-200"
                      >
                        <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                          <ResilientImage
                            src={ci.product.image}
                            alt={ci.product.name}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {ci.product.name}
                          </p>
                          <p className="text-[11px] text-slate-500 tabular-nums">
                            Qty {ci.quantity} × {formatFCFA(ci.product.price, fcfaRate)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )
            )}

            {/* TAB 3: WISHLIST */}
            {activityTab === 'wishlist' && (
              selectedCustomer.wishlistProducts.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">
                  No products saved in wishlist.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selectedCustomer.wishlistProducts.map((p) => (
                    <a
                      key={p.id}
                      href={`/?product=${encodeURIComponent(p.id)}`}
                      className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-[#1D4ED8]/40 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                        <ResilientImage
                          src={p.image}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-[#1D4ED8]">{p.brand}</p>
                        <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                        <p className="text-[11px] font-semibold text-slate-500 tabular-nums">
                          {formatFCFA(p.price, fcfaRate)}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              )
            )}

            {/* TAB 4: RECENTLY BROWSED */}
            {activityTab === 'recent' && (
              selectedCustomer.recentProducts.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">
                  No browsing history recorded yet for this account.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selectedCustomer.recentProducts.map((p) => (
                    <a
                      key={p.id}
                      href={`/?product=${encodeURIComponent(p.id)}`}
                      className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-[#1D4ED8]/40 transition-colors"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                        <ResilientImage
                          src={p.image}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[10px] font-bold uppercase text-slate-400">{p.brand}</p>
                        <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                        <p className="text-[11px] font-semibold text-slate-600 tabular-nums">
                          {formatFCFA(p.price, fcfaRate)}
                        </p>
                      </div>
                    </a>
                  ))}
                </div>
              )
            )}

            {/* TAB 5: RESTOCK ALERTS */}
            {activityTab === 'alerts' && (
              selectedCustomer.restockProducts.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">
                  No active restock alerts for sold-out items.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedCustomer.restockProducts.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-rose-200 bg-rose-50/40"
                    >
                      <div className="w-12 h-12 rounded-lg overflow-hidden bg-white shrink-0">
                        <ResilientImage
                          src={p.image}
                          alt={p.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{p.name}</p>
                        <p className="text-[11px] text-rose-700 font-semibold">
                          Waiting for Back-in-Stock alert
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* TAB 6: SAVED ADDRESSES */}
            {activityTab === 'addresses' && (
              selectedCustomer.addresses.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">
                  No saved delivery addresses yet.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {selectedCustomer.addresses.map((addr) => (
                    <div
                      key={addr.id}
                      className="p-4 rounded-xl border border-slate-200 bg-[#F4F8FF] space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-extrabold text-slate-900">{addr.label}</span>
                        {addr.isDefault && (
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-[#1D4ED8] text-[10px] font-bold">
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-700 font-semibold">{addr.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {addr.street}, {addr.city}
                      </p>
                      <p className="text-[11px] font-mono text-slate-500">{addr.phone}</p>
                    </div>
                  ))}
                </div>
              )
            )}

            {/* TAB 7: NOTIFICATIONS SENT */}
            {activityTab === 'notifications' && (
              selectedCustomer.notifications.length === 0 ? (
                <p className="text-center py-8 text-xs text-slate-500">
                  No notifications delivered to this customer yet.
                </p>
              ) : (
                <div className="divide-y divide-slate-200">
                  {selectedCustomer.notifications.slice(0, 15).map((n) => (
                    <div key={n.id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">{n.title}</p>
                        <p className="text-[11px] text-slate-500 mt-0.5">{n.message}</p>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 shrink-0">
                        {n.time}
                      </span>
                    </div>
                  ))}
                </div>
              )
            )}
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // VIEW A: CLICKABLE CUSTOMERS DIRECTORY WITH WHATSAPP & EMAIL COLUMNS
  // =========================================================================
  return (
    <div className="space-y-5">
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-bold text-slate-900 tabular-nums">
            {filteredCustomers.length} Registered{' '}
            {filteredCustomers.length === 1 ? 'Customer' : 'Customers'}
          </p>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Click any customer to inspect full web activity (orders, live cart, wishlist, browsing)
            or message directly on WhatsApp &amp; Email.
          </p>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search ID, name, WhatsApp phone, email..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>
      </div>

      {/* Customer Cards List — Clean, Spacious, Clickable with WhatsApp + Email Side-by-Side */}
      <div className="space-y-3">
        {filteredCustomers.map((c) => {
          const waUrl = buildWhatsAppUrl(
            c.phone,
            `Bonjour ${c.fullName}, ici le service client ${storeName} (${c.id}).`
          );
          const mailUrl = `mailto:${encodeURIComponent(c.email)}`;
          const primaryAddr = c.addresses.find((a) => a.isDefault) || c.addresses[0];

          return (
            <div
              key={c.id}
              onClick={() => {
                setSelectedCustomerId(c.id);
                setActivityTab('orders');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  setSelectedCustomerId(c.id);
                }
              }}
              className="group bg-white rounded-2xl border border-slate-200 hover:border-[#1D4ED8]/50 hover:shadow-xs p-4 sm:p-5 transition-all cursor-pointer"
            >
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                {/* Col 1-4: Customer Profile Photo & Identity */}
                <div className="lg:col-span-4 flex items-center gap-3.5 min-w-0">
                  <ProfileAvatar
                    avatar={c.avatar}
                    name={c.fullName}
                    size="md"
                    shape="rounded"
                    className="shadow-2xs ring-2 ring-blue-100 group-hover:ring-[#1D4ED8]/40 transition-all"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="font-display text-sm font-extrabold text-slate-900 group-hover:text-[#1D4ED8] truncate">
                        {c.fullName}
                      </p>
                      {c.authProvider === 'google' && (
                        <span className="px-1.5 py-0.5 rounded bg-blue-50 text-[#1D4ED8] text-[9.5px] font-bold">
                          Google
                        </span>
                      )}
                      {c.id === activeCustomerId && (
                        <span className="px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700 text-[10px] font-bold">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                      <span className="font-mono font-bold text-[#1D4ED8]">{c.id}</span> · Joined{' '}
                      {c.createdAt}
                      {primaryAddr?.city ? ` · ${primaryAddr.city}` : ''}
                    </p>
                  </div>
                </div>

                {/* Col 5-7: WhatsApp Contact & Email Side-by-Side */}
                <div className="lg:col-span-4 flex flex-col sm:flex-row lg:flex-col xl:flex-row gap-2 min-w-0">
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-2 px-3 h-9 rounded-xl bg-[#25D366]/12 hover:bg-[#25D366] text-[#128C7E] hover:text-white border border-[#25D366]/30 text-xs font-bold transition-colors shrink-0"
                    title={`Message ${c.fullName} on WhatsApp`}
                  >
                    <WhatsAppIcon className="w-3.5 h-3.5 shrink-0" />
                    <span className="font-mono text-[11px] truncate">{c.phone}</span>
                  </a>

                  <a
                    href={mailUrl}
                    onClick={(e) => e.stopPropagation()}
                    className="inline-flex items-center gap-1.5 px-3 h-9 rounded-xl bg-[#F4F8FF] hover:bg-blue-50 text-slate-700 hover:text-[#1D4ED8] border border-slate-200 text-xs font-semibold transition-colors min-w-0"
                    title={`Email ${c.email}`}
                  >
                    <Mail className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    <span className="truncate text-[11px]">{c.email}</span>
                  </a>
                </div>

                {/* Col 8-12: Live Activity Counters + Open Arrow */}
                <div className="lg:col-span-4 flex items-center justify-between lg:justify-end gap-4">
                  <div className="flex items-center gap-3 text-xs">
                    <div className="text-left lg:text-right">
                      <p className="font-display text-sm font-extrabold text-slate-900 tabular-nums">
                        {formatFCFA(c.totalSpentBase, fcfaRate)}
                      </p>
                      <p className="text-[10px] text-slate-500 tabular-nums">
                        {c.orders.length} orders · {c.cartCount} cart · {c.wishlistProducts.length}{' '}
                        saved
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex items-center gap-1 h-9 px-3 rounded-xl border border-slate-200 bg-[#F4F8FF] group-hover:bg-[#1D4ED8] group-hover:border-[#1D4ED8] group-hover:text-white text-xs font-bold text-slate-700 transition-colors shrink-0">
                    <span>Activity</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            </div>
          );
        })}

        {filteredCustomers.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
            <Phone className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
            <p className="text-sm font-bold text-slate-900">No customers matched your search</p>
          </div>
        )}
      </div>
    </div>
  );
};
