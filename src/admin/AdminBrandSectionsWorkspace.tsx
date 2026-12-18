import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  FolderTree,
  Grid2x2,
  ImagePlus,
  Layers,
  LayoutGrid,
  Link2,
  Pencil,
  Plus,
  Sparkles,
  Store,
  Tag,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  BrandInfo,
  BrandName,
  BrandSectionBanner,
  BrandSectionPlacement,
  BrandSectionStyle,
  BrandSectionTargetType,
  BrandSectionTheme,
  CategoryInfo,
  CategorySlug,
  CustomBrandSection,
  Product,
} from '../types/marketplace';
import { BrandMark } from '../components/BrandMark';
import {
  BrandSpotlightSection,
  getProductsForCustomSection,
  resolveDisplayMode,
} from '../components/BrandSpotlightSection';
import { CustomSelect } from '../components/CustomSelect';
import { ResilientImage } from '../components/ResilientImage';
import { CURATED_STUDIO_IMAGES } from './AdminProductsWorkspace';
import { uploadImageFileToCloudinary } from '../utils/cloudinaryMedia';
import { resolveBrandSignaturePalette } from '../utils/brandThemes';

interface AdminBrandSectionsWorkspaceProps {
  brandSections: CustomBrandSection[];
  brands: BrandInfo[];
  categories: CategoryInfo[];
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
    desc: 'Uses the signature color & design of the chosen Brand / Category (or custom color)',
    swatchClass: 'text-white',
  },
  {
    value: 'alabaster',
    label: 'Crisp White',
    desc: 'White showroom pegboard canvas with Royal Blue highlights',
    swatchClass: 'bg-white text-[#1D4ED8] ring-1 ring-blue-200',
  },
  {
    value: 'royal',
    label: 'Royal Blue',
    desc: 'Rich Royal Blue backdrop with crisp white product cards',
    swatchClass: 'bg-[#1D4ED8] text-white',
  },
  {
    value: 'obsidian',
    label: 'Deep Navy',
    desc: 'Midnight Sapphire backdrop with crisp white cards',
    swatchClass: 'bg-[#0B1F4D] text-white',
  },
];

