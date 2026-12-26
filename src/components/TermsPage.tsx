import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  FileText,
  Printer,
  Search,
  X,
  ShieldCheck,
  Banknote,
  RotateCcw,
  MapPin,
  Mail,
  Phone,
  MessageCircle,
  CheckCircle2,
} from 'lucide-react';
import { AppView, Product, SiteSettings } from '../types/marketplace';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import {
  buildWhatsAppUrl,
  formatFCFA,
  formatPolicyDuration,
  normalizePolicyUnit,
} from '../utils/marketplaceStorage';

const TERMS_HERO_IMAGES: HeroSlideImage[] = [
  { src: '/src/assets/images/hero_keyboard_mouse_1794782506971.jpg', alt: 'Gladyns Marketplace Customer Standards' },
  { src: '/src/assets/images/prod_laptop_black_1794953197428.jpg', alt: 'Verified Authenticity Promise' },
  { src: '/src/assets/images/prod_desk_lightbar_1794782512898.jpg', alt: 'Transparent Shopping Policies' },
  { src: '/src/assets/images/prod_tablet_stylus_1794953199552.jpg', alt: 'Digital Receipts & Warranty' },
];

interface TermsPageProps {
  siteSettings?: SiteSettings;
  products?: Product[];
  onNavigate: (view: AppView) => void;
  onOpenTrackOrder: () => void;
  onBackHome: () => void;
}

interface TermsSection {
  id: string;
  number: string;
  title: string;
  summary: string;
  paragraphs: string[];
  keyPoints?: string[];
}

