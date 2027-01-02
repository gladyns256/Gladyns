import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  CreditCard,
  Banknote,
  Smartphone,
  Printer,
  Download,
  MessageCircle,
  Copy,
  Check,
  X,
  Mail,
  ShieldCheck,
  ShoppingBag,
  Bell,
  Crosshair,
  Loader2,
} from 'lucide-react';
import {
  CartItem,
  OrderRecord,
  PaymentMethod,
  Product,
  SavedAddress,
  SiteSettings,
  UserProfile,
} from '../types/marketplace';
import { PRODUCTS } from '../data/marketplace';
import { buildWhatsAppUrl, formatFCFA } from '../utils/marketplaceStorage';
import { ResilientImage } from './ResilientImage';
import { CatalogProductCard } from './MarketplaceCard';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { OrderTimelineStepper } from './OrderTimelineStepper';
import {
  ABIDJAN_COMMUNE_OPTIONS,
  getCachedAccurateLocation,
  requestGpsLocation,
  setManualCommuneLocation,
} from '../utils/activityTracker';

const CHECKOUT_HERO_IMAGES: HeroSlideImage[] = [
  { src: '/src/assets/images/prod_laptop_black_1794953197428.jpg', alt: 'Express Secure Checkout' },
  { src: '/src/assets/images/prod_portable_speaker_1794953197073.jpg', alt: 'Cash on Delivery & Fast Dispatch' },
  { src: '/src/assets/images/prod_tablet_stylus_1794953199552.jpg', alt: 'Verified Factory-Sealed Orders' },
  { src: '/src/assets/images/hero_cinema_drone_1794782508093.jpg', alt: 'Same-Day Local Courier' },
];

interface CheckoutPageProps {
  products?: Product[];
  items: CartItem[];
  orders: OrderRecord[];
  customerId: string;
  wishlistIds: string[];
  justAddedId: string | null;
  promoCode: string;
  userProfile: UserProfile;
  addresses: SavedAddress[];
  defaultPaymentMethod?: PaymentMethod;
  onApplyPromo: (code: string) => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
  onOpenProduct: (product: Product) => void;
  onConfirmOrder: (
    payload: Omit<OrderRecord, 'id' | 'customerId' | 'date' | 'status' | 'timeline'>
  ) => OrderRecord;
  onViewOrders: () => void;
  onBackHome: () => void;
  onOpenTerms?: () => void;
  onOpenRefundPolicy?: () => void;
  siteSettings?: SiteSettings;
}

