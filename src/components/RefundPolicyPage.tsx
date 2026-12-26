import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  RotateCcw,
  Printer,
  CheckCircle2,
  XCircle,
  Clock,
  Banknote,
  Smartphone,
  CreditCard,
  MapPin,
  FileText,
  PackageCheck,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { AppView, OrderRecord, Product, SiteSettings } from '../types/marketplace';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { CustomSelect } from './CustomSelect';
import { formatPolicyDuration, normalizePolicyUnit } from '../utils/marketplaceStorage';

const REFUND_HERO_IMAGES: HeroSlideImage[] = [
  { src: '/src/assets/images/cat_laptops_bento_1794953196110.jpg', alt: 'Gladyns Marketplace Return Protection' },
  { src: '/src/assets/images/prod_smartwatch_titan_1794953199342.jpg', alt: 'Hassle-Free Exchanges' },
  { src: '/src/assets/images/prod_smart_purifier_1794953199447.jpg', alt: 'Home Tech Buyer Guarantee' },
  { src: '/src/assets/images/prod_portable_ssd_1794953199269.jpg', alt: 'Fast Verified Refunds' },
];

interface RefundPolicyPageProps {
  siteSettings?: SiteSettings;
  products?: Product[];
  orders: OrderRecord[];
  onNavigate: (view: AppView) => void;
  onOpenTrackOrder: () => void;
  onBackHome: () => void;
  onShowToast?: (message: string) => void;
}

type EligibilityTab = 'all' | 'eligible' | 'defective' | 'non-returnable';

const REFUND_METRICS_BASE = [
  {
    value: '14 Days',
    label: 'Return Window',
    detail: 'From delivery or hub pickup date',
  },
  {
    value: '0 FCFA',
    label: 'Hub Drop-Off',
    detail: 'Free returns at our local pickup hubs',
  },
  {
    value: '24–72h',
    label: 'Mobile Money Refund',
    detail: 'Fast payout after seal inspection',
  },
  {
    value: '100%',
    label: 'DOA Protection',
    detail: 'Instant swap or full refund if defective',
  },
];

const PAYMENT_TIMELINES = [
  {
    icon: Smartphone,
    method: 'Mobile Money (Wave / Orange / MTN)',
    destination: 'Original Mobile Money wallet',
    timeline: '24 – 48 hours',
    note: 'Fastest digital payout once our team completes hardware inspection.',
  },
  {
    icon: CreditCard,
    method: 'Card Payment (Visa / Mastercard)',
    destination: 'Original payment card',
    timeline: '3 – 5 business days',
    note: 'Issued immediately on approval; bank posting times may vary slightly.',
  },
  {
    icon: Banknote,
    method: 'Payment on Delivery (Cash)',
    destination: 'Mobile Money, Bank Transfer, or Store Credit',
    timeline: '1 – 2 business days',
    note: 'Choose instant store credit or direct Mobile Money / bank transfer.',
  },
];

const RETURN_STEPS = [
  {
    step: '01',
    title: 'Submit Request or Visit a Hub',
    desc: 'Use the Return Request form below with your Order ID, or walk directly into any showroom or pickup hub with your receipt.',
  },
  {
    step: '02',
    title: 'Quick Serial & Condition Check',
    desc: 'Our Certified Tech Bar verifies the device serial number, exterior seal (for change-of-mind returns), or confirms the reported defect.',
  },
  {
    step: '03',
    title: 'Instant Exchange or Refund Payout',
    desc: 'Once verified, we immediately dispatch a replacement unit or release your refund to your selected payout method with a receipt.',
  },
];