export const TermsPage: React.FC<TermsPageProps> = ({
  siteSettings,
  products,
  onNavigate,
  onOpenTrackOrder,
  onBackHome,
}) => {
  const termsHeroImages = useMemo(
    () =>
      buildLiveProductHeroSlides(products, {
        maxSlides: 6,
        fallbackSlides: TERMS_HERO_IMAGES,
      }),
    [products]
  );
  const storeName = (siteSettings?.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const supportEmail = siteSettings !== undefined ? siteSettings.supportEmail : 'gladyns256@gmail.com';
  const supportPhone = siteSettings !== undefined ? siteSettings.supportPhone : '+2250500619923';
  const whatsappPhone = siteSettings !== undefined ? siteSettings.whatsappPhone : '+2250500619923';
  const refundDays = siteSettings?.refundPolicyDays ?? 14;
  const refundUnit = normalizePolicyUnit(siteSettings?.refundPolicyUnit, 'days');
  const warrantyMonths = siteSettings?.warrantyMonths ?? 12;
  const warrantyUnit = normalizePolicyUnit(siteSettings?.warrantyUnit, 'months');
  const refundHyphenTitle = formatPolicyDuration(refundDays, refundUnit, { hyphenated: true });
  const refundTextLower = formatPolicyDuration(refundDays, refundUnit, { lowercase: true });
  const warrantyHyphenLower = formatPolicyDuration(warrantyMonths, warrantyUnit, {
    hyphenated: true,
    lowercase: true,
  });
  const warrantyTextLower = formatPolicyDuration(warrantyMonths, warrantyUnit, { lowercase: true });
  const fcfaRate = siteSettings?.fcfaRate ?? 600;
  const freeThreshold = siteSettings?.freeDeliveryThresholdUsd ?? 150;
  const standardFee = siteSettings?.standardDeliveryFeeUsd ?? 12;
  const activePromo = siteSettings?.activePromoCode || '';
  const termsSummary = siteSettings?.termsSummary || '';
  const hubsList =
    siteSettings?.showroomHubs && siteSettings.showroomHubs.length > 0
      ? siteSettings.showroomHubs.map((h) => h.name).join(', ')
      : [siteSettings?.locationMainHub, siteSettings?.locationSecondaryHub]
          .filter(Boolean)
          .join(' or ') || `${storeName} hubs`;

  const KEY_RIGHTS = useMemo(
    () => [
      {
        icon: ShieldCheck,
        title: 'Factory-Sealed Authenticity',
        desc: `Every product on ${storeName} is sourced from authorized brand partners with a ${warrantyHyphenLower} warranty.`,
      },
      {
        icon: Banknote,
        title: 'Flexible, Transparent Pay',
        desc: 'Zero hidden fees across Cash on Delivery, Mobile Money (Wave, Orange, MTN), and Card checkout.',
      },
      {
        icon: RotateCcw,
        title: `${refundHyphenTitle} Hassle-Free Returns`,
        desc: `Inspect your order on arrival and return eligible unopened or defective hardware within ${refundTextLower}.`,
      },
      {
        icon: MapPin,
        title: 'Opt-In Location Privacy',
        desc: 'Your device location is only requested when you explicitly click for directions on Our Location.',
      },
    ],
    [storeName, warrantyHyphenLower, refundHyphenTitle, refundTextLower]
  );

  const termsSections = useMemo<TermsSection[]>(() => {
    const base: TermsSection[] = [
      {
        id: 'acceptance',
        number: '01',
        title: 'Acceptance of Terms & Eligibility',
        summary: `Using ${storeName} confirms that you accept these marketplace terms.`,
        paragraphs: [
          `Welcome to ${storeName}. By browsing our catalog, creating a profile, saving items to your wishlist, booking an in-store showroom visit, or placing an order through our website or pickup hubs, you agree to be bound by these Terms and Conditions.`,
          `To place an order on ${storeName}, you must be at least 18 years old (or have the permission of a parent or legal guardian) and provide accurate contact and delivery details so our couriers and pickup desks can fulfill your purchase smoothly.`,
        ],
      },
      {
        id: 'products-pricing',
        number: '02',
        title: 'Authentic Products, Pricing & Stock Availability',
        summary: `All listings feature authorized hardware priced transparently in ${siteSettings?.currencySymbol || 'FCFA'}.`,
        paragraphs: [
          `${storeName} partners directly with official brand stores including Apple, Samsung, HP, JBL, Sony, Lenovo, Acer, Asus, Bose, Dell, LG, and Logitech. Product specifications, gallery images, and availability counts are maintained with care.`,
          termsSummary ||
            `All prices reflect current Hot Deals or standard catalog pricing at checkout. In the rare event of a typographical pricing error or sudden stock depletion, our specialist team will contact you promptly to confirm an updated option or cancel with a full refund.`,
        ],
        keyPoints: [
          'Serial-verified, factory-sealed inventory across all official brand stores.',
          'Hot Deal discounts apply while promotional stock lasts and cannot be retroactively claimed on prior delivered orders.',
          `Free express local delivery applies automatically to qualifying orders over ${formatFCFA(freeThreshold, fcfaRate)} (${formatFCFA(standardFee, fcfaRate)} standard courier fee below threshold).`,
        ],
      },
      {
        id: 'orders-promos',
        number: '03',
        title: 'Orders, Promotional Codes & Confirmation',
        summary: 'How orders are confirmed, tracked, and discounted with member codes.',
        paragraphs: [
          `Once you complete checkout, ${storeName} generates an official order reference (such as #ORD-9000), logs it under My Orders, and sends an instant update to your Notifications center. You may also share your order confirmation via WhatsApp or print/download your receipt at any time.`,
          activePromo
            ? `Promotional codes—such as active code ${activePromo}—must be entered in the cart drawer or checkout summary before confirming your order. Only one promotional code may be applied per order.`
            : 'Promotional codes must be entered in the cart drawer or checkout summary before confirming your order. Only one promotional code may be applied per order.',
        ],
      },
      {
        id: 'payments',
        number: '04',
        title: 'Payment Methods & Payment on Delivery',
        summary: 'Cash on Delivery, Mobile Money, and Card payment rules.',
        paragraphs: [
          `${storeName} supports three secure payment options: Payment on Delivery (Cash), Mobile Money (Wave, Orange Money, or MTN), and Card Payment. You may select your preferred payment method during Step 2 of checkout.`,
          'For Payment on Delivery orders, payment is collected in full by our courier upon handoff at your address. You are welcome to verify the exterior factory seal and item match before settling payment.',
        ],
        keyPoints: [
          'Payment on Delivery (Cash): Pay directly upon safe arrival at your doorstep.',
          'Mobile Money (Wave / Orange / MTN): Fast mobile transfer confirmation at dispatch or delivery.',
          'Card Payment: Processed securely with itemized digital and printable receipts.',
        ],
      },
      {
        id: 'delivery-pickup',
        number: '05',
        title: 'Local Delivery, Express Pickup & Inspection',
        summary: 'Doorstep courier timelines and express hub pickup.',
        paragraphs: [
          `Orders confirmed before 5:00 PM local time qualify for same-day dispatch across ${siteSettings?.city || 'Abidjan'}. Estimated arrival windows are visible via the Track Order tool using your Order ID.`,
          `If you choose in-store Express Pickup at ${hubsList}, please bring your Order ID and a valid photo ID. Reserved pickup orders are held securely for 7 calendar days.`,
        ],
      },
      {
        id: 'returns-refunds',
        number: '06',
        title: `${refundHyphenTitle} Returns, Exchanges & Refunds`,
        summary: 'Clear return windows, unopened condition guidelines, and refund timing.',
        paragraphs: [
          `If you change your mind or receive an item with a manufacturing defect, you may request a return or exchange within ${refundTextLower} of delivery or in-store pickup.`,
          'Change-of-mind returns must be unused, factory-sealed in original retail packaging, and accompanied by all included cables, manuals, and proof of purchase. Opened items that are dead-on-arrival (DOA) or verified defective are eligible for immediate replacement or a full refund at no return fee.',
        ],
        keyPoints: [
          'Approved refunds are issued back to your original payment method (or instant Mobile Money / store credit for Cash on Delivery purchases) within 3–5 business days.',
          'For hygiene and safety, in-ear audio accessories (such as earbuds) are only returnable if unopened or confirmed defective.',
          `You may drop off eligible returns for free at any ${storeName} location hub.`,
        ],
      },
      {
        id: 'warranty',
        number: '07',
        title: 'Official Manufacturer Warranties & Tech Bar Care',
        summary: `Standard ${warrantyHyphenLower} brand warranty and authorized local servicing.`,
        paragraphs: [
          `Every hardware product sold on ${storeName} carries the official manufacturer warranty (typically ${warrantyTextLower} from date of purchase, or longer where specified by the brand). Your ${storeName} order receipt serves as valid proof of purchase for warranty service.`,
          'Manufacturer warranties cover hardware defects in materials and workmanship, and do not cover accidental drops, liquid spills, unauthorized repairs, or normal battery wear.',
        ],
      },
      {
        id: 'maps-privacy',
        number: '08',
        title: 'Interactive Maps, Location Data & Privacy',
        summary: 'How we protect your personal profile and handle map features.',
        paragraphs: [
          `${storeName} respects your privacy. Your saved profile details, delivery addresses, wishlist, and order history are used solely to personalize your shopping experience, fulfill deliveries, and provide order support.`,
          `Our Location page integrates Google Maps Platform features to help you locate ${storeName} showrooms and calculate optional driving, walking, or transit routes. Your browser geolocation is never accessed automatically—it is only requested when you explicitly click "Route From My Location".`,
        ],
      },
      {
        id: 'conduct-contact',
        number: '09',
        title: 'Account Responsibility, Updates & Contact',
        summary: 'Keeping your account secure and how to reach our support team.',
        paragraphs: [
          'You are responsible for keeping your contact details up to date so delivery alerts and warranty notices reach you reliably. Misuse of promotional codes or fraudulent orders is prohibited.',
          `We may update these Terms and Conditions periodically to reflect new fulfillment hubs, payment partners, or regulatory updates. Continued use of ${storeName} after updates take effect constitutes acceptance of the revised terms.`,
        ],
      },
    ];

    const customClauses = (siteSettings?.customPolicyClauses ?? []).map((clause, idx) => ({
      id: `custom-${clause.id}`,
      number: String(base.length + idx + 1).padStart(2, '0'),
      title: clause.title,
      summary: `Additional store policy published by ${storeName}.`,
      paragraphs: [clause.body],
    }));

    return [...base, ...customClauses];
  }, [
    storeName,
    siteSettings?.currencySymbol,
    siteSettings?.city,
    siteSettings?.customPolicyClauses,
    termsSummary,
    freeThreshold,
    fcfaRate,
    standardFee,
    activePromo,
    hubsList,
    refundHyphenTitle,
    refundTextLower,
    warrantyHyphenLower,
    warrantyTextLower,
  ]);

  const [searchQuery, setSearchQuery] = useState('');
  const [activeSectionId, setActiveSectionId] = useState<string>(termsSections[0].id);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleSections = normalizedQuery
    ? termsSections.filter(
        (sec) =>
          sec.title.toLowerCase().includes(normalizedQuery) ||
          sec.summary.toLowerCase().includes(normalizedQuery) ||
          sec.paragraphs.some((p) => p.toLowerCase().includes(normalizedQuery)) ||
          (sec.keyPoints?.some((k) => k.toLowerCase().includes(normalizedQuery)) ?? false)
      )
    : termsSections;

  useEffect(() => {
    const handleScroll = () => {
      const offset = 150;
      let current = termsSections[0]?.id || 'acceptance';
      for (const sec of termsSections) {
        const el = document.getElementById(`terms-${sec.id}`);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= offset) {
            current = sec.id;
          }
        }
      }
      setActiveSectionId(current);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [termsSections]);

  const scrollToSection = (id: string) => {
    setActiveSectionId(id);
    const el = document.getElementById(`terms-${id}`);
    if (el) {
      const top = el.getBoundingClientRect().top + window.scrollY - 96;
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <div className="w-full bg-white">
      {/* FULL-BLEED EDGE-TO-EDGE ROYAL-BLUE EDITORIAL HERO */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={termsHeroImages}
          transitionStyle="split-reveal"
          intervalMs={5200}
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
                <span>{storeName} Legal</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{termsSections.length} Sections</span>
              </div>

              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06] text-balance text-white">
                Terms &amp; Conditions
              </h1>
              <p className="text-sm sm:text-base text-blue-100/85 leading-relaxed mt-4 max-w-xl">
                {termsSummary ||
                  `Clear, plain-language marketplace terms covering authentic product sourcing, payment on delivery, express local shipping, ${refundDays}-day returns, and official brand warranties.`}
              </p>
            </motion.div>

            <div className="flex flex-wrap items-center gap-3 shrink-0 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white hover:bg-slate-100 text-[#1D4ED8] text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-sm whitespace-nowrap"
              >
                <Printer className="w-4 h-4" />
                <span>Print Copy</span>
              </button>
              <button
                type="button"
                onClick={() => onNavigate('location')}
                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white/14 hover:bg-white/24 backdrop-blur-xs text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                <MapPin className="w-4 h-4" />
                <span>Our Location</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* PLAIN-LANGUAGE CUSTOMER RIGHTS SUMMARY BAND */}
      <section className="w-full bg-[#F4F8FF]">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-9 sm:py-11">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {KEY_RIGHTS.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl bg-white p-5 sm:p-6 shadow-[0_10px_28px_-16px_rgba(15,23,42,0.08)]"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h2 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                    {item.title}
                  </h2>
                  <p className="text-xs text-slate-600 leading-relaxed mt-1.5">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* MAIN 2-COLUMN EDITORIAL LEGAL DOCUMENT WORKSPACE */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* LEFT: STICKY TABLE OF CONTENTS & CLAUSE FILTER */}
          <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-5 no-print">
            <div className="rounded-3xl bg-[#F4F8FF] p-5 sm:p-6 space-y-4">
              <div>
                <p className="text-xs font-bold text-[#1D4ED8] mb-1">Quick Navigation</p>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  Contents
                </h2>
              </div>

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search warranty, returns, delivery..."
                  className="w-full h-10 pl-10 pr-9 rounded-xl bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25 shadow-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear filter"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <nav aria-label="Terms sections" className="space-y-1">
                {termsSections.map((sec) => {
                  const isActive = activeSectionId === sec.id && !normalizedQuery;
                  const isMatched = visibleSections.some((v) => v.id === sec.id);
                  return (
                    <button
                      key={sec.id}
                      type="button"
                      disabled={!isMatched}
                      onClick={() => scrollToSection(sec.id)}
                      className={`w-full px-3 py-2.5 rounded-xl text-left flex items-center gap-3 text-xs transition-colors cursor-pointer ${
                        !isMatched
                          ? 'opacity-35 cursor-not-allowed text-slate-400'
                          : isActive
                            ? 'bg-[#1D4ED8] text-white font-bold shadow-xs'
                            : 'text-slate-700 hover:bg-white hover:text-[#1D4ED8] font-medium'
                      }`}
                    >
                      <span
                        className={`font-mono text-[11px] tabular-nums shrink-0 ${
                          isActive ? 'text-blue-200' : 'text-slate-400'
                        }`}
                      >
                        {sec.number}
                      </span>
                      <span className="truncate">{sec.title}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Direct Support Card */}
            {(supportEmail || supportPhone || whatsappPhone) && (
              <div className="rounded-3xl bg-[#F4F8FF] p-5 sm:p-6 space-y-3">
                <h3 className="font-display text-sm font-extrabold text-slate-900">
                  Questions About These Terms?
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Our {storeName} specialist team is happy to clarify warranty coverage, bulk
                  business orders, or return eligibility.
                </p>
                <div className="space-y-2 pt-1 text-xs">
                  {supportEmail && (
                    <a
                      href={`mailto:${supportEmail}`}
                      className="flex items-center gap-2 font-semibold text-slate-800 hover:text-[#1D4ED8] transition-colors"
                    >
                      <Mail className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                      <span>{supportEmail}</span>
                    </a>
                  )}
                  {whatsappPhone && (
                    <a
                      href={buildWhatsAppUrl(whatsappPhone, `Hello ${storeName} Support!`)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 font-semibold text-emerald-700 hover:text-emerald-800 transition-colors"
                    >
                      <MessageCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                      <span>WhatsApp: {whatsappPhone}</span>
                    </a>
                  )}
                  {supportPhone && supportPhone !== whatsappPhone && (
                    <a
                      href={`tel:${supportPhone.replace(/[^\d+]/g, '')}`}
                      className="flex items-center gap-2 font-semibold text-slate-800 hover:text-[#1D4ED8] transition-colors"
                    >
                      <Phone className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                      <span>{supportPhone}</span>
                    </a>
                  )}
                </div>
              </div>
            )}
          </aside>

          {/* RIGHT: NUMBERED EDITORIAL CLAUSES */}
          <div className="lg:col-span-8 space-y-10">
            {visibleSections.length === 0 ? (
              <div className="rounded-3xl bg-[#F4F8FF] py-16 px-6 text-center">
                <div className="w-12 h-12 rounded-2xl bg-white text-slate-400 flex items-center justify-center mx-auto mb-3 shadow-xs">
                  <FileText className="w-5 h-5" />
                </div>
                <h3 className="font-display text-base font-extrabold text-slate-900">
                  No matching clauses found
                </h3>
                <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                  No section mentions &ldquo;{searchQuery}&rdquo;. Clear the search filter to read
                  the full Terms &amp; Conditions.
                </p>
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="mt-4 h-9 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  Show All Sections
                </button>
              </div>
            ) : (
              visibleSections.map((sec) => (
                <article
                  key={sec.id}
                  id={`terms-${sec.id}`}
                  className="scroll-mt-24 pb-10 border-b border-slate-100 last:border-b-0 last:pb-0"
                >
                  <div className="flex items-baseline gap-3 mb-2">
                    <span className="font-mono text-sm font-bold text-[#1D4ED8] tabular-nums">
                      {sec.number}.
                    </span>
                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
                      {sec.title}
                    </h2>
                  </div>

                  <p className="text-xs sm:text-sm font-semibold text-slate-500 mb-4">
                    {sec.summary}
                  </p>

                  <div className="space-y-3.5 max-w-[72ch]">
                    {sec.paragraphs.map((paragraph, idx) => (
                      <p
                        key={idx}
                        className="text-sm sm:text-[15px] text-slate-700 leading-[1.72]"
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>

                  {sec.keyPoints && sec.keyPoints.length > 0 && (
                    <ul className="mt-5 rounded-2xl bg-[#F4F8FF] p-5 space-y-2.5 max-w-[72ch]">
                      {sec.keyPoints.map((point) => (
                        <li
                          key={point}
                          className="flex items-start gap-2.5 text-xs sm:text-[13.5px] text-slate-700 leading-relaxed"
                        >
                          <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* FULL-BLEED CLOSING ACTION BAND */}
      <section className="w-full bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-slate-950 text-white py-12 sm:py-14 no-print">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
              Shop With Total Confidence On {storeName}.
            </h2>
            <p className="text-xs sm:text-sm text-blue-100/85 mt-2 leading-relaxed">
              Every order is protected by factory-sealed verification, flexible payment on delivery,
              and dedicated customer care.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('categories')}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-slate-100 text-[#1D4ED8] text-xs sm:text-sm font-bold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Browse Marketplace</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('refund-policy')}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white/14 hover:bg-white/24 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Refund Policy</span>
            </button>
            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white/14 hover:bg-white/24 text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>Track an Order</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
