import React from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  ShieldCheck,
  Banknote,
  Truck,
  MessageCircle,
  CheckCircle2,
  Sparkles,
  Award,
  Globe2,
  MapPin,
} from 'lucide-react';
import { BRANDS, CATEGORIES, PRODUCTS } from '../data/marketplace';
import { AppView, BrandInfo, BrandName, CategoryInfo, Product, SiteSettings } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { BrandMark } from './BrandMark';
import { HeroBackdropSlider, HeroSlideImage, buildLiveProductHeroSlides } from './HeroBackdropSlider';
import { ShareLinkButton } from './ShareLinkButton';

const ABOUT_HERO_IMAGES: HeroSlideImage[] = [
  { src: '/src/assets/images/hero_keyboard_mouse_1794782506971.jpg', alt: 'Gladyns Marketplace workspace craftsmanship' },
  { src: '/src/assets/images/hero_studio_audio_1794782508381.jpg', alt: 'Gladyns Marketplace studio audio heritage' },
  { src: '/src/assets/images/cat_laptops_bento_1794953196110.jpg', alt: 'Gladyns Marketplace flagship workstations' },
  { src: '/src/assets/images/cat_home_bento_1794953199806.jpg', alt: 'Gladyns Marketplace modern living tech' },
  { src: '/src/assets/images/hero_cinema_drone_1794782508093.jpg', alt: 'Gladyns Marketplace creator innovation' },
];

interface AboutUsPageProps {
  siteSettings?: SiteSettings;
  brands?: BrandInfo[];
  categories?: CategoryInfo[];
  products?: Product[];
  onNavigate: (view: AppView) => void;
  onSelectBrand: (brand: BrandName) => void;
  onOpenTrackOrder: () => void;
  onBackHome: () => void;
}

const VALUE_PILLARS = [
  {
    icon: ShieldCheck,
    title: 'Verified Official Sourcing',
    desc: 'Every product arrives factory-sealed directly from authorized brand distributors with full serial-verified manufacturer warranty.',
  },
  {
    icon: Banknote,
    title: 'Pay On Your Terms',
    desc: 'Checkout effortlessly with Cash on Delivery, Mobile Money (Wave, Orange, MTN), or Card — zero hidden fees or checkout friction.',
  },
  {
    icon: Truck,
    title: 'Fast Local Dispatch',
    desc: 'Carefully inspected, shock-protected packaging delivered directly to your doorstep with live order tracking and free shipping over 90 000 FCFA.',
  },
  {
    icon: MessageCircle,
    title: '24/7 Specialist Care',
    desc: 'Real hardware specialists available day and night via WhatsApp or phone for pre-purchase advice, setup tips, and warranty care.',
  },
];

const JOURNEY_STEPS = [
  {
    step: '01',
    title: 'Discover Authentic Gear',
    desc: 'Explore curated flagship laptops, studio audio, smartphones, smart home tech, and titanium wearables across 12 verified official brand stores.',
  },
  {
    step: '02',
    title: 'Order In Seconds',
    desc: 'Add to cart or use Express Checkout with your saved address, apply member promos like SAVE10, and pick your preferred payment method.',
  },
  {
    step: '03',
    title: 'Inspect & Enjoy',
    desc: 'Receive your sealed order swiftly at your door, inspect with complete confidence, and enjoy ongoing support whenever you need us.',
  },
];

