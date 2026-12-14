import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  ImagePlus,
  Layers,
  Link2,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BrandInfo,
  BrandName,
  BrandSectionBanner,
  BrandSectionPlacement,
  BrandSectionTheme,
  CustomBrandSection,
  Product,
} from '../types/marketplace';
import { BrandMark } from '../components/BrandMark';
import { BrandSpotlightSection } from '../components/BrandSpotlightSection';
import { CustomSelect } from '../components/CustomSelect';
import { ResilientImage } from '../components/ResilientImage';
import { CURATED_STUDIO_IMAGES } from './AdminProductsWorkspace';
import { uploadImageFileToCloudinary } from '../utils/cloudinaryMedia';
import { resolveBrandSignaturePalette } from '../utils/brandThemes';

interface AdminBrandSectionsWorkspaceProps {
  brandSections: CustomBrandSection[];
  brands: BrandInfo[];
  allProducts: Product[];
  onSaveSection: (section: CustomBrandSection, isEdit: boolean) => void;
  onToggleSectionActive: (sectionId: string) => void;
  onMoveSection: (sectionId: string, direction: 'up' | 'down') => void;
  onDeleteSection: (sectionId: string) => void;
  onViewLiveHome: () => void;
}

const THEME_OPTIONS: {
  value: BrandSectionTheme;
  label: string;
  desc: string;
  swatchClass: string;
}[] = [
  {
    value: 'brand-native',
    label: 'Brand Color',
    desc: 'Uses the official color & design of the chosen brand (e.g. Oraimo Green, JBL Orange)',
    swatchClass: 'text-white',
  },
  {
    value: 'alabaster',
    label: 'Crisp White',
    desc: 'Pure white canvas with Royal Blue highlights',
    swatchClass: 'bg-white text-[#1D4ED8] ring-1 ring-blue-200',
  },
  {
    value: 'royal',
    label: 'Royal Blue',
    desc: 'Rich Royal Blue backdrop with white product cards',
    swatchClass: 'bg-[#1D4ED8] text-white',
  },
  {
    value: 'obsidian',
    label: 'Deep Navy',
    desc: 'Midnight Sapphire backdrop with crisp white cards',
    swatchClass: 'bg-[#0B1F4D] text-white',
  },
];

const PLACEMENT_LABELS: Record<BrandSectionPlacement, string> = {
  'after-brands': 'After Official Brand Stores',
  'after-deals': 'After Hot Deals',
  'after-new-arrivals': 'After New Arrivals',
};

/** Optimize and upload banner image directly to Cloudinary CDN */
function compressBannerFile(file: File): Promise<string> {
  return uploadImageFileToCloudinary(file, 'brand-sections', {
    maxDimension: 1600,
    quality: 0.86,
  });
}

