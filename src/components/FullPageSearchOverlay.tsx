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
  MessageCircle,
  PackageX,
  RotateCcw,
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
import { buildWhatsAppUrl, formatFCFA, isUnbrandedBrand, loadSiteSettings } from '../utils/marketplaceStorage';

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
  ram: ['ram', 'ddr3', 'ddr4', 'ddr5', 'sodimm', 'dimm', 'memory', 'memoire'],
  rame: ['ram', 'ddr3', 'ddr4', 'ddr5', 'sodimm', 'dimm', 'memory', 'memoire'],
  memoire: ['ram', 'ddr3', 'ddr4', 'ddr5', 'memory', 'ssd'],
  memory: ['ram', 'ddr3', 'ddr4', 'ddr5', 'sodimm', 'sd'],
  laptop: ['laptop', 'macbook', 'notebook', 'computer', 'pc', 'ultrabook', 'elitebook', 'thinkpad'],
  ordinateur: ['laptop', 'computer', 'pc', 'macbook', 'notebook'],
  computer: ['laptop', 'pc', 'desktop', 'keyboard', 'mouse', 'monitor'],
  phone: ['phone', 'smartphone', 'iphone', 'galaxy', 'samsung', 'infinix', 'tecno', 'itel'],
  telephone: ['phone', 'smartphone', 'iphone', 'samsung', 'infinix', 'tecno', 'itel'],
  screen: ['screen', 'lcd', 'oled', 'amoled', 'display', 'digitizer', 'afficheur', 'ecran'],
  ecran: ['screen', 'lcd', 'oled', 'amoled', 'display', 'afficheur', 'ecran'],
  ecrans: ['screen', 'lcd', 'oled', 'amoled', 'display', 'afficheur', 'ecran'],
  afficheur: ['screen', 'lcd', 'oled', 'amoled', 'display'],
  lcd: ['lcd', 'screen', 'oled', 'amoled', 'display'],
  battery: ['battery', 'batterie', 'li-ion', 'mah', 'eb-ba'],
  batterie: ['battery', 'batterie', 'li-ion', 'mah', 'eb-ba'],
  bactery: ['battery', 'batterie', 'li-ion'],
  bacttery: ['battery', 'batterie', 'li-ion'],
  baterie: ['battery', 'batterie', 'li-ion'],
  charger: ['charger', 'chargeur', 'adapter', 'adaptateur', 'power bank', 'gan'],
  chargeur: ['charger', 'chargeur', 'adapter', 'adaptateur', 'power bank'],
  cable: ['cable', 'usb', 'type-c', 'lightning', 'hdmi', 'cord'],
  ecouteur: ['earbud', 'earbuds', 'earphone', 'earphones', 'airpods', 'freepods', 'pods'],
  ecouteurs: ['earbud', 'earbuds', 'earphone', 'earphones', 'airpods', 'freepods', 'pods'],
  earphone: ['earphone', 'earphones', 'earbud', 'earbuds', 'ecouteur', 'airpods', 'freepods', 'pods'],
  earbud: ['earbud', 'earbuds', 'earphone', 'earphones', 'ecouteur', 'airpods', 'freepods', 'pods'],
  casque: ['headphone', 'headphones', 'headset', 'casque'],
  headphone: ['headphone', 'headphones', 'headset', 'casque'],
  headephone: ['headphone', 'headphones', 'headset', 'casque'],
  headset: ['headset', 'headphone', 'headphones', 'casque'],
  speaker: ['speaker', 'speakers', 'enceinte', 'soundbar', 'baffle'],
  enceinte: ['speaker', 'speakers', 'enceinte', 'soundbar', 'baffle'],
  keyboard: ['keyboard', 'clavier'],
  clavier: ['keyboard', 'clavier'],
  mouse: ['mouse', 'souris'],
  souris: ['mouse', 'souris'],
  watch: ['watch', 'smartwatch', 'montre'],
  montre: ['watch', 'smartwatch', 'montre'],
  cover: ['cover', 'case', 'coque', 'housing', 'back cover', 'pochette'],
  coque: ['cover', 'case', 'coque', 'housing', 'pochette'],
  tv: ['tv', 'television', 'mount', 'bracket', 'wall mount', 'remote'],
  support: ['mount', 'bracket', 'stand', 'holder', 'support'],
  ssd: ['ssd', 'nvme', 'storage', 'drive', 'hard drive'],
  deal: ['hot_deal', 'discount', 'sale', 'promo'],
  promo: ['hot_deal', 'discount', 'sale'],
  hot: ['hot_deal'],
  new: ['new_arrival'],
};

