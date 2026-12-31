import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowDownUp,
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
import { formatFCFA, isUnbrandedBrand } from '../utils/marketplaceStorage';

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
  'iPhone',
  'Samsung',
  'Battery',
  'Screen',
  'Oraimo',
  'Charger',
  'TV Mount',
  'Hot Deal',
  'New Arrival',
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
      className: 'bg-[#16A34A] text-white',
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
  const [priceSort, setPriceSort] = useState<'relevance' | 'low-to-high' | 'high-to-low'>('relevance');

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

  const sortedDirectMatches = useMemo(() => {
    if (priceSort === 'low-to-high') {
      return [...directMatches].sort((a, b) => a.price - b.price);
    }
    if (priceSort === 'high-to-low') {
      return [...directMatches].sort((a, b) => b.price - a.price);
    }
    return directMatches;
  }, [directMatches, priceSort]);

  const filteredSubmittedProducts = useMemo(() => {
    const pool = directMatches.length > 0 ? directMatches : relatedProducts;
    const badgeFiltered =
      resultBadgeFilter === 'hot_deal'
        ? pool.filter((p) => p.isHotDeal)
        : resultBadgeFilter === 'new_arrival'
          ? pool.filter((p) => p.isNewArrival)
          : pool;
    if (priceSort === 'low-to-high') {
      return [...badgeFiltered].sort((a, b) => a.price - b.price);
    }
    if (priceSort === 'high-to-low') {
      return [...badgeFiltered].sort((a, b) => b.price - a.price);
    }
    return badgeFiltered;
  }, [directMatches, relatedProducts, resultBadgeFilter, priceSort]);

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
          <div className="shrink-0 bg-white/95 backdrop-blur-xl border-b border-slate-100 px-3.5 sm:px-6 pt-[max(0.75rem,env(safe-area-inset-top))] pb-3">
            <div className="max-w-[1120px] mx-auto">
              <div className="flex items-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={() => closeAndClear(false)}
                  aria-label="Close search and clear"
                  className="w-10 h-10 rounded-full bg-slate-100/80 hover:bg-slate-200/70 text-slate-700 hover:text-[#1D4ED8] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <form
                  onSubmit={handleSubmitForm}
                  className="flex-1 min-w-0 flex items-center h-11 sm:h-12 pl-3.5 pr-1.5 rounded-full bg-[#F5F7FA] ring-1 ring-slate-200/90 focus-within:bg-white focus-within:ring-2 focus-within:ring-[#1D4ED8] transition-all"
                >
                  <Search className="w-4 h-4 sm:w-5 sm:h-5 text-[#1D4ED8] shrink-0 mr-2" />
                  <input
                    ref={inputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      onSearchChange(e.target.value);
                      setHasSubmitted(false);
                    }}
                    placeholder="Search products, parts, brands..."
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
                      className="w-7 h-7 rounded-full hover:bg-slate-200/70 text-slate-400 hover:text-slate-700 flex items-center justify-center mr-1 shrink-0 cursor-pointer"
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
                    className="w-8 h-8 rounded-full hover:bg-blue-100/70 text-[#1D4ED8] flex items-center justify-center mr-1 shrink-0 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {photoScanBusy ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4" />
                    )}
                  </button>
                  <button
                    type="submit"
                    className="h-8 sm:h-9 px-3.5 sm:px-5 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-bold transition-colors shrink-0 cursor-pointer"
                  >
                    Search
                  </button>
                </form>
              </div>
              {photoScanNote && (
                <p className="mt-2 text-xs font-semibold text-[#1D4ED8] px-2">{photoScanNote}</p>
              )}

              {/* Show Trending Chips ONLY when input is empty so typing stays clean & uncluttered */}
              {!trimmed && (
                <div className="mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
                  <TrendingUp className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0 mr-0.5" />
                  {TRENDING_QUERIES.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleQuickQuery(chip)}
                      className="px-3 py-1 rounded-full text-xs font-semibold whitespace-nowrap bg-slate-100/90 hover:bg-blue-50 text-slate-700 hover:text-[#1D4ED8] transition-colors cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              )}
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
              className="max-w-[1120px] mx-auto px-4 sm:px-6 py-5 sm:py-7 space-y-6 pb-20"
              onClick={(e) => {
                if (e.target === e.currentTarget) {
                  closeAndClear(false);
                }
              }}
            >
              {/* STATE A: EMPTY QUERY — CLEAN PAST SEARCHES + POPULAR PICKS */}
              {!trimmed && (
                <>
                  {recentQueries.length > 0 && (
                    <section>
                      <div className="flex items-center justify-between mb-2.5">
                        <h2 className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                          <Clock className="w-3.5 h-3.5 text-[#1D4ED8]" />
                          <span>Recent</span>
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
                          Clear
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {recentQueries.slice(0, 8).map((rq) => (
                          <div
                            key={rq}
                            className="inline-flex items-center rounded-full bg-slate-100/80 hover:bg-blue-50/80 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => handleQuickQuery(rq)}
                              className="inline-flex items-center gap-1.5 pl-3 pr-1.5 py-1.5 text-xs font-semibold text-slate-700 hover:text-[#1D4ED8] cursor-pointer"
                            >
                              <span>{rq}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => removeRecentQuery(rq)}
                              aria-label={`Remove "${rq}" from past searches`}
                              className="pr-2.5 py-1.5 text-slate-400 hover:text-[#E11D48] transition-colors cursor-pointer"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Compact Scrollable Categories Row */}
                  <section>
                    <h2 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
                      Browse Categories
                    </h2>
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {liveCategories.map((cat) => (
                        <button
                          key={cat.slug}
                          type="button"
                          onClick={() => {
                            closeAndClear(false);
                            onSelectCategory(cat.slug);
                          }}
                          className="inline-flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full bg-[#F5F7FA] hover:bg-blue-50 border border-slate-200/70 hover:border-blue-200 text-xs font-bold text-slate-800 hover:text-[#1D4ED8] whitespace-nowrap transition-colors cursor-pointer shrink-0"
                        >
                          <span className="w-6 h-6 rounded-full overflow-hidden bg-slate-200 shrink-0">
                            <ResilientImage
                              src={cat.image}
                              alt={cat.name}
                              className="w-full h-full object-cover"
                            />
                          </span>
                          <span>{cat.name}</span>
                        </button>
                      ))}
                    </div>
                  </section>

                  {/* Clean Borderless Popular Picks Grid */}
                  <section>
                    <div className="flex items-baseline justify-between gap-3 mb-3.5">
                      <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                        Popular Picks
                      </h2>
                      <span className="text-xs font-medium text-slate-400 tabular-nums">
                        {products.length} items
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                      {defaultSuggestedProducts.slice(0, 8).map((product) => {
                        const badge = getBadgeStyle(product);
                        const wishlisted = wishlistIds.includes(product.id);
                        return (
                          <div key={product.id} className="group flex flex-col">
                            <div
                              onClick={() => handleProductPick(product)}
                              className="relative aspect-square rounded-2xl bg-slate-100 overflow-hidden cursor-pointer"
                            >
                              <ResilientImage
                                src={product.image}
                                alt={product.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                              />
                              {badge && (
                                <span
                                  className={`absolute top-2 left-2 px-2 py-0.5 rounded-md text-[9.5px] font-extrabold tracking-wide shadow-xs ${badge.className}`}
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
                                className={`absolute top-2 right-2 w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer ${
                                  wishlisted
                                    ? 'bg-rose-50 text-[#E11D48]'
                                    : 'bg-white/85 text-slate-600 hover:text-[#E11D48]'
                                }`}
                              >
                                <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                              </button>
                            </div>
                            <div className="pt-2 px-0.5 flex-1 flex flex-col justify-between gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleProductPick(product)}
                                className="text-left cursor-pointer"
                              >
                                {!isUnbrandedBrand(product.brand) && (
                                  <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">
                                    {product.brand}
                                  </p>
                                )}
                                <h3 className="text-xs sm:text-[13px] font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-2 leading-snug">
                                  {product.name}
                                </h3>
                              </button>
                              <div className="flex items-center justify-between gap-2 pt-0.5">
                                <div className="min-w-0">
                                  <span className="font-display text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums">
                                    {formatFCFA(product.price)}
                                  </span>
                                  {product.originalPrice && product.originalPrice > product.price && (
                                    <span className="ml-1.5 text-[10px] text-[#DC2626] decoration-[#DC2626] line-through tabular-nums">
                                      {formatFCFA(product.originalPrice)}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() => onAddToCart(product)}
                                  aria-label={`Add ${product.name} to cart`}
                                  className="w-7 h-7 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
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

                  {onOpenUnavailable && unavailableCount > 0 && (
                    <section className="pt-2">
                      <button
                        type="button"
                        onClick={() => {
                          closeAndClear(false);
                          onOpenUnavailable();
                        }}
                        className="w-full rounded-2xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/80 text-slate-800 px-4 py-3 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <PackageX className="w-4 h-4 text-[#E11D48] shrink-0" />
                          <span className="text-xs font-bold truncate">
                            Sold Out &amp; Restock Alerts ({unavailableCount})
                          </span>
                        </div>
                        <ArrowRight className="w-4 h-4 text-slate-400 shrink-0" />
                      </button>
                    </section>
                  )}
                </>
              )}

              {/* STATE B: LIVE TYPING — ULTRA-CLEAN, SCANNABLE, ZERO CLUTTER */}
              {trimmed && !hasSubmitted && (
                <div className="space-y-5">
                  {/* Single Compact Horizontal Quick-Jump Rail (Brands + Sub-Categories merged cleanly) */}
                  {(matchedBrands.length > 0 || matchedSubCategories.length > 0) && (
                    <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                      {matchedBrands.slice(0, 4).map((brand) => (
                        <button
                          key={`brand-${brand.name}`}
                          type="button"
                          onClick={() => {
                            closeAndClear(false);
                            onSelectBrand(brand.name);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-blue-50 hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-xs font-bold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                        >
                          <Store className="w-3.5 h-3.5" />
                          <span>{brand.name}</span>
                        </button>
                      ))}
                      {matchedSubCategories.slice(0, 4).map((item) => (
                        <button
                          key={`sub-${item.categorySlug}-${item.subSlug}`}
                          type="button"
                          onClick={() => {
                            closeAndClear(false);
                            onSelectCategory(item.categorySlug, item.subSlug);
                          }}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-900 text-slate-700 hover:text-white text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer shrink-0"
                        >
                          <Layers className="w-3 h-3 opacity-70" />
                          <span>{item.subName}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Clean Scannable Direct Matches */}
                  {directMatches.length > 0 ? (
                    <section>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                        <p className="text-xs font-bold text-slate-500">
                          {directMatches.length} {directMatches.length === 1 ? 'result' : 'results'} for{' '}
                          <span className="text-slate-900">&ldquo;{trimmed}&rdquo;</span>
                        </p>
                        <div className="flex items-center gap-1.5">
                          <div className="inline-flex items-center gap-1 rounded-full bg-slate-100/90 px-2.5 h-8 text-slate-600">
                            <ArrowDownUp className="w-3 h-3 text-[#1D4ED8] shrink-0" />
                            <select
                              value={priceSort}
                              onChange={(e) =>
                                setPriceSort(
                                  e.target.value as 'relevance' | 'low-to-high' | 'high-to-low'
                                )
                              }
                              aria-label="Sort search results by price"
                              className="bg-transparent text-[11px] font-bold text-slate-800 focus:outline-none cursor-pointer pr-1"
                            >
                              <option value="relevance">Sort: Best Match</option>
                              <option value="low-to-high">Price: Low to High</option>
                              <option value="high-to-low">Price: High to Low</option>
                            </select>
                          </div>
                          {directMatches.length > 6 && (
                            <button
                              type="button"
                              onClick={() => {
                                saveRecentQuery(trimmed);
                                onSearchSubmit(trimmed);
                                setHasSubmitted(true);
                              }}
                              className="inline-flex items-center gap-1 text-xs font-bold text-[#1D4ED8] hover:underline cursor-pointer pl-1"
                            >
                              <span>All {directMatches.length}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="divide-y divide-slate-100 sm:divide-y-0 sm:grid sm:grid-cols-2 sm:gap-3">
                        {sortedDirectMatches.slice(0, 8).map((product) => {
                          const badge = getBadgeStyle(product);
                          return (
                            <div
                              key={product.id}
                              onClick={() => handleProductPick(product)}
                              className="group py-2.5 sm:p-2.5 sm:rounded-2xl sm:border sm:border-slate-100 sm:hover:border-blue-200 sm:hover:bg-[#F8FAFF] flex items-center gap-3 transition-all cursor-pointer"
                            >
                              <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-slate-100 overflow-hidden shrink-0">
                                <ResilientImage
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors truncate">
                                  {product.name}
                                </p>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  {!isUnbrandedBrand(product.brand) && (
                                    <span className="text-[11px] font-medium text-slate-400 truncate">
                                      {product.brand}
                                    </span>
                                  )}
                                  {badge && (
                                    <span
                                      className={`px-1.5 py-0.5 rounded text-[9px] font-extrabold leading-none ${badge.className}`}
                                    >
                                      {badge.label}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-baseline gap-1.5 mt-1">
                                  <span className="text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums">
                                    {formatFCFA(product.price)}
                                  </span>
                                  {product.originalPrice && product.originalPrice > product.price && (
                                    <span className="text-[10.5px] text-[#DC2626] decoration-[#DC2626] line-through tabular-nums">
                                      {formatFCFA(product.originalPrice)}
                                    </span>
                                  )}
                                </div>
                              </div>
                              {product.inStock && product.stockCount > 0 ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onAddToCart(product);
                                  }}
                                  aria-label={`Add ${product.name} to cart`}
                                  className="w-8 h-8 rounded-full bg-slate-100 hover:bg-[#1D4ED8] text-slate-700 hover:text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                                >
                                  <ShoppingCart className="w-3.5 h-3.5" />
                                </button>
                              ) : (
                                <span className="text-[10px] font-bold text-rose-600 shrink-0">
                                  Sold Out
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {directMatches.length > 8 && (
                        <button
                          type="button"
                          onClick={() => {
                            saveRecentQuery(trimmed);
                            onSearchSubmit(trimmed);
                            setHasSubmitted(true);
                          }}
                          className="mt-4 w-full h-10 rounded-xl bg-[#F4F8FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span>See all {directMatches.length} matching products</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </section>
                  ) : (
                    <div className="rounded-2xl bg-slate-50 border border-slate-100 px-5 py-6 text-center">
                      <p className="text-sm font-bold text-slate-900">
                        No exact match for &ldquo;{trimmed}&rdquo;
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Try a shorter model name (e.g. iPhone 11, Samsung A13) or tap the camera icon to scan your part.
                      </p>
                    </div>
                  )}

                  {/* Show compact Related Picks ONLY when there are fewer than 4 direct matches */}
                  {directMatches.length < 4 && relatedProducts.length > 0 && (
                    <section className="pt-2">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3">
                        Related Products
                      </h2>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
                        {relatedProducts.slice(0, 6).map((product) => {
                          const badge = getBadgeStyle(product);
                          return (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => handleProductPick(product)}
                              className="group text-left cursor-pointer"
                            >
                              <div className="relative aspect-square rounded-2xl bg-slate-100 overflow-hidden">
                                <ResilientImage
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                {badge && (
                                  <span
                                    className={`absolute top-2 left-2 px-1.5 py-0.5 rounded text-[9px] font-extrabold ${badge.className}`}
                                  >
                                    {badge.label}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-slate-900 group-hover:text-[#1D4ED8] line-clamp-1 mt-2">
                                {product.name}
                              </p>
                              <p className="text-xs font-extrabold text-slate-900 tabular-nums mt-0.5">
                                {formatFCFA(product.price)}
                              </p>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  )}
                </div>
              )}

              {/* STATE C: SUBMITTED FULL-PAGE RESULTS — CLEAN BORDERLESS GRID */}
              {trimmed && hasSubmitted && (
                <>
                  <section>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
                      <div>
                        <h1 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900">
                          &ldquo;{trimmed}&rdquo;
                        </h1>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {directMatches.length > 0
                            ? `${directMatches.length} ${directMatches.length === 1 ? 'product' : 'products'} found`
                            : `Showing ${relatedProducts.length} related items`}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {(
                          [
                            { id: 'all', label: 'All' },
                            { id: 'hot_deal', label: 'Hot Deals', icon: Flame },
                            { id: 'new_arrival', label: 'New', icon: Sparkles },
                          ] as const
                        ).map((tab) => {
                          const active = resultBadgeFilter === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              onClick={() => setResultBadgeFilter(tab.id)}
                              className={`px-3.5 h-8 rounded-full text-xs font-bold whitespace-nowrap transition-colors cursor-pointer ${
                                active
                                  ? 'bg-[#1D4ED8] text-white'
                                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                        <div className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-3 h-8 text-slate-700">
                          <ArrowDownUp className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                          <select
                            value={priceSort}
                            onChange={(e) =>
                              setPriceSort(
                                e.target.value as 'relevance' | 'low-to-high' | 'high-to-low'
                              )
                            }
                            aria-label="Sort search results by price"
                            className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer pr-1"
                          >
                            <option value="relevance">Best Match</option>
                            <option value="low-to-high">Price: Low to High</option>
                            <option value="high-to-low">Price: High to Low</option>
                          </select>
                        </div>
                      </div>
                    </div>

                    {filteredSubmittedProducts.length === 0 ? (
                      <div className="bg-slate-50 rounded-2xl p-8 text-center mt-5">
                        <p className="font-display text-sm font-bold text-slate-900">
                          No items under this filter
                        </p>
                        <button
                          type="button"
                          onClick={() => setResultBadgeFilter('all')}
                          className="mt-3 px-4 h-9 rounded-full bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
                        >
                          Show All Results
                        </button>
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 mt-5">
                        {filteredSubmittedProducts.map((product) => {
                          const badge = getBadgeStyle(product);
                          const wishlisted = wishlistIds.includes(product.id);
                          return (
                            <div key={product.id} className="group flex flex-col">
                              <div
                                onClick={() => handleProductPick(product)}
                                className="relative aspect-square rounded-2xl bg-slate-100 overflow-hidden cursor-pointer"
                              >
                                <ResilientImage
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                />
                                {badge && (
                                  <span
                                    className={`absolute top-2.5 left-2.5 px-2 py-0.5 rounded-md text-[9.5px] font-extrabold shadow-xs ${badge.className}`}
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
                                  className={`absolute top-2.5 right-2.5 w-7 h-7 rounded-full backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer ${
                                    wishlisted
                                      ? 'bg-rose-50 text-[#E11D48]'
                                      : 'bg-white/85 text-slate-600 hover:text-[#E11D48]'
                                  }`}
                                >
                                  <Heart className={`w-3.5 h-3.5 ${wishlisted ? 'fill-current' : ''}`} />
                                </button>
                              </div>

                              <div className="pt-2.5 px-0.5 flex-1 flex flex-col justify-between gap-2">
                                <button
                                  type="button"
                                  onClick={() => handleProductPick(product)}
                                  className="text-left cursor-pointer"
                                >
                                  {!isUnbrandedBrand(product.brand) && (
                                    <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400 truncate">
                                      {product.brand}
                                    </p>
                                  )}
                                  <h3 className="text-xs sm:text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-2 leading-snug">
                                    {product.name}
                                  </h3>
                                </button>

                                <div className="flex items-center justify-between gap-2">
                                  <div className="min-w-0">
                                    <span className="font-display text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums">
                                      {formatFCFA(product.price)}
                                    </span>
                                    {product.originalPrice && product.originalPrice > product.price && (
                                      <span className="ml-1.5 text-[10px] text-[#DC2626] decoration-[#DC2626] line-through tabular-nums">
                                        {formatFCFA(product.originalPrice)}
                                      </span>
                                    )}
                                  </div>

                                  {product.inStock && product.stockCount > 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => onAddToCart(product)}
                                      aria-label={`Add ${product.name} to cart`}
                                      className="w-8 h-8 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer"
                                    >
                                      <ShoppingCart className="w-3.5 h-3.5" />
                                    </button>
                                  ) : (
                                    <span className="text-[10px] font-bold text-rose-600 shrink-0">
                                      Sold Out
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Compact Related Products Below Submitted Results (Max 8) */}
                  {directMatches.length > 0 && relatedProducts.length > 0 && (
                    <section className="pt-5 border-t border-slate-100">
                      <h2 className="font-display text-base font-extrabold text-slate-900 mb-3.5">
                        You May Also Like
                      </h2>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5 sm:gap-4">
                        {relatedProducts.slice(0, 8).map((product) => {
                          const badge = getBadgeStyle(product);
                          return (
                            <button
                              key={product.id}
                              type="button"
                              onClick={() => handleProductPick(product)}
                              className="group text-left cursor-pointer"
                            >
                              <div className="relative aspect-square rounded-2xl bg-slate-100 overflow-hidden">
                                <ResilientImage
                                  src={product.image}
                                  alt={product.name}
                                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                />
                                {badge && (
                                  <span
                                    className={`absolute top-2 left-2 px-1.5 py-0.5 rounded text-[9px] font-extrabold ${badge.className}`}
                                  >
                                    {badge.label}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-bold text-slate-900 group-hover:text-[#1D4ED8] line-clamp-1 mt-2">
                                {product.name}
                              </p>
                              <p className="text-xs font-extrabold text-slate-900 tabular-nums mt-0.5">
                                {formatFCFA(product.price)}
                              </p>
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