export const AdminBrandSectionsWorkspace: React.FC<AdminBrandSectionsWorkspaceProps> = ({
  brandSections,
  brands,
  allProducts,
  onSaveSection,
  onToggleSectionActive,
  onMoveSection,
  onDeleteSection,
  onViewLiveHome,
}) => {
  const initialBrand = brands[0]?.name || 'Apple';

  const getDefaultBannerForBrand = (brandName: BrandName): BrandSectionBanner => {
    const firstProd = allProducts.find(
      (p) => p.brand === brandName && p.inStock && p.stockCount > 0
    );
    const brandInfo = brands.find((b) => b.name === brandName);
    return {
      id: `bnr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      image:
        firstProd?.image ||
        CURATED_STUDIO_IMAGES[0]?.src ||
        '/src/assets/images/hero_flagship_laptop_1794782507500.jpg',
      kicker: `Official ${brandName} Showcase`,
      headline: `${brandName} Official Collection`,
      subtext:
        brandInfo?.tagline ||
        brandInfo?.description ||
        `Explore all verified ${brandName} products in stock.`,
    };
  };

  const [editingId, setEditingId] = useState<string | null>(null);
  const [secBrand, setSecBrand] = useState<BrandName>(initialBrand);
  const [secTitle, setSecTitle] = useState(`${initialBrand} Official Collection`);
  const [secSubtitle, setSecSubtitle] = useState(
    () => brands.find((b) => b.name === initialBrand)?.tagline || ''
  );
  const [secCtaLabel, setSecCtaLabel] = useState(`Visit ${initialBrand} Store`);
  const [secTheme, setSecTheme] = useState<BrandSectionTheme>('brand-native');
  const [secCustomColor, setSecCustomColor] = useState<string>('');
  const [secPlacement, setSecPlacement] = useState<BrandSectionPlacement>('after-brands');
  const [banners, setBanners] = useState<BrandSectionBanner[]>(() => [
    getDefaultBannerForBrand(initialBrand),
  ]);
  const [bannerUrlInput, setBannerUrlInput] = useState('');
  const [showStudioPicker, setShowStudioPicker] = useState(false);
  const [publishedBannerMsg, setPublishedBannerMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const availableBrandCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of allProducts) {
      if (p.inStock && p.stockCount > 0) {
        map[p.brand] = (map[p.brand] || 0) + 1;
      }
    }
    return map;
  }, [allProducts]);

  const selectedBrandProducts = useMemo(
    () => allProducts.filter((p) => p.brand === secBrand && p.inStock && p.stockCount > 0),
    [allProducts, secBrand]
  );

  // Combine selected brand's product photos + curated studio wide images for 1-click banner picking
  const quickBannerChoices = useMemo(() => {
    const list: { label: string; url: string }[] = [];
    const seen = new Set<string>();
    for (const p of selectedBrandProducts) {
      if (p.image && !seen.has(p.image)) {
        seen.add(p.image);
        list.push({ label: p.name, url: p.image });
      }
    }
    for (const preset of CURATED_STUDIO_IMAGES) {
      if (preset.src && !seen.has(preset.src)) {
        seen.add(preset.src);
        list.push({ label: preset.label, url: preset.src });
      }
    }
    return list;
  }, [selectedBrandProducts]);

  const activeBrandObj = useMemo(
    () => brands.find((b) => b.name === secBrand),
    [brands, secBrand]
  );

  const activeBrandPalette = useMemo(
    () =>
      resolveBrandSignaturePalette(secBrand, {
        customSectionColor: secCustomColor,
        brandAccentColor: activeBrandObj?.accentColor,
      }),
    [secBrand, secCustomColor, activeBrandObj?.accentColor]
  );

  const handleSelectBrand = (brand: BrandName) => {
    setSecBrand(brand);
    const info = brands.find((b) => b.name === brand);
    if (!editingId) {
      setSecTitle(`${brand} Official Collection`);
      setSecSubtitle(info?.tagline || info?.description || `Shop all verified ${brand} items.`);
      setSecCtaLabel(`Visit ${brand} Store`);
      setSecTheme('brand-native');
      setSecCustomColor('');
      setBanners([getDefaultBannerForBrand(brand)]);
    }
  };

  const handleUploadBannerFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const newBanners: BrandSectionBanner[] = [];
    for (let i = 0; i < files.length; i++) {
      try {
        const compressed = await compressBannerFile(files[i]);
        newBanners.push({
          id: `bnr-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`,
          image: compressed,
          kicker: `Official ${secBrand} Showcase`,
          headline: secTitle.trim() || `${secBrand} Official Collection`,
          subtext: secSubtitle.trim() || `Explore every verified ${secBrand} product.`,
        });
      } catch {
        // Skip unreadable file
      }
    }
    if (newBanners.length > 0) {
      setBanners((prev) => [...prev, ...newBanners]);
    }
    e.target.value = '';
  };

  const handleAddBannerFromUrl = () => {
    const trimmed = bannerUrlInput.trim();
    if (!trimmed) return;
    setBanners((prev) => [
      ...prev,
      {
        id: `bnr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        image: trimmed,
        kicker: `Official ${secBrand} Showcase`,
        headline: secTitle.trim() || `${secBrand} Official Collection`,
        subtext: secSubtitle.trim() || `Explore every verified ${secBrand} product.`,
      },
    ]);
    setBannerUrlInput('');
  };

  const handleAddStudioBanner = (url: string, label: string) => {
    setBanners((prev) => [
      ...prev,
      {
        id: `bnr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        image: url,
        kicker: `Official ${secBrand} Showcase`,
        headline: secTitle.trim() || `${secBrand} · ${label}`,
        subtext: secSubtitle.trim() || `Explore every verified ${secBrand} product.`,
      },
    ]);
  };

  const handleUpdateBannerField = (
    bannerId: string,
    field: keyof BrandSectionBanner,
    value: string
  ) => {
    setBanners((prev) => prev.map((b) => (b.id === bannerId ? { ...b, [field]: value } : b)));
  };

  const handleMoveBanner = (bannerId: string, dir: 'up' | 'down') => {
    setBanners((prev) => {
      const idx = prev.findIndex((b) => b.id === bannerId);
      if (idx === -1) return prev;
      const target = dir === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= prev.length) return prev;
      const copy = [...prev];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  };

  const handleRemoveBanner = (bannerId: string) => {
    setBanners((prev) => prev.filter((b) => b.id !== bannerId));
  };

  const handleEditExisting = (sec: CustomBrandSection) => {
    setEditingId(sec.id);
    setSecBrand(sec.brand);
    setSecTitle(sec.title);
    setSecSubtitle(sec.subtitle);
    setSecCtaLabel(sec.ctaLabel || `Visit ${sec.brand} Store`);
    setSecTheme(sec.accentTheme || 'brand-native');
    setSecCustomColor(sec.customColor || '');
    setSecPlacement(sec.placement || 'after-brands');
    setBanners(
      sec.banners && sec.banners.length > 0
        ? sec.banners
        : [getDefaultBannerForBrand(sec.brand)]
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    handleSelectBrand(initialBrand);
    setSecTheme('brand-native');
    setSecCustomColor('');
    setSecPlacement('after-brands');
  };

  const previewSectionObject: CustomBrandSection = useMemo(
    () => ({
      id: editingId || 'preview-brand-section',
      brand: secBrand,
      title: secTitle.trim() || `${secBrand} Official Collection`,
      subtitle:
        secSubtitle.trim() ||
        brands.find((b) => b.name === secBrand)?.tagline ||
        `Shop every verified ${secBrand} item in stock.`,
      banners: banners.length > 0 ? banners : [getDefaultBannerForBrand(secBrand)],
      ctaLabel: secCtaLabel.trim() || `Visit ${secBrand} Store`,
      active: true,
      layoutStyle: 'banner-grid-2',
      accentTheme: secTheme,
      customColor: secCustomColor.trim() || undefined,
      placement: secPlacement,
      createdAt: Date.now(),
    }),
    [
      editingId,
      secBrand,
      secTitle,
      secSubtitle,
      banners,
      secCtaLabel,
      secTheme,
      secCustomColor,
      secPlacement,
      brands,
    ]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const isEdit = Boolean(editingId);
    const existing = editingId ? brandSections.find((s) => s.id === editingId) : undefined;
    const saved: CustomBrandSection = {
      id: editingId || `bsec-${Date.now()}`,
      brand: secBrand,
      title: secTitle.trim() || `${secBrand} Official Collection`,
      subtitle:
        secSubtitle.trim() ||
        brands.find((b) => b.name === secBrand)?.tagline ||
        `Every piece curated exclusively from ${secBrand}.`,
      banners: banners.length > 0 ? banners : [getDefaultBannerForBrand(secBrand)],
      ctaLabel: secCtaLabel.trim() || `Visit ${secBrand} Store`,
      active: existing ? existing.active !== false : true,
      layoutStyle: 'banner-grid-2',
      accentTheme: secTheme,
      customColor: secCustomColor.trim() || undefined,
      placement: secPlacement,
      createdAt: existing?.createdAt || Date.now(),
    };

    onSaveSection(saved, isEdit);
    setPublishedBannerMsg(
      isEdit
        ? `Updated "${saved.title}" (${saved.brand} · ${saved.banners?.length || 1} banner${
            (saved.banners?.length || 1) === 1 ? '' : 's'
          } · all ${selectedBrandProducts.length} products, 2 per row).`
        : `"${saved.title}" is now live on the Home page with its banner(s) and all ${selectedBrandProducts.length} ${saved.brand} products (2 per row)!`
    );
    if (isEdit) {
      setEditingId(null);
    }
    window.setTimeout(() => setPublishedBannerMsg(null), 5000);
  };

  const totalRows = Math.ceil(selectedBrandProducts.length / 2);

  return (
    <div className="space-y-6">
      {publishedBannerMsg && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm font-semibold text-emerald-800">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{publishedBannerMsg}</span>
          </div>
          <button
            type="button"
            onClick={onViewLiveHome}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0 cursor-pointer"
          >
            <span>View Live on Home</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: BRAND SECTION & BANNER BUILDER */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 space-y-6 shadow-[0_12px_32px_-24px_rgba(29,78,216,0.22)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {editingId ? `Edit ${secBrand} Home Section` : 'Build Home Brand Section'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Pick a brand, attach custom banner(s), and the Home page will showcase the banner
                followed by <strong>every product in that brand — 2 per row</strong>.
              </p>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={handleCancelEdit}
                className="h-8 px-2.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cancel</span>
              </button>
            )}
          </div>

          {/* STEP 1: CHOOSE BRAND */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <label className="text-xs font-bold text-slate-800">1. Choose Brand</label>
              <span className="text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                {selectedBrandProducts.length} items · {totalRows}{' '}
                {totalRows === 1 ? 'row' : 'rows'} (2/line)
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {brands.map((b) => {
                const active = secBrand === b.name;
                const count = availableBrandCounts[b.name] || 0;
                const rows = Math.ceil(count / 2);
                return (
                  <button
                    key={b.name}
                    type="button"
                    onClick={() => handleSelectBrand(b.name)}
                    className={`px-2.5 py-2.5 rounded-xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                      active
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-sm'
                        : 'bg-[#F4F8FF] border-blue-100 text-slate-800 hover:border-[#1D4ED8]/50'
                    }`}
                  >
                    <BrandMark brand={b.name} className="text-[11px]" />
                    <span
                      className={`text-[10px] font-semibold tabular-nums ${
                        active ? 'text-blue-100' : 'text-slate-500'
                      }`}
                    >
                      {count} items · {rows}r
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* STEP 2: BRAND BANNERS MANAGER */}
          <div className="space-y-3 pt-4 border-t border-blue-100">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-800">
                  2. Brand Section Banner(s)
                </label>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Add 1 wide banner or multiple banners for an automatic banner slider.
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#1D4ED8] tabular-nums shrink-0">
                {banners.length} {banners.length === 1 ? 'banner' : 'banners'}
              </span>
            </div>

            {/* Add Banner Controls: Upload / URL / Studio Presets */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handleUploadBannerFiles}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="h-9 px-3.5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Upload Banner</span>
              </button>

              <button
                type="button"
                onClick={() => setShowStudioPicker((prev) => !prev)}
                className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  showStudioPicker
                    ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                    : 'border-blue-200 bg-white hover:bg-[#F4F8FF] text-slate-700'
                }`}
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>{showStudioPicker ? 'Hide Gallery' : 'Pick From Gallery'}</span>
              </button>
            </div>

            {/* Paste Banner URL */}
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Link2 className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="url"
                  value={bannerUrlInput}
                  onChange={(e) => setBannerUrlInput(e.target.value)}
                  placeholder="Or paste banner image URL (https://...)"
                  className="w-full h-9 pl-8 pr-3 rounded-xl bg-[#F4F8FF] border border-blue-100 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <button
                type="button"
                onClick={handleAddBannerFromUrl}
                disabled={!bannerUrlInput.trim()}
                className="h-9 px-3 rounded-xl bg-blue-50 hover:bg-blue-100 disabled:opacity-40 text-[#1D4ED8] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            </div>

            {/* Quick Visual Gallery Picker */}
            {showStudioPicker && (
              <div className="p-3 rounded-2xl bg-[#F4F8FF] border border-blue-100 space-y-2">
                <p className="text-[11px] font-bold text-slate-600">
                  Click any {secBrand} or studio banner to add it:
                </p>
                <div className="grid grid-cols-4 gap-2 max-h-44 overflow-y-auto pr-0.5">
                  {quickBannerChoices.map((choice) => (
                    <button
                      key={choice.url}
                      type="button"
                      onClick={() => handleAddStudioBanner(choice.url, choice.label)}
                      title={choice.label}
                      className="group relative aspect-[16/10] rounded-lg overflow-hidden ring-1 ring-blue-100 hover:ring-2 hover:ring-[#1D4ED8] transition-all cursor-pointer bg-white"
                    >
                      <ResilientImage
                        src={choice.url}
                        alt={choice.label}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                      />
                      <span className="absolute inset-0 bg-[#0B1F4D]/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white text-[10px] font-bold">
                        + Add
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Attached Banners List */}
            <div className="space-y-2.5">
              {banners.length === 0 ? (
                <div className="rounded-xl border border-dashed border-blue-200 bg-[#F4F8FF]/60 p-4 text-center text-xs text-slate-500">
                  No custom banner added yet — upload an image or pick one from the gallery above.
                </div>
              ) : (
                banners.map((bnr, idx) => (
                  <div
                    key={bnr.id}
                    className="p-3 rounded-2xl bg-[#F4F8FF]/75 border border-blue-100 space-y-2.5"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-24 h-14 rounded-xl overflow-hidden bg-[#0B1F4D] shrink-0 ring-1 ring-blue-200/70">
                        <ResilientImage
                          src={bnr.image}
                          alt={bnr.headline || `Banner ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-slate-900">
                          Banner #{idx + 1}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {bnr.headline || secTitle || `${secBrand} Showcase`}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveBanner(bnr.id, 'up')}
                          aria-label="Move banner up"
                          className="w-7 h-7 rounded-lg bg-white border border-blue-100 hover:border-[#1D4ED8] disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === banners.length - 1}
                          onClick={() => handleMoveBanner(bnr.id, 'down')}
                          aria-label="Move banner down"
                          className="w-7 h-7 rounded-lg bg-white border border-blue-100 hover:border-[#1D4ED8] disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoveBanner(bnr.id)}
                          aria-label="Remove banner"
                          className="w-7 h-7 rounded-lg bg-white border border-blue-100 hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={bnr.kicker || ''}
                        onChange={(e) => handleUpdateBannerField(bnr.id, 'kicker', e.target.value)}
                        placeholder={`Kicker (e.g. Official ${secBrand})`}
                        className="h-8 px-2.5 rounded-lg bg-white border border-blue-100 text-[11px] text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                      <input
                        type="text"
                        value={bnr.headline || ''}
                        onChange={(e) =>
                          handleUpdateBannerField(bnr.id, 'headline', e.target.value)
                        }
                        placeholder="Banner headline"
                        className="h-8 px-2.5 rounded-lg bg-white border border-blue-100 text-[11px] font-semibold text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                    </div>
                    <input
                      type="text"
                      value={bnr.subtext || ''}
                      onChange={(e) => handleUpdateBannerField(bnr.id, 'subtext', e.target.value)}
                      placeholder="Short banner caption shown under headline..."
                      className="w-full h-8 px-2.5 rounded-lg bg-white border border-blue-100 text-[11px] text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                ))
              )}
            </div>
          </div>

          {/* STEP 3: SECTION DETAILS, THEME & PLACEMENT */}
          <div className="space-y-3.5 pt-4 border-t border-blue-100">
            <label className="block text-xs font-bold text-slate-800">
              3. Section Title, Theme &amp; Placement
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Section Title
                </label>
                <input
                  type="text"
                  required
                  value={secTitle}
                  onChange={(e) => setSecTitle(e.target.value)}
                  placeholder={`${secBrand} Official Collection`}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100 text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Banner CTA Button
                </label>
                <input
                  type="text"
                  value={secCtaLabel}
                  onChange={(e) => setSecCtaLabel(e.target.value)}
                  placeholder={`Visit ${secBrand} Store`}
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100 text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Section Subtitle
              </label>
              <input
                type="text"
                value={secSubtitle}
                onChange={(e) => setSecSubtitle(e.target.value)}
                placeholder="Short description for this brand section..."
                className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-blue-100 text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                  Section Color Theme
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                  {THEME_OPTIONS.map((t) => {
                    const active = secTheme === t.value;
                    const isNative = t.value === 'brand-native';
                    return (
                      <button
                        key={t.value}
                        type="button"
                        onClick={() => setSecTheme(t.value)}
                        style={
                          isNative
                            ? {
                                background: `linear-gradient(135deg, ${activeBrandPalette.darkHex}, ${activeBrandPalette.primaryHex})`,
                              }
                            : undefined
                        }
                        className={`h-9 rounded-xl text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center px-1.5 ${
                          t.swatchClass
                        } ${
                          active ? 'ring-2 ring-offset-2 ring-[#1D4ED8]' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {isNative ? activeBrandPalette.designLabel.split(' ')[0] + ' Theme' : t.label}
                      </button>
                    );
                  })}
                </div>
                {secTheme === 'brand-native' && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#F4F8FF] border border-blue-100 px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        style={{ backgroundColor: activeBrandPalette.primaryHex }}
                        className="w-4 h-4 rounded-full shrink-0 ring-1 ring-black/10"
                      />
                      <span className="text-[11px] font-semibold text-slate-700 truncate">
                        {activeBrandPalette.designLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="text-[10px] font-bold text-slate-500 cursor-pointer flex items-center gap-1">
                        <span>Custom:</span>
                        <input
                          type="color"
                          value={secCustomColor || activeBrandPalette.primaryHex}
                          onChange={(e) => setSecCustomColor(e.target.value)}
                          className="w-6 h-6 rounded border-0 bg-transparent cursor-pointer p-0"
                        />
                      </label>
                      {secCustomColor && (
                        <button
                          type="button"
                          onClick={() => setSecCustomColor('')}
                          className="text-[10px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                        >
                          Auto
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                  Home Page Placement
                </label>
                <CustomSelect
                  value={secPlacement}
                  onChange={(v) => setSecPlacement(v as BrandSectionPlacement)}
                  options={[
                    { value: 'after-brands', label: PLACEMENT_LABELS['after-brands'] },
                    { value: 'after-deals', label: PLACEMENT_LABELS['after-deals'] },
                    {
                      value: 'after-new-arrivals',
                      label: PLACEMENT_LABELS['after-new-arrivals'],
                    },
                  ]}
                  ariaLabel="Select Home Placement"
                  sheetTitle="Home Page Placement"
                  sheetKicker="Section Order"
                  className="w-full h-9 px-3 rounded-xl bg-[#F4F8FF] border border-blue-100 text-xs font-medium text-slate-900"
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm shadow-blue-500/20"
          >
            <Layers className="w-4 h-4" />
            <span>
              {editingId
                ? `Save Changes to ${secBrand} Section`
                : `Publish ${secBrand} Section (${selectedBrandProducts.length} Products · 2/Row)`}
            </span>
          </button>
        </form>

        {/* RIGHT COLUMN: LIVE HOME PREVIEW + ACTIVE SECTIONS LIST */}
        <div className="xl:col-span-7 space-y-6">
          {/* LIVE PREVIEW */}
          <div className="bg-white rounded-2xl border border-blue-100 p-4 sm:p-5 space-y-3 shadow-[0_12px_32px_-24px_rgba(29,78,216,0.22)]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#1D4ED8]" />
                <span className="text-xs font-extrabold text-slate-900">
                  Live Home Page Preview
                </span>
              </div>
              <span className="text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                {banners.length || 1} {(banners.length || 1) === 1 ? 'banner' : 'banners'} · All{' '}
                {selectedBrandProducts.length} {secBrand} items (2 per line)
              </span>
            </div>

            <div className="rounded-2xl overflow-hidden border border-blue-100">
              <BrandSpotlightSection
                section={previewSectionObject}
                brands={brands}
                brandProducts={selectedBrandProducts}
                wishlistIds={[]}
                justAddedId={null}
                onAddToCart={() => {}}
                onToggleWishlist={() => {}}
                onOpenProduct={() => {}}
                onQuickView={() => {}}
                onSelectBrandPage={() => {}}
                compactPreview
              />
            </div>
          </div>

          {/* PUBLISHED HOME BRAND SECTIONS MANAGER */}
          <div className="bg-white rounded-2xl border border-blue-100 overflow-hidden shadow-[0_12px_32px_-24px_rgba(29,78,216,0.22)]">
            <div className="px-5 py-4 border-b border-blue-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-extrabold text-slate-900">
                  Published Home Brand Sections ({brandSections.length})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Edit banners, toggle visibility, reorder, or remove any section anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={onViewLiveHome}
                className="h-8 px-3 rounded-lg bg-[#F4F8FF] hover:bg-blue-100 text-[#1D4ED8] text-xs font-bold inline-flex items-center gap-1 transition-colors cursor-pointer shrink-0"
              >
                <span>Open Home</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {brandSections.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No Home brand sections published yet. Pick a brand and banner on the left to add
                one to the Home page.
              </div>
            ) : (
              <div className="divide-y divide-blue-100/80">
                {brandSections.map((sec, idx) => {
                  const isActive = sec.active !== false;
                  const count = availableBrandCounts[sec.brand] || 0;
                  const bannerCount = sec.banners?.length || 1;
                  const thumb =
                    sec.banners?.[0]?.image ||
                    allProducts.find((p) => p.brand === sec.brand)?.image ||
                    '/src/assets/images/hero_flagship_laptop_1794782507500.jpg';
                  const isEditingThis = editingId === sec.id;

                  return (
                    <div
                      key={sec.id}
                      className={`px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                        isEditingThis ? 'bg-blue-50/60' : 'hover:bg-[#F4F8FF]/50'
                      }`}
                    >
                      <div className="flex items-center gap-3.5 min-w-0">
                        <div className="w-16 h-11 rounded-xl overflow-hidden bg-[#0B1F4D] shrink-0 ring-1 ring-blue-100">
                          <ResilientImage
                            src={thumb}
                            alt={sec.title}
                            className="w-full h-full object-cover"
                          />
                        </div>
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="font-display text-sm font-extrabold text-slate-900 truncate">
                              {sec.title}
                            </p>
                            {!isActive && (
                              <span className="text-[10px] font-bold text-slate-500">
                                (Hidden)
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">
                            {sec.brand} · {bannerCount} {bannerCount === 1 ? 'banner' : 'banners'}{' '}
                            · {count} products (2/row) · {PLACEMENT_LABELS[sec.placement]}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleEditExisting(sec)}
                          title="Edit section & banners"
                          className="h-8 px-2.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 text-[#1D4ED8] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onToggleSectionActive(sec.id)}
                          title={isActive ? 'Hide from Home page' : 'Show on Home page'}
                          className={`w-8 h-8 rounded-lg border flex items-center justify-center cursor-pointer transition-colors ${
                            isActive
                              ? 'border-blue-100 bg-white hover:bg-blue-50 text-[#1D4ED8]'
                              : 'border-slate-200 bg-slate-100 text-slate-500 hover:text-slate-800'
                          }`}
                        >
                          {isActive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                        </button>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveSection(sec.id, 'up')}
                          aria-label="Move section up"
                          className="w-8 h-8 rounded-lg border border-blue-100 bg-white hover:bg-blue-50 disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === brandSections.length - 1}
                          onClick={() => onMoveSection(sec.id, 'down')}
                          aria-label="Move section down"
                          className="w-8 h-8 rounded-lg border border-blue-100 bg-white hover:bg-blue-50 disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSection(sec.id)}
                          aria-label="Delete section"
                          className="w-8 h-8 rounded-lg border border-blue-100 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
