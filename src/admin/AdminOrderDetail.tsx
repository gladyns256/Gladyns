import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  Package,
  PackageCheck,
  Pencil,
  Phone,
  Receipt,
  Star,
  Truck,
  User,
  X,
} from 'lucide-react';
import { CustomerAccount, OrderRecord, OrderStatus, Product } from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { ProfileAvatar } from '../components/ProfileAvatar';
import {
  ORDER_STEPS,
  OrderTimelineStepper,
  getNextOrderStatus,
  getOrderStatusMeta,
} from '../components/OrderTimelineStepper';
import { buildWhatsAppUrl, formatFCFA, fromFCFA, toFCFA } from '../utils/marketplaceStorage';
import { WhatsAppIcon } from './AdminCustomersWorkspace';

interface AdminOrderDetailProps {
  order: OrderRecord;
  allProducts?: Product[];
  customer?: CustomerAccount | null;
  activeCustomerId: string;
  fcfaRate?: number;
  storeName?: string;
  activePromoCode?: string;
  onBack: () => void;
  onAdvanceOrderStatus: (orderId: string, nextStatus: OrderStatus) => void;
  onUpdateOrderDeliveryFee?: (orderId: string, nextDeliveryFeeBase: number) => void;
  onOpenReceipt?: (orderId: string) => void;
  onOpenCustomer?: (customerId: string) => void;
}

const NEXT_STAGE_ACTION: Record<
  Exclude<OrderStatus, 'Done'>,
  { label: string; buttonClass: string; icon: React.ComponentType<{ className?: string }> }
> = {
  'Order Placed': {
    label: 'Confirm Order & Notify Customer',
    buttonClass: 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white',
    icon: BadgeCheck,
  },
  Confirmed: {
    label: 'Move to Processing & Notify',
    buttonClass: 'bg-amber-600 hover:bg-amber-700 text-white',
    icon: PackageCheck,
  },
  Processing: {
    label: 'Mark as Shipping & Notify',
    buttonClass: 'bg-blue-600 hover:bg-blue-700 text-white',
    icon: Truck,
  },
  Shipping: {
    label: 'Mark as Done & Notify',
    buttonClass: 'bg-emerald-600 hover:bg-emerald-700 text-white',
    icon: CheckCircle2,
  },
};