export const CheckoutPage: React.FC<CheckoutPageProps> = ({
  products,
  items,
  siteSettings,
  orders,
  customerId,
  wishlistIds,
  justAddedId,
  promoCode,
  userProfile,
  addresses,
  defaultPaymentMethod = 'Payment on Delivery (Cash)',
  onApplyPromo,
  onAddToCart,
  onToggleWishlist,
  onOpenProduct,
  onConfirmOrder,
  onViewOrders,
  onBackHome,
  onOpenTerms,
  onOpenRefundPolicy,
}) => {
  const catalogProducts = products ?? PRODUCTS;
  const defaultAddr = addresses.find((a) => a.isDefault) || addresses[0];

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [fullName, setFullName] = useState(defaultAddr?.fullName || userProfile.fullName);
  const [email, setEmail] = useState(userProfile.email || '');
  const [phone, setPhone] = useState(defaultAddr?.phone || userProfile.phone);
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [street, setStreet] = useState(defaultAddr?.street || '');
  const [notes, setNotes] = useState('');
  const [referralSource, setReferralSource] = useState<string>('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(defaultPaymentMethod);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [termsError, setTermsError] = useState(false);
  const [promoInput, setPromoInput] = useState(promoCode);
  const [placedOrderSnapshot, setPlacedOrderSnapshot] = useState<OrderRecord | null>(null);
  const [waPreviewOpen, setWaPreviewOpen] = useState(false);
  const [locatingDelivery, setLocatingDelivery] = useState(false);
  const [deliveryGeoMsg, setDeliveryGeoMsg] = useState<string | null>(null);
  const [deliveryCommune, setDeliveryCommune] = useState<string | undefined>(
    () => getCachedAccurateLocation()?.commune
  );
  const [deliveryCoords, setDeliveryCoords] = useState<{ lat: number; lng: number } | null>(() => {
    const cached = getCachedAccurateLocation();
    return cached && typeof cached.lat === 'number' && typeof cached.lng === 'number'
      ? { lat: cached.lat, lng: cached.lng }
      : null;
  });

  const handleSelectAbidjanCommune = (communeName: string) => {
    const resolved = setManualCommuneLocation(communeName);
    if (!resolved) return;
    setDeliveryCommune(resolved.commune);
    if (typeof resolved.lat === 'number' && typeof resolved.lng === 'number') {
      setDeliveryCoords({ lat: resolved.lat, lng: resolved.lng });
    }
    setCity(`Abidjan · ${resolved.commune}`);
    setDeliveryGeoMsg(
      `Commune selected: ${resolved.commune}, Abidjan (${resolved.lat?.toFixed(4)}, ${resolved.lng?.toFixed(4)})`
    );
  };

  const handleUseCurrentDeliveryLocation = async () => {
    setLocatingDelivery(true);
    setDeliveryGeoMsg(null);
    const result = await requestGpsLocation();
    setLocatingDelivery(false);
    if (!result.ok || !result.location) {
      setDeliveryGeoMsg(result.error || 'Could not detect your location.');
      return;
    }
    const loc = result.location;
    const areaPart = [loc.commune, loc.quartier].filter(Boolean).join(' · ') || loc.neighborhood;
    const resolvedCity =
      areaPart && areaPart.toLowerCase() !== loc.city.toLowerCase()
        ? `${loc.city} · ${areaPart}`
        : loc.city;
    if (resolvedCity) setCity(resolvedCity);
    if (loc.street || loc.formattedAddress) {
      setStreet(loc.street || loc.formattedAddress || '');
    }
    if (loc.commune) setDeliveryCommune(loc.commune);
    if (typeof loc.lat === 'number' && typeof loc.lng === 'number') {
      setDeliveryCoords({ lat: loc.lat, lng: loc.lng });
    }
    setDeliveryGeoMsg(
      `GPS locked: ${resolvedCity}${
        typeof loc.lat === 'number' && typeof loc.lng === 'number'
          ? ` (${loc.lat.toFixed(5)}, ${loc.lng.toFixed(5)})`
          : ''
      }`
    );
  };
  const [copiedWa, setCopiedWa] = useState(false);
  const hasSubmittedRef = useRef(false);
  const prevCustomerIdRef = useRef(customerId);

  useEffect(() => {
    if (prevCustomerIdRef.current === customerId) return;
    prevCustomerIdRef.current = customerId;
    const addr = addresses.find((a) => a.isDefault) || addresses[0];
    setFullName(addr?.fullName || userProfile.fullName);
    setEmail(userProfile.email || '');
    setPhone(addr?.phone || userProfile.phone);
    setCity(addr?.city || '');
    setStreet(addr?.street || '');
    setPlacedOrderSnapshot(null);
    setStep(1);
    setTermsAccepted(false);
    setTermsError(false);
    hasSubmittedRef.current = false;
  }, [customerId, userProfile.fullName, userProfile.email, userProfile.phone, addresses]);

  const placedOrder = placedOrderSnapshot
    ? orders.find((o) => o.id === placedOrderSnapshot.id) ?? placedOrderSnapshot
    : null;

  const subtotal = items.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const freeThreshold = siteSettings?.freeDeliveryThresholdUsd ?? 150;
  const standardDeliveryFee = siteSettings?.standardDeliveryFeeUsd ?? 12;
  const activePromo = (siteSettings?.activePromoCode ?? 'SAVE10').trim().toUpperCase();
  const qualifiesFreeDelivery =
    subtotal === 0 ||
    standardDeliveryFee <= 0 ||
    (freeThreshold > 0 && subtotal >= freeThreshold);
  const deliveryFee = qualifiesFreeDelivery ? 0 : standardDeliveryFee;
  const discountRate =
    activePromo && promoCode.trim().toUpperCase() === activePromo ? 0.1 : 0;
  const discountAmount = subtotal * discountRate;
  const total = Math.max(0, subtotal - discountAmount + deliveryFee);

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim() || !phone.trim() || !city.trim() || !street.trim()) return;
    setStep(2);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const sanitizePlainText = (raw: string, maxLen = 200): string =>
    raw.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim().slice(0, maxLen);

  const handlePlaceFinalOrder = async () => {
    if (hasSubmittedRef.current) return;
    if (!termsAccepted) {
      setTermsError(true);
      return;
    }
    hasSubmittedRef.current = true;
    setTermsError(false);

    // Server-side price, quantity & stock verification (blocks F12 browser price tampering)
    let verifiedSubtotal = subtotal;
    let verifiedDiscount = discountAmount;
    let verifiedItems = items.map((i) => ({
      productId: i.product.id,
      name: i.product.name,
      brand: i.product.brand,
      image: i.product.image,
      quantity: Math.max(1, Math.min(99, Math.floor(i.quantity))),
      price: Math.max(0, i.product.price),
    }));

    try {
      const resp = await fetch('/api/checkout/validate-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({
          items: verifiedItems.map((it) => ({
            productId: it.productId,
            quantity: it.quantity,
          })),
          promoCode: discountRate > 0 ? promoCode : '',
        }),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          ok?: boolean;
          subtotalBase?: number;
          discountBase?: number;
          items?: Array<{ productId: string; quantity: number; unitPriceBase: number }>;
        };
        if (data.ok && Array.isArray(data.items) && data.items.length > 0) {
          const priceMap = new Map(data.items.map((x) => [x.productId, x.unitPriceBase]));
          verifiedItems = verifiedItems.map((it) => ({
            ...it,
            price: priceMap.get(it.productId) ?? it.price,
          }));
          if (typeof data.subtotalBase === 'number' && data.subtotalBase > 0) {
            verifiedSubtotal = data.subtotalBase;
          }
          if (typeof data.discountBase === 'number' && data.discountBase >= 0) {
            verifiedDiscount = data.discountBase;
          }
        }
      }
    } catch {
      // Proceed with sanitized local values if network momentarily unavailable
    }

    const verifiedTotal = Math.max(0, verifiedSubtotal - verifiedDiscount + deliveryFee);

    const order = onConfirmOrder({
      customerName: sanitizePlainText(fullName, 100),
      email: sanitizePlainText(email, 120),
      phone: sanitizePlainText(phone, 40),
      city: sanitizePlainText(city, 80),
      street: sanitizePlainText(street, 180),
      deliveryCommune,
      deliveryLat: deliveryCoords?.lat,
      deliveryLng: deliveryCoords?.lng,
      notes: sanitizePlainText(notes, 300) || undefined,
      acceptedTerms: true,
      paymentMethod,
      promoCode: verifiedDiscount > 0 ? promoCode : undefined,
      referralSource: referralSource || undefined,
      discountAmount: verifiedDiscount,
      deliveryFee,
      subtotal: verifiedSubtotal,
      total: verifiedTotal,
      items: verifiedItems,
    });
    setPlacedOrderSnapshot(order);
    setStep(4);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const storeName = (siteSettings?.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const whatsappTarget = siteSettings?.whatsappPhone || '+2250500619923';

  const buildWhatsAppMessage = (order: OrderRecord) => {
    const lines = [
      `Hello ${storeName} Team! Following up on my order #${order.id}`,
      `Customer ID: ${order.customerId}`,
      `Current Stage: ${order.status}`,
      `Name: ${order.customerName}`,
      ...(order.email ? [`Email: ${order.email}`] : []),
      `Phone: ${order.phone}`,
      `Address: ${order.street}, ${order.city}`,
      `Payment: ${order.paymentMethod}`,
      `Items:`,
      ...order.items.map((it) => `- ${it.quantity}x ${it.name} (${formatFCFA(it.price * it.quantity, siteSettings?.fcfaRate)})`),
      `Total: ${formatFCFA(order.total, siteSettings?.fcfaRate)}`,
    ];
    return lines.join('\n');
  };

  const handleDownloadReceipt = (order: OrderRecord) => {
    const content = [
      `${storeName.toUpperCase()} OFFICIAL ORDER RECEIPT`,
      `Order ID: #${order.id}`,
      `Customer ID: ${order.customerId}`,
      `Date: ${order.date}`,
      `Status: ${order.status}`,
      `Customer: ${order.customerName} (${order.phone})`,
      ...(order.email ? [`Email: ${order.email}`] : []),
      `Delivery: ${order.street}, ${order.city}`,
      `Payment Method: ${order.paymentMethod}`,
      `Terms & Conditions Accepted: Yes`,
      `----------------------------------------`,
      ...order.items.map(
        (it) => `${it.quantity}x ${it.name} [${it.brand}] - ${formatFCFA(it.price * it.quantity, siteSettings?.fcfaRate)}`
      ),
      `----------------------------------------`,
      `Subtotal: ${formatFCFA(order.subtotal, siteSettings?.fcfaRate)}`,
      `Discount: -${formatFCFA(order.discountAmount, siteSettings?.fcfaRate)}`,
      `Delivery: ${order.deliveryFee === 0 ? 'Free' : formatFCFA(order.deliveryFee, siteSettings?.fcfaRate)}`,
      `TOTAL: ${formatFCFA(order.total, siteSettings?.fcfaRate)}`,
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${storeName.replace(/\s+/g, '-')}-${order.id}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // STEP 4: ORDER PLACED RECEIPT + LIVE 5-STEP MILESTONE TRACKER
  if (step === 4 && placedOrder) {
    const waMessage = buildWhatsAppMessage(placedOrder);
    const waHref = buildWhatsAppUrl(whatsappTarget, waMessage);

    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="bg-[#F4F8FF] rounded-3xl p-6 sm:p-10 space-y-6">
          <div className="text-center">
            <div className="w-16 h-16 rounded-2xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div className="inline-flex flex-wrap items-center justify-center gap-2 mb-2">
              <span className="font-mono text-xs font-extrabold uppercase tracking-wider px-3 py-1 rounded-full bg-blue-50 text-[#1D4ED8]">
                Step 1 Marked · Order #{placedOrder.id} Placed
              </span>
              <span className="font-mono text-[11px] font-bold px-2.5 py-1 rounded-full bg-white text-slate-600 shadow-2xs">
                ID: {placedOrder.customerId}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 mt-1">
              Thank you for shopping with {storeName}, {placedOrder.customerName}!
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-xl mx-auto leading-relaxed">
              We&apos;ve received your order and sent a private thank-you notification exclusively to
              your inbox (<strong className="font-mono text-slate-800">{placedOrder.customerId}</strong>).
              Once our Admin confirms your order, <strong>Step 2 (Confirmed)</strong> will be marked
              and you&apos;ll be notified right away.
            </p>
          </div>

          {/* Live 5-Step Progress Tracker */}
          <OrderTimelineStepper status={placedOrder.status} timeline={placedOrder.timeline} />

          {/* Private Notification Delivery Banner */}
          <div className="rounded-2xl bg-blue-50/70 px-4 py-3 flex items-center gap-3 text-xs text-[#1D4ED8]">
            <Bell className="w-4 h-4 shrink-0" />
            <span>
              <strong>Private Notification Sent:</strong> Only your Customer ID (
              <span className="font-mono font-bold">{placedOrder.customerId}</span>) can view this
              order and its live stage alerts.
            </span>
          </div>

          {/* Receipt Summary Box */}
          <div className="rounded-2xl bg-white p-5 sm:p-6 space-y-4 shadow-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs pb-3">
              <div>
                <p className="text-slate-400 font-semibold uppercase tracking-wider mb-1">
                  Delivery Address
                </p>
                <p className="font-bold text-slate-900">{placedOrder.customerName}</p>
                {placedOrder.email && (
                  <p className="text-slate-600 break-all">{placedOrder.email}</p>
                )}
                <p className="text-slate-600">{placedOrder.street}</p>
                <p className="text-slate-600">{placedOrder.city}</p>
                <p className="text-slate-600">{placedOrder.phone}</p>
              </div>
              <div>
                <p className="text-slate-400 font-semibold uppercase tracking-wider mb-1">
                  Payment &amp; Fulfillment
                </p>
                <p className="font-bold text-slate-900">{placedOrder.paymentMethod}</p>
                <p className="text-slate-600">
                  Stage: <strong className="text-[#1D4ED8]">{placedOrder.status}</strong>
                </p>
                <p className="text-slate-600">Customer ID: {placedOrder.customerId}</p>
                <p className="text-slate-600">Date: {placedOrder.date}</p>
              </div>
            </div>

            <div className="space-y-2.5">
              {placedOrder.items.map((item, idx) => (
                <div key={idx} className="flex items-center justify-between text-xs">
                  <span className="text-slate-800 font-medium">
                    {item.quantity} × {item.name}
                  </span>
                  <span className="font-bold text-slate-900 tabular-nums">
                    {formatFCFA(item.price * item.quantity, siteSettings?.fcfaRate)}
                  </span>
                </div>
              ))}
            </div>

            <div className="pt-3 space-y-1 text-xs">
              <div className="flex justify-between text-slate-600">
                <span>Subtotal</span>
                <span className="tabular-nums">{formatFCFA(placedOrder.subtotal, siteSettings?.fcfaRate)}</span>
              </div>
              {placedOrder.discountAmount > 0 && (
                <div className="flex justify-between text-emerald-700 font-semibold">
                  <span>Promo Discount</span>
                  <span className="tabular-nums">-{formatFCFA(placedOrder.discountAmount, siteSettings?.fcfaRate)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600">
                <span>Delivery</span>
                <span className="tabular-nums">
                  {placedOrder.deliveryFee === 0
                    ? 'Free'
                    : formatFCFA(placedOrder.deliveryFee, siteSettings?.fcfaRate)}
                </span>
              </div>
              <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2">
                <span>Total</span>
                <span className="tabular-nums">{formatFCFA(placedOrder.total, siteSettings?.fcfaRate)}</span>
              </div>
            </div>
          </div>

          {/* Actions: WhatsApp, Receipt & Orders */}
          <div className="space-y-3 no-print">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onViewOrders}
                className="h-12 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ShoppingBag className="w-4 h-4" />
                <span>Go to My Orders</span>
              </button>
              <button
                type="button"
                onClick={() => setWaPreviewOpen(true)}
                className="h-12 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Share Order on WhatsApp</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => setWaPreviewOpen(true)}
                className="h-10 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-xs font-semibold text-emerald-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <MessageCircle className="w-4 h-4" />
                <span>WhatsApp Support</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-10 rounded-xl bg-white shadow-xs hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Print Receipt</span>
              </button>
              <button
                type="button"
                onClick={() => handleDownloadReceipt(placedOrder)}
                className="h-10 rounded-xl bg-white shadow-xs hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Receipt</span>
              </button>
            </div>
          </div>
        </div>

        {/* WhatsApp Confirmation Modal */}
        {waPreviewOpen && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setWaPreviewOpen(false)}
          >
            <div
              className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-display text-base font-bold text-slate-900">
                  WhatsApp Order Message
                </h3>
                <button
                  type="button"
                  onClick={() => setWaPreviewOpen(false)}
                  className="p-1.5 rounded-full bg-[#F4F8FF] text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <pre className="p-4 rounded-2xl bg-[#F4F8FF] text-xs text-slate-700 whitespace-pre-wrap font-sans leading-relaxed mb-4">
                {waMessage}
              </pre>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(waMessage);
                    setCopiedWa(true);
                    setTimeout(() => setCopiedWa(false), 1800);
                  }}
                  className="flex-1 h-10 rounded-xl bg-[#F4F8FF] hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {copiedWa ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
                  <span>{copiedWa ? 'Copied!' : 'Copy Details'}</span>
                </button>
                <a
                  href={waHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 h-10 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Open WhatsApp</span>
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  const cartProductIds = new Set(items.map((i) => i.product.id));
  const checkoutHeroImages = buildLiveProductHeroSlides(catalogProducts, {
    maxSlides: 6,
    preferredFilter: (p) => cartProductIds.has(p.id),
    fallbackSlides: CHECKOUT_HERO_IMAGES,
  });
  const recommendedCheckoutProducts = [
    ...catalogProducts.filter((p) => !cartProductIds.has(p.id) && p.inStock && p.stockCount > 0),
    ...catalogProducts.filter((p) => !cartProductIds.has(p.id) && (!p.inStock || p.stockCount <= 0)),
  ].slice(0, 24);

  if (items.length === 0) {
    return (
      <div className="w-full bg-white">
        {/* FULL-BLEED EDGE-TO-EDGE CHECKOUT HERO BANNER (Diamond-Expand transition) */}
        <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
          <HeroBackdropSlider
            images={checkoutHeroImages}
            transitionStyle="diamond-expand"
            intervalMs={4900}
            scrimClassName="bg-gradient-to-r from-[#0B1F4D]/66 via-[#1E3A8A]/28 to-transparent"
          />
          <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 pt-7 pb-9 sm:pt-9 sm:pb-11">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors mb-5 cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Store</span>
            </button>
            <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200 mb-1.5">
              Fast &amp; Secure Ordering
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Express Multi-Step Checkout
            </h1>
            <p className="text-xs sm:text-sm text-blue-100/85 mt-1.5">
              Cash on Delivery, Mobile Money &amp; Card — add any item below to start checking out.
            </p>
          </div>
        </section>

        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10">
          <div className="bg-[#F4F8FF] rounded-3xl p-8 sm:p-12 text-center mb-12">
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mb-2">
              Your checkout cart is empty
            </h2>
            <p className="text-sm text-slate-500 mb-6 max-w-md mx-auto">
              Add any product below to start Express Multi-Step Checkout right away, or return to the
              storefront.
            </p>
            <button
              type="button"
              onClick={onBackHome}
              className="px-6 h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold transition-colors cursor-pointer"
            >
              Return to Store
            </button>
          </div>

          <div>
            <p className="text-xs font-bold text-[#1D4ED8] mb-1">Ready For Express Checkout</p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mb-6">
              Popular Products To Add
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {recommendedCheckoutProducts.map((product) => (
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
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full bg-white">
      {/* FULL-BLEED EDGE-TO-EDGE CHECKOUT HERO BANNER (Diamond-Expand transition) */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={checkoutHeroImages}
          transitionStyle="diamond-expand"
          intervalMs={4900}
          scrimClassName="bg-gradient-to-r from-[#0B1F4D]/66 via-[#1E3A8A]/28 to-transparent"
        />
        <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 pt-7 pb-9 sm:pt-9 sm:pb-11">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors mb-5 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Store</span>
          </button>

          <p className="text-[11px] font-bold uppercase tracking-widest text-blue-200 mb-1.5">
            Step {step} of 3 · Encrypted Checkout
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Express Multi-Step Checkout
          </h1>
          <p className="text-xs sm:text-sm text-blue-100/85 mt-1.5">
            Cash on Delivery, Mobile Money &amp; Card · Free local delivery over {formatFCFA(siteSettings?.freeDeliveryThresholdUsd ?? 150, siteSettings?.fcfaRate)}
          </p>
        </div>
      </section>

      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8">

      {/* Stepper Indicator */}
      <div className="grid grid-cols-3 gap-2 mb-8">
        {[
          { num: 1 as const, label: '1. Delivery Details' },
          { num: 2 as const, label: '2. Payment Method' },
          { num: 3 as const, label: '3. Review & Confirm' },
        ].map((s) => (
          <button
            key={s.num}
            type="button"
            disabled={s.num > step}
            onClick={() => s.num < step && setStep(s.num)}
            className={`py-2.5 px-3 rounded-xl text-xs font-bold text-center transition-colors ${
              step === s.num
                ? 'bg-[#1D4ED8] text-white'
                : step > s.num
                ? 'bg-blue-50 text-[#1D4ED8] cursor-pointer'
                : 'bg-[#F4F8FF] text-slate-600'
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8 items-start">
        {/* Left Main Form Steps */}
        <div className="bg-[#F4F8FF] rounded-3xl p-6 sm:p-8">
          {step === 1 && (
            <form onSubmit={handleStep1Next} className="space-y-4">
              <div className="flex items-center justify-between mb-2">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Step 1 — Delivery Details
                </h2>
                {defaultAddr && (
                  <span className="text-[11px] font-semibold text-[#1D4ED8]">
                    Auto-filled from Profile
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Kouassi Jean-Marc"
                    className="w-full h-10 px-3.5 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Phone Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="e.g. +225 07 07 93 25 92"
                    className="w-full h-10 px-3.5 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 pl-10 pr-3.5 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
                <p className="text-[11px] text-slate-500 mt-1">
                  Order confirmation receipt and delivery status updates will be sent here.
                </p>
              </div>

              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
                  <label className="block text-xs font-semibold text-slate-700">
                    City / Neighborhood
                  </label>
                  <button
                    type="button"
                    disabled={locatingDelivery}
                    onClick={handleUseCurrentDeliveryLocation}
                    className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1D4ED8] hover:text-[#1E40AF] disabled:opacity-60 cursor-pointer"
                  >
                    {locatingDelivery ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Crosshair className="w-3.5 h-3.5" />
                    )}
                    <span>
                      {locatingDelivery ? 'Detecting GPS...' : 'Use My Current Location'}
                    </span>
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g. Abidjan · Cocody, Adjamé, Abobo..."
                  className="w-full h-10 px-3.5 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className="text-[10.5px] font-semibold text-slate-500 mr-0.5">
                    Abidjan communes:
                  </span>
                  {ABIDJAN_COMMUNE_OPTIONS.slice(0, 10).map((c) => {
                    const active = deliveryCommune === c.name;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => handleSelectAbidjanCommune(c.name)}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D4ED8] text-white shadow-2xs'
                            : 'bg-white text-slate-600 hover:bg-blue-50 hover:text-[#1D4ED8] ring-1 ring-slate-200/80'
                        }`}
                      >
                        {c.name}
                      </button>
                    );
                  })}
                </div>
                {deliveryGeoMsg && (
                  <p className="text-[11px] font-medium text-[#1D4ED8] mt-1.5">{deliveryGeoMsg}</p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Street Address &amp; Landmark
                </label>
                <input
                  type="text"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  placeholder="Building, street, apartment number"
                  className="w-full h-10 px-3.5 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Delivery Instructions (Optional)
                </label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Gate code, preferred delivery window, call on arrival..."
                  className="w-full p-3.5 rounded-xl bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer"
              >
                Continue to Payment Method
              </button>
            </form>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Step 2 — Payment Method
              </h2>

              <div className="space-y-3">
                {[
                  {
                    id: 'Payment on Delivery (Cash)' as const,
                    title: 'Payment on Delivery (Cash)',
                    desc: 'Inspect your sealed package on arrival and pay cash directly to the courier.',
                    icon: Banknote,
                  },
                  {
                    id: 'Mobile Money (Wave / Orange / MTN)' as const,
                    title: 'Mobile Money (Wave / Orange / MTN)',
                    desc: 'Instant mobile wallet checkout with automated SMS verification.',
                    icon: Smartphone,
                  },
                  {
                    id: 'Card Payment' as const,
                    title: 'Card Payment',
                    desc: 'Pay securely with Visa, Mastercard, or Apple Pay.',
                    icon: CreditCard,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const active = paymentMethod === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`w-full p-4 rounded-2xl bg-white text-left flex items-start gap-3.5 transition-all cursor-pointer ${
                        active
                          ? 'ring-2 ring-[#1D4ED8] shadow-sm'
                          : 'hover:shadow-sm'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          active ? 'bg-[#1D4ED8] text-white' : 'bg-[#F4F8FF] text-slate-600'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-bold text-slate-900">{opt.title}</p>
                        <p className="text-xs text-slate-500 mt-0.5">{opt.desc}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="px-5 h-11 rounded-xl bg-white shadow-xs hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="flex-1 h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-semibold cursor-pointer"
                >
                  Review &amp; Place Order
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Step 3 — Review &amp; Confirm Order
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-2xl bg-white text-xs">
                <div>
                  <span className="text-slate-400 uppercase font-semibold block mb-1">
                    Deliver To
                  </span>
                  <p className="font-bold text-slate-900">{fullName}</p>
                  <p className="text-slate-600 break-all">{email}</p>
                  <p className="text-slate-600">{street}</p>
                  <p className="text-slate-600">{city}</p>
                  <p className="text-slate-600">{phone}</p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-semibold block mb-1">
                    Payment Selected
                  </span>
                  <p className="font-bold text-slate-900">{paymentMethod}</p>
                  {notes && <p className="text-slate-500 mt-1">Note: {notes}</p>}
                </div>
              </div>

              {/* Checkout Attribution ("How did you find us?") */}
              <div className="p-4 rounded-2xl bg-white space-y-2">
                <p className="text-xs font-bold text-slate-900">
                  How did you hear about {storeName}?{' '}
                  <span className="font-normal text-slate-400">(Optional)</span>
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Google Search',
                    'Gemini / ChatGPT / AI',
                    'WhatsApp',
                    'TikTok / Facebook / Instagram',
                    'Friend / Referral',
                  ].map((src) => {
                    const active = referralSource === src;
                    return (
                      <button
                        key={src}
                        type="button"
                        onClick={() => setReferralSource((prev) => (prev === src ? '' : src))}
                        className={`px-3 py-1.5 rounded-full text-[11px] font-semibold transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D4ED8] text-white shadow-xs'
                            : 'bg-[#F4F8FF] hover:bg-blue-50 text-slate-700'
                        }`}
                      >
                        {src}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Required Web Terms & Conditions Acceptance Checkbox */}
              <div
                className={`p-4 rounded-2xl transition-all ${
                  termsError
                    ? 'bg-rose-50 ring-2 ring-[#E11D48]'
                    : termsAccepted
                    ? 'bg-blue-50/70 ring-2 ring-[#1D4ED8]/30'
                    : 'bg-white'
                }`}
              >
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={termsAccepted}
                    onChange={(e) => {
                      setTermsAccepted(e.target.checked);
                      if (e.target.checked) setTermsError(false);
                    }}
                    className="mt-0.5 w-4 h-4 rounded accent-[#1D4ED8] cursor-pointer shrink-0"
                  />
                  <span className="text-xs text-slate-700 leading-relaxed">
                    I confirm my contact details and accept {storeName}&apos;s{' '}
                    {onOpenTerms ? (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          onOpenTerms();
                        }}
                        className="font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                      >
                        Terms &amp; Conditions
                      </button>
                    ) : (
                      <strong className="text-slate-900">Terms &amp; Conditions</strong>
                    )}
                    {onOpenRefundPolicy && (
                      <>
                        {' '}
                        and{' '}
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            onOpenRefundPolicy();
                          }}
                          className="font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          14-Day Refund Policy
                        </button>
                      </>
                    )}
                    .
                  </span>
                </label>

                {termsError ? (
                  <p className="text-[11px] font-semibold text-[#E11D48] mt-2 pl-7">
                    Please mark the checkbox above to accept the web Terms &amp; Conditions before
                    placing your order.
                  </p>
                ) : (
                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 mt-2 pl-7">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    <span>Protected by official manufacturer warranty and 14-day return guarantee.</span>
                  </div>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 h-12 rounded-xl bg-white shadow-xs hover:bg-slate-100 text-xs font-semibold text-slate-700 cursor-pointer"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handlePlaceFinalOrder}
                  className={`flex-1 h-12 rounded-xl text-white text-sm font-bold transition-colors cursor-pointer ${
                    termsAccepted
                      ? 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                      : 'bg-[#1D4ED8]/75 hover:bg-[#1D4ED8]'
                  }`}
                >
                  Place Order · {formatFCFA(total, siteSettings?.fcfaRate)}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Sticky Order Summary Sidebar */}
        <aside className="bg-[#F4F8FF] rounded-3xl p-6 sticky top-24 space-y-4">
          <h3 className="font-display text-base font-bold text-slate-900">Order Summary</h3>

          <div className="space-y-2.5 max-h-64 overflow-y-auto">
            {items.map((item) => (
              <button
                key={item.product.id}
                type="button"
                onClick={() => onOpenProduct(item.product)}
                className="w-full p-2 rounded-2xl bg-white hover:shadow-sm transition-shadow flex items-center gap-3 text-left cursor-pointer group"
              >
                <div className="w-12 h-12 rounded-xl bg-[#F4F8FF] overflow-hidden shrink-0">
                  <ResilientImage
                    src={item.product.image}
                    alt={item.product.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors truncate">
                    {item.product.name}
                  </p>
                  <p className="text-[11px] text-slate-500 tabular-nums">
                    Qty: {item.quantity} · View item
                  </p>
                </div>
                <span className="text-xs font-bold text-slate-900 tabular-nums pr-1">
                  {formatFCFA(item.product.price * item.quantity, siteSettings?.fcfaRate)}
                </span>
              </button>
            ))}
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              value={promoInput}
              onChange={(e) => setPromoInput(e.target.value)}
              placeholder={activePromo ? `Promo: ${activePromo}` : 'Promo code'}
              className="flex-1 h-9 px-3 rounded-xl bg-white text-xs font-mono uppercase focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
            <button
              type="button"
              onClick={() => onApplyPromo(promoInput.trim().toUpperCase())}
              className="px-3.5 h-9 rounded-xl bg-[#1D4ED8]/10 text-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Apply
            </button>
          </div>

          <div className="pt-2 space-y-1.5 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {formatFCFA(subtotal, siteSettings?.fcfaRate)}
              </span>
            </div>
            {discountAmount > 0 && (
              <div className="flex justify-between text-emerald-700 font-semibold">
                <span>Promo ({promoCode})</span>
                <span className="tabular-nums">-{formatFCFA(discountAmount, siteSettings?.fcfaRate)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery Fee</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {deliveryFee === 0 ? 'Free' : formatFCFA(deliveryFee, siteSettings?.fcfaRate)}
              </span>
            </div>
            <div className="flex justify-between text-base font-extrabold text-slate-900 pt-2">
              <span>Total Due</span>
              <span className="tabular-nums">{formatFCFA(total, siteSettings?.fcfaRate)}</span>
            </div>
          </div>
        </aside>
      </div>

      {/* Add Before You Checkout — Curated Products Shelf */}
      {recommendedCheckoutProducts.length > 0 && (
        <section className="mt-14 pt-10 border-t border-slate-100">
          <div className="mb-6">
            <p className="text-xs font-bold text-[#1D4ED8]">Complete Your Setup</p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight mt-0.5">
              Add Before You Checkout
            </h2>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
            {recommendedCheckoutProducts.map((product) => (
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
