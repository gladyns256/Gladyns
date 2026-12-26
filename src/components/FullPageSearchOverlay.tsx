import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  Clock,
  Flame,
  Heart,
  Layers,
  Loader2,
  PackageX,
  Search,
  ShoppingCart,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  X,
} from 'lucide-react';
import { BRANDS, CATEGORIES } from '../data/marketplace';
import { BrandInfo, BrandName, CategoryInfo, CategorySlug, Product } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { formatFCFA } from '../utils/marketplaceStorage';

interface FullPageSearchOverlayProps {
  isOpen: boolean;
  searchQuery: string;
  products: Product[];
  brands?: BrandInfo[];
  categories?: CategoryInfo[];
  wishlistIds: string[];
  customerId?: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (q: string) => void;
  onClose: () => void;
  onOpenProduct: (product: Product) => void;
  onSelectBrand: (brand: BrandName) => void;
  onSelectCategory: (slug: CategorySlug, subSlug?: string) => void;
  onOpenUnavailable?: () => void;
  onAddToCart: (product: Product) => void;
  onToggleWishlist: (productId: string) => void;
}

const TRENDING_QUERIES = [
  'Apple',
  'Hot Deal',
  'New Arrival',
  'MacBook',
  'Headphones',
  'Smartwatch',
  'OLED Monitor',
  'Sony',
  'SSD',
  'Speaker',
];

const SYNONYM_MAP: Record<string, string[]> = {
  laptop: ['laptops-computers', 'macbook', 'notebook', 'computer', 'pc', 'ultrabook', 'workstation'],
  computer: ['laptops-computers', 'laptop', 'monitor', 'keyboard', 'mouse', 'ssd'],
  mac: ['apple', 'macbook', 'laptops-computers'],
  phone: ['phones-parts', 'smartphone', 'iphone', 'galaxy', 'mobile', 'tablet', 'screen', 'lcd'],
  mobile: ['phones-parts', 'phone', 'smartphone', 'tablet'],
  screen: ['phones-parts', 'screens-displays', 'lcd', 'oled', 'amoled', 'digitizer', 'display'],
  lcd: ['phones-parts', 'screens-displays', 'screen', 'oled', 'digitizer'],
  battery: ['phones-parts', 'batteries-charging', 'charger', 'power', 'gan'],
  part: ['phones-parts', 'computer-parts', 'screens-displays', 'cameras-spare-parts', 'spare'],
  audio: ['audio-headphones', 'headphone', 'earbud', 'speaker', 'mic', 'sound', 'music', 'anc', 'dac'],
  music: ['audio-headphones', 'headphone', 'earbud', 'speaker', 'bose', 'sony', 'jbl'],
  ear: ['audio-headphones', 'earbud', 'headphone', 'anc'],
  headphone: ['audio-headphones', 'earbud', 'sony', 'bose', 'planar', 'anc'],
  sound: ['audio-headphones', 'speaker', 'jbl', 'bose', 'sony', 'mic'],
  watch: ['fashion-watches', 'smartwatch', 'wearable', 'titanium', 'wrist', 'fitness'],
  home: ['home-living', 'purifier', 'light', 'desk', 'lamp', 'air'],
  gaming: ['gadgets-storage', 'mouse', 'keyboard', 'monitor', 'oled', 'vr', 'headset'],
  camera: ['gadgets-storage', 'action', 'drone', 'cinema', '4k', '8k'],
  storage: ['gadgets-storage', 'ssd', 'drive', 'portable', 'nvme'],
  deal: ['hot_deal', 'discount', 'sale', 'offer', 'cheap', 'save'],
  hot: ['hot_deal', 'discount', 'sale'],
  sale: ['hot_deal', 'discount'],
  new: ['new_arrival', 'latest', 'fresh', 'drop'],
  arrival: ['new_arrival', 'latest'],
};