const DISPLAY_STYLE_OPTIONS: {
  value: 'pegboard-wall' | 'shelf-table' | 'classic-grid';
  label: string;
  shortLabel: string;
  desc: string;
}[] = [
  {
    value: 'pegboard-wall',
    label: 'Pegboard Hook Wall',
    shortLabel: 'Pegboard Wall',
    desc: 'Perforated showroom wall with hanging product hooks',
  },
  {
    value: 'shelf-table',
    label: 'Showroom Table',
    shortLabel: 'Showroom Table',
    desc: 'Clean display table pedestals & shelf ledges',
  },
  {
    value: 'classic-grid',
    label: 'Classic 2-Col Grid',
    shortLabel: 'Classic Grid',
    desc: 'Large 2-per-row editorial showcase cards',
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
  categories,
  allProducts,
  onSaveSection,
  onToggleSectionActive,
  onMoveSection,
  onDeleteSection,
  onViewLiveHome,
}) => {
  const initialBrand = brands[0]?.name || 'Apple';
  const initialCategory = categories[0]?.slug || 'phones';
  const initialSubCategory = categories[0]?.subCategories?.[0]?.slug || '';

  const inStockProducts = useMemo(
    () => allProducts.filter((p) => p.inStock && p.stockCount > 0),
    [allProducts]
  );

  const getDefaultBannerForTarget = (
    targetType: BrandSectionTargetType,
    brandName: BrandName,
    catSlug?: CategorySlug,
    subSlug?: string
  ): BrandSectionBanner => {
    const catObj = categories.find((c) => c.slug === catSlug);
    const subObj = catObj?.subCategories?.find((s) => s.slug === subSlug);

    if (targetType === 'sub-category' && catObj && subObj) {
      const firstProd = inStockProducts.find(
        (p) =>
          p.category === catSlug &&
          (p.subCategory || '').toLowerCase() === subObj.slug.toLowerCase()
      );
      return {
        id: `bnr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        image:
          subObj.image ||
          firstProd?.image ||
          catObj.image ||
          CURATED_STUDIO_IMAGES[0]?.src ||
          '/src/assets/images/hero_flagship_laptop_1794782507500.jpg',
        kicker: `${catObj.name} · ${subObj.name}`,
        headline: `${subObj.name} Collection`,
        subtext:
          catObj.subtitle ||
          `Browse every verified ${subObj.name} item in stock on our showroom wall.`,
      };
    }

    if (targetType === 'category' && catObj) {
      const firstProd = inStockProducts.find((p) => p.category === catSlug);
      return {
        id: `bnr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        image:
          catObj.image ||
          firstProd?.image ||
          CURATED_STUDIO_IMAGES[0]?.src ||
          '/src/assets/images/hero_flagship_laptop_1794782507500.jpg',
        kicker: `${catObj.name} Department`,
        headline: `${catObj.name} Showroom`,
        subtext:
          catObj.subtitle || `Explore all verified ${catObj.name} products ready for delivery.`,
      };
    }

    const firstProd = inStockProducts.find((p) => p.brand === brandName);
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
  const [targetType, setTargetType] = useState<BrandSectionTargetType>('brand');
  const [secBrand, setSecBrand] = useState<BrandName>(initialBrand);
  const [secCategorySlug, setSecCategorySlug] = useState<CategorySlug>(initialCategory);
  const [secSubCategorySlug, setSecSubCategorySlug] = useState<string>(initialSubCategory);

  const [secTitle, setSecTitle] = useState(`${initialBrand} Official Collection`);
  const [secSubtitle, setSecSubtitle] = useState(
    () => brands.find((b) => b.name === initialBrand)?.tagline || ''
  );
  const [secCtaLabel, setSecCtaLabel] = useState(`Visit ${initialBrand} Store`);
  const [secDisplayStyle, setSecDisplayStyle] = useState<
    'pegboard-wall' | 'shelf-table' | 'classic-grid'
  >('pegboard-wall');
  const [secTheme, setSecTheme] = useState<BrandSectionTheme>('alabaster');
  const [secCustomColor, setSecCustomColor] = useState<string>('');
  const [secPlacement, setSecPlacement] = useState<BrandSectionPlacement>('after-brands');
  const [banners, setBanners] = useState<BrandSectionBanner[]>(() => [
    getDefaultBannerForTarget('brand', initialBrand),
  ]);
  const [bannerUrlInput, setBannerUrlInput] = useState('');
  const [showStudioPicker, setShowStudioPicker] = useState(false);
  const [publishedBannerMsg, setPublishedBannerMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeCategoryObj = useMemo(
    () => categories.find((c) => c.slug === secCategorySlug) || categories[0],
    [categories, secCategorySlug]
  );

  const activeSubCategories = useMemo(
    () => activeCategoryObj?.subCategories || [],
    [activeCategoryObj]
  );

  const activeSubCategoryObj = useMemo(
    () => activeSubCategories.find((s) => s.slug === secSubCategorySlug),
    [activeSubCategories, secSubCategorySlug]
  );

  const availableBrandCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of inStockProducts) {
      map[p.brand] = (map[p.brand] || 0) + 1;
    }
    return map;
  }, [inStockProducts]);

  const availableCategoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of inStockProducts) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [inStockProducts]);

  const availableSubCategoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of inStockProducts) {
      if (p.subCategory) {
        const key = `${p.category}::${p.subCategory.toLowerCase()}`;
        map[key] = (map[key] || 0) + 1;
      }
    }
    return map;
  }, [inStockProducts]);

  const targetDisplayLabel = useMemo(() => {
    if (targetType === 'sub-category') {
      return activeSubCategoryObj?.name || secSubCategorySlug || 'Sub-Category';
    }
    if (targetType === 'category') {
      return activeCategoryObj?.name || secCategorySlug;
    }
    return secBrand;
  }, [targetType, activeSubCategoryObj, secSubCategorySlug, activeCategoryObj, secCategorySlug, secBrand]);

  const selectedTargetProducts = useMemo(() => {
    if (targetType === 'sub-category') {
      if (!secCategorySlug || !secSubCategorySlug) return [];
      const subLower = secSubCategorySlug.toLowerCase();
      return inStockProducts.filter(
        (p) => p.category === secCategorySlug && (p.subCategory || '').toLowerCase() === subLower
      );
    }
    if (targetType === 'category') {
      return inStockProducts.filter((p) => p.category === secCategorySlug);
    }
    return inStockProducts.filter((p) => p.brand === secBrand);
  }, [inStockProducts, targetType, secBrand, secCategorySlug, secSubCategorySlug]);

  // Combine matching target product photos + category/sub-category covers + studio images
  const quickBannerChoices = useMemo(() => {
    const list: { label: string; url: string }[] = [];
    const seen = new Set<string>();
    const add = (label: string, url?: string) => {
      if (url && !seen.has(url)) {
        seen.add(url);
        list.push({ label, url });
      }
    };
    if (targetType === 'sub-category' && activeSubCategoryObj?.image) {
      add(`${activeSubCategoryObj.name} Cover`, activeSubCategoryObj.image);
    }
    if ((targetType === 'category' || targetType === 'sub-category') && activeCategoryObj?.image) {
      add(`${activeCategoryObj.name} Cover`, activeCategoryObj.image);
    }
    for (const p of selectedTargetProducts) {
      add(p.name, p.image);
    }
    for (const preset of CURATED_STUDIO_IMAGES) {
      add(preset.label, preset.src);
    }
    return list;
  }, [selectedTargetProducts, targetType, activeCategoryObj, activeSubCategoryObj]);

  const activeBrandObj = useMemo(
    () => brands.find((b) => b.name === secBrand),
    [brands, secBrand]
  );

  const activePalette = useMemo(
    () =>
      resolveBrandSignaturePalette(targetDisplayLabel, {
        customSectionColor: secCustomColor,
        brandAccentColor: targetType === 'brand' ? activeBrandObj?.accentColor : undefined,
      }),
    [targetDisplayLabel, secCustomColor, targetType, activeBrandObj?.accentColor]
  );

  const applyDefaultsForTarget = (
    nextType: BrandSectionTargetType,
    nextBrand: BrandName,
    nextCatSlug: CategorySlug,
    nextSubSlug: string
  ) => {
    if (editingId) return;
    const catObj = categories.find((c) => c.slug === nextCatSlug);
    const subObj = catObj?.subCategories?.find((s) => s.slug === nextSubSlug);

    if (nextType === 'sub-category' && catObj) {
      const subName = subObj?.name || nextSubSlug || 'Sub-Category';
      setSecTitle(`${subName} Showcase`);
      setSecSubtitle(catObj.subtitle || `Every verified ${subName} product in stock.`);
      setSecCtaLabel(`Explore ${subName}`);
      setBanners([getDefaultBannerForTarget('sub-category', nextBrand, nextCatSlug, nextSubSlug)]);
      return;
    }

    if (nextType === 'category' && catObj) {
      setSecTitle(`${catObj.name} Showroom`);
      setSecSubtitle(catObj.subtitle || `Shop all verified ${catObj.name} products in stock.`);
      setSecCtaLabel(`Explore ${catObj.name}`);
      setBanners([getDefaultBannerForTarget('category', nextBrand, nextCatSlug)]);
      return;
    }

    const info = brands.find((b) => b.name === nextBrand);
    setSecTitle(`${nextBrand} Official Collection`);
    setSecSubtitle(info?.tagline || info?.description || `Shop all verified ${nextBrand} items.`);
    setSecCtaLabel(`Visit ${nextBrand} Store`);
    setBanners([getDefaultBannerForTarget('brand', nextBrand)]);
  };

  const handleSwitchTargetType = (nextType: BrandSectionTargetType) => {
    setTargetType(nextType);
    if (nextType === 'sub-category') {
      // Auto-select the first category that actually has sub-categories if current has none
      let catSlug = secCategorySlug;
      let subSlug = secSubCategorySlug;
      const currentCat = categories.find((c) => c.slug === catSlug);
      if (!currentCat?.subCategories?.length) {
        const withSubs = categories.find((c) => c.subCategories && c.subCategories.length > 0);
        if (withSubs) {
          catSlug = withSubs.slug;
          subSlug = withSubs.subCategories![0].slug;
          setSecCategorySlug(catSlug);
          setSecSubCategorySlug(subSlug);
        }
      } else if (!currentCat.subCategories.some((s) => s.slug === subSlug)) {
        subSlug = currentCat.subCategories[0].slug;
        setSecSubCategorySlug(subSlug);
      }
      applyDefaultsForTarget('sub-category', secBrand, catSlug, subSlug);
    } else if (nextType === 'category') {
      applyDefaultsForTarget('category', secBrand, secCategorySlug, '');
    } else {
      applyDefaultsForTarget('brand', secBrand, secCategorySlug, '');
    }
  };

  const handleSelectBrand = (brand: BrandName) => {
    setSecBrand(brand);
    if (!editingId) {
      setSecCustomColor('');
    }
    applyDefaultsForTarget('brand', brand, secCategorySlug, secSubCategorySlug);
  };

  const handleSelectCategory = (slug: CategorySlug) => {
    setSecCategorySlug(slug);
    const cat = categories.find((c) => c.slug === slug);
    const firstSub = cat?.subCategories?.[0]?.slug || '';
    if (targetType === 'sub-category') {
      setSecSubCategorySlug(firstSub);
      applyDefaultsForTarget('sub-category', secBrand, slug, firstSub);
    } else {
      applyDefaultsForTarget('category', secBrand, slug, '');
    }
  };

  const handleSelectSubCategory = (subSlug: string) => {
    setSecSubCategorySlug(subSlug);
    applyDefaultsForTarget('sub-category', secBrand, secCategorySlug, subSlug);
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
          kicker: `${targetDisplayLabel} Showcase`,
          headline: secTitle.trim() || `${targetDisplayLabel} Collection`,
          subtext: secSubtitle.trim() || `Explore every verified ${targetDisplayLabel} product.`,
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
        kicker: `${targetDisplayLabel} Showcase`,
        headline: secTitle.trim() || `${targetDisplayLabel} Collection`,
        subtext: secSubtitle.trim() || `Explore every verified ${targetDisplayLabel} product.`,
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
        kicker: `${targetDisplayLabel} Showcase`,
        headline: secTitle.trim() || `${targetDisplayLabel} · ${label}`,
        subtext: secSubtitle.trim() || `Explore every verified ${targetDisplayLabel} product.`,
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
    const tType = sec.targetType || 'brand';
    setEditingId(sec.id);
    setTargetType(tType);
    setSecBrand(sec.brand || initialBrand);
    if (sec.categorySlug) setSecCategorySlug(sec.categorySlug);
    if (sec.subCategorySlug) setSecSubCategorySlug(sec.subCategorySlug);
    setSecTitle(sec.title);
    setSecSubtitle(sec.subtitle);
    setSecCtaLabel(sec.ctaLabel || '');
    setSecDisplayStyle(resolveDisplayMode(sec.layoutStyle));
    setSecTheme(sec.accentTheme || 'brand-native');
    setSecCustomColor(sec.customColor || '');
    setSecPlacement(sec.placement || 'after-brands');
    setBanners(
      sec.banners && sec.banners.length > 0
        ? sec.banners
        : [getDefaultBannerForTarget(tType, sec.brand, sec.categorySlug, sec.subCategorySlug)]
    );
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelEdit = () => {
    setEditingId(null);
    setTargetType('brand');
    setSecBrand(initialBrand);
    setSecCategorySlug(initialCategory);
    setSecSubCategorySlug(initialSubCategory);
    setSecDisplayStyle('pegboard-wall');
    setSecTheme('alabaster');
    setSecCustomColor('');
    setSecPlacement('after-brands');
    const info = brands.find((b) => b.name === initialBrand);
    setSecTitle(`${initialBrand} Official Collection`);
    setSecSubtitle(info?.tagline || '');
    setSecCtaLabel(`Visit ${initialBrand} Store`);
    setBanners([getDefaultBannerForTarget('brand', initialBrand)]);
  };

  const previewSectionObject: CustomBrandSection = useMemo(
    () => ({
      id: editingId || 'preview-home-section',
      targetType,
      brand: secBrand,
      categorySlug: targetType !== 'brand' ? secCategorySlug : undefined,
      subCategorySlug: targetType === 'sub-category' ? secSubCategorySlug : undefined,
      subCategoryName:
        targetType === 'sub-category'
          ? activeSubCategoryObj?.name || secSubCategorySlug
          : undefined,
      title: secTitle.trim() || `${targetDisplayLabel} Collection`,
      subtitle:
        secSubtitle.trim() || `Shop every verified ${targetDisplayLabel} item in stock.`,
      banners:
        banners.length > 0
          ? banners
          : [getDefaultBannerForTarget(targetType, secBrand, secCategorySlug, secSubCategorySlug)],
      ctaLabel:
        secCtaLabel.trim() ||
        (targetType === 'brand'
          ? `Visit ${secBrand} Store`
          : `Explore ${targetDisplayLabel}`),
      active: true,
      layoutStyle: secDisplayStyle as BrandSectionStyle,
      accentTheme: secTheme,
      customColor: secCustomColor.trim() || undefined,
      placement: secPlacement,
      createdAt: Date.now(),
    }),
    [
      editingId,
      targetType,
      secBrand,
      secCategorySlug,
      secSubCategorySlug,
      activeSubCategoryObj,
      targetDisplayLabel,
      secTitle,
      secSubtitle,
      banners,
      secCtaLabel,
      secDisplayStyle,
      secTheme,
      secCustomColor,
      secPlacement,
    ]
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (targetType === 'sub-category' && !secSubCategorySlug) {
      return;
    }

    const isEdit = Boolean(editingId);
    const existing = editingId ? brandSections.find((s) => s.id === editingId) : undefined;
    const saved: CustomBrandSection = {
      id: editingId || `hsec-${Date.now()}`,
      targetType,
      brand: secBrand,
      categorySlug: targetType !== 'brand' ? secCategorySlug : undefined,
      subCategorySlug: targetType === 'sub-category' ? secSubCategorySlug : undefined,
      subCategoryName:
        targetType === 'sub-category'
          ? activeSubCategoryObj?.name || secSubCategorySlug
          : undefined,
      title: secTitle.trim() || `${targetDisplayLabel} Collection`,
      subtitle:
        secSubtitle.trim() || `Every verified product curated under ${targetDisplayLabel}.`,
      banners:
        banners.length > 0
          ? banners
          : [getDefaultBannerForTarget(targetType, secBrand, secCategorySlug, secSubCategorySlug)],
      ctaLabel:
        secCtaLabel.trim() ||
        (targetType === 'brand'
          ? `Visit ${secBrand} Store`
          : `Explore ${targetDisplayLabel}`),
      active: existing ? existing.active !== false : true,
      layoutStyle: secDisplayStyle,
      accentTheme: secTheme,
      customColor: secCustomColor.trim() || undefined,
      placement: secPlacement,
      createdAt: existing?.createdAt || Date.now(),
    };

    const styleLabel =
      DISPLAY_STYLE_OPTIONS.find((o) => o.value === secDisplayStyle)?.shortLabel || 'Pegboard Wall';

    onSaveSection(saved, isEdit);
    setPublishedBannerMsg(
      isEdit
        ? `Updated "${saved.title}" (${targetDisplayLabel} · ${styleLabel} · ${selectedTargetProducts.length} products).`
        : `"${saved.title}" is now live on the Home page with ${selectedTargetProducts.length} ${targetDisplayLabel} products on a ${styleLabel}!`
    );
    if (isEdit) {
      setEditingId(null);
    }
    window.setTimeout(() => setPublishedBannerMsg(null), 5000);
  };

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
        {/* LEFT COLUMN: HOME SECTION BUILDER (BRAND / CATEGORY / SUB-CATEGORY) */}
        <form
          onSubmit={handleSubmit}
          className="xl:col-span-5 bg-white rounded-2xl border border-blue-100 p-5 sm:p-6 space-y-6 shadow-[0_12px_32px_-24px_rgba(29,78,216,0.22)]"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {editingId ? `Edit ${targetDisplayLabel} Section` : 'Build Home Showcase Section'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                Choose a <strong>Brand</strong>, <strong>Category</strong>, or{' '}
                <strong>Sub-Category</strong> and display every product inside it on a clean{' '}
                <strong>Pegboard Hook Wall</strong> or <strong>Showroom Table</strong>.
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

          {/* STEP 1: CHOOSE SECTION SOURCE (BRAND / CATEGORY / SUB-CATEGORY) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-bold text-slate-800">1. Choose Section Source</label>
              <span className="text-[11px] font-semibold text-[#1D4ED8] tabular-nums">
                {selectedTargetProducts.length}{' '}
                {selectedTargetProducts.length === 1 ? 'product' : 'products'} matched
              </span>
            </div>

            {/* Target Type Pill Switcher */}
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-[#F4F8FF] border border-blue-100">
              {(
                [
                  { id: 'brand', label: 'Brand', icon: Store },
                  { id: 'category', label: 'Category', icon: Layers },
                  { id: 'sub-category', label: 'Sub-Category', icon: FolderTree },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = targetType === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSwitchTargetType(id)}
                    className={`h-9 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                      active
                        ? 'bg-[#1D4ED8] text-white shadow-xs'
                        : 'text-slate-600 hover:text-[#1D4ED8] hover:bg-white/70'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* SOURCE PICKER A: BRAND */}
            {targetType === 'brand' && (
              <div className="grid grid-cols-3 gap-2">
                {brands.map((b) => {
                  const active = secBrand === b.name;
                  const count = availableBrandCounts[b.name] || 0;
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
                        {count} {count === 1 ? 'item' : 'items'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* SOURCE PICKER B: CATEGORY */}
            {targetType === 'category' && (
              <div className="grid grid-cols-2 gap-2">
                {categories.map((cat) => {
                  const active = secCategorySlug === cat.slug;
                  const count = availableCategoryCounts[cat.slug] || 0;
                  return (
                    <button
                      key={cat.slug}
                      type="button"
                      onClick={() => handleSelectCategory(cat.slug)}
                      className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                        active
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-sm'
                          : 'bg-[#F4F8FF] border-blue-100 text-slate-800 hover:border-[#1D4ED8]/50'
                      }`}
                    >
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-white shrink-0 ring-1 ring-black/10">
                        <ResilientImage
                          src={cat.image}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold truncate">{cat.name}</p>
                        <p
                          className={`text-[10px] font-semibold tabular-nums ${
                            active ? 'text-blue-100' : 'text-slate-500'
                          }`}
                        >
                          {count} {count === 1 ? 'item' : 'items'}
                          {cat.subCategories?.length
                            ? ` · ${cat.subCategories.length} subs`
                            : ''}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* SOURCE PICKER C: SUB-CATEGORY */}
            {targetType === 'sub-category' && (
              <div className="space-y-3 rounded-2xl bg-[#F4F8FF]/70 border border-blue-100 p-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                    Parent Category
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => {
                      const active = secCategorySlug === cat.slug;
                      const subCount = cat.subCategories?.length || 0;
                      return (
                        <button
                          key={cat.slug}
                          type="button"
                          onClick={() => handleSelectCategory(cat.slug)}
                          className={`px-2.5 h-8 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            active
                              ? 'bg-[#1D4ED8] text-white shadow-xs'
                              : 'bg-white border border-blue-100 text-slate-700 hover:border-[#1D4ED8]'
                          }`}
                        >
                          {cat.name} ({subCount})
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-600 mb-1.5">
                    Pick Sub-Category under {activeCategoryObj?.name}
                  </label>
                  {activeSubCategories.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-blue-200 bg-white p-3 text-[11px] text-slate-500">
                      No sub-categories found under <strong>{activeCategoryObj?.name}</strong> yet.
                      Add sub-categories in the <strong>Categories</strong> tab first.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 gap-2">
                      {activeSubCategories.map((sub) => {
                        const active = secSubCategorySlug === sub.slug;
                        const count =
                          availableSubCategoryCounts[
                            `${secCategorySlug}::${sub.slug.toLowerCase()}`
                          ] || 0;
                        return (
                          <button
                            key={sub.slug}
                            type="button"
                            onClick={() => handleSelectSubCategory(sub.slug)}
                            className={`p-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                              active
                                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-sm'
                                : 'bg-white border-blue-100 text-slate-800 hover:border-[#1D4ED8]/50'
                            }`}
                          >
                            <div className="w-9 h-9 rounded-lg overflow-hidden bg-[#F4F8FF] shrink-0 flex items-center justify-center ring-1 ring-black/10">
                              {sub.image ? (
                                <ResilientImage
                                  src={sub.image}
                                  alt={sub.name}
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <Tag
                                  className={`w-4 h-4 ${
                                    active ? 'text-[#1D4ED8]' : 'text-slate-400'
                                  }`}
                                />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-extrabold truncate">{sub.name}</p>
                              <p
                                className={`text-[10px] font-semibold tabular-nums ${
                                  active ? 'text-blue-100' : 'text-slate-500'
                                }`}
                              >
                                {count} {count === 1 ? 'product' : 'products'}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* STEP 2: SECTION BANNER(S) */}
          <div className="space-y-3 pt-4 border-t border-blue-100">
            <div className="flex items-center justify-between gap-2">
              <div>
                <label className="block text-xs font-bold text-slate-800">
                  2. Section Banner(s)
                </label>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Add 1 wide banner or multiple banners for an automatic banner slider.
                </p>
              </div>
              <span className="text-[11px] font-bold text-[#1D4ED8] tabular-nums shrink-0">
                {banners.length} {banners.length === 1 ? 'banner' : 'banners'}
              </span>
            </div>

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

            {showStudioPicker && (
              <div className="p-3 rounded-2xl bg-[#F4F8FF] border border-blue-100 space-y-2">
                <p className="text-[11px] font-bold text-slate-600">
                  Click any {targetDisplayLabel} or studio image to add it:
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
                          {bnr.headline || secTitle || `${targetDisplayLabel} Showcase`}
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
                        placeholder={`Kicker (e.g. ${targetDisplayLabel})`}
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

          {/* STEP 3: DISPLAY STAND STYLE, TITLE, THEME & PLACEMENT */}
          <div className="space-y-4 pt-4 border-t border-blue-100">
            <label className="block text-xs font-bold text-slate-800">
              3. Product Display Stand, Title &amp; Placement
            </label>

            {/* Product Display Style Picker */}
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                Product Display Style
              </label>
              <div className="grid grid-cols-3 gap-2">
                {DISPLAY_STYLE_OPTIONS.map((opt) => {
                  const active = secDisplayStyle === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSecDisplayStyle(opt.value)}
                      className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer flex flex-col gap-1 ${
                        active
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-sm'
                          : 'bg-[#F4F8FF] border-blue-100 text-slate-800 hover:border-[#1D4ED8]/50'
                      }`}
                    >
                      <div className="flex items-center gap-1.5">
                        {opt.value === 'pegboard-wall' ? (
                          <LayoutGrid className="w-3.5 h-3.5 shrink-0" />
                        ) : opt.value === 'shelf-table' ? (
                          <Layers className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Grid2x2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="text-[11px] font-extrabold leading-tight">
                          {opt.shortLabel}
                        </span>
                      </div>
                      <p
                        className={`text-[10px] leading-snug ${
                          active ? 'text-blue-100' : 'text-slate-500'
                        }`}
                      >
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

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
                  placeholder={`${targetDisplayLabel} Collection`}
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
                  placeholder={`Explore ${targetDisplayLabel}`}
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
                placeholder="Short description for this section..."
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
                                background: `linear-gradient(135deg, ${activePalette.darkHex}, ${activePalette.primaryHex})`,
                              }
                            : undefined
                        }
                        className={`h-9 rounded-xl text-[10px] font-bold transition-all cursor-pointer flex items-center justify-center px-1.5 ${
                          t.swatchClass
                        } ${
                          active ? 'ring-2 ring-offset-2 ring-[#1D4ED8]' : 'opacity-80 hover:opacity-100'
                        }`}
                      >
                        {isNative ? activePalette.designLabel.split(' ')[0] + ' Color' : t.label}
                      </button>
                    );
                  })}
                </div>
                {secTheme === 'brand-native' && (
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-xl bg-[#F4F8FF] border border-blue-100 px-3 py-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        style={{ backgroundColor: activePalette.primaryHex }}
                        className="w-4 h-4 rounded-full shrink-0 ring-1 ring-black/10"
                      />
                      <span className="text-[11px] font-semibold text-slate-700 truncate">
                        {activePalette.designLabel}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <label className="text-[10px] font-bold text-slate-500 cursor-pointer flex items-center gap-1">
                        <span>Custom:</span>
                        <input
                          type="color"
                          value={secCustomColor || activePalette.primaryHex}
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
            disabled={targetType === 'sub-category' && !secSubCategorySlug}
            className="w-full h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-45 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm shadow-blue-500/20"
          >
            <Layers className="w-4 h-4" />
            <span>
              {editingId
                ? `Save Changes to ${targetDisplayLabel} Section`
                : `Publish ${targetDisplayLabel} Section (${selectedTargetProducts.length} Products)`}
            </span>
          </button>
        </form>

        {/* RIGHT COLUMN: LIVE HOME PREVIEW + PUBLISHED SECTIONS LIST */}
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
                {DISPLAY_STYLE_OPTIONS.find((o) => o.value === secDisplayStyle)?.shortLabel} ·{' '}
                {selectedTargetProducts.length} {targetDisplayLabel} items
              </span>
            </div>

            <div className="rounded-2xl overflow-hidden border border-blue-100">
              <BrandSpotlightSection
                section={previewSectionObject}
                brands={brands}
                categories={categories}
                brandProducts={selectedTargetProducts}
                wishlistIds={[]}
                justAddedId={null}
                onAddToCart={() => {}}
                onToggleWishlist={() => {}}
                onOpenProduct={() => {}}
                onQuickView={() => {}}
                onSelectBrandPage={() => {}}
                onSelectCategoryPage={() => {}}
                compactPreview
              />
            </div>
          </div>

          {/* PUBLISHED HOME SECTIONS MANAGER */}
          <div className="bg-white rounded-2xl border border-blue-100 overflow-hidden shadow-[0_12px_32px_-24px_rgba(29,78,216,0.22)]">
            <div className="px-5 py-4 border-b border-blue-100 flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-extrabold text-slate-900">
                  Published Home Sections ({brandSections.length})
                </h3>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Manage Brand, Category, and Sub-Category sections shown live on the Home page.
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
                No Home sections published yet. Pick a Brand, Category, or Sub-Category on the left
                to publish a Pegboard Wall or Showroom Table section.
              </div>
            ) : (
              <div className="divide-y divide-blue-100/80">
                {brandSections.map((sec, idx) => {
                  const isActive = sec.active !== false;
                  const sType = sec.targetType || 'brand';
                  const matchedCount = getProductsForCustomSection(sec, inStockProducts).length;
                  const bannerCount = sec.banners?.length || 1;
                  const styleBadge =
                    DISPLAY_STYLE_OPTIONS.find((o) => o.value === resolveDisplayMode(sec.layoutStyle))
                      ?.shortLabel || 'Pegboard Wall';

                  const catMatch = sec.categorySlug
                    ? categories.find((c) => c.slug === sec.categorySlug)
                    : undefined;
                  const subMatch =
                    catMatch && sec.subCategorySlug
                      ? catMatch.subCategories?.find((s) => s.slug === sec.subCategorySlug)
                      : undefined;

                  const sourceLabel =
                    sType === 'sub-category'
                      ? `${catMatch?.name || sec.categorySlug} › ${sec.subCategoryName || subMatch?.name || sec.subCategorySlug}`
                      : sType === 'category'
                        ? catMatch?.name || sec.categorySlug || 'Category'
                        : sec.brand;

                  const thumb =
                    sec.banners?.[0]?.image ||
                    subMatch?.image ||
                    catMatch?.image ||
                    getProductsForCustomSection(sec, inStockProducts)[0]?.image ||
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
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-display text-sm font-extrabold text-slate-900 truncate">
                              {sec.title}
                            </p>
                            <span
                              className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                sType === 'sub-category'
                                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                                  : sType === 'category'
                                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                                    : 'bg-blue-50 text-[#1D4ED8] ring-1 ring-blue-200'
                              }`}
                            >
                              {sType === 'sub-category'
                                ? 'Sub-Category'
                                : sType === 'category'
                                  ? 'Category'
                                  : 'Brand'}
                            </span>
                            {!isActive && (
                              <span className="text-[10px] font-bold text-slate-500">
                                (Hidden)
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums truncate">
                            {sourceLabel} · {styleBadge} · {bannerCount}{' '}
                            {bannerCount === 1 ? 'banner' : 'banners'} · {matchedCount} products ·{' '}
                            {PLACEMENT_LABELS[sec.placement]}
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
