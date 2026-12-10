import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Edit3,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORIES as DEFAULT_CATEGORIES } from '../data/marketplace';
import { CategoryInfo, Product, SubCategoryInfo } from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { CURATED_STUDIO_IMAGES } from './AdminProductsWorkspace';
import { uploadImageFileToCloudinary } from '../utils/cloudinaryMedia';

interface AdminCategoriesWorkspaceProps {
  categories: CategoryInfo[];
  allProducts: Product[];
  onSaveCategory: (category: CategoryInfo, originalSlug?: string) => void;
  onDeleteCategory: (slug: string) => void;
  initialMode?: 'list' | 'create' | 'edit';
  initialEditSlug?: string | null;
  focusSubCategories?: boolean;
  returnToProductContext?: {
    productName?: string;
    mode: 'category' | 'subcategory';
  } | null;
  onReturnToProduct?: (savedCategorySlug?: string, latestSubCategorySlug?: string) => void;
}

const DEFAULT_CATEGORY_SLUGS = new Set(DEFAULT_CATEGORIES.map((c) => c.slug));

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function getSuggestedSubCategories(categoryNameOrSlug: string): { name: string; subtitle: string }[] {
  const hay = categoryNameOrSlug.toLowerCase();
  if (/phone|mobile|iphone|galaxy|tablet|part/.test(hay)) {
    return [
      { name: 'Smartphones', subtitle: 'Flagship Factory-Unlocked Phones' },
      { name: 'Screens & LCDs', subtitle: 'Original OLED, AMOLED & Touch Digitizers' },
      { name: 'Batteries & Chargers', subtitle: 'Replacement Cells, GaN Bricks & Cables' },
      { name: 'Charging Ports & Flex', subtitle: 'Dock Connectors, Mic & Power Flex Cables' },
      { name: 'Back Glass & Housing', subtitle: 'Frames, Rear Glass & Sim Trays' },
      { name: 'Camera Modules', subtitle: 'Front & Rear Original Lens Assemblies' },
      { name: 'Cases & Tempered Glass', subtitle: 'Screen Protectors & Shockproof Covers' },
      { name: 'Tablets & Stylus', subtitle: 'Pro Tablets & Pens' },
    ];
  }
  if (/laptop|computer|pc|desktop|macbook|monitor/.test(hay)) {
    return [
      { name: 'Laptops & Ultrabooks', subtitle: 'MacBooks, ThinkPads & Pro Workstations' },
      { name: 'Monitors & Displays', subtitle: '4K, QD-OLED & Curved Hubs' },
      { name: 'Laptop Screens & Panels', subtitle: 'Replacement FHD/OLED Laptop Displays' },
      { name: 'RAM, SSD & PC Parts', subtitle: 'Memory, NVMe Drives & Internal Parts' },
      { name: 'Laptop Batteries & Chargers', subtitle: 'Original Chargers & Internal Cells' },
      { name: 'Keyboards & Mice', subtitle: 'Mechanical Keyboards & Precision Mice' },
    ];
  }
  if (/audio|headphone|earbud|speaker|sound|music|mic/.test(hay)) {
    return [
      { name: 'Over-Ear Headphones', subtitle: 'ANC & Studio Reference Cans' },
      { name: 'Wireless Earbuds', subtitle: 'True Wireless Noise-Canceling Buds' },
      { name: 'Portable Speakers', subtitle: 'Waterproof Bluetooth & Party Sound' },
      { name: 'Studio Mics & DACs', subtitle: 'Broadcast Microphones & Amplifiers' },
      { name: 'Earpads & Audio Cables', subtitle: 'Replacement Cushions, XLR & AUX Cables' },
    ];
  }
  if (/watch|fashion|wearable/.test(hay)) {
    return [
      { name: 'Smartwatches', subtitle: 'Titanium GPS & Dive Wearables' },
      { name: 'Bands & Straps', subtitle: 'Trail Loops, Metal & Silicone Straps' },
      { name: 'Watch Chargers & Glass', subtitle: 'Magnetic Pucks & Sapphire Guards' },
    ];
  }
  if (/home|living|kitchen|light|air/.test(hay)) {
    return [
      { name: 'Air Purifiers', subtitle: 'HEPA 13 Filtration & Replacement Filters' },
      { name: 'Desk & Smart Lighting', subtitle: 'Monitor Lightbars & Ambient Lamps' },
      { name: 'Smart Home Hubs', subtitle: 'Matter, Thread & Room Speakers' },
    ];
  }
  return [
    { name: 'Flagship Devices', subtitle: 'Complete Official Units' },
    { name: 'Screens & Displays', subtitle: 'OLED & LCD Replacement Assemblies' },
    { name: 'Batteries & Power', subtitle: 'Batteries, Chargers & Power Banks' },
    { name: 'Spare Parts & Modules', subtitle: 'Internal Components & Repair Parts' },
    { name: 'Cases & Accessories', subtitle: 'Protection, Cables & Add-Ons' },
  ];
}