function normalizeSearchText(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Highlights all accent- & case-insensitive occurrences of the searched word(s)
 * inside a product title or brand name using a crisp color tag.
 */
function renderHighlightedText(text: string, rawQuery?: string): React.ReactNode {
  const cleaned = (rawQuery || '').trim();
  if (!cleaned || !text) return text;

  const stopTokens = new Set(['for', 'pour', 'de', 'du', 'des', 'le', 'la', 'les', 'the', 'and', 'with', 'avec', 'in', 'of']);
  const normQuery = normalizeSearchText(cleaned);
  const rawParts = normQuery.split(/[\s/]+/).filter(Boolean);
  const filteredParts = rawParts.filter((t) => (rawParts.length > 1 ? t.length >= 2 && !stopTokens.has(t) : true));
  const terms = Array.from(new Set(filteredParts.length > 0 ? filteredParts : [normQuery]))
    .filter(Boolean)
    .sort((a, b) => b.length - a.length);

  if (terms.length === 0) return text;

  // Build accent-normalized mirror string with 1-to-1 character index mapping to original `text`
  const origChars = Array.from(text);
  const normChars: string[] = [];
  const normToOrigIdx: number[] = [];
  for (let i = 0; i < origChars.length; i++) {
    const piece = origChars[i].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    for (const ch of piece) {
      normChars.push(ch);
      normToOrigIdx.push(i);
    }
  }
  const normStr = normChars.join('');
  if (!normStr) return text;

  const pattern = new RegExp(terms.map((t) => escapeRegex(t)).join('|'), 'g');
  const highlightedOrig = new Array<boolean>(origChars.length).fill(false);
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(normStr)) !== null) {
    if (!match[0]) {
      pattern.lastIndex += 1;
      continue;
    }
    const startNorm = match.index;
    const endNorm = startNorm + match[0].length - 1;
    const startOrig = normToOrigIdx[startNorm];
    const endOrig = normToOrigIdx[endNorm];
    if (startOrig !== undefined && endOrig !== undefined) {
      for (let idx = startOrig; idx <= endOrig; idx++) {
        highlightedOrig[idx] = true;
      }
    }
  }

  // Group contiguous highlighted vs plain runs
  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  while (cursor < origChars.length) {
    const isHit = highlightedOrig[cursor];
    let end = cursor + 1;
    while (end < origChars.length && highlightedOrig[end] === isHit) {
      end++;
    }
    const chunk = origChars.slice(cursor, end).join('');
    if (isHit) {
      nodes.push(
        <mark
          key={`hl-${cursor}`}
          className="bg-[#DBEAFE] text-[#1D4ED8] rounded-[4px] px-0.5 font-extrabold"
        >
          {chunk}
        </mark>
      );
    } else {
      nodes.push(<React.Fragment key={`tx-${cursor}`}>{chunk}</React.Fragment>);
    }
    cursor = end;
  }

  return nodes;
}

/**
 * Matches a token ONLY at the start of a word (so "ram"/"rame" NEVER matches inside "frame",
 * "ceramic", or "program"), while allowing exact SKU/code substring matches for digit codes.
 */
function hasWordStartMatch(haystack: string, token: string): boolean {
  if (!haystack || !token) return false;
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(token)}`);
  return re.test(haystack);
}

function hasExactWordMatch(haystack: string, token: string): boolean {
  if (!haystack || !token) return false;
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(token)}(?:$|[^a-z0-9])`);
  return re.test(haystack);
}