function scoreProductForQuery(product: Product, rawQuery: string): number {
  const q = rawQuery.trim().toLowerCase();
  if (!q) return 0;

  const tokens = q.split(/\s+/).filter(Boolean);
  const name = product.name.toLowerCase();
  const brand = product.brand.toLowerCase();
  const catName = product.categoryName.toLowerCase();
  const catSlug = product.category.toLowerCase();
  const subName = (product.subCategoryName || '').toLowerCase();
  const subSlug = (product.subCategory || '').toLowerCase();
  const keySpec = product.keySpec.toLowerCase();
  const shortDesc = product.shortDesc.toLowerCase();
  const specsText = product.specs.map((s) => `${s.label} ${s.value}`).join(' ').toLowerCase();
  const badgeText = product.isHotDeal
    ? 'hot deal sale discount offer'
    : product.isNewArrival
      ? 'new arrival latest drop'
      : product.isFeatured
        ? 'featured popular best'
        : 'standard';

  let score = 0;

  if (name === q) score += 120;
  else if (name.startsWith(q)) score += 90;
  else if (name.includes(q)) score += 70;

  if (brand === q) score += 85;
  else if (brand.startsWith(q)) score += 65;
  else if (brand.includes(q)) score += 50;

  if (catName.includes(q) || catSlug.includes(q)) score += 45;
  if (subName.includes(q) || (subSlug && subSlug.includes(q))) score += 55;
  if (keySpec.includes(q)) score += 38;
  if (shortDesc.includes(q)) score += 26;
  if (specsText.includes(q)) score += 22;
  if (badgeText.includes(q)) score += 35;

  for (const token of tokens) {
    if (token.length < 2) continue;
    if (name.includes(token)) score += 28;
    if (brand.includes(token)) score += 26;
    if (catName.includes(token) || catSlug.includes(token)) score += 20;
    if (subName.includes(token) || (subSlug && subSlug.includes(token))) score += 26;
    if (keySpec.includes(token)) score += 16;
    if (shortDesc.includes(token)) score += 12;
    if (specsText.includes(token)) score += 10;
    if (badgeText.includes(token)) score += 18;

    // Prefix / fuzzy 3-char root match for typos & partial typing
    if (token.length >= 3) {
      const root = token.slice(0, 3);
      if (name.includes(root)) score += 7;
      if (brand.includes(root)) score += 7;
      if (catName.includes(root)) score += 6;
    }

    // Synonym & intent expansion
    for (const [key, relatedTerms] of Object.entries(SYNONYM_MAP)) {
      if (token.includes(key) || key.includes(token)) {
        for (const term of relatedTerms) {
          if (
            name.includes(term) ||
            brand.includes(term) ||
            catSlug.includes(term) ||
            keySpec.includes(term) ||
            product.allocation === term
          ) {
            score += 14;
          }
        }
      }
    }
  }

  return score;
}

function getBadgeStyle(product: Product): { label: string; className: string; isHot?: boolean; isNew?: boolean } | null {
  if (!product.inStock || product.stockCount <= 0) {
    return {
      label: 'Sold Out',
      className: 'bg-slate-900 text-rose-300',
    };
  }
  if (product.isHotDeal) {
    return {
      label: product.discountPercent ? `-${product.discountPercent}%` : 'Deal',
      className: 'bg-[#E11D48] text-white',
      isHot: true,
    };
  }
  if (product.isNewArrival) {
    return {
      label: 'New',
      className: 'bg-[#1D4ED8] text-white',
      isNew: true,
    };
  }
  if (product.isFeatured) {
    return {
      label: 'Top',
      className: 'bg-blue-600 text-white',
    };
  }
  return null;
}

