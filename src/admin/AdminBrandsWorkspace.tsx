import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeCheck,
  Check,
  CheckCircle2,
  Edit3,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { BRANDS as DEFAULT_BRANDS } from '../data/marketplace';
import { BrandInfo, Product } from '../types/marketplace';
import { BrandMark } from '../components/BrandMark';
import { uploadImageFileToCloudinary } from '../utils/cloudinaryMedia';

interface AdminBrandsWorkspaceProps {
  brands: BrandInfo[];
  allProducts: Product[];
  onSaveBrand: (brand: BrandInfo, originalName?: string) => void;
  onDeleteBrand: (brandName: string) => void;
  initialMode?: 'list' | 'create';
  returnToProductContext?: { productName?: string } | null;
  onReturnToProduct?: (createdBrandName?: string) => void;
}

const GRADIENT_PRESETS: { label: string; value: string; accent: string }[] = [
  {
    label: 'Royal Sapphire',
    value: 'from-[#0F2A6B] via-[#1D4ED8] to-[#60A5FA]',
    accent: '#1D4ED8',
  },
  {
    label: 'Oraimo Pulse Green',
    value: 'from-[#052E16] via-[#16A34A] to-[#4ADE80]',
    accent: '#16A34A',
  },
  {
    label: 'JBL / Xiaomi Orange',
    value: 'from-[#431407] via-[#EA580C] to-[#FB923C]',
    accent: '#EA580C',
  },
  {
    label: 'Crimson Studio',
    value: 'from-[#4C0519] via-[#E11D48] to-[#FB7185]',
    accent: '#E11D48',
  },
  {
    label: 'Titanium Obsidian',
    value: 'from-[#09090B] via-[#18181B] to-[#3F3F46]',
    accent: '#18181B',
  },
  {
    label: 'Acoustic Cyan',
    value: 'from-[#082F49] via-[#0284C7] to-[#38BDF8]',
    accent: '#0284C7',
  },
];

const ACCENT_SWATCHES = ['#16A34A', '#1D4ED8', '#EA580C', '#E11D48', '#0284C7', '#18181B', '#EAB308'];

const DEFAULT_BRAND_NAMES = new Set(DEFAULT_BRANDS.map((b) => b.name.toLowerCase()));