function scoreProductForQuery(product: Product, rawQuery: string): number {
  const q = normalizeSearchText(rawQuery.trim());
  if (!q) return 0;

  const stopTokens = new Set(['for', 'pour', 'de', 'du', 'des', 'le', 'la', 'les', 'the', 'and', 'with', 'avec', 'in', 'of']);
  const rawTokens = q.split(/[\s/]+/).filter((t) => t.length >= 2 && !stopTokens.has(t));
  const tokens = rawTokens.length > 0 ? rawTokens : [q];

  const name = normalizeSearchText(product.name);
  const brand = normalizeSearchText(product.brand);
  const catName = normalizeSearchText(product.categoryName);
  const catSlug = normalizeSearchText(product.category);
  const subName = normalizeSearchText(product.subCategoryName || '');
  const subSlug = normalizeSearchText(product.subCategory || '');
  const keySpec = normalizeSearchText(product.keySpec);
  const shortDesc = normalizeSearchText(product.shortDesc);
  const sku = normalizeSearchText(product.sku || '');
  const specsText = normalizeSearchText(product.specs.map((s) => `${s.label} ${s.value}`).join(' '));
  const badgeText = product.isHotDeal
    ? 'hot deal sale discount promo'
    : product.isNewArrival
      ? 'new arrival latest'
      : '';

  let score = 0;

  // Full phrase word-boundary match
  if (name === q) score += 140;
  else if (name.startsWith(q) && (name.length === q.length || /[^a-z0-9]/.test(name[q.length]))) {
    score += 105;
  } else if (hasExactWordMatch(name, q)) {
    score += 85;
  } else if (hasWordStartMatch(name, q)) {
    score += 68;
  }

  if (brand === q) score += 90;
  else if (hasWordStartMatch(brand, q)) score += 60;

  if (sku && sku.includes(q) && q.length >= 3) score += 95;
  if (hasWordStartMatch(subName, q) || hasWordStartMatch(subSlug, q)) score += 55;
  if (hasWordStartMatch(catName, q) || hasWordStartMatch(catSlug, q)) score += 45;
  if (hasWordStartMatch(keySpec, q)) score += 36;
  if (hasExactWordMatch(shortDesc, q)) score += 22;
  if (hasExactWordMatch(specsText, q)) score += 20;
  if (badgeText && hasWordStartMatch(badgeText, q)) score += 35;

  let matchedTokenCount = 0;

  for (const token of tokens) {
    let tokenScore = 0;
    const isCodeToken = /\d/.test(token) && token.length >= 3;

    // 1. Direct word-start / exact-word matches (NEVER mid-word like "rame" inside "frame"!)
    if (hasExactWordMatch(name, token)) tokenScore += 42;
    else if (hasWordStartMatch(name, token) || (isCodeToken && name.includes(token))) tokenScore += 30;

    if (hasExactWordMatch(brand, token)) tokenScore += 34;
    else if (hasWordStartMatch(brand, token)) tokenScore += 24;

    if (sku && (hasExactWordMatch(sku, token) || (isCodeToken && sku.includes(token)))) {
      tokenScore += 45;
    }

    if (hasWordStartMatch(subName, token) || hasWordStartMatch(subSlug, token)) tokenScore += 28;
    if (hasWordStartMatch(catName, token) || hasWordStartMatch(catSlug, token)) tokenScore += 20;
    if (hasExactWordMatch(keySpec, token)) tokenScore += 20;
    else if (hasWordStartMatch(keySpec, token)) tokenScore += 14;
    if (hasExactWordMatch(specsText, token)) tokenScore += 14;
    if (hasExactWordMatch(shortDesc, token)) tokenScore += 10;
    if (badgeText && hasExactWordMatch(badgeText, token)) tokenScore += 22;

    // 2. Exact synonym / French-English / common-typo expansion (ONLY exact key match, never partial)
    const singular = token.endsWith('s') && token.length > 3 ? token.slice(0, -1) : token;
    const synTerms = SYNONYM_MAP[token] || SYNONYM_MAP[singular];
    if (synTerms) {
      let synHit = 0;
      for (const term of synTerms) {
        if (term === product.allocation) {
          synHit = Math.max(synHit, 26);
        } else if (hasExactWordMatch(name, term) || hasWordStartMatch(subName, term)) {
          synHit = Math.max(synHit, 32);
        } else if (hasWordStartMatch(name, term) || hasWordStartMatch(catName, term)) {
          synHit = Math.max(synHit, 24);
        } else if (hasExactWordMatch(keySpec, term) || hasExactWordMatch(specsText, term)) {
          synHit = Math.max(synHit, 18);
        }
      }
      tokenScore += synHit;
    }

    if (tokenScore > 0) {
      matchedTokenCount += 1;
      score += tokenScore;
    }
  }

  // For multi-word queries (e.g. "iPhone 11 battery"), penalize items that missed required words
  if (tokens.length > 1) {
    if (matchedTokenCount === tokens.length) {
      score += 35; // Bonus when every single searched word matches!
    } else if (matchedTokenCount === 0) {
      return 0;
    } else {
      // Partial match falls below the direct match threshold so irrelevant items don't pollute top results
      score = Math.min(score, 16);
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
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [priceSort, setPriceSort] = useState<'relevance' | 'low-to-high' | 'high-to-low'>('relevance');

  /**
   * Compress & resize user photos on-device to max 640px JPEG (~40-75 KB)
   * so photo search uploads in <100ms, never hits Vercel's 4.5MB limit,
   * and returns AI vision matches in ~1-2 seconds.
   */
  const compressImageForVision = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const objectUrl = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        try {
          const maxSide = 640;
          let { width, height } = img;
          if (width > maxSide || height > maxSide) {
            if (width >= height) {
              height = Math.max(1, Math.round((height * maxSide) / width));
              width = maxSide;
            } else {
              width = Math.max(1, Math.round((width * maxSide) / height));
              height = maxSide;
            }
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(objectUrl);
            reject(new Error('Canvas unavailable'));
            return;
          }
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, width, height);
          ctx.drawImage(img, 0, 0, width, height);
          const jpegUrl = canvas.toDataURL('image/jpeg', 0.78);
          URL.revokeObjectURL(objectUrl);
          resolve(jpegUrl);
        } catch (err) {
          URL.revokeObjectURL(objectUrl);
          reject(err);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(objectUrl);
        // Fallback to direct FileReader if image format cannot draw to canvas
        const reader = new FileReader();
        reader.onerror = () => reject(new Error('Could not read photo'));
        reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
        reader.readAsDataURL(file);
      };
      img.src = objectUrl;
    });

  const handlePhotoPartScan = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setPhotoScanBusy(true);
    setPhotoScanNote('Scanning your photo...');

    const hintFromName = file.name.replace(/\.[a-z0-9]+$/i, '').replace(/[_-]+/g, ' ').trim();
    try {
      const compressedDataUrl = await compressImageForVision(file);
      if (!compressedDataUrl) {
        setPhotoScanBusy(false);
        setPhotoScanNote('Could not read the selected photo.');
        return;
      }
      setPhotoPreviewUrl(compressedDataUrl);

      const resp = await fetch('/api/vision-part-search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ imageDataUrl: compressedDataUrl, hint: hintFromName }),
      });
      const data = (await resp.json().catch(() => ({}))) as {
        ok?: boolean;
        query?: string;
        fallbackQuery?: string;
        usedAiVision?: boolean;
        error?: string;
      };

      const primary = (data.query || '').trim();
      const fallback = (data.fallbackQuery || '').trim();

      // Check which query actually finds live products in the store so photo search always lands on real results
      const countMatches = (q: string) =>
        q ? products.filter((p) => scoreProductForQuery(p, q) >= 22).length : 0;

      let chosenQuery = primary || fallback || hintFromName || 'Charger';
      let noteText = '';

      if (primary && countMatches(primary) > 0) {
        chosenQuery = primary;
        noteText = data.usedAiVision
          ? `Photo matched: "${primary}"`
          : `Matched from photo: "${primary}"`;
      } else if (fallback && countMatches(fallback) > 0) {
        chosenQuery = fallback;
        noteText = primary
          ? `Photo detected "${primary}" — showing matching "${fallback}"`
          : `Photo matched: "${fallback}"`;
      } else if (primary) {
        // Try first 2 words of primary if full phrase was too specific
        const shortPrimary = primary.split(/\s+/).slice(0, 2).join(' ');
        if (shortPrimary !== primary && countMatches(shortPrimary) > 0) {
          chosenQuery = shortPrimary;
          noteText = `Photo detected "${primary}" — showing "${shortPrimary}"`;
        } else {
          chosenQuery = primary;
          noteText = data.usedAiVision
            ? `Photo identified: "${primary}"`
            : data.error
              ? `Could not scan with AI right now — try typing a keyword`
              : `Matched from photo: "${primary}"`;
        }
      }

      onSearchChange(chosenQuery);
      onSearchSubmit(chosenQuery);
      saveRecentQuery(chosenQuery);
      setHasSubmitted(true);
      setResultBadgeFilter('all');
      setPhotoScanNote(noteText);
    } catch {
      setPhotoScanNote('Photo scan failed — please try again or type a keyword.');
    } finally {
      setPhotoScanBusy(false);
    }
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
      setPhotoScanNote(null);
      setPhotoPreviewUrl(null);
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

    const direct = scored.filter((s) => s.score >= 22).map((s) => s.product);
    const directIds = new Set(direct.map((p) => p.id));

    // Related products: ONLY items with a real partial score OR same category as a direct match (never random 0-score items!)
    const directCategories = new Set(direct.map((p) => p.category));
    const directBrands = new Set(direct.map((p) => p.brand));

    const softPool = scored
      .filter(
        (s) =>
          !directIds.has(s.product.id) &&
          (s.score > 0 || directCategories.has(s.product.category))
      )
      .sort((a, b) => {
        const aAffinity =
          (directCategories.has(a.product.category) ? 20 : 0) +
          (directBrands.has(a.product.brand) ? 10 : 0) +
          a.score;
        const bAffinity =
          (directCategories.has(b.product.category) ? 20 : 0) +
          (directBrands.has(b.product.brand) ? 10 : 0) +
          b.score;
        return bAffinity - aAffinity || b.product.rating - a.product.rating;
      })
      .map((s) => s.product)
      .slice(0, 12);

    const normTrimmed = normalizeSearchText(trimmed);
    const brands = liveBrands
      .filter(
        (b) =>
          hasWordStartMatch(normalizeSearchText(b.name), normTrimmed) ||
          directBrands.has(b.name)
      )
      .slice(0, 5);

    const tokens = normTrimmed.split(/\s+/).filter((t) => t.length >= 2);
    const subMatches: {
      categorySlug: CategorySlug;
      categoryName: string;
      subSlug: string;
      subName: string;
      subtitle?: string;
    }[] = [];
    for (const cat of liveCategories) {
      for (const sub of cat.subCategories || []) {
        const hay = normalizeSearchText(`${cat.name} ${sub.name} ${sub.subtitle || ''} ${sub.slug}`);
        if (
          hasWordStartMatch(hay, normTrimmed) ||
          (tokens.length > 0 && tokens.every((tk) => hasWordStartMatch(hay, tk)))
        ) {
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

  const noMatchWhatsappHref = useMemo(() => {
    const phone = loadSiteSettings().whatsappPhone;
    const msg = trimmed
      ? `Bonjour Gladyns 👋, je cherche « ${trimmed} » sur gladyns.store. L'avez-vous en stock ?`
      : `Bonjour Gladyns 👋, j'ai besoin d'aide pour trouver un produit sur gladyns.store.`;
    return buildWhatsAppUrl(phone, msg);
  }, [trimmed]);

  const renderNoMatchExperience = () => (
    <div className="space-y-7">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#F4F8FF] via-white to-[#EEF4FF] border border-blue-100/90 px-5 py-8 sm:px-8 sm:py-10 text-center shadow-[0_20px_50px_-32px_rgba(29,78,216,0.35)]">
        {/* Soft Ambient Accent Orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 w-44 h-44 rounded-full bg-blue-400/12 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 -left-14 w-44 h-44 rounded-full bg-indigo-400/10 blur-2xl"
        />

        <div className="relative z-10 max-w-lg mx-auto flex flex-col items-center">
          {/* Floating Icon Badge */}
          <div className="relative mb-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#1D4ED8] to-[#2563EB] text-white flex items-center justify-center shadow-[0_14px_30px_-8px_rgba(29,78,216,0.55)] ring-4 ring-blue-100/80">
              <Search className="w-7 h-7 stroke-[2.2]" />
            </div>
            <span className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shadow-sm ring-2 ring-white">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
          </div>

          <h2 className="font-display text-lg sm:text-2xl font-extrabold text-slate-900 tracking-tight">
            No match for{' '}
            <span data-no-translate="true" className="text-[#1D4ED8]">
              &ldquo;{trimmed}&rdquo;
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-1.5 leading-relaxed max-w-md">
            We couldn&apos;t find that exact item right now. Try a shorter name, scan the part with
            your camera, or ask us directly on WhatsApp.
          </p>

          {/* Primary Action Pills */}
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={photoScanBusy}
              onClick={() => photoInputRef.current?.click()}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold shadow-[0_10px_22px_-8px_rgba(29,78,216,0.6)] transition-all cursor-pointer disabled:opacity-50"
            >
              {photoScanBusy ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Camera className="w-3.5 h-3.5" />
              )}
              <span>Scan Part by Photo</span>
            </button>

            <a
              href={noMatchWhatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white text-xs font-bold shadow-[0_10px_22px_-10px_rgba(37,211,102,0.7)] transition-all"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>Request on WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => {
                onSearchChange('');
                setHasSubmitted(false);
                setResultBadgeFilter('all');
                setPhotoScanNote(null);
                setPhotoPreviewUrl(null);
                inputRef.current?.focus();
              }}
              className="inline-flex items-center gap-1.5 h-10 px-4 rounded-full bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Clear Search</span>
            </button>
          </div>

          {/* One-Tap Popular Queries */}
          <div className="mt-6 pt-5 border-t border-blue-100/80 w-full">
            <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Popular searches
            </p>
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              {TRENDING_QUERIES.slice(0, 7).map((chip) => (
                <button
                  key={`nomatch-${chip}`}
                  type="button"
                  onClick={() => handleQuickQuery(chip)}
                  className="px-3 py-1.5 rounded-full bg-white hover:bg-[#1D4ED8] border border-slate-200/90 hover:border-[#1D4ED8] text-xs font-semibold text-slate-700 hover:text-white transition-colors cursor-pointer shadow-2xs"
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Keep the page alive with Popular Picks whenever there are zero related matches */}
      {relatedProducts.length === 0 && defaultSuggestedProducts.length > 0 && (
        <section>
          <div className="flex items-baseline justify-between gap-3 mb-3.5">
            <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
              Popular Right Now
            </h3>
            <span className="text-xs font-medium text-slate-400">Top picks in stock</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
            {defaultSuggestedProducts.slice(0, 8).map((product) =>
              renderSearchProductCard(product)
            )}
          </div>
        </section>
      )}
    </div>
  );

  // Unified clean storefront product card used across Popular Picks, Live Typing, Submitted Results & Related Picks
  const renderSearchProductCard = (product: Product, highlightQuery?: string) => {
    const badge = getBadgeStyle(product);
    const wishlisted = wishlistIds.includes(product.id);
    const inStockNow = product.inStock && product.stockCount > 0;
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
              className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-lg text-[10px] font-extrabold tracking-wide shadow-xs ${badge.className}`}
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
            aria-label={wishlisted ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
            className={`absolute top-2.5 right-2.5 w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center shadow-xs transition-colors cursor-pointer ${
              wishlisted
                ? 'bg-rose-50 text-[#E11D48]'
                : 'bg-white/90 text-slate-600 hover:text-[#E11D48]'
            }`}
          >
            <Heart className={`w-4 h-4 ${wishlisted ? 'fill-current' : ''}`} />
          </button>
        </div>

        <div className="pt-2.5 px-0.5 flex-1 flex flex-col justify-between gap-2">
          <button
            type="button"
            onClick={() => handleProductPick(product)}
            className="text-left cursor-pointer"
          >
            {!isUnbrandedBrand(product.brand) && (
              <p
                data-no-translate="true"
                className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 truncate"
              >
                {highlightQuery ? renderHighlightedText(product.brand, highlightQuery) : product.brand}
              </p>
            )}
            <h3
              data-no-translate="true"
              className="text-[13px] sm:text-sm font-bold text-slate-900 group-hover:text-[#1D4ED8] transition-colors line-clamp-2 leading-snug mt-0.5"
            >
              {highlightQuery ? renderHighlightedText(product.name, highlightQuery) : product.name}
            </h3>
          </button>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <div className="min-w-0 flex flex-col">
              <span className="font-display text-[13px] sm:text-[15px] font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                {formatFCFA(product.price)}
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <span className="text-[10.5px] text-[#DC2626] decoration-[#DC2626] line-through tabular-nums whitespace-nowrap leading-tight">
                  {formatFCFA(product.originalPrice)}
                </span>
              )}
            </div>

            {inStockNow ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onAddToCart(product);
                }}
                aria-label={`Add ${product.name} to cart`}
                className="w-9 h-9 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center transition-colors shrink-0 cursor-pointer shadow-xs"
              >
                <ShoppingCart className="w-4 h-4" />
              </button>
            ) : (
              <span className="text-[10px] font-bold text-rose-600 shrink-0">Sold Out</span>
            )}
          </div>
        </div>
      </div>
    );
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
                        setPhotoPreviewUrl(null);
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
                    onChange={handlePhotoPartScan}
                    className="hidden"
                    aria-label="Find product or part by photo"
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
              {(photoScanNote || photoPreviewUrl) && (
                <div className="mt-2.5 flex items-center gap-2.5 px-2.5 py-1.5 rounded-2xl bg-[#F4F8FF] border border-blue-100">
                  {photoPreviewUrl && (
                    <img
                      src={photoPreviewUrl}
                      alt="Scanned photo preview"
                      className="w-8 h-8 rounded-lg object-cover border border-blue-200 shrink-0"
                    />
                  )}
                  <p className="text-xs font-semibold text-[#1D4ED8] flex-1 min-w-0 truncate">
                    {photoScanBusy ? 'Scanning your photo...' : photoScanNote}
                  </p>
                  {!photoScanBusy && (
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoScanNote(null);
                        setPhotoPreviewUrl(null);
                      }}
                      aria-label="Clear photo scan"
                      className="w-6 h-6 rounded-full hover:bg-blue-100 text-slate-400 hover:text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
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
                      {defaultSuggestedProducts.slice(0, 8).map((product) =>
                        renderSearchProductCard(product)
                      )}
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

              {/* STATE B: LIVE TYPING — CLEAN PRODUCT CARD GRID WITH MATCH HIGHLIGHTING */}
              {trimmed && !hasSubmitted && (
                <div className="space-y-5">
                  {/* Compact Quick-Jump Rail (Only for 2+ character queries so single-letter typing stays uncluttered) */}
                  {trimmed.length >= 2 && (matchedBrands.length > 0 || matchedSubCategories.length > 0) && (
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

                  {/* Clean Product Card Grid */}
                  {directMatches.length > 0 ? (
                    <section>
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                        <p className="text-xs font-bold text-slate-500">
                          {directMatches.length} {directMatches.length === 1 ? 'result' : 'results'} for{' '}
                          <span data-no-translate="true" className="text-slate-900">
                            &ldquo;{trimmed}&rdquo;
                          </span>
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
                          {directMatches.length > 12 && (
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

                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                        {sortedDirectMatches.slice(0, 12).map((product) =>
                          renderSearchProductCard(product, trimmed)
                        )}
                      </div>

                      {directMatches.length > 12 && (
                        <button
                          type="button"
                          onClick={() => {
                            saveRecentQuery(trimmed);
                            onSearchSubmit(trimmed);
                            setHasSubmitted(true);
                          }}
                          className="mt-5 w-full h-10 rounded-xl bg-[#F4F8FF] hover:bg-[#1D4ED8] text-[#1D4ED8] hover:text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                        >
                          <span>See all {directMatches.length} matching products</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </section>
                  ) : (
                    renderNoMatchExperience()
                  )}

                  {/* Show compact Related Picks ONLY when there are fewer than 4 direct matches */}
                  {directMatches.length < 4 && relatedProducts.length > 0 && (
                    <section className="pt-2">
                      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-3.5">
                        Related Products
                      </h2>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                        {relatedProducts.slice(0, 8).map((product) =>
                          renderSearchProductCard(product, trimmed)
                        )}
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
                        <h1
                          data-no-translate="true"
                          className="font-display text-lg sm:text-2xl font-extrabold text-slate-900"
                        >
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
                      directMatches.length === 0 && relatedProducts.length === 0 ? (
                        <div className="mt-5">{renderNoMatchExperience()}</div>
                      ) : (
                        <div className="bg-[#F4F8FF] border border-blue-100 rounded-3xl p-8 text-center mt-5">
                          <p className="font-display text-sm font-bold text-slate-900">
                            No items under this filter
                          </p>
                          <button
                            type="button"
                            onClick={() => setResultBadgeFilter('all')}
                            className="mt-3 px-4 h-9 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold cursor-pointer transition-colors"
                          >
                            Show All Results
                          </button>
                        </div>
                      )
                    ) : (
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5 mt-5">
                        {filteredSubmittedProducts.map((product) =>
                          renderSearchProductCard(product, trimmed)
                        )}
                      </div>
                    )}
                  </section>

                  {/* Compact Related Products Below Submitted Results (Max 8) */}
                  {directMatches.length > 0 && relatedProducts.length > 0 && (
                    <section className="pt-5 border-t border-slate-100">
                      <h2 className="font-display text-base font-extrabold text-slate-900 mb-3.5">
                        You May Also Like
                      </h2>
                      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-5">
                        {relatedProducts.slice(0, 8).map((product) =>
                          renderSearchProductCard(product)
                        )}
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
