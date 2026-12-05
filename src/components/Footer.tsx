import React, { useState } from 'react';
import { Mail, Phone, Clock, CheckCircle2, Globe } from 'lucide-react';
import { CategoryId } from '../types/store';

interface FooterProps {
  onSelectCategory: (category: CategoryId) => void;
  onOpenTrackOrder: () => void;
  onOpenSupport: () => void;
}

export const Footer: React.FC<FooterProps> = ({
  onSelectCategory,
  onOpenTrackOrder,
  onOpenSupport,
}) => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    setSubscribed(true);
    setNewsletterEmail('');
  };

  const jumpToCatalog = (cat: CategoryId) => {
    onSelectCategory(cat);
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <footer className="mt-14">
      {/* Newsletter Banner */}
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 mb-[-36px] relative z-10">
        <div className="bg-[#0D1526] text-white rounded-2xl p-6 sm:p-8 border border-white/10 shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center text-slate-300 shrink-0">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-bold text-white">Stay Updated</h3>
              <p className="text-xs sm:text-sm text-slate-400">
                Subscribe to get the latest hardware drops, firmware news &amp; exclusive deals.
              </p>
            </div>
          </div>

          {subscribed ? (
            <div className="inline-flex items-center gap-2 text-sm font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-4 py-2.5 rounded-lg">
              <CheckCircle2 className="w-4 h-4" />
              <span>Subscribed! Watch your inbox for member hardware drops.</span>
            </div>
          ) : (
            <form
              onSubmit={handleSubscribe}
              className="flex flex-col sm:flex-row w-full lg:w-auto gap-2.5 min-w-0 lg:min-w-[440px]"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Enter your email address"
                className="flex-1 h-11 px-4 rounded-lg bg-[#162136] border border-white/10 text-sm text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#2563EB]"
              />
              <button
                type="submit"
                className="h-11 px-6 rounded-lg bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Subscribe
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Main Dark Footer */}
      <div className="bg-[#070B14] text-slate-300 pt-20 pb-8 border-t border-white/10">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10 pb-12 border-b border-white/10">
            {/* Brand Column */}
            <div>
              <div className="font-display text-xl font-extrabold tracking-tight mb-3">
                <span className="text-white">Arc</span>
                <span className="text-[#3B82F6]">Gear</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed mb-5 max-w-xs">
                Your destination for precision creator hardware, studio audio instruments, and ultralight gaming gear.
              </p>
              <div className="flex items-center gap-2.5">
                {['X', 'IG', 'YT', 'GH'].map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={onOpenSupport}
                    aria-label={`ArcGear ${code} community`}
                    className="w-8 h-8 rounded-md bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
                  >
                    {code}
                  </button>
                ))}
              </div>
            </div>

            {/* Shop Column */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
                Shop
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => jumpToCatalog('all')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    All Hardware
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => jumpToCatalog('keyboards')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Mechanical Keyboards
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => jumpToCatalog('audio')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Studio Audio &amp; DACs
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => jumpToCatalog('monitors')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    OLED Displays
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => jumpToCatalog('drones')}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Cinema Drones
                  </button>
                </li>
              </ul>
            </div>

            {/* Customer Service */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
                Customer Service
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Contact Us
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenTrackOrder}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Track Order
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Shipping Info
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Returns &amp; Refunds
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Warranty Claims
                  </button>
                </li>
              </ul>
            </div>

            {/* Company */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
                Company
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400">
                <li>
                  <button
                    type="button"
                    onClick={() => document.getElementById('brands-section')?.scrollIntoView({ behavior: 'smooth' })}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Partner Brands
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Creator Program
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Firmware &amp; Drivers
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Privacy Policy
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenSupport}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    Terms &amp; Conditions
                  </button>
                </li>
              </ul>
            </div>

            {/* Support Details */}
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-white mb-4">
                Support
              </h4>
              <ul className="space-y-2.5 text-xs text-slate-400 mb-5">
                <li className="flex items-center gap-2">
                  <Phone className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span className="tabular-nums">+1 (800) 555-0194</span>
                </li>
                <li className="flex items-center gap-2">
                  <Globe className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>support@arcgear.store</span>
                </li>
                <li className="flex items-center gap-2">
                  <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                  <span>Mon – Fri: 9AM – 6PM PST</span>
                </li>
              </ul>

              <div className="flex flex-wrap items-center gap-1.5">
                {['VISA', 'MC', 'PayPal', 'Apple Pay'].map((badge) => (
                  <span
                    key={badge}
                    className="px-2 py-1 rounded bg-white text-slate-900 text-[10px] font-bold tracking-tight"
                  >
                    {badge}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="pt-6 text-center text-xs text-slate-500">
            © 2026 ArcGear. All Rights Reserved.
          </div>
        </div>
      </div>
    </footer>
  );
};
