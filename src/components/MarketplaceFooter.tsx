import React, { useState } from 'react';
import {
  ShieldCheck,
  Banknote,
  Truck,
  MessageCircle,
  CheckCircle2,
  MapPin,
  Phone,
  Mail,
  ArrowRight,
  Sparkles,
  Globe,
  Info,
} from 'lucide-react';
import { AppView, ProfileTab, SeasonalEventId, SiteSettings } from '../types/marketplace';
import { buildWhatsAppUrl, formatFCFA } from '../utils/marketplaceStorage';
import {
  SocialBrandLogo,
  getSocialPlatformMeta,
  normalizeSocialUrl,
} from './SocialBrandIcons';
import { SantaCap } from './SantaCap';
import { PwaInstallButton } from './PwaInstallPrompt';

interface MarketplaceFooterProps {
  siteSettings?: SiteSettings;
  hasDesktopDownNav?: boolean;
  activeSeasonalEvent?: SeasonalEventId | null;
  showSantaCap?: boolean;
  onNavigate: (view: AppView) => void;
  onNavigateProfile: (tab: ProfileTab) => void;
  onOpenTrackOrder: () => void;
}

export const MarketplaceFooter: React.FC<MarketplaceFooterProps> = ({
  siteSettings,
  hasDesktopDownNav = false,
  activeSeasonalEvent = null,
  showSantaCap = false,
  onNavigate,
  onNavigateProfile,
  onOpenTrackOrder,
}) => {
  const isBlackFriday = activeSeasonalEvent === 'black_friday';
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const storeName = (siteSettings?.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const nameWords = storeName.split(/\s+/);
  const brandPrimary = nameWords[0] || 'Gladyns';
  const brandSecondary = nameWords.slice(1).join(' ');
  const brandInitial = brandPrimary.charAt(0).toUpperCase() || 'G';

  const tagline =
    siteSettings !== undefined
      ? siteSettings.storeTagline
      : 'Verified Official Tech, Audio & Lifestyle Marketplace — Abidjan';
  const whatsappPhone =
    siteSettings !== undefined ? siteSettings.whatsappPhone : '+2250500619923';
  const supportPhone =
    siteSettings !== undefined ? siteSettings.supportPhone : '+2250500619923';
  const supportEmail =
    siteSettings !== undefined ? siteSettings.supportEmail : 'gladyns256@gmail.com';
  const activePromo =
    siteSettings !== undefined ? siteSettings.activePromoCode : 'SAVE10';
  const rccmTaxId = siteSettings?.rccmTaxId || '';
  const fcfaRate = siteSettings?.fcfaRate || 600;
  const freeThreshold = siteSettings?.freeDeliveryThresholdUsd ?? 150;
  const showroomHubs = siteSettings?.showroomHubs ?? [];
  const customContacts = siteSettings?.customContacts ?? [];
  const activeSocialLinks = (siteSettings?.socialLinks ?? []).filter(
    (s) => s.active && s.url.trim().length > 0
  );

  const hubSummary =
    showroomHubs.length > 0
      ? showroomHubs.map((h) => h.neighborhood || h.name).join(' · ')
      : [siteSettings?.locationMainHub, siteSettings?.locationSecondaryHub]
          .filter(Boolean)
          .join(' · ');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail('');
  };

  return (
    <footer
      className={`relative overflow-hidden border-t pb-20 ${
        isBlackFriday
          ? 'bg-[#09090B] text-zinc-300 border-[#FACC15]/25'
          : 'bg-white text-slate-600 border-blue-100'
      } ${hasDesktopDownNav ? 'md:pb-24' : 'md:pb-0'} no-print`}
    >
      {/* Refined 4-Pillar Trust Bar */}
      <div
        className={`relative border-b ${
          isBlackFriday
            ? 'bg-[#121217] border-[#FACC15]/20'
            : 'bg-[#F4F8FF]/85 border-blue-100'
        }`}
      >
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-7 grid grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-8">
          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                isBlackFriday
                  ? 'bg-[#1A1A22] ring-1 ring-[#FACC15]/30 text-[#FACC15]'
                  : 'bg-white ring-1 ring-blue-100 shadow-[0_6px_18px_-10px_rgba(29,78,216,0.22)] text-[#1D4ED8]'
              }`}
            >
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className={`text-xs sm:text-sm font-bold ${isBlackFriday ? 'text-white' : 'text-slate-900'}`}>
                100% Authentic
              </p>
              <p className={`text-[11px] mt-0.5 ${isBlackFriday ? 'text-zinc-400' : 'text-slate-500'}`}>
                Official verified brand stores
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                isBlackFriday
                  ? 'bg-[#1A1A22] ring-1 ring-[#FACC15]/30 text-[#FACC15]'
                  : 'bg-white ring-1 ring-blue-100 shadow-[0_6px_18px_-10px_rgba(29,78,216,0.22)] text-[#1D4ED8]'
              }`}
            >
              <Banknote className="w-5 h-5" />
            </div>
            <div>
              <p className={`text-xs sm:text-sm font-bold ${isBlackFriday ? 'text-white' : 'text-slate-900'}`}>
                Payment on Delivery
              </p>
              <p className={`text-[11px] mt-0.5 ${isBlackFriday ? 'text-zinc-400' : 'text-slate-500'}`}>
                Cash, Mobile Money or Card
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                isBlackFriday
                  ? 'bg-[#1A1A22] ring-1 ring-[#FACC15]/30 text-[#FACC15]'
                  : 'bg-white ring-1 ring-blue-100 shadow-[0_6px_18px_-10px_rgba(29,78,216,0.22)] text-[#1D4ED8]'
              }`}
            >
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className={`text-xs sm:text-sm font-bold ${isBlackFriday ? 'text-white' : 'text-slate-900'}`}>
                Fast Local Delivery
              </p>
              <p className={`text-[11px] mt-0.5 ${isBlackFriday ? 'text-zinc-400' : 'text-slate-500'}`}>
                Free over {formatFCFA(freeThreshold, fcfaRate)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                isBlackFriday
                  ? 'bg-[#1A1A22] ring-1 ring-[#FACC15]/30 text-[#FACC15]'
                  : 'bg-white ring-1 ring-blue-100 shadow-[0_6px_18px_-10px_rgba(29,78,216,0.22)] text-[#1D4ED8]'
              }`}
            >
              <MessageCircle className="w-5 h-5" />
            </div>
            <div>
              <p className={`text-xs sm:text-sm font-bold ${isBlackFriday ? 'text-white' : 'text-slate-900'}`}>
                24/7 Specialist Care
              </p>
              <p className={`text-[11px] mt-0.5 ${isBlackFriday ? 'text-zinc-400' : 'text-slate-500'}`}>
                {whatsappPhone || 'Instant order & warranty help'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Well-Organized 5-Column Grid (3 + 2 + 2 + 2 + 3 = 12 cols) */}
      <div className="relative max-w-[1360px] mx-auto px-4 sm:px-6 py-12 sm:py-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10 lg:gap-8">
        {/* Col 1: Brand Identity & Direct Contact */}
        <div className="sm:col-span-2 lg:col-span-3 space-y-4">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`font-display text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2.5 cursor-pointer text-left ${
              isBlackFriday ? 'text-white' : 'text-slate-900'
            }`}
          >
            <span
              className={`relative w-8 h-8 rounded-xl text-sm font-black flex items-center justify-center shrink-0 ${
                isBlackFriday
                  ? 'bg-[#FACC15] text-black shadow-md shadow-amber-500/20'
                  : 'bg-gradient-to-br from-[#1D4ED8] to-[#60A5FA] text-white shadow-md shadow-blue-500/25'
              }`}
            >
              {showSantaCap && <SantaCap size="md" />}
              {brandInitial}
            </span>
            <span>
              {brandPrimary}
              {brandSecondary && (
                <>
                  {' '}
                  <span className={isBlackFriday ? 'text-[#FACC15]' : 'text-[#1D4ED8]'}>
                    {brandSecondary}
                  </span>
                </>
              )}
            </span>
          </button>

          {tagline && (
            <p className="text-xs text-slate-500 leading-relaxed max-w-xs">{tagline}</p>
          )}

          <div className="pt-1 flex flex-wrap items-center gap-2">
            <PwaInstallButton variant="storefront" layout="pill" />
          </div>

          {/* Verified External Trust Badges (Trustpilot + Google 5.0★) */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <a
              href="https://www.trustpilot.com/review/gladyns.store"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Gladyns Marketplace verified reviews on Trustpilot"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                isBlackFriday
                  ? 'bg-zinc-900 border border-emerald-500/35 text-emerald-400 hover:bg-zinc-800'
                  : 'bg-emerald-50/90 border border-emerald-200 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              <span className="inline-flex items-center justify-center w-4 h-4 rounded-sm bg-[#00B67A] text-white text-[10px] leading-none">
                ★
              </span>
              <span>Trustpilot Verified</span>
            </a>
            <a
              href="https://www.google.com/search?q=GLADYNS+Marketplace+Abidjan"
              target="_blank"
              rel="noopener noreferrer"
              aria-label="Gladyns Marketplace 5.0 star rating on Google"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                isBlackFriday
                  ? 'bg-zinc-900 border border-amber-400/35 text-amber-300 hover:bg-zinc-800'
                  : 'bg-amber-50/90 border border-amber-200 text-amber-900 hover:bg-amber-100'
              }`}
            >
              <span className="text-amber-500 leading-none">★★★★★</span>
              <span>5.0 Google</span>
            </a>
          </div>

          <div className="space-y-2 pt-1 text-xs text-slate-600">
            {hubSummary && (
              <button
                type="button"
                onClick={() => onNavigate('location')}
                className="flex items-start gap-2 hover:text-[#1D4ED8] transition-colors cursor-pointer text-left"
              >
                <MapPin className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                <span>{hubSummary}</span>
              </button>
            )}

            {whatsappPhone && (
              <a
                href={buildWhatsAppUrl(whatsappPhone, `Hello ${storeName}!`)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 transition-colors font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                <span>WhatsApp: {whatsappPhone}</span>
              </a>
            )}

            {supportPhone && supportPhone !== whatsappPhone && (
              <a
                href={`tel:${supportPhone.replace(/[^\d+]/g, '')}`}
                className="flex items-center gap-2 hover:text-[#1D4ED8] transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span>{supportPhone}</span>
              </a>
            )}

            {supportEmail && (
              <a
                href={`mailto:${supportEmail}`}
                className="flex items-center gap-2 hover:text-[#1D4ED8] transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                <span>{supportEmail}</span>
              </a>
            )}

            {/* Admin-added custom contacts / social / store info rows */}
            {customContacts.map((item) => {
              if (!item.value) return null;
              if (item.type === 'whatsapp') {
                return (
                  <a
                    key={item.id}
                    href={buildWhatsAppUrl(item.value, `Hello ${storeName}!`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-2 text-emerald-600 hover:text-emerald-700 transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {item.label ? `${item.label}: ` : ''}
                      {item.value}
                    </span>
                  </a>
                );
              }
              if (item.type === 'phone') {
                return (
                  <a
                    key={item.id}
                    href={`tel:${item.value.replace(/[^\d+]/g, '')}`}
                    className="flex items-center gap-2 hover:text-[#1D4ED8] transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    <span>
                      {item.label ? `${item.label}: ` : ''}
                      {item.value}
                    </span>
                  </a>
                );
              }
              if (item.type === 'email') {
                return (
                  <a
                    key={item.id}
                    href={`mailto:${item.value}`}
                    className="flex items-center gap-2 hover:text-[#1D4ED8] transition-colors"
                  >
                    <Mail className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                    <span>
                      {item.label ? `${item.label}: ` : ''}
                      {item.value}
                    </span>
                  </a>
                );
              }
              return (
                <div key={item.id} className="flex items-start gap-2 text-slate-600">
                  {item.type === 'social' ? (
                    <Globe className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                  ) : (
                    <Info className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mt-0.5" />
                  )}
                  <span>
                    {item.label ? <strong className="text-slate-800">{item.label}: </strong> : null}
                    {item.value}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Social Media Logos Configured in Admin Settings */}
          {activeSocialLinks.length > 0 && (
            <div className="pt-2">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400 mb-2.5">
                Follow Us
              </p>
              <div className="flex flex-wrap items-center gap-2">
                {activeSocialLinks.map((social) => {
                  const meta = getSocialPlatformMeta(social.platform);
                  return (
                    <a
                      key={social.id}
                      href={normalizeSocialUrl(social.platform, social.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`${storeName} on ${meta.label}`}
                      title={meta.label}
                      className={`w-9 h-9 rounded-xl flex items-center justify-center transition-all duration-200 ${meta.bgClass} ${meta.hoverClass}`}
                    >
                      <SocialBrandLogo platform={social.platform} className="w-[17px] h-[17px]" />
                    </a>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Col 2: Shop Directory */}
        <div className="lg:col-span-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900 mb-4">
            Shop
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-600">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('categories')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                All Categories
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('brands')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                Official Brand Stores
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('hot-deals')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                Hot Deals
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('new-arrivals')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                New Arrivals
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('unavailable')}
                className="hover:text-[#E11D48] transition-colors cursor-pointer"
              >
                Sold Out &amp; Unavailable
              </button>
            </li>
          </ul>
        </div>

        {/* Col 3: Customer Hub */}
        <div className="lg:col-span-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900 mb-4">
            Customer Hub
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-600">
            <li>
              <button
                type="button"
                onClick={() => onNavigateProfile('info')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                My Profile
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                My Orders
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('wishlist')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                Saved Wishlist
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={onOpenTrackOrder}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                Track an Order
              </button>
            </li>
          </ul>
        </div>

        {/* Col 4: Company & Policies */}
        <div className="lg:col-span-2">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-slate-900 mb-4">
            Company &amp; Legal
          </h3>
          <ul className="space-y-2.5 text-xs text-slate-600">
            <li>
              <button
                type="button"
                onClick={() => onNavigate('about')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                About Us
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('location')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                Our Location
              </button>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('terms')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                Terms &amp; Conditions
              </button>
            </li>
            <li>
              <a
                href="/all-products"
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                All Products Directory
              </a>
            </li>
            <li>
              <a
                href="/privacy-policy"
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                Privacy Policy
              </a>
            </li>
            <li>
              <button
                type="button"
                onClick={() => onNavigate('refund-policy')}
                className="hover:text-[#1D4ED8] transition-colors cursor-pointer"
              >
                Refund Policy
              </button>
            </li>
          </ul>
        </div>

        {/* Col 5: Elevated Deals & Drop Alerts Card */}
        <div className="sm:col-span-2 lg:col-span-3">
          <div className="rounded-3xl bg-[#F4F8FF]/70 ring-1 ring-blue-100 shadow-[0_16px_38px_-22px_rgba(29,78,216,0.16)] p-5 sm:p-6 space-y-3.5">
            <div className="flex items-center gap-2 text-[#1D4ED8] text-xs font-bold">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>Deals &amp; Drop Alerts</span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Get weekly flash deal drops and new flagship restocks
              {activePromo ? (
                <>
                  , plus instant member code{' '}
                  <span className="font-mono font-bold text-[#1D4ED8]">{activePromo}</span> perks.
                </>
              ) : (
                '.'
              )}
            </p>
            {subscribed ? (
              <div className="rounded-2xl bg-emerald-50 ring-1 ring-emerald-200/70 px-4 py-3 flex items-center gap-2 text-xs font-semibold text-emerald-700">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>You&apos;re subscribed to {storeName} Drop Alerts!</span>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-2.5">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="w-full h-10 px-3.5 rounded-xl bg-white ring-1 ring-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
                <button
                  type="submit"
                  className="w-full h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-sm shadow-blue-500/20"
                >
                  <span>Join Drop Alerts</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        </div>
      </div>

      {/* Organized Payment & Bottom Legal Strip */}
      <div className="relative bg-[#F4F8FF]/50 border-t border-blue-100">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 flex flex-col md:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-2.5 gap-y-1">
            <span>© {new Date().getFullYear()} {storeName}. All rights reserved.</span>
            {rccmTaxId && (
              <>
                <span aria-hidden="true" className="hidden sm:inline text-slate-300">
                  ·
                </span>
                <span className="font-mono text-[11px] text-slate-500">RCCM {rccmTaxId}</span>
              </>
            )}
            <span aria-hidden="true" className="hidden sm:inline text-slate-300">
              ·
            </span>
            <span className="text-slate-600">
              Cash on Delivery · Wave / Orange / MTN · Card
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-slate-600">
            <button
              type="button"
              onClick={() => onNavigate('about')}
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
            >
              About Us
            </button>
            <button
              type="button"
              onClick={() => onNavigate('location')}
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
            >
              Our Location
            </button>
            <button
              type="button"
              onClick={() => onNavigate('terms')}
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
            >
              Terms &amp; Conditions
            </button>
            <a
              href="/all-products"
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
            >
              All Products
            </a>
            <a
              href="/delivery"
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
            >
              Delivery Zones
            </a>
            <a
              href="/guides"
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
            >
              Buying Guides
            </a>
            <a
              href="/deals"
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
            >
              Budget Deals
            </a>
            <a
              href="/privacy-policy"
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
            >
              Privacy Policy
            </a>
            <button
              type="button"
              onClick={() => onNavigate('refund-policy')}
              className="hover:text-[#1D4ED8] transition-colors cursor-pointer whitespace-nowrap"
            >
              Refund Policy
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
