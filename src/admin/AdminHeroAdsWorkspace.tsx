import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Megaphone,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppView, HeroAdItem } from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { CustomSelect } from '../components/CustomSelect';
import { CURATED_STUDIO_IMAGES } from './AdminProductsWorkspace';
import { uploadImageFileToCloudinary } from '../utils/cloudinaryMedia';
import { getStorefrontBaseUrl } from '../utils/urlRouting';

interface AdminHeroAdsWorkspaceProps {
  heroAds: HeroAdItem[];
  onSaveAd: (ad: HeroAdItem) => void;
  onToggleAdActive: (id: string) => void;
  onDeleteAd: (id: string) => void;
  onMoveAd: (id: string, dir: 'up' | 'down') => void;
}

const AD_GRADIENTS: { label: string; value: string }[] = [
  { label: 'Royal Blue Classic', value: 'from-[#0F2A6B] via-[#1D4ED8] to-[#60A5FA]/80' },
  { label: 'Sapphire Flash Offer', value: 'from-[#1E3A8A] via-[#2563EB] to-[#93C5FD]/80' },
  { label: 'Midnight Navy Studio', value: 'from-[#0B1F4D] via-[#1E40AF] to-[#3B82F6]/80' },
  { label: 'Cobalt Azure Horizon', value: 'from-[#172554] via-[#1D4ED8] to-[#60A5FA]/85' },
];

const CTA_DESTINATIONS: { value: AppView; label: string }[] = [
  { value: 'hot-deals', label: 'Hot Deals Page' },
  { value: 'new-arrivals', label: 'New Arrivals Page' },
  { value: 'categories', label: 'Categories Explorer' },
  { value: 'brands', label: 'Official Brands Directory' },
  { value: 'location', label: 'Abidjan Showrooms & Location' },
  { value: 'about', label: 'About Us Page' },
];