export const AdminCategoriesWorkspace: React.FC<AdminCategoriesWorkspaceProps> = ({
  categories,
  allProducts,
  onSaveCategory,
  onDeleteCategory,
  initialMode = 'list',
  initialEditSlug = null,
  focusSubCategories = false,
  returnToProductContext = null,
  onReturnToProduct,
}) => {
  const isReturningToProduct = Boolean(returnToProductContext && onReturnToProduct);

  const initialEditCategory = useMemo(
    () =>
      initialMode === 'edit' && initialEditSlug
        ? categories.find((c) => c.slug === initialEditSlug) || null
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    []
  );

  const [mode, setMode] = useState<'list' | 'form'>(
    initialMode === 'create' || initialEditCategory || isReturningToProduct ? 'form' : 'list'
  );
  const [editingOriginalSlug, setEditingOriginalSlug] = useState<string | null>(
    initialEditCategory ? initialEditCategory.slug : null
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState(initialEditCategory?.name || '');
  const [slug, setSlug] = useState(initialEditCategory?.slug || '');
  const [subtitle, setSubtitle] = useState(initialEditCategory?.subtitle || '');
  const [image, setImage] = useState(
    initialEditCategory?.image || CURATED_STUDIO_IMAGES[0].src
  );
  const [customImageUrl, setCustomImageUrl] = useState('');

  // Sub-Categories Builder State
  const [subCategories, setSubCategories] = useState<SubCategoryInfo[]>(
    () => initialEditCategory?.subCategories || []
  );
  const [newSubName, setNewSubName] = useState('');
  const [newSubSubtitle, setNewSubSubtitle] = useState('');
  const [newSubImage, setNewSubImage] = useState('');
  const [showNewSubPicker, setShowNewSubPicker] = useState(false);
  const [editingSubImageSlug, setEditingSubImageSlug] = useState<string | null>(null);
  const [uploadingSubTarget, setUploadingSubTarget] = useState<string | null>(null);
  const [lastAddedSubSlug, setLastAddedSubSlug] = useState<string | undefined>(undefined);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const subFileInputRef = useRef<HTMLInputElement>(null);
  const subUploadTargetRef = useRef<string>('new');
  const subInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (focusSubCategories && mode === 'form') {
      const timer = window.setTimeout(() => {
        subInputRef.current?.focus();
        subInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 120);
      return () => window.clearTimeout(timer);
    }
  }, [focusSubCategories, mode]);

  const productCountByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of allProducts) {
      map[p.category] = (map[p.category] || 0) + 1;
    }
    return map;
  }, [allProducts]);

  const productCountBySubCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of allProducts) {
      if (p.subCategory) {
        const key = `${p.category}::${p.subCategory}`;
        map[key] = (map[key] || 0) + 1;
      }
    }
    return map;
  }, [allProducts]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.subtitle.toLowerCase().includes(q) ||
        c.slug.toLowerCase().includes(q) ||
        (c.subCategories || []).some((s) => s.name.toLowerCase().includes(q))
    );
  }, [categories, searchQuery]);

  const suggestedSubs = useMemo(
    () => getSuggestedSubCategories(`${name} ${slug}`),
    [name, slug]
  );

  const openCreateForm = () => {
    setEditingOriginalSlug(null);
    setName('');
    setSlug('');
    setSubtitle('');
    setImage(CURATED_STUDIO_IMAGES[0].src);
    setCustomImageUrl('');
    setSubCategories([]);
    setNewSubName('');
    setNewSubSubtitle('');
    setNewSubImage('');
    setShowNewSubPicker(false);
    setEditingSubImageSlug(null);
    setLastAddedSubSlug(undefined);
    setMode('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditForm = (cat: CategoryInfo, focusSubs = false) => {
    setEditingOriginalSlug(cat.slug);
    setName(cat.name);
    setSlug(cat.slug);
    setSubtitle(cat.subtitle);
    setImage(cat.image);
    setCustomImageUrl('');
    setSubCategories(cat.subCategories || []);
    setNewSubName('');
    setNewSubSubtitle('');
    setNewSubImage('');
    setShowNewSubPicker(false);
    setEditingSubImageSlug(null);
    setLastAddedSubSlug(undefined);
    setMode('form');
    if (focusSubs) {
      window.setTimeout(() => {
        subInputRef.current?.focus();
        subInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 100);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleAddSubCategoryItem = (rawName: string, rawSub?: string, rawImage?: string) => {
    const cleanSubName = rawName.trim();
    if (!cleanSubName) return null;
    const subSlug = toSlug(cleanSubName) || `sub-${Date.now()}`;
    const cleanImg = (rawImage || '').trim() || undefined;
    const nextItem: SubCategoryInfo = {
      slug: subSlug,
      name: cleanSubName,
      subtitle: (rawSub || '').trim() || undefined,
      image: cleanImg,
    };
    setSubCategories((prev) => {
      const existsIdx = prev.findIndex(
        (s) => s.slug === subSlug || s.name.toLowerCase() === cleanSubName.toLowerCase()
      );
      if (existsIdx >= 0) {
        const copy = [...prev];
        copy[existsIdx] = {
          ...copy[existsIdx],
          ...nextItem,
          image: cleanImg ?? copy[existsIdx].image,
        };
        return copy;
      }
      return [...prev, nextItem];
    });
    setLastAddedSubSlug(subSlug);
    return nextItem;
  };

  const handleAddSubFromInputs = () => {
    const added = handleAddSubCategoryItem(newSubName, newSubSubtitle, newSubImage);
    if (added) {
      setNewSubName('');
      setNewSubSubtitle('');
      setNewSubImage('');
      setShowNewSubPicker(false);
      subInputRef.current?.focus();
    }
  };

  const handleUpdateSubCategoryImage = (subSlug: string, nextImg: string) => {
    const clean = nextImg.trim() || undefined;
    setSubCategories((prev) =>
      prev.map((s) => (s.slug === subSlug ? { ...s, image: clean } : s))
    );
  };

  const triggerSubImageUpload = (target: 'new' | string) => {
    subUploadTargetRef.current = target;
    subFileInputRef.current?.click();
  };

  const handleUploadSubImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const target = subUploadTargetRef.current;
    setUploadingSubTarget(target);
    setStatusBanner('Uploading sub-category cover image to Cloudinary...');
    try {
      const cloudUrl = await uploadImageFileToCloudinary(file, 'categories');
      if (target === 'new') {
        setNewSubImage(cloudUrl);
      } else {
        handleUpdateSubCategoryImage(target, cloudUrl);
      }
      setStatusBanner('Sub-category cover image saved to Cloudinary CDN!');
    } catch (err) {
      setStatusBanner(
        err instanceof Error ? `Upload failed: ${err.message}` : 'Cloudinary upload failed.'
      );
    } finally {
      setUploadingSubTarget(null);
    }
  };

  const handleMoveSubCategory = (idx: number, dir: -1 | 1) => {
    setSubCategories((prev) => {
      const targetIdx = idx + dir;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return copy;
    });
  };

  const handleRemoveSubCategory = (subSlug: string) => {
    setSubCategories((prev) => prev.filter((s) => s.slug !== subSlug));
    if (lastAddedSubSlug === subSlug) setLastAddedSubSlug(undefined);
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setStatusBanner('Uploading category image to Cloudinary...');
    try {
      const cloudUrl = await uploadImageFileToCloudinary(file, 'categories');
      setImage(cloudUrl);
      setCustomImageUrl('');
      setStatusBanner('Category image saved to Cloudinary CDN!');
    } catch (err) {
      setStatusBanner(
        err instanceof Error ? `Upload failed: ${err.message}` : 'Cloudinary upload failed.'
      );
    }
  };

  const activePreviewImage = customImageUrl.trim() || image;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;

    const finalSlug = editingOriginalSlug
      ? editingOriginalSlug
      : toSlug(slug || cleanName) || `cat-${Date.now()}`;

    // If the admin typed a sub-category name in the input box and immediately clicked OK/Save,
    // automatically include it so they never lose what they just typed!
    let finalSubs = [...subCategories];
    let newestSubSlug = lastAddedSubSlug;
    const pendingSubName = newSubName.trim();
    if (pendingSubName) {
      const pendingSlug = toSlug(pendingSubName) || `sub-${Date.now()}`;
      const pendingItem: SubCategoryInfo = {
        slug: pendingSlug,
        name: pendingSubName,
        subtitle: newSubSubtitle.trim() || undefined,
        image: newSubImage.trim() || undefined,
      };
      const existsIdx = finalSubs.findIndex(
        (s) => s.slug === pendingSlug || s.name.toLowerCase() === pendingSubName.toLowerCase()
      );
      if (existsIdx >= 0) {
        finalSubs[existsIdx] = { ...finalSubs[existsIdx], ...pendingItem };
      } else {
        finalSubs = [...finalSubs, pendingItem];
      }
      newestSubSlug = pendingSlug;
    } else if (!newestSubSlug && finalSubs.length > 0) {
      newestSubSlug = finalSubs[finalSubs.length - 1].slug;
    }

    const saved: CategoryInfo = {
      slug: finalSlug,
      name: cleanName,
      subtitle: subtitle.trim() || `Explore verified ${cleanName} hardware & parts`,
      image: activePreviewImage,
      itemCount: productCountByCategory[finalSlug] || 0,
      subCategories: finalSubs,
    };

    onSaveCategory(saved, editingOriginalSlug || undefined);

    if (isReturningToProduct && onReturnToProduct) {
      onReturnToProduct(saved.slug, newestSubSlug);
      return;
    }

    setStatusBanner(
      editingOriginalSlug
        ? `Updated category "${saved.name}" (${finalSubs.length} sub-${finalSubs.length === 1 ? 'category' : 'categories'})!`
        : `Created category "${saved.name}" — now ready for Products & Storefront!`
    );
    setMode('list');
    setEditingOriginalSlug(null);
    setNewSubName('');
    setNewSubSubtitle('');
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
                {returnToProductContext?.mode === 'subcategory'
                  ? `Instant Sub-Category Setup · ${name || 'Category'}`
                  : 'Instant Category Setup · Product Draft Saved'}
              </p>
              <p className="text-xs sm:text-sm font-bold text-white">
                {returnToProductContext?.mode === 'subcategory'
                  ? `Add your new part or sub-category (e.g. Screens & LCDs, Batteries) below and press OK to return to "${returnToProductContext?.productName || 'your product'}".`
                  : `Create your category (and optional sub-categories) below and press OK to return right where you left off.`}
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
              setEditingOriginalSlug(null);
            }}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{isReturningToProduct ? 'Back to Adding Product' : 'Back to Categories'}</span>
          </button>
          <span className="text-xs font-bold text-slate-500">
            {editingOriginalSlug ? `Editing ${editingOriginalSlug}` : 'Add Store Category'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Category & Sub-Categories Form */}
          <div className="lg:col-span-7 space-y-5">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="font-display text-lg font-extrabold text-slate-900">
                  {editingOriginalSlug ? 'Edit Category' : 'Create a New Category'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Organize products into clean storefront departments with sub-categories &amp; cover art.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editingOriginalSlug) setSlug(toSlug(e.target.value));
                    }}
                    placeholder="e.g. Phones & Parts"
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-bold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Category Slug (URL Key)
                  </label>
                  <input
                    type="text"
                    disabled={Boolean(editingOriginalSlug)}
                    value={slug}
                    onChange={(e) => setSlug(toSlug(e.target.value))}
                    placeholder="e.g. phones-parts"
                    className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 font-mono text-xs font-semibold text-slate-700 disabled:opacity-60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Category Subtitle <span className="text-slate-400 font-normal">(Optional)</span>
                </label>
                <input
                  type="text"
                  value={subtitle}
                  onChange={(e) => setSubtitle(e.target.value)}
                  placeholder="e.g. Flagship Phones, Original Screens, Batteries & Spare Parts"
                  className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              {/* Cover Image Picker & Uploader */}
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>Category Cover Image</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 px-3 h-8 rounded-lg border border-slate-200 bg-[#F4F8FF] hover:bg-blue-50 text-[11px] font-bold text-[#1D4ED8] cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Upload Cover</span>
                  </button>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadImage}
                    className="hidden"
                  />
                </div>

                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                  {CURATED_STUDIO_IMAGES.map((img) => {
                    const selected = !customImageUrl.trim() && image === img.src;
                    return (
                      <button
                        key={img.src}
                        type="button"
                        onClick={() => {
                          setImage(img.src);
                          setCustomImageUrl('');
                        }}
                        title={img.label}
                        className={`relative aspect-square rounded-lg overflow-hidden border transition-all cursor-pointer ${
                          selected
                            ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]'
                            : 'border-slate-200 opacity-85 hover:opacity-100'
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
                  value={customImageUrl}
                  onChange={(e) => setCustomImageUrl(e.target.value)}
                  placeholder="Or paste an external image URL (https://...)"
                  className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            {/* Sub-Categories & Parts Studio Card */}
            <div className="bg-white rounded-2xl border border-blue-200/90 ring-1 ring-blue-100/70 p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <Layers className="w-4 h-4 text-[#1D4ED8]" />
                    <h3 className="font-display text-base font-extrabold text-slate-900">
                      Sub-Categories &amp; Parts ({subCategories.length})
                    </h3>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Group items cleanly inside this department — e.g.{' '}
                    <strong className="text-slate-700">Screens &amp; LCDs</strong>,{' '}
                    <strong className="text-slate-700">Batteries &amp; Chargers</strong>,{' '}
                    <strong className="text-slate-700">Charging Ports</strong>, or{' '}
                    <strong className="text-slate-700">Smartphones</strong>.
                  </p>
                </div>
              </div>

              {/* Hidden File Input for Sub-Category Cover Uploads */}
              <input
                ref={subFileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadSubImage}
                className="hidden"
              />

              {/* Add Sub-Category Input Row with Own Cover Image */}
              <div className="rounded-xl bg-[#F4F8FF] border border-slate-200 p-3.5 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Sub-Category / Part Name
                    </label>
                    <input
                      ref={subInputRef}
                      type="text"
                      value={newSubName}
                      onChange={(e) => setNewSubName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSubFromInputs();
                        }
                      }}
                      placeholder="e.g. Screens & LCDs"
                      className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs font-bold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">
                      Short Hint <span className="text-slate-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="text"
                      value={newSubSubtitle}
                      onChange={(e) => setNewSubSubtitle(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddSubFromInputs();
                        }
                      }}
                      placeholder="e.g. OLED, AMOLED & Digitizers"
                      className="w-full h-10 px-3.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-end">
                    <button
                      type="button"
                      onClick={handleAddSubFromInputs}
                      className="w-full h-10 px-3 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-1 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add</span>
                    </button>
                  </div>
                </div>

                {/* New Sub-Category Own Cover Image Bar */}
                <div className="rounded-xl bg-white border border-slate-200/90 p-2.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-lg overflow-hidden bg-[#F4F8FF] border border-slate-200 shrink-0 flex items-center justify-center">
                        {newSubImage ? (
                          <ResilientImage
                            src={newSubImage}
                            alt={newSubName || 'Sub-category cover'}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <ImageIcon className="w-4 h-4 text-slate-400" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-bold text-slate-800">
                          Sub-Category Cover Image
                        </p>
                        <p className="text-[10px] text-slate-400 truncate">
                          {newSubImage
                            ? 'Custom cover selected — will appear in Storefront Dock & Hero'
                            : 'Upload a dedicated photo, paste URL, or pick a studio cover'}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        disabled={uploadingSubTarget === 'new'}
                        onClick={() => triggerSubImageUpload('new')}
                        className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-[11px] font-bold transition-colors cursor-pointer"
                      >
                        <Upload className="w-3 h-3" />
                        <span>{uploadingSubTarget === 'new' ? 'Uploading...' : 'Upload Photo'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowNewSubPicker((prev) => !prev)}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-[#F4F8FF] hover:bg-blue-50 text-[11px] font-bold text-slate-700 hover:text-[#1D4ED8] transition-colors cursor-pointer"
                      >
                        <ImageIcon className="w-3 h-3" />
                        <span>{showNewSubPicker ? 'Hide Gallery' : 'Studio / URL'}</span>
                      </button>
                      {newSubImage && (
                        <button
                          type="button"
                          onClick={() => setNewSubImage('')}
                          aria-label="Clear sub-category cover"
                          className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {showNewSubPicker && (
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <input
                        type="url"
                        value={newSubImage}
                        onChange={(e) => setNewSubImage(e.target.value)}
                        placeholder="Paste sub-category cover URL (https://...)"
                        className="w-full h-9 px-3 rounded-lg bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                      <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                        {CURATED_STUDIO_IMAGES.map((img) => (
                          <button
                            key={`new-sub-${img.src}`}
                            type="button"
                            onClick={() => setNewSubImage(img.src)}
                            title={img.label}
                            className={`aspect-square rounded-lg overflow-hidden border transition-all cursor-pointer ${
                              newSubImage === img.src
                                ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]'
                                : 'border-slate-200 opacity-85 hover:opacity-100'
                            }`}
                          >
                            <ResilientImage
                              src={img.src}
                              alt={img.label}
                              className="w-full h-full object-cover"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* One-Click Smart Suggestions */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-[11px] font-bold text-[#1D4ED8] flex items-center gap-1">
                    <Sparkles className="w-3 h-3" />
                    <span>One-Click Quick Add Suggestions:</span>
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {suggestedSubs.map((sug) => {
                      const alreadyAdded = subCategories.some(
                        (s) =>
                          s.slug === toSlug(sug.name) ||
                          s.name.toLowerCase() === sug.name.toLowerCase()
                      );
                      return (
                        <button
                          key={sug.name}
                          type="button"
                          disabled={alreadyAdded}
                          onClick={() => handleAddSubCategoryItem(sug.name, sug.subtitle)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                            alreadyAdded
                              ? 'bg-emerald-50 border-emerald-200 text-emerald-700 cursor-default'
                              : 'bg-white border-blue-200 text-slate-700 hover:border-[#1D4ED8] hover:bg-[#1D4ED8] hover:text-white cursor-pointer'
                          }`}
                        >
                          {alreadyAdded ? (
                            <Check className="w-3 h-3" />
                          ) : (
                            <Plus className="w-3 h-3" />
                          )}
                          <span>{sug.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Active Sub-Categories List */}
              {subCategories.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 px-4 py-6 text-center">
                  <p className="text-xs font-bold text-slate-700">No sub-categories added yet</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Type a sub-category above or tap any Quick Add pill to create interactive storefront tabs.
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {subCategories.map((sub, idx) => {
                    const countKey = `${editingOriginalSlug || slug}::${sub.slug}`;
                    const itemCount = productCountBySubCategory[countKey] || 0;
                    const isJustAdded = lastAddedSubSlug === sub.slug;
                    const isEditingImg = editingSubImageSlug === sub.slug;
                    const isUploadingThis = uploadingSubTarget === sub.slug;
                    const displayThumb = sub.image || activePreviewImage;
                    return (
                      <div
                        key={sub.slug}
                        className={`rounded-xl border px-3.5 py-2.5 space-y-2.5 transition-colors ${
                          isJustAdded
                            ? 'bg-blue-50/70 border-[#1D4ED8]/50'
                            : 'bg-white border-slate-200'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            {/* Sub-Category Own Cover Thumbnail */}
                            <button
                              type="button"
                              onClick={() =>
                                setEditingSubImageSlug((prev) =>
                                  prev === sub.slug ? null : sub.slug
                                )
                              }
                              title="Click to change this sub-category's cover image"
                              className="relative w-11 h-11 rounded-xl overflow-hidden bg-[#F4F8FF] border border-slate-200 hover:border-[#1D4ED8] shrink-0 group/thumb cursor-pointer"
                            >
                              <ResilientImage
                                src={displayThumb}
                                alt={sub.name}
                                className="w-full h-full object-cover"
                              />
                              <span className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover/thumb:opacity-100 flex items-center justify-center transition-opacity">
                                <ImageIcon className="w-3.5 h-3.5 text-white" />
                              </span>
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-extrabold text-slate-900">
                                  {sub.name}
                                </span>
                                <span className="font-mono text-[10px] text-slate-400 bg-slate-100 px-1.5 py-0.5 rounded">
                                  /{sub.slug}
                                </span>
                                {itemCount > 0 && (
                                  <span className="text-[10px] font-bold text-[#1D4ED8] bg-blue-50 px-2 py-0.5 rounded-full tabular-nums">
                                    {itemCount} {itemCount === 1 ? 'item' : 'items'}
                                  </span>
                                )}
                                {sub.image ? (
                                  <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 rounded">
                                    Own Cover
                                  </span>
                                ) : null}
                                {isJustAdded && (
                                  <span className="text-[10px] font-bold text-[#1D4ED8] bg-blue-100 px-2 py-0.5 rounded-full">
                                    Ready to select
                                  </span>
                                )}
                              </div>
                              {sub.subtitle && (
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {sub.subtitle}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={isUploadingThis}
                              onClick={() => triggerSubImageUpload(sub.slug)}
                              title={`Upload cover photo for ${sub.name}`}
                              className="inline-flex items-center gap-1 h-7 px-2 rounded-lg border border-blue-200 bg-[#F4F8FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-[10.5px] font-bold transition-colors cursor-pointer"
                            >
                              <Upload className="w-3 h-3" />
                              <span className="hidden sm:inline">
                                {isUploadingThis ? '...' : 'Cover'}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setEditingSubImageSlug((prev) =>
                                  prev === sub.slug ? null : sub.slug
                                )
                              }
                              title="Pick studio image or paste URL"
                              className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-colors cursor-pointer ${
                                isEditingImg
                                  ? 'border-[#1D4ED8] bg-[#1D4ED8] text-white'
                                  : 'border-slate-200 bg-slate-50 hover:bg-white text-slate-600'
                              }`}
                            >
                              <ImageIcon className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === 0}
                              onClick={() => handleMoveSubCategory(idx, -1)}
                              aria-label="Move up"
                              className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer"
                            >
                              <ChevronUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={idx === subCategories.length - 1}
                              onClick={() => handleMoveSubCategory(idx, 1)}
                              aria-label="Move down"
                              className="w-7 h-7 rounded-lg border border-slate-200 bg-slate-50 hover:bg-white disabled:opacity-35 text-slate-600 flex items-center justify-center cursor-pointer"
                            >
                              <ChevronDown className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveSubCategory(sub.slug)}
                              aria-label={`Remove ${sub.name}`}
                              className="w-7 h-7 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Expandable Inline Sub-Category Cover Picker */}
                        {isEditingImg && (
                          <div className="pt-2.5 border-t border-slate-100 space-y-2">
                            <div className="flex items-center gap-2">
                              <input
                                type="url"
                                value={sub.image || ''}
                                onChange={(e) =>
                                  handleUpdateSubCategoryImage(sub.slug, e.target.value)
                                }
                                placeholder={`Paste cover URL for ${sub.name} (https://...)`}
                                className="flex-1 h-8 px-3 rounded-lg bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                              />
                              <button
                                type="button"
                                onClick={() => triggerSubImageUpload(sub.slug)}
                                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold cursor-pointer shrink-0"
                              >
                                <Upload className="w-3 h-3" />
                                <span>Upload</span>
                              </button>
                              {sub.image && (
                                <button
                                  type="button"
                                  onClick={() => handleUpdateSubCategoryImage(sub.slug, '')}
                                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-[11px] font-bold text-slate-500 hover:text-rose-600 cursor-pointer shrink-0"
                                >
                                  Reset
                                </button>
                              )}
                            </div>
                            <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
                              {CURATED_STUDIO_IMAGES.map((img) => (
                                <button
                                  key={`${sub.slug}-${img.src}`}
                                  type="button"
                                  onClick={() => handleUpdateSubCategoryImage(sub.slug, img.src)}
                                  title={img.label}
                                  className={`aspect-square rounded-lg overflow-hidden border transition-all cursor-pointer ${
                                    sub.image === img.src
                                      ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]'
                                      : 'border-slate-200 opacity-85 hover:opacity-100'
                                  }`}
                                >
                                  <ResilientImage
                                    src={img.src}
                                    alt={img.label}
                                    className="w-full h-full object-cover"
                                  />
                                </button>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Form Submit Actions */}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                className="flex-1 min-w-[220px] h-12 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shadow-sm"
              >
                {isReturningToProduct || editingOriginalSlug ? (
                  <Check className="w-4 h-4" />
                ) : (
                  <Plus className="w-4 h-4" />
                )}
                <span>
                  {isReturningToProduct
                    ? 'OK · Save & Return to Product'
                    : editingOriginalSlug
                      ? 'Save Category & Sub-Categories'
                      : 'Create Category'}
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
                  setEditingOriginalSlug(null);
                }}
                className="h-12 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                {isReturningToProduct ? 'Back to Product' : 'Cancel'}
              </button>
            </div>
          </div>

          {/* Right 5 cols: Live Category Card + Sub-Category Dock Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Live Storefront Bento &amp; Sub-Category Preview
              </p>

              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-900">
                <ResilientImage
                  src={activePreviewImage}
                  alt={name || 'Category cover'}
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F4D]/90 via-[#1D4ED8]/30 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-5 text-white space-y-2">
                  <div>
                    <span className="inline-block font-mono text-[10px] font-semibold uppercase tracking-wider text-blue-200 mb-0.5">
                      /{slug || 'category-slug'}
                    </span>
                    <h3 className="font-display text-xl font-extrabold leading-tight">
                      {name.trim() || 'Category Title'}
                    </h3>
                    <p className="text-xs text-white/80 mt-0.5">
                      {subtitle.trim() || 'Category subtitle summary appears here'}
                    </p>
                  </div>

                  {(subCategories.length > 0 || newSubName.trim()) && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {subCategories.slice(0, 4).map((sub) => (
                        <span
                          key={sub.slug}
                          className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full bg-white/18 backdrop-blur-md ring-1 ring-white/25 text-[10px] font-bold text-white"
                        >
                          <span className="w-4 h-4 rounded-full overflow-hidden bg-white/20 shrink-0">
                            <ResilientImage
                              src={sub.image || activePreviewImage}
                              alt={sub.name}
                              className="w-full h-full object-cover"
                            />
                          </span>
                          <span>{sub.name}</span>
                        </span>
                      ))}
                      {newSubName.trim() && (
                        <span className="inline-flex items-center gap-1.5 pl-1 pr-2.5 py-0.5 rounded-full bg-[#60A5FA]/35 backdrop-blur-md ring-1 ring-blue-200/50 text-[10px] font-bold text-white">
                          <span className="w-4 h-4 rounded-full overflow-hidden bg-white/20 shrink-0">
                            <ResilientImage
                              src={newSubImage || activePreviewImage}
                              alt={newSubName}
                              className="w-full h-full object-cover"
                            />
                          </span>
                          <span>+ {newSubName.trim()}</span>
                        </span>
                      )}
                      {subCategories.length > 4 && (
                        <span className="px-2 py-1 rounded-full bg-white/12 text-[10px] font-bold text-blue-100">
                          +{subCategories.length - 4}
                        </span>
                      )}
                    </div>
                  )}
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

      {/* Search & Add Category Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search categories or sub-categories (e.g. screens, batteries)..."
            className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
          />
        </div>

        <button
          type="button"
          onClick={openCreateForm}
          className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Category</span>
        </button>
      </div>

      {/* Categories Visual Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {filteredCategories.map((cat) => {
          const count = productCountByCategory[cat.slug] || 0;
          const isBuiltIn = DEFAULT_CATEGORY_SLUGS.has(cat.slug);
          const subs = cat.subCategories || [];
          return (
            <div
              key={cat.slug}
              className="bg-white rounded-2xl border border-slate-200 overflow-hidden flex flex-col"
            >
              <div className="relative aspect-[16/9] bg-slate-100 overflow-hidden">
                <ResilientImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0B1F4D]/80 via-transparent to-transparent" />
                <span className="absolute top-3 right-3 px-2.5 py-1 rounded-lg bg-slate-950/75 text-white text-[10px] font-bold tabular-nums">
                  {count} {count === 1 ? 'Product' : 'Products'}
                </span>
                <span className="absolute bottom-2.5 left-3 font-mono text-[10px] font-semibold text-white/90">
                  /{cat.slug}
                </span>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3.5">
                <div className="space-y-2.5">
                  <div>
                    <h3 className="font-display text-base font-extrabold text-slate-900">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{cat.subtitle}</p>
                  </div>

                  {/* Sub-Categories Chips Summary */}
                  <div className="flex flex-wrap items-center gap-1.5">
                    {subs.slice(0, 4).map((sub) => (
                      <span
                        key={sub.slug}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F4F8FF] border border-blue-100 text-[10.5px] font-bold text-slate-700"
                      >
                        <span>{sub.name}</span>
                      </span>
                    ))}
                    {subs.length > 4 && (
                      <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[10.5px] font-bold text-[#1D4ED8]">
                        +{subs.length - 4} more
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => openEditForm(cat, true)}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-dashed border-blue-300 bg-blue-50/50 hover:bg-[#1D4ED8] hover:border-[#1D4ED8] text-[10.5px] font-bold text-[#1D4ED8] hover:text-white transition-colors cursor-pointer"
                    >
                      <Plus className="w-2.5 h-2.5" />
                      <span>Sub-Category</span>
                    </button>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-400">
                    {isBuiltIn ? 'Core Department' : 'Custom Category'} · {subs.length}{' '}
                    {subs.length === 1 ? 'sub' : 'subs'}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => openEditForm(cat)}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-[#F4F8FF] hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Edit</span>
                    </button>
                    {!isBuiltIn && (
                      <button
                        type="button"
                        onClick={() => onDeleteCategory(cat.slug)}
                        aria-label={`Delete ${cat.name}`}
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

      {filteredCategories.length === 0 && (
        <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center">
          <FolderKanban className="w-8 h-8 text-slate-300 mx-auto mb-2.5" />
          <p className="text-sm font-bold text-slate-900">No matching categories</p>
          <p className="text-xs text-slate-500 mt-1">
            Try a different search or click Add New Category above.
          </p>
        </div>
      )}
    </div>
  );
};