const ELIGIBILITY_ITEMS: {
  id: string;
  category: Exclude<EligibilityTab, 'all'>;
  title: string;
  status: string;
  allowed: boolean;
  details: string;
}[] = [
  {
    id: 'unopened-hardware',
    category: 'eligible',
    title: 'Factory-Sealed Laptops, Monitors & Gadgets',
    status: 'Full Refund · 14 Days',
    allowed: true,
    details:
      'Unopened retail boxes with intact manufacturer seals, original cables, manuals, and proof of purchase qualify for a 100% refund with zero restocking fee.',
  },
  {
    id: 'unopened-wearables',
    category: 'eligible',
    title: 'Unopened Smartwatches & Home Living Tech',
    status: 'Full Refund · 14 Days',
    allowed: true,
    details:
      'Smart air purifiers, desk lightbars, and titanium watches in unused original packaging may be returned or exchanged within 14 calendar days.',
  },
  {
    id: 'defective-doa',
    category: 'defective',
    title: 'Dead-on-Arrival (DOA) or Manufacturing Defects',
    status: 'Free Pickup & Instant Swap',
    allowed: true,
    details:
      'Even if opened, any product arriving damaged, malfunctioning, or missing advertised accessories is eligible for free courier pickup and an immediate replacement or full refund.',
  },
  {
    id: 'wrong-item',
    category: 'defective',
    title: 'Wrong Model, Color, or Capacity Delivered',
    status: 'Free Priority Exchange',
    allowed: true,
    details:
      'If your shipment does not match your order confirmation, keep the retail seal intact and we will courier the exact item to your door at zero cost.',
  },
  {
    id: 'opened-earbuds',
    category: 'non-returnable',
    title: 'Opened In-Ear Earbuds & Hygiene Accessories',
    status: 'Exchange Only If Defective',
    allowed: false,
    details:
      'For customer hygiene and safety, in-ear audio gear (such as ANC earbuds) cannot be returned for change-of-mind once the inner seal is broken, unless verified defective.',
  },
  {
    id: 'accidental-damage',
    category: 'non-returnable',
    title: 'Accidental Drops, Liquid Spills & Missing Serials',
    status: 'Not Eligible for Refund',
    allowed: false,
    details:
      'Hardware damaged after delivery by drops, liquid exposure, unauthorized third-party repairs, or missing original chargers/serial labels does not qualify for refund (paid repair support remains available at our Tech Bar).',
  },
];