export const AboutUsPage: React.FC<AboutUsPageProps> = ({
  siteSettings,
  brands,
  categories,
  products,
  onNavigate,
  onSelectBrand,
  onOpenTrackOrder,
  onBackHome,
}) => {
  const liveBrands = brands && brands.length > 0 ? brands : BRANDS;
  const liveCategories = categories && categories.length > 0 ? categories : CATEGORIES;
  const liveProducts = products && products.length > 0 ? products : PRODUCTS;
  const aboutHeroImages = React.useMemo(
    () =>
      buildLiveProductHeroSlides(liveProducts, {
        maxSlides: 6,
        fallbackSlides: ABOUT_HERO_IMAGES,
      }),
    [liveProducts]
  );
  const storeName = siteSettings?.storeName || 'Gladyns Marketplace';
  const aboutHeadline =
    siteSettings !== undefined
      ? siteSettings.aboutHeadline
      : `Built For People Who Care About Authentic Tech at ${storeName}.`;
  const aboutSubtitle =
    siteSettings !== undefined
      ? siteSettings.aboutSubtitle
      : `${storeName} unites the world’s most respected technology, audio, home living, and wearable brands under one trusted roof in Abidjan — pairing factory-sealed authenticity with fast local delivery and effortless pay-on-delivery checkout.`;
  const aboutStory =
    siteSettings !== undefined
      ? siteSettings.aboutStory
      : `${storeName} connects tech enthusiasts, studios, and businesses in Côte d’Ivoire directly to 12 verified global hardware brands.`;
  const activeHubs =
    siteSettings?.showroomHubs && siteSettings.showroomHubs.length > 0
      ? siteSettings.showroomHubs.map((h) => h.name)
      : [siteSettings?.locationMainHub, siteSettings?.locationSecondaryHub].filter(Boolean);

  return (
    <div className="w-full bg-white">
      {/* FULL-BLEED EDGE-TO-EDGE EDITORIAL HERO BANNER (Iris-Circle reveal transition) */}
      <section className="relative w-full overflow-hidden bg-[#1E40AF] text-white">
        <HeroBackdropSlider
          images={aboutHeroImages}
          transitionStyle="iris-circle"
          intervalMs={5000}
          scrimClassName="bg-gradient-to-r from-[#0B1F4D]/66 via-[#1E3A8A]/28 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-1/4 w-96 h-96 rounded-full bg-blue-400/20 blur-3xl"
        />

        <div className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-6 pt-7 pb-14 sm:pt-10 sm:pb-20">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-7">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/80 hover:text-white transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Marketplace</span>
            </button>
            <ShareLinkButton route={{ view: 'about' }} label="Copy Page Link" variant="glass" />
          </div>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            className="max-w-2xl"
          >
            <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.2em] text-blue-200 mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>About {storeName}</span>
            </p>
            {aboutHeadline && (
              <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.06] text-balance text-white">
                {aboutHeadline}
              </h1>
            )}
            {aboutSubtitle && (
              <p className="text-sm sm:text-base text-blue-100/85 leading-relaxed mt-4 max-w-xl">
                {aboutSubtitle}
              </p>
            )}

            <div className="flex flex-wrap items-center gap-3 mt-7">
              <button
                type="button"
                onClick={() => onNavigate('categories')}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-slate-100 text-[#1D4ED8] text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-sm"
              >
                <span>Explore Marketplace</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('brands')}
                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white/14 hover:bg-white/24 backdrop-blur-xs text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <span>Official Brand Stores</span>
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      {/* CLEAN FULL-BLEED METRICS BAND */}
      <section className="w-full bg-white border-b border-slate-100">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-8 sm:py-10 grid grid-cols-2 lg:grid-cols-4 gap-6 sm:gap-8">
          <div>
            <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#1D4ED8] tabular-nums">
              {liveBrands.length}
            </p>
            <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-1">
              Official Brand Stores
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Direct authorized flagships</p>
          </div>

          <div>
            <p className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
              {liveProducts.length}+
            </p>
            <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-1">
              Curated Flagship Items
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Handpicked across {liveCategories.length} categories</p>
          </div>

          <div>
            <p className="font-display text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
              100%
            </p>
            <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-1">
              Factory-Sealed Warranty
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Zero grey-market compromises</p>
          </div>

          <div>
            <p className="font-display text-3xl sm:text-4xl font-extrabold text-[#E11D48] tabular-nums">
              24/7
            </p>
            <p className="text-xs sm:text-sm font-semibold text-slate-800 mt-1">
              Human Specialist Support
            </p>
            <p className="text-[11px] text-slate-500 mt-0.5">Instant order &amp; product help</p>
          </div>
        </div>
      </section>

      {/* OUR STORY + EDITORIAL PHOTO COLLAGE */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-14 sm:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8]">
              Our Story
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-slate-900 tracking-tight leading-[1.12]">
              A Marketplace Designed Around Trust, Clarity &amp; Speed.
            </h2>
            {aboutStory && (
              <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">{aboutStory}</p>
            )}
            <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
              We created <span className="font-bold text-slate-900">{storeName}</span> to deliver
              verified authenticity, transparent pricing in{' '}
              {siteSettings?.currencySymbol || 'FCFA'}
              {activeHubs.length > 0 ? (
                <>
                  , and local express fulfillment from{' '}
                  <span className="font-semibold text-slate-800">{activeHubs.join(' & ')}</span>.
                </>
              ) : (
                '.'
              )}
            </p>

            <div className="pt-2 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {[
                'Direct brand-verified stock',
                'Transparent pricing & real deals',
                'Cash, Mobile Money & Card',
                'Careful doorstep delivery',
              ].map((point) => (
                <div key={point} className="flex items-center gap-2.5 text-xs sm:text-sm font-semibold text-slate-800">
                  <CheckCircle2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                  <span>{point}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Borderless Asymmetrical Photo Collage (Uses live store products) */}
          <div className="lg:col-span-6 grid grid-cols-12 gap-4">
            <div className="col-span-7 h-[260px] sm:h-[340px] rounded-3xl overflow-hidden bg-[#F4F8FF]">
              <ResilientImage
                src={aboutHeroImages[0]?.src || '/src/assets/images/hero_studio_audio_1794782508381.jpg'}
                alt={aboutHeroImages[0]?.alt || `${storeName} flagship collection`}
                className="w-full h-full object-cover"
              />
            </div>
            <div className="col-span-5 flex flex-col gap-4">
              <div className="h-[122px] sm:h-[162px] rounded-3xl overflow-hidden bg-[#F4F8FF]">
                <ResilientImage
                  src={aboutHeroImages[1]?.src || aboutHeroImages[0]?.src || '/src/assets/images/cat_laptops_bento_1794953196110.jpg'}
                  alt={aboutHeroImages[1]?.alt || `${storeName} featured product`}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="h-[122px] sm:h-[162px] rounded-3xl overflow-hidden bg-[#F4F8FF]">
                <ResilientImage
                  src={aboutHeroImages[2]?.src || aboutHeroImages[0]?.src || '/src/assets/images/cat_home_bento_1794953199806.jpg'}
                  alt={aboutHeroImages[2]?.alt || `${storeName} latest release`}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* THE 4 MARKETPLACE STANDARDS */}
      <section className="w-full bg-white border-t border-slate-100 py-14 sm:py-18">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6">
          <div className="max-w-xl mb-10">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8] mb-1.5">
              Our Promise
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              What Sets {storeName} Apart
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {VALUE_PILLARS.map((pillar) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={pillar.title}
                  className="rounded-3xl bg-white ring-1 ring-slate-200/75 p-6 sm:p-7 shadow-[0_10px_30px_-18px_rgba(15,23,42,0.08)] flex flex-col justify-between"
                >
                  <div>
                    <div className="w-11 h-11 rounded-2xl bg-[#1D4ED8]/10 text-[#1D4ED8] flex items-center justify-center mb-5">
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="font-display text-base font-extrabold text-slate-900 mb-2">
                      {pillar.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                      {pillar.desc}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS — 3 CLEAN NUMBERED STEPS */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 py-14 sm:py-18">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8] mb-1.5">
              Seamless Shopping
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              From Discovery To Doorstep
            </h2>
          </div>
          <div className="flex items-center gap-4 text-xs font-semibold text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <Award className="w-4 h-4 text-[#1D4ED8]" />
              Verified Quality
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe2 className="w-4 h-4 text-[#1D4ED8]" />
              Global Brands, Local Speed
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {JOURNEY_STEPS.map((item) => (
            <div key={item.step} className="rounded-3xl bg-white ring-1 ring-slate-200/75 shadow-[0_10px_28px_-18px_rgba(15,23,42,0.07)] p-6 sm:p-8">
              <span className="font-display text-3xl font-extrabold text-[#1D4ED8]/25 tabular-nums">
                {item.step}
              </span>
              <h3 className="font-display text-lg font-extrabold text-slate-900 mt-3 mb-2">
                {item.title}
              </h3>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* OFFICIAL BRAND PARTNERS GRID */}
      <section className="max-w-[1360px] mx-auto px-4 sm:px-6 pb-16">
        <div className="flex items-center justify-between gap-4 mb-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#1D4ED8] mb-1">
              Trusted Ecosystem
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight">
              Our {liveBrands.length} Official Brand Partners
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('brands')}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-[#1D4ED8] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Explore Directory</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
          {liveBrands.map((brand) => (
            <button
              key={brand.name}
              type="button"
              onClick={() => onSelectBrand(brand.name)}
              className="group h-[92px] rounded-2xl bg-[#F4F8FF] hover:bg-white hover:shadow-[0_12px_28px_-12px_rgba(29,78,216,0.22)] hover:-translate-y-0.5 px-4 flex flex-col items-center justify-center transition-all duration-200 cursor-pointer"
            >
              <div className="text-slate-900 group-hover:text-[#1D4ED8] transition-colors">
                <BrandMark brand={brand.name} className="text-base" />
              </div>
              <span className="text-[10px] font-medium text-slate-400 mt-1">Official Store</span>
            </button>
          ))}
        </div>
      </section>

      {/* FULL-BLEED CLOSING CTA BANNER */}
      <section className="w-full bg-white border-t border-slate-100 text-slate-900 py-14 sm:py-16">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 flex flex-col lg:flex-row lg:items-center justify-between gap-7">
          <div className="max-w-xl">
            <h2 className="font-display text-2xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Ready To Upgrade Your Everyday Gear?
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-2.5 leading-relaxed">
              Browse today&apos;s verified flash deals, discover new flagship releases, or track an
              existing delivery in seconds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('hot-deals')}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold transition-colors cursor-pointer shadow-sm shadow-blue-500/20"
            >
              <span>Shop Hot Deals</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('location')}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-[#1D4ED8]" />
              <span>Our Location</span>
            </button>
            <button
              type="button"
              onClick={onOpenTrackOrder}
              className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-800 text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
            >
              <span>Track an Order</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