export const AdminOrderDetail: React.FC<AdminOrderDetailProps> = ({
  order,
  allProducts = [],
  customer = null,
  activeCustomerId,
  fcfaRate = 600,
  storeName = 'Gladyns Marketplace',
  activePromoCode = '',
  onBack,
  onAdvanceOrderStatus,
  onUpdateOrderDeliveryFee,
  onOpenReceipt,
  onOpenCustomer,
}) => {
  const [copiedField, setCopiedField] = useState<'order' | 'customer' | null>(null);
  const [editingDeliveryFee, setEditingDeliveryFee] = useState(false);
  const [deliveryFeeInput, setDeliveryFeeInput] = useState('');
  const [followUpLang, setFollowUpLang] = useState<'fr' | 'en'>('fr');
  const [sentFollowUps, setSentFollowUps] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem('gladyns_admin_wa_followups_v1');
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });

  const markFollowUpSent = (stageKey: 'confirm' | 'courier' | 'review') => {
    const key = `${order.id}:${stageKey}`;
    setSentFollowUps((prev) => {
      const next = { ...prev, [key]: Date.now() };
      try {
        localStorage.setItem('gladyns_admin_wa_followups_v1', JSON.stringify(next));
      } catch {
        // ignore storage unavailability
      }
      return next;
    });
  };

  const startEditDeliveryFee = () => {
    setDeliveryFeeInput(String(toFCFA(order.deliveryFee, fcfaRate)));
    setEditingDeliveryFee(true);
  };

  const saveDeliveryFee = () => {
    if (!onUpdateOrderDeliveryFee) return;
    const fcfaAmount = Math.max(0, Number(deliveryFeeInput.replace(/[^\d]/g, '')) || 0);
    onUpdateOrderDeliveryFee(order.id, fromFCFA(fcfaAmount, fcfaRate));
    setEditingDeliveryFee(false);
  };

  const meta = getOrderStatusMeta(order.status);
  const StatusIcon = meta.icon;
  const nextStatus = getNextOrderStatus(order.status);
  const nextAction = order.status !== 'Done' ? NEXT_STAGE_ACTION[order.status] : null;
  const NextIcon = nextAction?.icon;
  const currentStepIdx = ORDER_STEPS.findIndex((s) => s.status === order.status);
  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const isCurrentSessionCustomer = order.customerId === activeCustomerId;

  const totalFcfaLabel = formatFCFA(order.total, fcfaRate);
  const itemsPreview = order.items
    .slice(0, 3)
    .map((item) => `${item.quantity}x ${item.name}`)
    .join(', ') + (order.items.length > 3 ? ` (+${order.items.length - 3})` : '');
  const deliveryZoneLabel =
    Array.from(
      new Set([order.deliveryCommune, order.city, order.street].map((v) => (v || '').trim()).filter(Boolean))
    ).join(' — ') || 'Abidjan';
  const cleanPromoCode = (activePromoCode || '').trim().toUpperCase();

  const firstProductId = order.items[0]?.productId;
  const reviewLink = firstProductId
    ? `https://gladyns.store/product/${encodeURIComponent(firstProductId)}#reviews`
    : 'https://gladyns.store/';

  const waConfirmMessage =
    followUpLang === 'fr'
      ? `Bonjour ${order.customerName} 👋, merci pour votre commande #${order.id} chez ${storeName} !\n\n📦 Articles : ${itemsPreview}\n💰 Total : ${totalFcfaLabel} (${order.paymentMethod})\n📍 Livraison : ${deliveryZoneLabel}\n\nVotre commande est bien confirmée ✅. Notre équipe prépare votre colis — livraison express sous 24h à Abidjan (24-48h hors Abidjan). Nous vous préviendrons dès le départ du livreur !`
      : `Hello ${order.customerName} 👋, thank you for your order #${order.id} at ${storeName}!\n\n📦 Items: ${itemsPreview}\n💰 Total: ${totalFcfaLabel} (${order.paymentMethod})\n📍 Delivery: ${deliveryZoneLabel}\n\nYour order is confirmed ✅. Our team is preparing your package — same-day/24h express delivery in Abidjan (24–48h outside Abidjan). We will message you as soon as the courier departs!`;

  const waCourierMessage =
    followUpLang === 'fr'
      ? `Bonjour ${order.customerName} 🚚, bonne nouvelle ! Votre commande #${order.id} (${itemsPreview}) vient de partir avec notre livreur ${storeName}.\n\n📍 Destination : ${deliveryZoneLabel}\n💰 Montant : ${totalFcfaLabel} (${order.paymentMethod})\n\nMerci de garder votre téléphone joignable pour réceptionner votre colis.`
      : `Hello ${order.customerName} 🚚, great news! Your ${storeName} order #${order.id} (${itemsPreview}) is now out for delivery with our courier.\n\n📍 Destination: ${deliveryZoneLabel}\n💰 Amount: ${totalFcfaLabel} (${order.paymentMethod})\n\nPlease keep your phone reachable to receive your package.`;

  const waReviewMessage =
    followUpLang === 'fr'
      ? `Bonjour ${order.customerName} ⭐, merci d'avoir commandé chez ${storeName} (#${order.id}) !\n\nVotre produit fonctionne-t-il parfaitement ? Un avis 5★ de 10 secondes nous aide énormément :\n👉 ${reviewLink}${
          cleanPromoCode
            ? `\n\n🎁 En remerciement, utilisez le code promo *${cleanPromoCode}* sur votre prochaine commande !`
            : ''
        }`
      : `Hello ${order.customerName} ⭐, thank you for shopping with ${storeName} (#${order.id})!\n\nIs your item working great? A quick 10-second 5★ review helps us a lot:\n👉 ${reviewLink}${
          cleanPromoCode
            ? `\n\n🎁 As a thank you, use promo code *${cleanPromoCode}* on your next order!`
            : ''
        }`;

  const whatsAppConfirmHref = buildWhatsAppUrl(order.phone, waConfirmMessage);
  const whatsAppCourierHref = buildWhatsAppUrl(order.phone, waCourierMessage);
  const whatsAppReviewHref = buildWhatsAppUrl(order.phone, waReviewMessage);

  const recommendedFollowUp: 'confirm' | 'courier' | 'review' =
    order.status === 'Done'
      ? 'review'
      : order.status === 'Shipping'
        ? 'courier'
        : 'confirm';

  const whatsAppHref =
    recommendedFollowUp === 'review'
      ? whatsAppReviewHref
      : recommendedFollowUp === 'courier'
        ? whatsAppCourierHref
        : whatsAppConfirmHref;

  const handleCopy = (value: string, field: 'order' | 'customer') => {
    try {
      navigator.clipboard.writeText(value);
    } catch {
      // Ignore clipboard unavailability
    }
    setCopiedField(field);
    window.setTimeout(() => setCopiedField((prev) => (prev === field ? null : prev)), 1600);
  };

  return (
    <div className="space-y-6">
      {/* Top Back Bar & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Orders</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {onOpenReceipt && (
            <button
              type="button"
              onClick={() => onOpenReceipt(order.id)}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#1D4ED8]/25 bg-blue-50/70 hover:bg-blue-100/80 text-xs font-bold text-[#1D4ED8] transition-colors cursor-pointer"
            >
              <Receipt className="w-3.5 h-3.5" />
              <span>Official FCFA Receipt</span>
            </button>
          )}

          <a
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold transition-colors"
          >
            <WhatsAppIcon className="w-3.5 h-3.5" />
            <span>WhatsApp Client</span>
          </a>

          <button
            type="button"
            onClick={() => handleCopy(order.id, 'order')}
            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 transition-colors cursor-pointer"
          >
            {copiedField === 'order' ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                <span className="text-emerald-700">Copied #{order.id}</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5 text-slate-400" />
                <span>Copy Order ID</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Primary Order Command Header Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-2xl sm:text-[26px] font-extrabold text-slate-900 tracking-tight font-mono">
                #{order.id}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-bold ${meta.badgeClass}`}
              >
                <StatusIcon className="w-3.5 h-3.5" />
                <span>{order.status}</span>
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#F4F8FF] border border-slate-200 text-xs font-mono font-bold text-[#1D4ED8]">
                <User className="w-3.5 h-3.5" />
                <span>{order.customerId}</span>
                {isCurrentSessionCustomer && (
                  <span className="text-[10px] font-sans font-semibold text-emerald-600">
                    · Active
                  </span>
                )}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Placed on {order.date}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-slate-400" />
                <span className="tabular-nums">
                  {totalUnits} {totalUnits === 1 ? 'unit' : 'units'} across {order.items.length}{' '}
                  {order.items.length === 1 ? 'product' : 'products'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CreditCard className="w-3.5 h-3.5 text-slate-400" />
                <span>{order.paymentMethod}</span>
              </span>
            </div>
          </div>

          {/* Primary Stage Action */}
          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="text-left lg:text-right pr-2">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Order Total (XOF)
              </p>
              <p className="font-display text-2xl font-extrabold text-slate-900 tabular-nums leading-tight">
                {formatFCFA(order.total, fcfaRate)}
              </p>
              <p className="text-[11px] font-medium text-slate-400">
                Côte d&apos;Ivoire Franc CFA
              </p>
            </div>

            {nextStatus && nextAction && NextIcon ? (
              <button
                type="button"
                onClick={() => onAdvanceOrderStatus(order.id, nextStatus)}
                className={`inline-flex items-center gap-2 px-5 h-11 rounded-xl text-xs sm:text-sm font-bold transition-colors cursor-pointer ${nextAction.buttonClass}`}
              >
                <NextIcon className="w-4 h-4" />
                <span>{nextAction.label}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <span className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs sm:text-sm font-bold">
                <CheckCircle2 className="w-4 h-4" />
                <span>Order Completed</span>
              </span>
            )}
          </div>
        </div>

        {/* Private Admin Order Cost & Net Profit Bar (Never printed on customer receipts) */}
        {(() => {
          const prodMap = new Map(allProducts.map((p) => [p.id, p]));
          let trackedItems = 0;
          let totalCostBase = 0;
          let trackedRevBase = 0;
          for (const it of order.items) {
            const p = prodMap.get(it.productId);
            if (p && typeof p.costPrice === 'number' && p.costPrice > 0) {
              const q = Math.max(1, Number(it.quantity) || 1);
              trackedItems += 1;
              totalCostBase += p.costPrice * q;
              trackedRevBase += (Number(it.price) || 0) * q;
            }
          }
          if (trackedItems === 0) return null;
          const netProfitBase = trackedRevBase - totalCostBase;
          const marginPct =
            trackedRevBase > 0 ? Math.round((netProfitBase / trackedRevBase) * 1000) / 10 : 0;
          return (
            <div className="no-print rounded-xl bg-emerald-50/75 border border-emerald-200/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-1 tabular-nums">
                <span className="font-bold text-slate-700">
                  Admin Profit ({trackedItems}/{order.items.length} items costed):
                </span>
                <span className="text-slate-600">
                  Product Cost:{' '}
                  <strong className="text-slate-900">{formatFCFA(totalCostBase, fcfaRate)}</strong>
                </span>
                <span
                  className={`font-extrabold ${
                    netProfitBase >= 0 ? 'text-emerald-700' : 'text-rose-600'
                  }`}
                >
                  Net Profit: {netProfitBase >= 0 ? '+' : ''}
                  {formatFCFA(netProfitBase, fcfaRate)} ({marginPct}%)
                </span>
              </div>
              <span className="text-[10.5px] font-semibold text-emerald-800/80">
                Private · Hidden from receipts
              </span>
            </div>
          );
        })()}

        {/* 5-Step Progress Timeline */}
        <div className="pt-2 border-t border-slate-100">
          <OrderTimelineStepper status={order.status} timeline={order.timeline} />
        </div>

        {/* Direct Stage Selector Bar */}
        <div className="pt-2 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
            Fulfillment Stage Control
          </p>
          <div className="flex flex-wrap items-center gap-1.5">
            {ORDER_STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isCurrent = step.status === order.status;
              const isPast = idx < currentStepIdx;
              return (
                <button
                  key={step.status}
                  type="button"
                  disabled={isCurrent}
                  onClick={() => onAdvanceOrderStatus(order.id, step.status)}
                  className={`inline-flex items-center gap-1.5 px-3 h-8 rounded-lg text-[11px] font-bold border transition-colors ${
                    isCurrent
                      ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white cursor-default'
                      : isPast
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-700 hover:bg-emerald-100 cursor-pointer'
                        : 'bg-[#F4F8FF] border-slate-200 text-slate-600 hover:border-[#1D4ED8]/40 hover:text-[#1D4ED8] cursor-pointer'
                  }`}
                >
                  <Icon className="w-3 h-3" />
                  <span>{step.title}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 1-Tap WhatsApp Order & Review Follow-Up Strip */}
        <div className="pt-4 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-[#25D366]/15 text-[#15803D]">
                <WhatsAppIcon className="w-3.5 h-3.5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                  1-Tap WhatsApp Follow-Up
                </p>
                <p className="text-[11px] text-slate-400">
                  Pre-filled with order #{order.id}, {totalFcfaLabel}, delivery address &amp; review link
                </p>
              </div>
            </div>

            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setFollowUpLang('fr')}
                className={`px-2.5 h-7 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  followUpLang === 'fr'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                FR
              </button>
              <button
                type="button"
                onClick={() => setFollowUpLang('en')}
                className={`px-2.5 h-7 rounded-md text-[11px] font-bold transition-colors cursor-pointer ${
                  followUpLang === 'en'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                EN
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {(
              [
                {
                  key: 'confirm' as const,
                  href: whatsAppConfirmHref,
                  title: 'Confirm Order + ETA',
                  subtitle: 'Items, FCFA total & 24h Abidjan ETA',
                  icon: BadgeCheck,
                },
                {
                  key: 'courier' as const,
                  href: whatsAppCourierHref,
                  title: 'Courier On The Way',
                  subtitle: `Dispatch alert · ${order.paymentMethod}`,
                  icon: Truck,
                },
                {
                  key: 'review' as const,
                  href: whatsAppReviewHref,
                  title: cleanPromoCode ? `5★ Review + ${cleanPromoCode}` : 'Request 5★ Review',
                  subtitle: 'Direct product review link',
                  icon: Star,
                },
              ] as const
            ).map((btn) => {
              const Icon = btn.icon;
              const isRecommended = recommendedFollowUp === btn.key;
              const isSent = Boolean(sentFollowUps[`${order.id}:${btn.key}`]);
              return (
                <a
                  key={btn.key}
                  href={btn.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => markFollowUpSent(btn.key)}
                  className={`flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl border transition-all ${
                    isRecommended
                      ? 'bg-[#25D366]/10 border-[#25D366]/50 hover:bg-[#25D366] text-[#14532D] hover:text-white group'
                      : 'bg-[#F8FAFC] border-slate-200 hover:border-[#25D366] hover:bg-[#25D366]/8 text-slate-800 group'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                        isRecommended
                          ? 'bg-[#25D366] text-white group-hover:bg-white group-hover:text-[#15803D]'
                          : 'bg-white border border-slate-200 text-[#15803D]'
                      }`}
                    >
                      <Icon className="w-4 h-4" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-extrabold truncate">{btn.title}</span>
                        {isRecommended && !isSent && (
                          <span className="text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#25D366] text-white group-hover:bg-white group-hover:text-[#15803D] shrink-0">
                            Next
                          </span>
                        )}
                      </div>
                      <p
                        className={`text-[10px] truncate mt-0.5 ${
                          isRecommended
                            ? 'text-emerald-800/80 group-hover:text-white/90'
                            : 'text-slate-500'
                        }`}
                      >
                        {btn.subtitle}
                      </p>
                    </div>
                  </div>
                  {isSent ? (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 text-[10px] font-extrabold shrink-0">
                      <Check className="w-3 h-3" />
                      Sent
                    </span>
                  ) : (
                    <WhatsAppIcon className="w-4 h-4 shrink-0 opacity-75 group-hover:opacity-100" />
                  )}
                </a>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main 2-Column Detail Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 8 Cols: Ordered Products + Payment Breakdown */}
        <div className="lg:col-span-8 space-y-6">
          {/* Ordered Items Table Card */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  Ordered Items ({order.items.length})
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Click any product to open its live Storefront page.
                </p>
              </div>
              <span className="text-xs font-bold text-slate-500 tabular-nums">
                {totalUnits} {totalUnits === 1 ? 'Unit' : 'Units'}
              </span>
            </div>

            <div className="divide-y divide-slate-200">
              {order.items.map((item, idx) => {
                const lineTotal = item.price * item.quantity;
                return (
                  <div
                    key={`${item.productId}-${idx}`}
                    className="px-5 py-4 flex items-center gap-4 hover:bg-[#F4F8FF]/70 transition-colors"
                  >
                    <a
                      href={`/?product=${encodeURIComponent(item.productId)}`}
                      className="w-16 h-16 rounded-xl bg-[#F4F8FF] border border-slate-200 overflow-hidden shrink-0 block"
                    >
                      <ResilientImage
                        src={item.image}
                        alt={item.name}
                        className="w-full h-full object-cover"
                      />
                    </a>

                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                        {item.brand}
                      </p>
                      <a
                        href={`/?product=${encodeURIComponent(item.productId)}`}
                        className="inline-flex items-center gap-1 text-sm font-bold text-slate-900 hover:text-[#1D4ED8] transition-colors truncate max-w-full"
                      >
                        <span className="truncate">{item.name}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      </a>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        Unit: {formatFCFA(item.price, fcfaRate)} × Qty {item.quantity}
                      </p>
                    </div>

                    <div className="text-right shrink-0">
                      <p className="font-display text-sm sm:text-base font-extrabold text-slate-900 tabular-nums">
                        {formatFCFA(lineTotal, fcfaRate)}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        XOF TTC
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Financial Summary Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Receipt className="w-4 h-4 text-[#1D4ED8]" />
                <h3 className="font-display text-base font-bold text-slate-900">
                  Payment &amp; Pricing Summary (FCFA)
                </h3>
              </div>
              {onOpenReceipt && (
                <button
                  type="button"
                  onClick={() => onOpenReceipt(order.id)}
                  className="text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                >
                  View Printable Receipt →
                </button>
              )}
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between text-slate-600">
                <span>Items Subtotal</span>
                <span className="font-semibold text-slate-900 tabular-nums">
                  {formatFCFA(order.subtotal, fcfaRate)}
                </span>
              </div>
              {order.discountAmount > 0 && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span>
                    Promo Discount{' '}
                    {order.promoCode && (
                      <span className="ml-1 px-1.5 py-0.5 rounded bg-emerald-50 font-mono text-[11px] font-bold">
                        {order.promoCode}
                      </span>
                    )}
                  </span>
                  <span className="font-bold tabular-nums">
                    -{formatFCFA(order.discountAmount, fcfaRate)}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 text-slate-600">
                <span>Delivery / Transport Fee</span>
                {editingDeliveryFee && onUpdateOrderDeliveryFee ? (
                  <div className="flex items-center gap-1.5">
                    <input
                      type="text"
                      inputMode="numeric"
                      value={deliveryFeeInput}
                      onChange={(e) => setDeliveryFeeInput(e.target.value.replace(/[^\d]/g, ''))}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          saveDeliveryFee();
                        } else if (e.key === 'Escape') {
                          setEditingDeliveryFee(false);
                        }
                      }}
                      placeholder="FCFA"
                      autoFocus
                      className="w-28 h-8 px-2.5 rounded-lg bg-[#F4F8FF] border border-[#1D4ED8]/30 text-xs font-bold text-slate-900 tabular-nums text-right focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/30"
                    />
                    <span className="text-[11px] font-bold text-slate-400">FCFA</span>
                    <button
                      type="button"
                      onClick={saveDeliveryFee}
                      className="h-8 px-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      Save
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingDeliveryFee(false)}
                      aria-label="Cancel delivery fee edit"
                      className="h-8 w-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="inline-flex items-center gap-2">
                    <span className="font-semibold text-slate-900 tabular-nums">
                      {order.deliveryFee === 0 ? 'Free' : formatFCFA(order.deliveryFee, fcfaRate)}
                    </span>
                    {onUpdateOrderDeliveryFee && (
                      <button
                        type="button"
                        onClick={startEditDeliveryFee}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#F4F8FF] hover:bg-blue-100 text-[#1D4ED8] text-[11px] font-bold transition-colors cursor-pointer"
                        title="Edit delivery / transport price for this order"
                      >
                        <Pencil className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
              <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
                <span className="font-display font-bold text-slate-900">Total Charged</span>
                <div className="text-right">
                  <span className="font-display text-xl font-extrabold text-[#1D4ED8] tabular-nums block">
                    {formatFCFA(order.total, fcfaRate)}
                  </span>
                  <span className="text-[11px] text-slate-400">
                    Franc CFA (XOF · TVA incluse)
                  </span>
                </div>
              </div>
              {order.referralSource && (
                <div className="pt-2 flex items-center justify-between text-xs text-slate-500">
                  <span>Discovered Via</span>
                  <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1D4ED8] font-bold">
                    {order.referralSource}
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Customer Delivery Notes */}
          {order.notes && order.notes.trim() !== '' && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2">
              <div className="flex items-center gap-2 text-slate-900">
                <FileText className="w-4 h-4 text-[#1D4ED8]" />
                <h3 className="font-display text-sm font-bold">Customer Delivery Note</h3>
              </div>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed bg-[#F4F8FF] border border-slate-200/80 rounded-xl p-3.5">
                {order.notes}
              </p>
            </div>
          )}
        </div>

        {/* Right 4 Cols: Customer Direct Outreach, Delivery Address, Notification Routing */}
        <div className="lg:col-span-4 space-y-5">
          {/* Customer Contact Hub (WhatsApp + Email side-by-side) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900">Customer Contact</h3>
              <button
                type="button"
                onClick={() => handleCopy(order.customerId, 'customer')}
                className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                <span>{copiedField === 'customer' ? 'Copied!' : order.customerId}</span>
                {copiedField === 'customer' ? (
                  <Check className="w-3 h-3 text-emerald-600" />
                ) : (
                  <Copy className="w-3 h-3" />
                )}
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="flex items-center gap-3">
                <ProfileAvatar
                  avatar={customer?.avatar}
                  name={order.customerName}
                  size="md"
                  shape="rounded"
                  className="ring-2 ring-blue-100 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="font-bold text-slate-900 text-sm truncate">{order.customerName}</p>
                  <p className="text-slate-400 text-[11px] truncate">
                    {customer?.createdAt
                      ? `Member since ${customer.createdAt}`
                      : "Verified Côte d'Ivoire Account"}
                  </p>
                </div>
                {onOpenCustomer && (
                  <button
                    type="button"
                    onClick={() => onOpenCustomer(order.customerId)}
                    className="inline-flex items-center gap-1 px-2.5 h-8 rounded-lg bg-[#F4F8FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white border border-blue-100 text-[11px] font-bold transition-colors shrink-0 cursor-pointer"
                  >
                    <span>Profile</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2.5 text-slate-600">
                <Phone className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold text-slate-800">{order.phone}</span>
              </div>

              {order.email && (
                <div className="flex items-center gap-2.5 text-slate-600">
                  <Mail className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span className="truncate">{order.email}</span>
                </div>
              )}
            </div>

            {/* Side-by-side WhatsApp & Email buttons */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
              <a
                href={whatsAppHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold transition-colors"
              >
                <WhatsAppIcon className="w-3.5 h-3.5" />
                <span>WhatsApp</span>
              </a>
              {order.email ? (
                <a
                  href={`mailto:${order.email}?subject=${encodeURIComponent(
                    `${storeName} — Order #${order.id}`
                  )}`}
                  className="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-slate-200 bg-[#F4F8FF] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-slate-700 text-xs font-bold transition-colors"
                >
                  <Mail className="w-3.5 h-3.5" />
                  <span>Email</span>
                </a>
              ) : (
                <a
                  href={`tel:${order.phone}`}
                  className="inline-flex items-center justify-center gap-1.5 h-9 rounded-xl border border-slate-200 bg-[#F4F8FF] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-slate-700 text-xs font-bold transition-colors"
                >
                  <Phone className="w-3.5 h-3.5" />
                  <span>Call</span>
                </a>
              )}
            </div>
            <a
              href={whatsAppReviewHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => markFollowUpSent('review')}
              className="w-full inline-flex items-center justify-center gap-1.5 h-9 rounded-xl bg-[#F4F8FF] hover:bg-blue-100/80 border border-blue-200 text-[#1D4ED8] text-xs font-bold transition-colors"
            >
              <WhatsAppIcon className="w-3.5 h-3.5 text-[#25D366]" />
              <span>Send Post-Delivery Review Request</span>
            </a>
          </div>

          {/* Delivery Address Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-slate-900">
                Delivery Destination
              </h3>
              {order.deliveryCommune && (
                <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1D4ED8] text-[10.5px] font-bold">
                  {order.deliveryCommune}
                </span>
              )}
            </div>
            <div className="flex items-start gap-2.5 text-xs text-slate-600">
              <MapPin className="w-4 h-4 text-[#1D4ED8] mt-0.5 shrink-0" />
              <div className="space-y-0.5 leading-relaxed">
                <p className="font-bold text-slate-900">{order.street}</p>
                <p>{order.city}</p>
                {typeof order.deliveryLat === 'number' && typeof order.deliveryLng === 'number' ? (
                  <p className="font-mono text-[11px] text-emerald-700 font-semibold tabular-nums pt-0.5">
                    GPS: {order.deliveryLat.toFixed(5)}, {order.deliveryLng.toFixed(5)}
                  </p>
                ) : (
                  <p className="text-[11px] text-slate-400">Côte d&apos;Ivoire Dispatch</p>
                )}
              </div>
            </div>
            <a
              href={
                typeof order.deliveryLat === 'number' && typeof order.deliveryLng === 'number'
                  ? `https://www.google.com/maps/search/?api=1&query=${order.deliveryLat},${order.deliveryLng}`
                  : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${order.street}, ${order.city}, Côte d'Ivoire`
                    )}`
              }
              target="_blank"
              rel="noopener noreferrer"
              className="w-full h-9 rounded-xl bg-[#F4F8FF] hover:bg-blue-50 border border-blue-100 text-[#1D4ED8] text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>
                {typeof order.deliveryLat === 'number' && typeof order.deliveryLng === 'number'
                  ? 'Open Customer GPS Pin in Google Maps'
                  : 'Open Delivery Address in Google Maps'}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Stage Timestamps & Private Notification Routing */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#1D4ED8]" />
              <h3 className="font-display text-sm font-bold text-slate-900">
                Private Alert Routing
              </h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Every stage update for{' '}
              <strong className="font-mono text-slate-900">#{order.id}</strong> sends a real-time
              private notification exclusively to{' '}
              <strong className="font-mono text-[#1D4ED8]">{order.customerId}</strong>.
            </p>
            <div className="pt-2 border-t border-slate-100 space-y-2">
              {ORDER_STEPS.map((step) => {
                const stamp = order.timeline?.[step.status];
                return (
                  <div key={step.status} className="flex items-center justify-between text-xs">
                    <span className={stamp ? 'font-semibold text-slate-800' : 'text-slate-400'}>
                      {step.stepNumber}. {step.title}
                    </span>
                    <span
                      className={`font-mono text-[11px] tabular-nums ${
                        stamp ? 'text-emerald-700 font-semibold' : 'text-slate-300'
                      }`}
                    >
                      {stamp || 'Pending'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