export const FullPageSearchOverlay: React.FC<FullPageSearchOverlayProps> = ({
  isOpen,
  searchQuery,
  products,
  brands,
  categories,
  wishlistIds,
  customerId,
  onSearchChange,
  onSearchSubmit,
  onClose,
  onOpenProduct,
  onSelectBrand,
  onSelectCategory,
  onOpenUnavailable,
  onAddToCart,
  onToggleWishlist,
}) => {
  const liveBrands = brands && brands.length > 0 ? brands : BRANDS;
  const liveCategories = categories && categories.length > 0 ? categories : CATEGORIES;
  const inputRef = useRef<HTMLInputElement>(null);
  const photoInputRef = useRef<HTMLInputElement>(null);
  const latestQueryRef = useRef(searchQuery);
  const pushedHistoryRef = useRef(false);
  latestQueryRef.current = searchQuery;
  const [photoScanBusy, setPhotoScanBusy] = useState(false);
  const [photoScanNote, setPhotoScanNote] = useState<string | null>(null);

  const handlePhotoPartScan = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoScanBusy(true);
    setPhotoScanNote(null);

    const reader = new FileReader();
    reader.onerror = () => {
      setPhotoScanBusy(false);
      setPhotoScanNote('Could not read the selected photo.');
    };
    reader.onload = async () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      if (!dataUrl) {
        setPhotoScanBusy(false);
        return;
      }
      const hintFromName = file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
      try {
        const resp = await fetch('/api/vision-part-search', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ imageDataUrl: dataUrl, hint: hintFromName }),
        });
        const data = (await resp.json()) as {
          ok?: boolean;
          query?: string;
          usedAiVision?: boolean;
        };
        const resolved = (data.query || hintFromName || 'Screen Battery').trim();
        onSearchChange(resolved);
        setHasSubmitted(true);
        setPhotoScanNote(
          data.usedAiVision
            ? `Scanned part keywords: "${resolved}"`
            : `Matched from photo (${resolved}) — refine model or part code anytime`
        );
      } catch {
        if (hintFromName) {
          onSearchChange(hintFromName);
          setHasSubmitted(true);
        }
      } finally {
        setPhotoScanBusy(false);
      }
    };
    reader.readAsDataURL(file);
  };

  const storageKey = customerId
    ? `arcmarket_recent_searches_${customerId}`
    : 'arcmarket_recent_searches';

  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [resultBadgeFilter, setResultBadgeFilter] = useState<'all' | 'hot_deal' | 'new_arrival'>('all');
  const [recentQueries, setRecentQueries] = useState<string[]>(() => {
    try {
      const raw =
        localStorage.getItem(storageKey) || localStorage.getItem('arcmarket_recent_searches');
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setRecentQueries(raw ? (JSON.parse(raw) as string[]) : []);
    } catch {
      setRecentQueries([]);
    }
  }, [storageKey]);

  const saveRecentQuery = useCallback(
    (q: string) => {
      const cleaned = q.trim();
      if (!cleaned) return;
      setRecentQueries((prev) => {
        const next = [
          cleaned,
          ...prev.filter((item) => item.toLowerCase() !== cleaned.toLowerCase()),
        ].slice(0, 10);
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    [storageKey]
  );

  const removeRecentQuery = useCallback(
    (target: string) => {
      setRecentQueries((prev) => {
        const next = prev.filter((item) => item.toLowerCase() !== target.toLowerCase());
        try {
          localStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Ignore storage errors
        }
        return next;
      });
    },
    [storageKey]
  );

  // Close search, save any typed term into Past Searches, and make text vanish cleanly
  const closeAndClear = useCallback(
    (fromPopState = false) => {
      const currentText = latestQueryRef.current.trim();
      if (currentText) {
        saveRecentQuery(currentText);
      }
      onSearchChange('');
      setHasSubmitted(false);
      setResultBadgeFilter('all');
      if (!fromPopState && pushedHistoryRef.current) {
        pushedHistoryRef.current = false;
        try {
          if (window.history.state && (window.history.state as { arcSearchOpen?: boolean }).arcSearchOpen) {
            window.history.back();
          }
        } catch {
          // Ignore history errors inside sandboxed iframes
        }
      } else {
        pushedHistoryRef.current = false;
      }
      onClose();
    },
    [onClose, onSearchChange, saveRecentQuery]
  );

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Push lightweight history entry so browser / phone Back button closes & clears search cleanly
    try {
      window.history.pushState({ arcSearchOpen: true }, '');
      pushedHistoryRef.current = true;
    } catch {
      pushedHistoryRef.current = false;
    }

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 90);

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAndClear(false);
    };

    const handlePopState = () => {
      if (pushedHistoryRef.current) {
        closeAndClear(true);
      }
    };

    window.addEventListener('keydown', handleKey);
    window.addEventListener('popstate', handlePopState);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(focusTimer);
      window.removeEventListener('keydown', handleKey);
      window.removeEventListener('popstate', handlePopState);
    };
  }, [isOpen, closeAndClear]);

  useEffect(() => {
    if (!searchQuery.trim()) {
      setHasSubmitted(false);
      setResultBadgeFilter('all');
    }
  }, [searchQuery]);

  const trimmed = searchQuery.trim();
  const trimmedLower = trimmed.toLowerCase();

  // Compute direct & related product matches with images + matching sub-categories
  const { directMatches, relatedProducts, matchedBrands, matchedSubCategories } = useMemo(() => {
    if (!trimmed) {
      return {
        directMatches: [] as Product[],
        relatedProducts: [] as Product[],
        matchedBrands: [] as typeof BRANDS,
        matchedSubCategories: [] as {
          categorySlug: CategorySlug;
          categoryName: string;
          subSlug: string;
          subName: string;
          subtitle?: string;
        }[],
      };
    }

    const scored = products
      .map((product) => ({ product, score: scoreProductForQuery(product, trimmed) }))
      .sort((a, b) => b.score - a.score || b.product.rating - a.product.rating);

    const direct = scored.filter((s) => s.score >= 14).map((s) => s.product);
    const directIds = new Set(direct.map((p) => p.id));

    // Always build related products with images (same categories/brands as direct hits, or soft/popular matches)
    const directCategories = new Set(direct.map((p) => p.category));
    const directBrands = new Set(direct.map((p) => p.brand));

    const softPool = scored
      .filter((s) => !directIds.has(s.product.id))
      .sort((a, b) => {
        const aAffinity =
          (directCategories.has(a.product.category) ? 20 : 0) +
          (directBrands.has(a.product.brand) ? 15 : 0) +
          a.score;
        const bAffinity =
          (directCategories.has(b.product.category) ? 20 : 0) +
          (directBrands.has(b.product.brand) ? 15 : 0) +
          b.score;
        return bAffinity - aAffinity || b.product.rating - a.product.rating;
      })
      .map((s) => s.product)
      .slice(0, 24);

    const brands = liveBrands.filter(
      (b) =>
        b.name.toLowerCase().includes(trimmedLower) ||
        b.tagline.toLowerCase().includes(trimmedLower) ||
        directBrands.has(b.name)
    ).slice(0, 5);

    const tokens = trimmedLower.split(/\s+/).filter((t) => t.length >= 2);
    const subMatches: {
      categorySlug: CategorySlug;
      categoryName: string;
      subSlug: string;
      subName: string;
      subtitle?: string;
    }[] = [];
    for (const cat of liveCategories) {
      for (const sub of cat.subCategories || []) {
        const hay = `${cat.name} ${sub.name} ${sub.subtitle || ''} ${sub.slug}`.toLowerCase();
        if (hay.includes(trimmedLower) || (tokens.length > 0 && tokens.some((tk) => hay.includes(tk)))) {
          subMatches.push({
            categorySlug: cat.slug,
            categoryName: cat.name,
            subSlug: sub.slug,
            subName: sub.name,
            subtitle: sub.subtitle,
          });
        }
      }
    }

    return {
      directMatches: direct,
      relatedProducts: softPool,
      matchedBrands: brands,
      matchedSubCategories: subMatches.slice(0, 6),
    };
  }, [products, trimmed, trimmedLower, liveBrands, liveCategories]);

  const unavailableCount = useMemo(
    () => products.filter((p) => !p.inStock || p.stockCount <= 0).length,
    [products]
  );

  // Curated default visual suggestions when search box is opened empty (in-stock items first)
  const defaultSuggestedProducts = useMemo(() => {
    const available = products.filter((p) => p.inStock && p.stockCount > 0);
    const newOnes = available.filter((p) => p.isNewArrival).slice(0, 8);
    const deals = available.filter((p) => p.isHotDeal).slice(0, 8);
    const merged: Product[] = [];
    const seen = new Set<string>();
    for (const p of [...newOnes, ...deals, ...available]) {
      if (!seen.has(p.id)) {
        seen.add(p.id);
        merged.push(p);
      }
      if (merged.length >= 24) break;
    }
    return merged;
  }, [products]);

  const filteredSubmittedProducts = useMemo(() => {
    const pool = directMatches.length > 0 ? directMatches : relatedProducts;
    if (resultBadgeFilter === 'hot_deal') return pool.filter((p) => p.isHotDeal);
    if (resultBadgeFilter === 'new_arrival') return pool.filter((p) => p.isNewArrival);
    return pool;
  }, [directMatches, relatedProducts, resultBadgeFilter]);

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    saveRecentQuery(trimmed);
    onSearchSubmit(trimmed);
    setHasSubmitted(true);
    setResultBadgeFilter('all');
    inputRef.current?.blur();
  };

  const handleQuickQuery = (q: string) => {
    onSearchChange(q);
    saveRecentQuery(q);
    onSearchSubmit(q);
    setHasSubmitted(true);
    setResultBadgeFilter('all');
  };

  const handleProductPick = (product: Product) => {
    closeAndClear(false);
    onOpenProduct(product);
  };

  const findPreviewImageForQuery = (queryText: string): string | null => {
    const match = products.find(
      (p) =>
        p.name.toLowerCase().includes(queryText.toLowerCase()) ||
        p.brand.toLowerCase().includes(queryText.toLowerCase()) ||
        p.categoryName.toLowerCase().includes(queryText.toLowerCase())
    );
    return match ? match.image : null;
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          key="fullpage-search-overlay"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 14 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          role="dialog"
          aria-modal="true"
          aria-label="Full-page product search"
          className="fixed inset-0 z-[70] bg-white flex flex-col overflow-hidden"
        >
          {/* TOP STICKY SEARCH HEADER */}
          <div className="shrink-0 bg-white/95 backdrop-blur-xl shadow-[0_8px_28px_-16px_rgba(29,78,216,0.16)] px-3.5 sm:px-6 pt-[max(0.85rem,env(safe-area-inset-top))] pb-3.5">
            <div className="max-w-[1280px] mx-auto">
              <div className="flex items-center gap-2.5 sm:gap-3.5">
                <button
                  type="button"
                  onClick={() => closeAndClear(false)}
                  aria-label="Close search and clear"
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-[#F4F8FF] hover:bg-slate-100 text-slate-700 hover:text-[#1D4ED8] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <form
                  onSubmit={handleSubmitForm}
                  className="flex-1 min-w-0 flex items-center h-12 sm:h-[52px] pl-4 pr-1.5 rounded-full bg-[#F4F8FF] ring-2 ring-[#1D4ED8]/20 focus-within:bg-white focus-within:ring-[#1D4ED8] focus-within:shadow-[0_10px_30px_-10px_rgba(29,78,216,0.28)] transition-all"
                >
                  <Search className="w-5 h-5 text-[#1D4ED8] shrink-0 mr-2.5" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      onSearchChange(e.target.value);
                      setHasSubmitted(false);
                    }}
                    placeholder="Search laptops, phones, headphones, deals, brands..."
                    className="flex-1 min-w-0 bg-transparent text-sm sm:text-[15px] font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => {
                        onSearchChange('');
                        setHasSubmitted(false);
                        setPhotoScanNote(null);
                        inputRef.current?.focus();
                      }}
                      aria-label="Clear search text"
                      className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center mr-1 shrink-0 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  )}
                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handlePhotoPartScan}
                    className="hidden"
                    aria-label="Find part by photo"
                  />
                  <button
                    type="button"
                    disabled={photoScanBusy}
                    onClick={() => photoInputRef.current?.click()}
                    title="Find part by photo (battery, screen label, or device)"
                    aria-label="Find part by photo"
                    className="w-9 h-9 rounded-full hover:bg-blue-100/70 text-[#1D4ED8] flex items-center justify-center mr-1 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {photoScanBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="submit"
                    className="h-9 sm:h-10 px-4 sm:px-6 rounded-full bg-gradient-to-r from-[#1D4ED8] to-[#60A5FA] hover:from-[#1E40AF] hover:to-[#1D4ED8] text-white text-xs sm:text-sm font-bold shadow-sm transition-all shrink-0 cursor-pointer"
                  >
                    Search
                  </button>
                </form>
              </div>
              {photoScanNote && (
                <p className="mt-2 text-xs font-semibold text-[#1D4ED8] px-2">{photoScanNote}</p>
              )}

              {/* Trending Quick Search Chips */}
              <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-0.5 no-scrollbar">
                <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0 pr-1">
                  <TrendingUp className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>Trending</span>
                </span>
                {TRENDING_QUERIES.map((chip) => {
                  const isActive = trimmedLower === chip.toLowerCase();
                  return (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleQuickQuery(chip)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#1D4ED8] text-white shadow-xs'
                          : 'bg-[#F4F8FF] hover:bg-blue-50 text-slate-700 hover:text-[#1D4ED8]'
                      }`}
                    >
                      {chip}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* SCROLLABLE FULL-PAGE VISUAL BODY (Clicking empty space outside closes & clears search) */}
          <div
            className="flex-1 overflow-y-auto bg-white"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                closeAndClear(false);
              }
            }}
          >
            <div
              className="max-w-[1280px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8 pb-20"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  closeAndClear(false);
                }
              }}
            >
              {/* STATE A: EMPTY QUERY — PAST SEARCHES + VISUAL SUGGESTIONS WITH PRODUCT IMAGES */}
              {!trimmed && (
                <>
                  {/* Stored Past Searches */}
                  {recentQueries.length > 0 && (
                    <section>
                      <div className="flex items-center justify-between mb-3">
                        <h2 className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                          <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          <span>Past Searches ({recentQueries.length})</span>
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setRecentQueries([]);
                            try {
                              localStorage.removeItem(storageKey);
                              localStorage.removeItem('arcmarket_recent_searches');
                            } catch {
                              // Ignore
                            }
                          }}
                          className="text-xs font-semibold text-slate-400 hover:text-[#E11D48] cursor-pointer"
                        >
                          Clear all
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recentQueries.map((rq) => {
                          const thumb = findPreviewImageForQuery(rq);
                          return (
                            <div
                              key={rq}
                              className="inline-flex items-center rounded-xl bg-[#F4F8FF] hover:bg-blue-50/80 ring-1 ring-slate-200/70 overflow-hidden transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => handleQuickQuery(rq)}
                                className="inline-flex items-center gap-2 pl-2.5 pr-2 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#1D4ED8] cursor-pointer"
                              >
                                {thumb ? (
                                  <span className="w-6 h-6 rounded-md overflow-hidden bg-white shrink-0">
                                    <ResilientImage
                                      src={thumb}
                                      alt={rq}
                                      className="w-full h-full object-cover"
                                    />
                                  </span>
                                ) : (
                                  <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                )}
                                <span>{rq}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => removeRecentQuery(rq)}
                                aria-label={`Remove "${rq}" from past searches`}
                                className="px-2 py-1.5 text-slate-400 hover:text-[#E11D48] transition-colors cursor-pointer"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Suggested Products With Crisp Images */}
                  <section>
                    <div className="flex items-end justify-between gap-3 mb-4">
                      <div>
                        <p className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Instant Visual Suggestions</span>
                        </p>
                        <h2 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                          Popular Picks &amp; Fresh Drops
                        </h2>
                      </div>
                      <span className="text-xs font-medium text-slate-400 tabular-nums">
                        {products.length} products in catalog
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                      {defaultSuggestedProducts.map((product) => {
                        const badge = getBadgeStyle(product);
                        const wishlisted = wishlistIds.includes(product.id);
                        return (
                          <div
                            key={product.id}
                            className="group bg-[#F4F8FF] hover:bg-white rounded-2xl overflow-hidden hover:shadow-[0_18px_36px_-18px_rgba(29,78,216,0.22)] transition-all flex flex-col"
                          >
                            <div
                              onClick={() => handleProductPick(product)}
                              className="relative aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
                            >
                              <ResilientImage
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                              {badge && (
                                <span
                                  className={`absolute top-2.5 left-2.5 px-2.5 py-1 rounded-lg text-[10px] font-extrabold tracking-wide shadow-xs ${badge.className}`}
                                >
                                  {badge.label}
                                </span>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onToggleWishlist(product.id);
                                }}
                                aria-label="Toggle wishlist"
                                className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer ${
                                  wishlisted
                                    ? 'bg-rose-50 text-[#E11D48]'
                                    : 'bg-white/90 text-slate-600 hover:text-[#E11D48]'
                                }`}
                              >
                                <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                              </button>
                            </div>
                            <div className="p-3.5 flex-1 flex flex-col justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => handleProductPick(product)}
                                className="text-left cursor-pointer"
                              >
                                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                  {product.brand} · {product.categoryName}
                                </p>
                                <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-2 mt-0.5 leading-snug">
                                  {product.name}
                                </h3>
                              </button>
                              <div className="flex items-center justify-between gap-2 pt-1">
                                <div>
                                  <span
                                    className={`font-display text-xs sm:text-sm font-extrabold tabular-nums ${
                                      product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
                                    }`}
                                  >
                                    {formatFCFA(product.price)}
                                  </span>
                                  {product.originalPrice && (
                                    <span className="ml-1.5 text-[10.5px] text-[#DC2626] decoration-[#DC2626] line-through tabular-nums">
                                      {formatFCFA(product.originalPrice)}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onAddToCart(product)}
                                  aria-label={`Add ${product.name} to cart`}
                                  className="w-8 h-8 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
                                >
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>

                  {/* Visual Categories Photo Strip */}
                  <section>
                    <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900 mb-3.5">
                      Explore Categories
                    </h2>
                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                      {liveCategories.map((cat) => (
                        <button
                          key={cat.slug}
                          type="button"
                          onClick={() => {
                            closeAndClear(false);
                            onSelectCategory(cat.slug);
                          }}
                          className="group relative h-24 sm:h-28 rounded-2xl overflow-hidden bg-slate-900 text-left cursor-pointer"
                        >
                          <ResilientImage
                            src={cat.image}
                            alt={cat.name}
                            className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-500 opacity-80"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-[#1E40AF]/82 via-[#1D4ED8]/28 to-transparent" />
                          <div className="absolute inset-x-3 bottom-2.5">
                            <p className="text-xs font-extrabold text-white leading-tight">
                              {cat.name}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Quick Link to Sold Out / Unavailable Items Page */}
                  {onOpenUnavailable && (
                    <section>
                      <button
                        type="button"
                        onClick={() => {
                          closeAndClear(false);
                          onOpenUnavailable();
                        }}
                        className="w-full rounded-2xl bg-gradient-to-r from-rose-50 via-[#FFF5F7] to-[#EFF6FF] hover:from-rose-100/80 hover:to-blue-50 border border-rose-200/70 text-slate-900 p-4 sm:p-5 flex items-center justify-between gap-4 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <span className="w-11 h-11 rounded-2xl bg-white ring-1 ring-rose-200/80 text-[#E11D48] flex items-center justify-center shrink-0">
                            <PackageX className="w-5 h-5" />
                          </span>
                          <div className="min-w-0">
                            <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                              Sold Out &amp; Unavailable Items ({unavailableCount})
                            </p>
                            <p className="text-[11px] text-slate-500 truncate mt-0.5">
                              View finished products and enable restock notifications
                            </p>
                          </div>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-500 shrink-0" />
                      </button>
                    </section>
                  )}
                </>
              )}

              {/* STATE B: LIVE TYPING RELATED SUGGESTIONS WITH IMAGES */}
              {trimmed && !hasSubmitted && (
                <>
                  {/* Matching Sub-Categories / Parts Quick Jump */}
                  {matchedSubCategories.length > 0 && (
                    <section>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        <span>Matching Sub-Categories &amp; Parts</span>
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {matchedSubCategories.map((item) => (
                          <button
                            key={`${item.categorySlug}-${item.subSlug}`}
                            type="button"
                            onClick={() => {
                              closeAndClear(false);
                              onSelectCategory(item.categorySlug, item.subSlug);
                            }}
                            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-2xl bg-[#F4F8FF] hover:bg-[#1D4ED8] ring-1 ring-blue-100 hover:ring-[#1D4ED8] text-left group transition-all cursor-pointer"
                          >
                            <div>
                              <p className="text-xs font-extrabold text-slate-900 group-hover:text-white">
                                <span className="text-slate-400 group-hover:text-blue-200 font-semibold">
                                  {item.categoryName} ›{' '}
                                </span>
                                {item.subName}
                              </p>
                              {item.subtitle && (
                                <p className="text-[10px] text-slate-500 group-hover:text-blue-100 truncate max-w-[210px]">
                                  {item.subtitle}
                                </p>
                              )}
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-[#1D4ED8] group-hover:text-white shrink-0" />
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Matching Official Brand Stores */}
                  {matchedBrands.length > 0 && (
                    <section>
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-[#1D4ED8]" />
                        <span>Official Brand Stores</span>
                      </p>
                      <div className="flex flex-wrap gap-2.5">
                        {matchedBrands.map((brand) => {
                          const brandPreviewImg = products.find((p) => p.brand === brand.name)?.image;
                          return (
                            <button
                              key={brand.name}
                              type="button"
                              onClick={() => {
                                closeAndClear(false);
                                onSelectBrand(brand.name);
                              }}
                              className="inline-flex items-center gap-2.5 pl-1.5 pr-4 py-1.5 rounded-2xl bg-[#F4F8FF] hover:bg-blue-50 text-left transition-colors cursor-pointer"
                            >
                              {brandPreviewImg && (
                                <div className="w-9 h-9 rounded-xl overflow-hidden bg-white shrink-0">
                                  <ResilientImage
                                    src={brandPreviewImg}
                                    alt={brand.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                              <div>
                                <p className="text-xs font-bold text-slate-900">
                                  {brand.name} Store
                                </p>
                                <p className="text-[10px] text-slate-500 truncate max-w-[160px]">
                                  {brand.tagline}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Direct Matches With Images */}
                  {directMatches.length > 0 && (
                    <section>
                      <div className="flex items-center justify-between gap-2 mb-3.5">
                        <div>
                          <p className="text-[11px] font-bold uppercase tracking-wider text-[#1D4ED8]">
                            Live Suggestions for &ldquo;{trimmed}&rdquo;
                          </p>
                          <h2 className="font-display text-lg font-extrabold text-slate-900">
                            {directMatches.length} Matching{' '}
                            {directMatches.length === 1 ? 'Product' : 'Products'}
                          </h2>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            saveRecentQuery(trimmed);
                            onSearchSubmit(trimmed);
                            setHasSubmitted(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-xl bg-[#1D4ED8]/10 hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-xs font-bold transition-colors cursor-pointer"
                        >
                          <span>See All Results</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                        {directMatches.slice(0, 9).map((product) => {
                          const badge = getBadgeStyle(product);
                          return (
                            <div
                              key={product.id}
                              onClick={() => handleProductPick(product)}
                              className="group p-3 rounded-2xl bg-[#F4F8FF] hover:bg-white hover:shadow-[0_14px_30px_-14px_rgba(29,78,216,0.22)] flex items-center gap-3.5 transition-all cursor-pointer"
                            >
                              <div className="relative w-20 h-20 rounded-xl bg-white overflow-hidden shrink-0">
                                <ResilientImage
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-108 transition-transform duration-300"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                  {badge && (
                                    <span
                                      className={`px-2 py-0.5 rounded-md text-[9.5px] font-extrabold ${badge.className}`}
                                    >
                                      {badge.label}
                                    </span>
                                  )}
                                  <span className="text-[10px] font-bold text-slate-400 uppercase">
                                    {product.brand}
                                  </span>
                                </div>
                                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors truncate">
                                  {product.name}
                                </p>
                                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                                  {product.keySpec}
                                </p>
                                <div className="flex items-center justify-between gap-2 mt-1.5">
                                  <div className="flex items-center gap-1.5">
                                    <span
                                      className={`text-sm font-extrabold tabular-nums ${
                                        product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
                                      }`}
                                    >
                                      {formatFCFA(product.price)}
                                    </span>
                                    {product.reviewCount > 0 && product.rating > 0 && (
                                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-amber-500">
                                        <Star className="w-3 h-3 fill-current" />
                                        {product.rating.toFixed(1)}
                                      </span>
                                    )}
                                  </div>
                                  {product.inStock && product.stockCount > 0 ? (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        onAddToCart(product);
                                      }}
                                      aria-label={`Add ${product.name} to cart`}
                                      className="w-7 h-7 rounded-lg bg-[#1D4ED8]/10 hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <ShoppingCart className="w-3.5 h-3.5" />
                                    </button>
                                  ) : (
                                    <span className="px-2 py-0.5 rounded-md bg-slate-900 text-rose-300 text-[10px] font-bold">
                                      Sold Out
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </section>
                  )}

                  {/* Related Products With Images (Always shown if few/no exact matches) */}
                  {relatedProducts.length > 0 && (
                    <section>
                      <div className="mb-3.5">
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          {directMatches.length === 0
                            ? `Closest Related Suggestions for "${trimmed}"`
                            : 'Related Products With Images'}
                        </p>
                        <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                          {directMatches.length === 0
                            ? 'Explore These Related Products'
                            : 'You Might Also Be Looking For'}
                        </h2>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-4">
                        {relatedProducts.slice(0, 24).map((product) => {
                          const badge = getBadgeStyle(product);
                          return (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => handleProductPick(product)}
                              className="group bg-[#F4F8FF] hover:bg-white rounded-2xl overflow-hidden text-left hover:shadow-md transition-all cursor-pointer"
                            >
                              <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                                <ResilientImage
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                {badge && (
                                  <span
                                    className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9.5px] font-extrabold ${badge.className}`}
                                  >
                                    {badge.label}
                                  </span>
                                )}
                              </div>
                              <div className="p-3">
                                <p className="text-[10px] font-bold uppercase text-slate-400">
                                  {product.brand}
                                </p>
                                <p className="text-xs font-bold text-slate-900 group-hover:text-[#1D4ED8] truncate mt-0.5">
                                  {product.name}
                                </p>
                                <p
                                  className={`text-sm font-extrabold tabular-nums mt-1 ${
                                    product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
                                  }`}
                                >
                                  {formatFCFA(product.price)}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </>
              )}

              {/* STATE C: SUBMITTED FULL-PAGE VISUAL SEARCH RESULTS WITH LARGE PRODUCT IMAGES */}
              {trimmed && hasSubmitted && (
                <>
                  <section>
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-slate-100">
                      <div>
                        <p className="text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                          Visual Search Results
                        </p>
                        <h1 className="font-display text-xl sm:text-3xl font-extrabold text-slate-900 mt-0.5">
                          Results for &ldquo;{trimmed}&rdquo;
                        </h1>
                        <p className="text-xs text-slate-500 mt-1">
                          {directMatches.length > 0
                            ? `${directMatches.length} matching ${directMatches.length === 1 ? 'product' : 'products'} found`
                            : `Showing ${relatedProducts.length} closely related products`}
                        </p>
                      </div>

                      <div className="flex items-center gap-2 overflow-x-auto">
                        {(
                          [
                            { id: 'all', label: 'All Matches' },
                            { id: 'hot_deal', label: 'Hot Deals', icon: Flame },
                            { id: 'new_arrival', label: 'New Arrivals', icon: Sparkles },
                          ] as const
                        ).map((tab) => {
                          const active = resultBadgeFilter === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setResultBadgeFilter(tab.id)}
                              className={`px-3.5 h-9 rounded-xl text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#1D4ED8] text-white'
                                  : 'bg-[#F4F8FF] text-slate-600 hover:bg-slate-100'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {filteredSubmittedProducts.length === 0 ? (
                      <div className="bg-[#F4F8FF] rounded-3xl p-10 text-center mt-6">
                        <p className="font-display text-base font-bold text-slate-900">
                          No items under this badge filter
                        </p>
                        <button
                          type="button"
                          onClick={() => setResultBadgeFilter('all')}
                          className="mt-3 px-4 h-9 rounded-xl bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
                        >
                          Show All Matching Products
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5 mt-6">
                        {filteredSubmittedProducts.map((product) => {
                          const badge = getBadgeStyle(product);
                          const wishlisted = wishlistIds.includes(product.id);
                          return (
                            <div
                              key={product.id}
                              className="group bg-[#F4F8FF] hover:bg-white rounded-3xl overflow-hidden hover:shadow-[0_20px_40px_-16px_rgba(29,78,216,0.22)] transition-all flex flex-col"
                            >
                              <div
                                onClick={() => handleProductPick(product)}
                                className="relative aspect-[4/3] bg-slate-100 overflow-hidden cursor-pointer"
                              >
                                <ResilientImage
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                {badge && (
                                  <span
                                    className={`absolute top-3 left-3 px-2.5 py-1 rounded-lg text-[10px] font-extrabold shadow-xs ${badge.className}`}
                                  >
                                    {badge.label}
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleWishlist(product.id);
                                  }}
                                  aria-label="Save to wishlist"
                                  className={`absolute top-3 right-3 w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer ${
                                    wishlisted
                                      ? 'bg-rose-50 text-[#E11D48]'
                                      : 'bg-white/90 text-slate-600 hover:text-[#E11D48]'
                                  }`}
                                >
                                  <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                                </button>
                              </div>

                              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                                <button
                                  type="button"
                                  onClick={() => handleProductPick(product)}
                                  className="text-left cursor-pointer"
                                >
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                    {product.brand} · {product.categoryName}
                                  </p>
                                  <h3 className="text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-2 mt-0.5 leading-snug">
                                    {product.name}
                                  </h3>
                                  <p className="text-[11px] text-slate-500 line-clamp-1 mt-1">
                                    {product.keySpec}
                                  </p>
                                </button>

                                <div className="flex items-center justify-between gap-2 pt-1">
                                  <div>
                                    <span
                                      className={`font-display text-sm sm:text-base font-extrabold tabular-nums ${
                                        product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
                                      }`}
                                    >
                                      {formatFCFA(product.price)}
                                    </span>
                                    {product.originalPrice && (
                                      <span className="ml-1.5 text-[10.5px] text-[#DC2626] decoration-[#DC2626] line-through tabular-nums">
                                        {formatFCFA(product.originalPrice)}
                                      </span>
                                    )}
                                  </div>

                                  {product.inStock && product.stockCount > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => onAddToCart(product)}
                                      className="px-3 h-8 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                                    >
                                      <ShoppingCart className="w-3.5 h-3.5" />
                                      <span>Add</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleProductPick(product)}
                                      className="px-2.5 h-8 rounded-xl bg-slate-900 hover:bg-slate-800 text-rose-200 text-[11px] font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                                    >
                                      <PackageX className="w-3.5 h-3.5" />
                                      <span>Sold Out</span>
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Related Products Below Search Results */}
                  {directMatches.length > 0 && relatedProducts.length > 0 && (
                    <section className="pt-4 border-t border-slate-100">
                      <h2 className="font-display text-lg font-extrabold text-slate-900 mb-4">
                        Related Products You May Like
                      </h2>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {relatedProducts.slice(0, 24).map((product) => {
                          const badge = getBadgeStyle(product);
                          return (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => handleProductPick(product)}
                              className="group bg-[#F4F8FF] hover:bg-white rounded-2xl overflow-hidden text-left hover:shadow-md transition-all cursor-pointer"
                            >
                              <div className="relative aspect-[4/3] bg-slate-100 overflow-hidden">
                                <ResilientImage
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                {badge && (
                                  <span
                                    className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9.5px] font-extrabold ${badge.className}`}
                                  >
                                    {badge.label}
                                  </span>
                                )}
                              </div>
                              <div className="p-3">
                                <p className="text-[10px] font-bold uppercase text-slate-400">
                                  {product.brand}
                                </p>
                                <p className="text-xs font-bold text-slate-900 group-hover:text-[#1D4ED8] truncate mt-0.5">
                                  {product.name}
                                </p>
                                <p
                                  className={`text-sm font-extrabold tabular-nums mt-1 ${
                                    product.isHotDeal ? 'text-[#1D4ED8]' : 'text-slate-900'
                                  }`}
                                >
                                  {formatFCFA(product.price)}
                                </p>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </>
              )}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