export const AdminBrandsWorkspace: React.FC<AdminBrandsWorkspaceProps> = ({
  brands,
  allProducts,
  onSaveBrand,
  onDeleteBrand,
  initialMode = 'list',
  returnToProductContext = null,
  onReturnToProduct,
}) => {
  const isReturningToProduct = Boolean(returnToProductContext && onReturnToProduct);
  const [mode, setMode] = useState<'list' | 'form'>(
    initialMode === 'create' || isReturningToProduct ? 'form' : 'list'
  );
  const [editingOriginalName, setEditingOriginalName] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [founded, setFounded] = useState('Official Flagship Store');
  const [accentColor, setAccentColor] = useState('#1D4ED8');
  const [heroGradient, setHeroGradient] = useState(GRADIENT_PRESETS[0].value);
  const [logo, setLogo] = useState('');
  const [logoUploading, setLogoUploading] = useState(false);
  const [logoError, setLogoError] = useState<string | null>(null);

  const handleBrandLogoFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setLogoUploading(true);
    setLogoError(null);
    try {
      const url = await uploadImageFileToCloudinary(file, 'brand-sections', {
        maxDimension: 600,
        quality: 0.9,
      });
      setLogo(url);
    } catch (err) {
      setLogoError(err instanceof Error ? err.message : 'Unable to upload brand logo.');
    } finally {
      setLogoUploading(false);
    }
  };

  const productCountByBrand = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of allProducts) {
      map[p.brand] = (map[p.brand] || 0) + 1;
    }
    return map;
  }, [allProducts]);

  const filteredBrands = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return brands;
    return brands.filter(
      (b) =>
        b.name.toLowerCase().includes(q) ||
        b.tagline.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q)
    );
  }, [brands, searchQuery]);

  const openCreateForm = () => {
    setEditingOriginalName(null);
    setName('');
    setTagline('');
    setDescription('');
    setFounded('Official Flagship Store');
    setAccentColor('#1D4ED8');
    setHeroGradient(GRADIENT_PRESETS[0].value);
    setLogo('');
    setLogoError(null);
    setMode('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditForm = (brand: BrandInfo) => {
    setEditingOriginalName(brand.name);
    setName(brand.name);
    setTagline(brand.tagline);
    setDescription(brand.description);
    setFounded(brand.founded || 'Official Flagship Store');
    setAccentColor(brand.accentColor || '#1D4ED8');
    setHeroGradient(brand.heroGradient || GRADIENT_PRESETS[0].value);
    setLogo(brand.logo || '');
    setLogoError(null);
    setMode('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const saved: BrandInfo = {
      name: cleanName,
      tagline: tagline.trim() || `${cleanName} Official Collection`,
      description:
        description.trim() ||
        `Official ${cleanName} storefront featuring verified factory-sealed hardware and express dispatch.`,
      heroGradient,
      accentColor,
      founded: founded.trim() || 'Official Flagship Store',
      productCount: productCountByBrand[cleanName] || 0,
      logo: logo.trim() || undefined,
    };

    onSaveBrand(saved, editingOriginalName || undefined);
    if (isReturningToProduct && onReturnToProduct) {
      onReturnToProduct(saved.name);
      return;
    }
    setStatusBanner(
      editingOriginalName
        ? `Updated brand "${saved.name}" successfully!`
        : `Added new brand "${saved.name}" — now selectable across Products & Brand Sections!`
    );
    setMode('list');
    setEditingOriginalName(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setStatusBanner(null), 4500);
  };

  if (mode === 'form') {
    return (
      <div className="space-y-6">
        {isReturningToProduct && (
          <div className="rounded-2xl bg-gradient-to-r from-[#0B1F4D] via-[#1D4ED8] to-[#2563EB] text-white px-5 py-4 flex flex-wrap items-center justify-between gap-3 shadow-sm">
            <div className="space-y-0.5">
              <p className="text-[11px] font-extrabold uppercase tracking-widest text-blue-200">
                Instant Brand Creation · Product Draft Saved
              </p>
              <p className="text-xs sm:text-sm font-bold text-white">
                {returnToProductContext?.productName
                  ? `Adding a new brand for "${returnToProductContext.productName}" — fill in the brand name and press OK to return right where you left off.`
                  : 'Fill in your new brand below and press OK to return directly to your product form.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onReturnToProduct?.()}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Return to Product</span>
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              if (isReturningToProduct && onReturnToProduct) {
                onReturnToProduct();
                return;
              }
              setMode('list');
              setEditingOriginalName(null);
            }}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isReturningToProduct ? 'Back to Adding Product' : 'Back to Brands Directory'}</span>
          </button>
          <span className="text-xs font-bold text-slate-500">
            {editingOriginalName ? `Editing ${editingOriginalName}` : 'Add Official Brand'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Brand Editor Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {editingOriginalName ? 'Edit Brand Details' : 'Create a New Official Brand'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Configure the brand identity, tagline, storefront story, and banner styling.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Brand Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Dyson, Canon, Nothing"
                  className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Store Badge Label
                </label>
                <input
                  type="text"
                  value={founded}
                  onChange={(e) => setFounded(e.target.value)}
                  placeholder="e.g. Official Flagship Store"
                  className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Brand Tagline <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={tagline}
                  onChange={(e) => setTagline(e.target.value)}
                  placeholder="e.g. Precision Acoustic Craft & Minimalist Industrial Design"
                  className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Brand Description
              </label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe this brand's flagship products and guarantee..."
                className="w-full p-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8] resize-none"
              />
            </div>

            {/* Banner Gradient Style */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Storefront Hero Theme
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {GRADIENT_PRESETS.map((preset) => {
                  const active = heroGradient === preset.value;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setHeroGradient(preset.value);
                        setAccentColor(preset.accent);
                      }}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                        active
                          ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15 bg-white'
                          : 'border-slate-200 bg-[#F4F8FF] hover:bg-white'
                      }`}
                    >
                      <div
                        className={`h-8 w-full rounded-lg bg-gradient-to-r ${preset.value} mb-2 flex items-center justify-end px-2`}
                      >
                        {active && <Check className="w-3.5 h-3.5 text-white" />}
                      </div>
                      <span className="text-xs font-bold text-slate-800">{preset.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Accent Color Swatches */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">Accent Color</label>
              <div className="flex flex-wrap items-center gap-2.5">
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() => setAccentColor(hex)}
                    style={{ backgroundColor: hex }}
                    aria-label={`Select color ${hex}`}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-transform cursor-pointer ${
                      accentColor === hex ? 'ring-2 ring-offset-2 ring-slate-900 scale-105' : ''
                    }`}
                  >
                    {accentColor === hex && <Check className="w-3.5 h-3.5 text-white" />}
                  </button>
                ))}
                <label className="inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="color"
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer p-0"
                  />
                  <span className="font-mono">{accentColor}</span>
                </label>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Official Brand Logo (Optional — Auto-detected for major brands)
              </label>
              <div className="flex flex-wrap items-center gap-2.5">
                <label className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#F4F8FF] hover:bg-blue-100 text-[#1D4ED8] text-xs font-bold border border-blue-200/80 transition-colors cursor-pointer shrink-0">
                  {logoUploading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <ImagePlus className="w-3.5 h-3.5" />
                  )}
                  <span>{logoUploading ? 'Uploading...' : logo ? 'Change Logo' : 'Upload Logo'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleBrandLogoFile}
                    className="hidden"
                    disabled={logoUploading}
                  />
                </label>
                <input
                  type="url"
                  value={logo}
                  onChange={(e) => setLogo(e.target.value)}
                  placeholder="Or paste logo URL (https://...)"
                  className="flex-1 min-w-[180px] h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200/80 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]/25"
                />
                {logo && (
                  <button
                    type="button"
                    onClick={() => setLogo('')}
                    className="h-10 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-[#E11D48] text-xs font-bold cursor-pointer"
                  >
                    Remove
                  </button>
                )}
              </div>
              {logoError && (
                <p className="text-[11px] font-semibold text-[#E11D48] mt-1">{logoError}</p>
              )}
              <p className="text-[11px] text-slate-400 mt-1">
                Major brands (Apple, Samsung, HP, JBL, Sony, Dell, Lenovo, Xiaomi, etc.) load their official vector logo automatically. Upload a custom PNG/SVG for any local or custom brand.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 min-w-[200px] h-11 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {isReturningToProduct || editingOriginalName ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>
                  {isReturningToProduct
                    ? 'OK · Save Brand & Continue Product'
                    : editingOriginalName
                      ? 'Save Brand Updates'
                      : 'Create Official Brand'}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  if (isReturningToProduct && onReturnToProduct) {
                    onReturnToProduct();
                    return;
                  }
                  setMode('list');
                  setEditingOriginalName(null);
                }}
                className="h-11 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                {isReturningToProduct ? 'Back to Product' : 'Cancel'}
              </button>
            </div>
          </div>

          {/* Right 5 cols: Live Brand Storefront Preview */}
          <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-24">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Live Brand Banner Preview
              </p>

              <div
                className={`rounded-2xl bg-gradient-to-br ${heroGradient} text-white p-6 space-y-4`}
              >
                <div className="flex items-center justify-between gap-2">
                  <BrandMark
                    brand={name.trim() || 'Brand'}
                    logo={logo.trim() || undefined}
                    className="text-xl text-white"
                  />
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/15 text-[10px] font-bold">
                    <BadgeCheck className="w-3.5 h-3.5" />
                    <span>{founded.trim() || 'Official Store'}</span>
                  </span>
                </div>
                <div>
                  <p className="font-display text-lg font-extrabold leading-snug">
                    {tagline.trim() || 'Your brand tagline appears here'}
                  </p>
                  <p className="text-xs text-white/75 mt-1.5 leading-relaxed">
                    {description.trim() ||
                      'Official storefront description showcasing warranty coverage and flagship devices.'}
                  </p>
                </div>
                <div className="pt-2 border-t border-white/15 flex items-center justify-between text-[11px] text-white/80">
                  <span>Accent: {accentColor}</span>
                  <span className="font-semibold">Verified Partner</span>
                </div>
              </div>
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {statusBanner && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3.5 flex items-center justify-between gap-3 text-xs sm:text-sm font-semibold">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>{statusBanner}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="text-emerald-700 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Add Brand Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search brands by name or tagline..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Brand</span>
        </button>
      </div>

      {/* Brands Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredBrands.map((brand) => {
          const count = productCountByBrand[brand.name] || 0;
          const isBuiltIn = DEFAULT_BRAND_NAMES.has(brand.name.toLowerCase());
          return (
            <div
              key={brand.name}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
            >
              {/* Brand Mini Gradient Header */}
              <div
                className={`px-5 py-4 bg-gradient-to-r ${brand.heroGradient} text-white flex items-center justify-between gap-2`}
              >
                <BrandMark brand={brand.name} className="text-base text-white" />
                <span className="px-2 py-0.5 rounded-md bg-white/18 text-[10px] font-bold tabular-nums">
                  {count} {count === 1 ? 'Product' : 'Products'}
                </span>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-1.5">
                  <p className="font-display text-sm font-extrabold text-slate-900">
                    {brand.tagline}
                  </p>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed">
                    {brand.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500">
                    <span
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: brand.accentColor || '#1D4ED8' }}
                    />
                    <span className="truncate">{brand.founded}</span>
                  </span>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditForm(brand)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-[#F4F8FF] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    <a
                      href={`/?brand=${encodeURIComponent(brand.name)}`}
                      title={`Open ${brand.name} Storefront`}
                      className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#1D4ED8] flex items-center justify-center transition-colors"
                    >
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </a>
                    {!isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => onDeleteBrand(brand.name)}
                        aria-label={`Delete ${brand.name}`}
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredBrands.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <Store className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
          <p className="text-sm font-bold text-slate-900">No matching brands</p>
          <p className="text-xs text-slate-500 mt-1">
            Try a different search or click Add New Brand above.
          </p>
        </div>
      )}
    </div>
  );
};