export const RefundPolicyPage: React.FC<RefundPolicyPageProps> = ({
  siteSettings,
  products,
  orders,
  onNavigate,
  onOpenTrackOrder,
  onBackHome,
  onShowToast,
}) => {
  const refundHeroImages = React.useMemo(
    () =>
      buildLiveProductHeroSlides(products, {
        maxSlides: 6,
        fallbackSlides: REFUND_HERO_IMAGES,
      }),
    [products]
  );
  const storeName = (siteSettings?.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const refundDays = siteSettings?.refundPolicyDays ?? 14;
  const refundUnit = normalizePolicyUnit(siteSettings?.refundPolicyUnit, 'days');
  const warrantyMonths = siteSettings?.warrantyMonths ?? 12;
  const warrantyUnit = normalizePolicyUnit(siteSettings?.warrantyUnit, 'months');
  const refundDisplay = formatPolicyDuration(refundDays, refundUnit);
  const refundHyphen = formatPolicyDuration(refundDays, refundUnit, { hyphenated: true });
  const warrantyShort = formatPolicyDuration(warrantyMonths, warrantyUnit, { short: true });
  const warrantyHyphen = formatPolicyDuration(warrantyMonths, warrantyUnit, { hyphenated: true });
  const refundSummary = siteSettings?.refundPolicySummary || '';
  const hubsSummary =
    siteSettings?.showroomHubs && siteSettings.showroomHubs.length > 0
      ? siteSettings.showroomHubs.map((h) => h.neighborhood || h.name).join(', ')
      : siteSettings?.city || 'Abidjan';
  const customClauses = siteSettings?.customPolicyClauses ?? [];

  const refundMetrics = [
    {
      ...REFUND_METRICS_BASE[0],
      value: refundDisplay,
    },
    {
      ...REFUND_METRICS_BASE[1],
      value: `0 ${siteSettings?.currencySymbol || 'FCFA'}`,
      detail: `Free returns at ${hubsSummary}`,
    },
    REFUND_METRICS_BASE[2],
    {
      value: warrantyShort,
      label: 'Brand Warranty',
      detail: 'Official warranty & DOA protection',
    },
  ];

  const [eligibilityTab, setEligibilityTab] = useState<EligibilityTab>('all');

  // Interactive Return / Refund Request form state
  const [orderIdInput, setOrderIdInput] = useState(orders[0]?.id ?? '');
  const [resolution, setResolution] = useState<'Full Refund' | 'Instant Replacement' | 'Store Credit'>(
    'Full Refund'
  );
  const [handoff, setHandoff] = useState<'Free Hub Drop-Off' | 'Local Courier Pickup'>(
    'Free Hub Drop-Off'
  );
  const [reason, setReason] = useState('Item arrived unopened — change of mind');
  const [rmaNumber, setRmaNumber] = useState<string | null>(null);

  const filteredEligibility = ELIGIBILITY_ITEMS.filter((item) =>
    eligibilityTab === 'all' ? true : item.category === eligibilityTab
  );

  const handleSubmitReturn = (e: React.FormEvent) => {
    e.preventDefault();
    if (!orderIdInput.trim()) return;
    const generated = `RMA-${Math.floor(4000 + Math.random() * 5999)}`;
    setRmaNumber(generated);
    onShowToast?.(`Return request ${generated} submitted for #${orderIdInput.trim().replace(/^#/, '')}`);
  };

  const scrollToForm = () => {
    const el = document.getElementById('refund-request-form');
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 90;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full bg-white">
      {/* FULL-BLEED EDGE-TO-EDGE ROYAL-BLUE EDITORIAL HERO (Drop-Bounce spring transition) */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={refundHeroImages}
          transitionStyle="drop-bounce"
          intervalMs={5000}
          scrimClassName="bg-gradient-to-r from-[#0B1F4D]/66 via-[#1E3A8A]/28 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-blue-400/20 blur-3xl"
        />

        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-7 pb-12 sm:pt-10 sm:pb-16">
          <button
            type="button"
            onClick={onBackHome}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors mb-6 cursor-pointer no-print"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Marketplace</span>
          </button>

          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8">
            <motion.div
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
              className="max-w-2xl"
            >
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-blue-200/90 mb-3">
                <span>{storeName} Protection</span>
                <span aria-hidden="true">·</span>
                <span>{refundHyphen} Guarantee</span>
                <span aria-hidden="true">·</span>
                <span>{warrantyHyphen} Warranty</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06] text-balance text-white">
                Refund &amp; Return Policy
              </h1>
              <p className="text-sm sm:text-base text-blue-100/85 leading-relaxed mt-4 max-w-xl">
                {refundSummary ||
                  `Straightforward, transparent returns on every ${storeName} order. Inspect your gear with peace of mind, enjoy zero restocking fees on eligible returns, and get fast payouts back to your wallet or card.`}
              </p>
            </motion.div>

            <div className="flex flex-wrap items-center gap-3 shrink-0 no-print">
              <button
                type="button"
                onClick={scrollToForm}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white hover:bg-slate-100 text-[#1D4ED8] text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-sm whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Start a Return</span>
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white/14 hover:bg-white/24 backdrop-blur-xs text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>Print Policy</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-BLEED REFUND PROMISE METRICS STRIP */}
      <section className="w-full bg-white border-b border-slate-100">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 sm:py-10 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          {refundMetrics.map((m, idx) => (
            <div key={m.label}>
              <p
                className={`font-display text-3xl sm:text-4xl font-extrabold tabular-nums ${
                  idx === 0 ? 'text-[#1D4ED8]' : 'text-slate-900'
                }`}
              >
                {m.value}
              </p>
              <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-1">{m.label}</p>
              <p className="text-[11px] text-slate-500 mt-0.5">{m.detail}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ELIGIBILITY GUIDELINES WITH INTERACTIVE FILTER */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-14 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div className="max-w-xl">
            <p className="text-xs font-bold text-[#1D4ED8] mb-1">Return Eligibility</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              What Qualifies For A Refund Or Exchange
            </h2>
          </div>

          <div className="flex items-center gap-1.5 p-1 bg-[#F4F8FF] rounded-xl overflow-x-auto no-print">
            {(
              [
                { id: 'all', label: 'All Rules' },
                { id: 'eligible', label: '14-Day Returns' },
                { id: 'defective', label: 'Defective / DOA' },
                { id: 'non-returnable', label: 'Exceptions' },
              ] as const
            ).map((tab) => {
              const active = eligibilityTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setEligibilityTab(tab.id)}
                  className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#1D4ED8] text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredEligibility.map((item) => (
            <div
              key={item.id}
              className="rounded-3xl bg-white ring-1 ring-slate-200/75 shadow-[0_10px_28px_-18px_rgba(15,23,42,0.07)] p-6 sm:p-7 flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-3 mb-4">
                  <span
                    className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                      item.allowed
                        ? 'bg-emerald-50 text-emerald-600'
                        : 'bg-rose-50 text-[#E11D48]'
                    }`}
                  >
                    {item.allowed ? (
                      <CheckCircle2 className="w-5 h-5" />
                    ) : (
                      <XCircle className="w-5 h-5" />
                    )}
                  </span>
                  <span
                    className={`text-xs font-bold ${
                      item.allowed ? 'text-emerald-700' : 'text-[#E11D48]'
                    }`}
                  >
                    {item.status}
                  </span>
                </div>

                <h3 className="font-display text-base font-extrabold text-slate-900 leading-snug">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-[13.5px] text-slate-600 leading-relaxed mt-2">
                  {item.details}
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* REFUND TIMELINES BY PAYMENT METHOD */}
      <section className="w-full bg-white border-t border-slate-100 py-14 sm:py-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6">
          <div className="max-w-xl mb-9">
            <p className="text-xs font-bold text-[#1D4ED8] mb-1">Payout Speed</p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              How &amp; When You Receive Your Refund
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {PAYMENT_TIMELINES.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.method}
                  className="rounded-3xl bg-white p-6 sm:p-7 shadow-[0_12px_30px_-18px_rgba(15,23,42,0.08)] flex flex-col justify-between"
                >
                  <div>
                    <div className="w-11 h-11 rounded-2xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center mb-5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-base font-extrabold text-slate-900">
                      {item.method}
                    </h3>
                    <p className="text-xs text-slate-500 mt-1">
                      Sent to: <span className="font-semibold text-slate-700">{item.destination}</span>
                    </p>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed mt-3">
                      {item.note}
                    </p>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1.5 text-slate-500 font-medium">
                      <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                      <span>Estimated Payout</span>
                    </span>
                    <span className="font-bold text-[#1D4ED8] tabular-nums">{item.timeline}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3-STEP RETURN PROCESS */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-14 sm:py-16">
        <div className="max-w-xl mb-9">
          <p className="text-xs font-bold text-[#1D4ED8] mb-1">Simple Process</p>
          <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Three Steps To A Hassle-Free Refund
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {RETURN_STEPS.map((s) => (
            <div key={s.step} className="rounded-3xl bg-[#F4F8FF] p-6 sm:p-8">
              <span className="font-display text-3xl font-extrabold text-[#1D4ED8]/25 tabular-nums">
                {s.step}
              </span>
              <h3 className="font-display text-lg font-extrabold text-slate-900 mt-3 mb-2">
                {s.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* INTERACTIVE RETURN & REFUND REQUEST FORM */}
      <section id="refund-request-form" className="max-w-[1360px] mx-auto px-4 sm:px-6 pb-16 no-print">
        <div className="rounded-3xl bg-white border border-slate-200/80 shadow-[0_20px_50px_-28px_rgba(15,23,42,0.12)] text-slate-900 p-7 sm:p-10 lg:p-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-4">
            <p className="text-xs font-bold text-[#1D4ED8]">Self-Service RMA Desk</p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              Start A Return Or Refund Request.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
              Enter your Order ID to generate an instant return authorization (RMA). You can drop
              off your package free at any {storeName} hub or schedule a courier pickup.
            </p>
            <div className="space-y-2 pt-2 text-xs text-slate-700">
              <p className="flex items-center gap-2 font-semibold">
                <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Zero restocking fee on eligible {refundDays}-day returns</span>
              </p>
              <p className="flex items-center gap-2 font-semibold">
                <Truck className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                <span>Free courier pickup for defective or wrong items</span>
              </p>
            </div>
          </div>

          <div className="lg:col-span-7">
            {rmaNumber ? (
              <div className="rounded-3xl bg-white text-slate-900 p-7 sm:p-8 text-center shadow-2xl">
                <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto mb-3.5">
                  <PackageCheck className="w-6 h-6" />
                </div>
                <p className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                  {rmaNumber}
                </p>
                <h3 className="font-display text-lg font-extrabold text-slate-900 mt-1">
                  Return Request Registered
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
                  Your <span className="font-bold text-slate-900">{resolution}</span> request for{' '}
                  <span className="font-bold text-slate-900">
                    #{orderIdInput.trim().replace(/^#/, '')}
                  </span>{' '}
                  via <span className="font-semibold text-[#1D4ED8]">{handoff}</span> is ready.
                  Show code <span className="font-mono font-bold">{rmaNumber}</span> at drop-off or
                  to our courier.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => setRmaNumber(null)}
                    className="h-10 px-4 rounded-xl bg-[#F4F8FF] hover:bg-slate-200/70 text-slate-700 text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Submit Another
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('location')}
                    className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Find Nearest Drop-Off Hub</span>
                  </button>
                </div>
              </div>
            ) : (
              <form
                onSubmit={handleSubmitReturn}
                className="rounded-3xl bg-white text-slate-900 p-6 sm:p-7 shadow-2xl space-y-4"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="rma-order-id"
                      className="block text-xs font-bold text-slate-600 mb-1.5"
                    >
                      Order ID
                    </label>
                    <input
                      id="rma-order-id"
                      type="text"
                      required
                      value={orderIdInput}
                      onChange={(e) => setOrderIdInput(e.target.value)}
                      placeholder="e.g. ORD-8492"
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] font-mono text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                    />
                    {orders.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {orders.slice(0, 3).map((ord) => (
                          <button
                            key={ord.id}
                            type="button"
                            onClick={() => setOrderIdInput(ord.id)}
                            className={`text-[11px] font-mono font-semibold px-2 py-0.5 rounded-md transition-colors cursor-pointer ${
                              orderIdInput === ord.id
                                ? 'bg-[#1D4ED8] text-white'
                                : 'bg-[#F4F8FF] text-slate-600 hover:text-[#1D4ED8]'
                            }`}
                          >
                            #{ord.id}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="rma-resolution"
                      className="block text-xs font-bold text-slate-600 mb-1.5"
                    >
                      Preferred Resolution
                    </label>
                    <CustomSelect
                      id="rma-resolution"
                      ariaLabel="Preferred Resolution"
                      sheetKicker="Return Request"
                      sheetTitle="Preferred Resolution"
                      value={resolution}
                      onChange={(val) =>
                        setResolution(
                          val as 'Full Refund' | 'Instant Replacement' | 'Store Credit'
                        )
                      }
                      options={[
                        { value: 'Full Refund', label: 'Full Refund', description: 'Issued back to original payment method' },
                        { value: 'Instant Replacement', label: 'Instant Replacement', description: 'Same-day swap for a factory-sealed unit' },
                        { value: 'Store Credit', label: 'Instant Store Credit', description: 'Available immediately for any item' },
                      ]}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] hover:bg-slate-100 text-xs font-semibold text-slate-900"
                      align="left"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label
                      htmlFor="rma-handoff"
                      className="block text-xs font-bold text-slate-600 mb-1.5"
                    >
                      Return Handoff Method
                    </label>
                    <CustomSelect
                      id="rma-handoff"
                      ariaLabel="Return Handoff Method"
                      sheetKicker="Return Handoff"
                      sheetTitle="Choose Handoff Method"
                      value={handoff}
                      onChange={(val) =>
                        setHandoff(val as 'Free Hub Drop-Off' | 'Local Courier Pickup')
                      }
                      options={[
                        { value: 'Free Hub Drop-Off', label: `Free Drop-Off at ${storeName} Hub`, description: `Instant inspection at ${hubsSummary}` },
                        { value: 'Local Courier Pickup', label: 'Local Courier Pickup', description: 'Doorstep collection from your saved address' },
                      ]}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] hover:bg-slate-100 text-xs font-semibold text-slate-900"
                      align="left"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="rma-reason"
                      className="block text-xs font-bold text-slate-600 mb-1.5"
                    >
                      Reason for Return
                    </label>
                    <CustomSelect
                      id="rma-reason"
                      ariaLabel="Reason for Return"
                      sheetKicker="Return Details"
                      sheetTitle="Reason for Return"
                      value={reason}
                      onChange={setReason}
                      options={[
                        { value: 'Item arrived unopened — change of mind', label: 'Unopened — change of mind', description: 'Factory seal intact within 14 days' },
                        { value: 'Defective or dead on arrival (DOA)', label: 'Defective or dead on arrival', description: 'Free priority pickup & immediate swap' },
                        { value: 'Wrong model or configuration delivered', label: 'Wrong model delivered', description: 'Free courier exchange for exact item' },
                        { value: 'Transit packaging damage', label: 'Transit packaging damage', description: 'Exterior box damaged during delivery' },
                      ]}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] hover:bg-slate-100 text-xs font-semibold text-slate-900"
                      align="left"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
                >
                  <span>Generate Return Authorization</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>
            )}
          </div>
        </div>
      </section>

      {/* ADDITIONAL CUSTOM POLICY CLAUSES PUBLISHED FROM ADMIN */}
      {customClauses.length > 0 && (
        <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pb-14">
          <div className="mb-6">
            <p className="text-xs font-bold text-[#1D4ED8] mb-1">Additional Store Policies</p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900">
              Special {storeName} Return &amp; Service Notes
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customClauses.map((clause) => (
              <div key={clause.id} className="rounded-3xl bg-[#F4F8FF] p-6">
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  {clause.title}
                </h3>
                <p className="text-xs sm:text-sm text-slate-600 leading-relaxed mt-2">
                  {clause.body}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* FULL-BLEED RELATED LINKS STRIP */}
      <section className="w-full bg-[#F4F8FF] py-10 no-print">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-extrabold text-slate-900">
              Need More Help With An Order?
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Visit one of our metro hubs, track a live delivery, or review our full marketplace
              terms.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('location')}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <MapPin className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Our Location</span>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('terms')}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-white hover:bg-slate-100 text-slate-800 text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5 text-[#1D4ED8]" />
              <span>Terms &amp; Conditions</span>
            </button>
            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Track Order</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