export const AdminHeroAdsWorkspace: React.FC<AdminHeroAdsWorkspaceProps> = ({
  heroAds,
  onSaveAd,
  onToggleAdActive,
  onDeleteAd,
  onMoveAd,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [badge, setBadge] = useState('ABIDJAN FLASH · 0:08');
  const [eyebrow, setEyebrow] = useState('LIMITED CÔTE D’IVOIRE PROMO');
  const [headline, setHeadline] = useState('');
  const [caption, setCaption] = useState('');
  const [accentHighlight, setAccentHighlight] = useState('CODE: SAVE10');
  const [image, setImage] = useState('/src/assets/images/hero_cinema_drone_1794782508093.jpg');
  const [customUrl, setCustomUrl] = useState('');
  const [ctaLabel, setCtaLabel] = useState('Shop Hot Deals');
  const [ctaView, setCtaView] = useState<AppView>('hot-deals');
  const [secondaryLabel, setSecondaryLabel] = useState('Visit Showrooms');
  const [secondaryView, setSecondaryView] = useState<AppView>('location');
  const [durationSec, setDurationSec] = useState(8);
  const [themeGradient, setThemeGradient] = useState(AD_GRADIENTS[0].value);
  const [bannerMsg, setBannerMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const resetForm = () => {
    setEditingId(null);
    setBadge('ABIDJAN FLASH · 0:08');
    setEyebrow('LIMITED CÔTE D’IVOIRE PROMO');
    setHeadline('');
    setCaption('');
    setAccentHighlight('CODE: SAVE10');
    setImage('/src/assets/images/hero_cinema_drone_1794782508093.jpg');
    setCustomUrl('');
    setCtaLabel('Shop Hot Deals');
    setCtaView('hot-deals');
    setSecondaryLabel('Visit Showrooms');
    setSecondaryView('location');
    setDurationSec(8);
    setThemeGradient(AD_GRADIENTS[0].value);
  };

  const loadForEdit = (ad: HeroAdItem) => {
    setEditingId(ad.id);
    setBadge(ad.badge);
    setEyebrow(ad.eyebrow);
    setHeadline(ad.headline);
    setCaption(ad.caption);
    setAccentHighlight(ad.accentHighlight || '');
    setImage(ad.image);
    setCustomUrl('');
    setCtaLabel(ad.ctaLabel);
    setCtaView(ad.ctaView);
    setSecondaryLabel(ad.secondaryLabel);
    setSecondaryView(ad.secondaryView);
    setDurationSec(ad.durationSec);
    setThemeGradient(ad.themeGradient);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setBannerMsg('Uploading hero ad image to Cloudinary...');
    try {
      const cloudUrl = await uploadImageFileToCloudinary(file, 'hero-ads');
      setImage(cloudUrl);
      setCustomUrl('');
      setBannerMsg('Hero ad image saved to Cloudinary CDN!');
    } catch (err) {
      setBannerMsg(
        err instanceof Error ? `Upload failed: ${err.message}` : 'Cloudinary upload failed.'
      );
    }
  };

  const activeImage = customUrl.trim() || image;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!headline.trim()) return;

    const ad: HeroAdItem = {
      id: editingId || `ad-${Date.now()}`,
      active: true,
      badge: badge.trim() || `SPOT · 0:0${durationSec}`,
      eyebrow: eyebrow.trim() || 'ARCMARKET CÔTE D’IVOIRE',
      headline: headline.trim(),
      caption:
        caption.trim() ||
        'Express delivery across Abidjan with Wave, Orange Money, MTN MoMo, and Cash on Delivery.',
      accentHighlight: accentHighlight.trim() || undefined,
      image: activeImage,
      ctaLabel: ctaLabel.trim() || 'Shop Now',
      ctaView,
      secondaryLabel: secondaryLabel.trim() || 'Explore Store',
      secondaryView,
      durationSec,
      themeGradient,
      createdAt: Date.now(),
    };

    onSaveAd(ad);
    setBannerMsg(
      editingId
        ? `Updated Hero Ad "${ad.headline}" — synced live to Home Hero Banner!`
        : `Launched Short Ad "${ad.headline}" live onto the Storefront Hero Banner!`
    );
    resetForm();
    window.setTimeout(() => setBannerMsg(null), 4500);
  };

  const activeCount = heroAds.filter((a) => a.active).length;

  return (
    <div className="space-y-6">
      {bannerMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm font-semibold">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{bannerMsg}</span>
          </div>
          <a
            href={getStorefrontBaseUrl()}
            className="inline-flex items-center gap-1 px-3 h-8 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
          >
            <span>Preview on Home</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </a>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 cols: Short Ad Builder Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-6 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {editingId ? 'Edit Short Hero Ad' : 'Create Short Hero Banner Ad'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Active short ads play directly in the Home page Hero Banner carousel.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-bold text-slate-500 hover:text-slate-900 inline-flex items-center gap-1 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel Edit</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Reel Badge Label
              </label>
              <input
                type="text"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
                placeholder="e.g. ABIDJAN FLASH · 0:08"
                className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Highlight Chip (Promo / Price)
              </label>
              <input
                type="text"
                value={accentHighlight}
                onChange={(e) => setAccentHighlight(e.target.value)}
                placeholder="e.g. CODE: SAVE10 or -20% FCFA"
                className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-mono font-bold text-[#1D4ED8] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Eyebrow Kicker
            </label>
            <input
              type="text"
              value={eyebrow}
              onChange={(e) => setEyebrow(e.target.value)}
              placeholder="e.g. WEEKEND PROMO · COCODY & ZONE 4"
              className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Short Ad Headline
            </label>
            <input
              type="text"
              required
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              placeholder="e.g. iPhone & MacBook Flash Weekend In Abidjan."
              className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Short Ad Caption
            </label>
            <textarea
              rows={2}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Pay with Wave, Orange Money, or Cash on Delivery — free shipping over 90 000 FCFA."
              className="w-full p-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] resize-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Button Text
              </label>
              <input
                type="text"
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Primary Destination
              </label>
              <CustomSelect
                value={ctaView}
                onChange={(v) => setCtaView(v as AppView)}
                options={CTA_DESTINATIONS}
                ariaLabel="Primary CTA Destination"
                sheetTitle="Button Destination"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ad Duration
              </label>
              <div className="grid grid-cols-4 gap-1.5">
                {[6, 8, 10, 12].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDurationSec(sec)}
                    className={`h-9 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                      durationSec === sec
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-[#F4F8FF] border-slate-200 text-slate-600'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Color Overlay Theme
              </label>
              <CustomSelect
                value={themeGradient}
                onChange={setThemeGradient}
                options={AD_GRADIENTS}
                ariaLabel="Select Ad Theme"
                sheetTitle="Color Overlay"
                className="w-full h-9 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-900"
              />
            </div>
          </div>

          {/* Background Image Picker */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Ad Banner Visual</span>
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-lg border border-slate-200 bg-[#F4F8FF] hover:bg-blue-50 text-[11px] font-bold text-[#1D4ED8] cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>Upload Image</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
              />
            </div>

            <div className="grid grid-cols-6 gap-1.5">
              {CURATED_STUDIO_IMAGES.slice(0, 12).map((img) => {
                const selected = !customUrl.trim() && image === img.src;
                return (
                  <button
                    key={img.src}
                    type="button"
                    onClick={() => {
                      setImage(img.src);
                      setCustomUrl('');
                    }}
                    className={`aspect-square rounded-lg overflow-hidden border cursor-pointer ${
                      selected
                        ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]'
                        : 'border-slate-200 opacity-80 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={img.src}
                      alt={img.label}
                      className="w-full h-full object-cover"
                    />
                  </button>
                );
              })}
            </div>

            <input
              type="url"
              value={customUrl}
              onChange={(e) => setCustomUrl(e.target.value)}
              placeholder="Or paste custom banner image URL (https://...)"
              className="w-full h-9 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
            />
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            {editingId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
            <span>{editingId ? 'Save Short Ad Changes' : 'Publish Short Ad To Hero Banner'}</span>
          </button>
        </form>

        {/* Right 6 cols: Live Hero Banner Preview + Active Short Ads Queue */}
        <div className="lg:col-span-6 space-y-5">
          {/* Live Cinematic Preview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold uppercase tracking-wider text-slate-400 text-[11px]">
                Live Home Hero Banner Preview
              </span>
              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[#1D4ED8]">
                <Clock className="w-3 h-3" />
                <span>{durationSec}s spot</span>
              </span>
            </div>

            <div className="relative rounded-2xl overflow-hidden min-h-[250px] bg-[#1E40AF] text-white flex items-end">
              <ResilientImage
                src={activeImage}
                alt={headline || 'Hero Ad Preview'}
                className="absolute inset-0 w-full h-full object-cover opacity-55"
              />
              <div
                className={`absolute inset-0 bg-gradient-to-r ${themeGradient} opacity-85`}
              />
              <div className="relative z-10 p-6 space-y-3 max-w-lg">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="px-2.5 py-1 rounded-md bg-white/15 backdrop-blur-xs text-[10px] font-extrabold uppercase tracking-wider text-white">
                    {badge || 'SPOT'}
                  </span>
                  {accentHighlight.trim() && (
                    <span className="px-2.5 py-1 rounded-md bg-[#E11D48] text-[10px] font-extrabold uppercase tracking-wider text-white">
                      {accentHighlight}
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-blue-200">
                  {eyebrow || 'ARCMARKET CÔTE D’IVOIRE'}
                </p>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold leading-tight">
                  {headline.trim() || 'Your Short Hero Banner Ad Headline'}
                </h3>
                <p className="text-xs text-white/80 leading-relaxed">
                  {caption.trim() ||
                    'Your promo copy & Côte d’Ivoire delivery highlight appears directly on the Home hero.'}
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <span className="px-4 py-2 rounded-xl bg-white text-slate-950 text-xs font-extrabold">
                    {ctaLabel || 'Shop Now'}
                  </span>
                  <span className="px-4 py-2 rounded-xl bg-white/15 text-white text-xs font-bold">
                    {secondaryLabel || 'Explore'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Active Short Ads Queue */}
          <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="font-display text-sm font-extrabold text-slate-900">
                  Hero Banner Short Ads ({activeCount} Active / {heroAds.length} Total)
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Toggle visibility, reorder playback, or edit any short ad live.
                </p>
              </div>
              <Megaphone className="w-4 h-4 text-[#1D4ED8]" />
            </div>

            {heroAds.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No custom short ads created yet. Use the form on the left to publish one to the Home
                Hero Banner.
              </div>
            ) : (
              <div className="divide-y divide-slate-200">
                {heroAds.map((ad, idx) => (
                  <div
                    key={ad.id}
                    className={`p-4 flex items-center gap-3.5 ${
                      ad.active ? 'bg-white' : 'bg-slate-50/80 opacity-70'
                    }`}
                  >
                    <div className="w-16 h-12 rounded-lg overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                      <ResilientImage
                        src={ad.image}
                        alt={ad.headline}
                        className="w-full h-full object-cover"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase ${
                            ad.active
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {ad.active ? 'Live' : 'Paused'}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {ad.durationSec}s · {ad.badge}
                        </span>
                      </div>
                      <p className="text-xs font-extrabold text-slate-900 truncate mt-0.5">
                        {ad.headline}
                      </p>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onToggleAdActive(ad.id)}
                        title={ad.active ? 'Pause ad' : 'Activate ad'}
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 flex items-center justify-center cursor-pointer"
                      >
                        {ad.active ? <Eye className="w-3.5 h-3.5 text-emerald-600" /> : <EyeOff className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => loadForEdit(ad)}
                        title="Edit ad"
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8] text-slate-600 hover:text-[#1D4ED8] flex items-center justify-center cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveAd(ad.id, 'up')}
                        className="w-7 h-8 rounded-lg border border-slate-200 bg-white disabled:opacity-30 text-slate-600 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === heroAds.length - 1}
                        onClick={() => onMoveAd(ad.id, 'down')}
                        className="w-7 h-8 rounded-lg border border-slate-200 bg-white disabled:opacity-30 text-slate-600 flex items-center justify-center cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAd(ad.id)}
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
