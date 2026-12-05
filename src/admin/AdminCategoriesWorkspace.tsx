import React, { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Edit3,
  FolderKanban,
  Image as ImageIcon,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { CATEGORIES as DEFAULT_CATEGORIES } from '../data/marketplace';
import { CategoryInfo, Product } from '../types/marketplace';
import { ResilientImage } from '../components/ResilientImage';
import { CURATED_STUDIO_IMAGES } from './AdminProductsWorkspace';
import { uploadImageFileToCloudinary } from '../utils/cloudinaryMedia';

interface AdminCategoriesWorkspaceProps {
  categories: CategoryInfo[];
  allProducts: Product[];
  onSaveCategory: (category: CategoryInfo, originalSlug?: string) => void;
  onDeleteCategory: (slug: string) => void;
}

const DEFAULT_CATEGORY_SLUGS = new Set(DEFAULT_CATEGORIES.map((c) => c.slug));

function toSlug(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const AdminCategoriesWorkspace: React.FC<AdminCategoriesWorkspaceProps> = ({
  categories,
  allProducts,
  onSaveCategory,
  onDeleteCategory,
}) => {
  const [mode, setMode] = useState<'list' | 'form'>('list');
  const [editingOriginalSlug, setEditingOriginalSlug] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  // Form State
  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [image, setImage] = useState(CURATED_STUDIO_IMAGES[0].src);
  const [customImageUrl, setCustomImageUrl] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const productCountByCategory = useMemo(() => {
    const map: Record<string, number> = {};
    for (const p of allProducts) {
      map[p.category] = (map[p.category] || 0) + 1;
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
        c.slug.toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const openCreateForm = () => {
    setEditingOriginalSlug(null);
    setName('');
    setSlug('');
    setSubtitle('');
    setImage(CURATED_STUDIO_IMAGES[0].src);
    setCustomImageUrl('');
    setMode('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditForm = (cat: CategoryInfo) => {
    setEditingOriginalSlug(cat.slug);
    setName(cat.name);
    setSlug(cat.slug);
    setSubtitle(cat.subtitle);
    setImage(cat.image);
    setCustomImageUrl('');
    setMode('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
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

    const saved: CategoryInfo = {
      slug: finalSlug,
      name: cleanName,
      subtitle: subtitle.trim() || `Explore verified ${cleanName} hardware & accessories`,
      image: activePreviewImage,
      itemCount: productCountByCategory[finalSlug] || 0,
    };

    onSaveCategory(saved, editingOriginalSlug || undefined);
    setStatusBanner(
      editingOriginalSlug
        ? `Updated category "${saved.name}" successfully!`
        : `Created category "${saved.name}" — now ready for Products & Storefront!`
    );
    setMode('list');
    setEditingOriginalSlug(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setStatusBanner(null), 4500);
  };

  if (mode === 'form') {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setMode('list');
              setEditingOriginalSlug(null);
            }}
            className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Categories</span>
          </button>
          <span className="text-xs font-bold text-slate-500">
            {editingOriginalSlug ? `Editing ${editingOriginalSlug}` : 'Add Store Category'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left 7 cols: Category Form */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-lg font-extrabold text-slate-900">
                {editingOriginalSlug ? 'Edit Category' : 'Create a New Category'}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Organize products into clean storefront departments with custom cover art.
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
                  placeholder="e.g. Cameras & Optics"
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
                  placeholder="e.g. cameras-optics"
                  className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 font-mono text-xs font-semibold text-slate-700 disabled:opacity-60 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Category Subtitle
              </label>
              <input
                type="text"
                required
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Cinema Bodies, Prime Lenses & Stabilizers"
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

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="submit"
                className="flex-1 min-w-[200px] h-11 px-5 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {editingOriginalSlug ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                <span>{editingOriginalSlug ? 'Save Category Changes' : 'Create Category'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('list');
                  setEditingOriginalSlug(null);
                }}
                className="h-11 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>

          {/* Right 5 cols: Live Category Card Preview */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Live Category Card Preview
              </p>

              <div className="relative rounded-2xl overflow-hidden aspect-[4/3] bg-slate-900">
                <ResilientImage
                  src={activePreviewImage}
                  alt={name || 'Category cover'}
                  className="w-full h-full object-cover opacity-85"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#1E40AF]/82 via-[#1D4ED8]/28 to-transparent" />
                <div className="absolute bottom-0 inset-x-0 p-5 text-white">
                  <span className="inline-block font-mono text-[10px] font-semibold uppercase tracking-wider text-blue-200 mb-1">
                    /{slug || 'category-slug'}
                  </span>
                  <h3 className="font-display text-xl font-extrabold leading-tight">
                    {name.trim() || 'Category Title'}
                  </h3>
                  <p className="text-xs text-white/80 mt-1">
                    {subtitle.trim() || 'Category subtitle summary appears here'}
                  </p>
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
            placeholder="Search categories by name, subtitle, or slug..."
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

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-extrabold text-slate-900">
                    {cat.name}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{cat.subtitle}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-slate-400">
                    {isBuiltIn ? 'Core Department' : 'Custom Category'}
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
