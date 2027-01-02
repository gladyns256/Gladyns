import React, { useState, useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import {
  ChevronLeft,
  ChevronRight,
  Star,
  Heart,
  ShoppingCart,
  Zap,
  Minus,
  Plus,
  ShieldCheck,
  Truck,
  Check,
  Send,
  Bell,
  BellRing,
  PackageX,
  Link2,
  Share2,
  Mail,
  X,
  BadgeCheck,
  Maximize2,
  ZoomIn,
  Sparkles,
  Flame,
  PackageCheck,
  Phone,
  Eye,
  RotateCcw,
  ChevronDown,
} from 'lucide-react';
import { PRODUCTS } from '../data/marketplace';
import {
  BrandName,
  CategorySlug,
  ManagedReview,
  Product,
  ProductReview,
  SiteSettings,
} from '../types/marketplace';
import { ResilientImage } from './ResilientImage';
import { AddToCartButton } from './AddToCartButton';
import { VerifiedBadge } from './BrandMark';
import { CatalogProductCard } from './MarketplaceCard';
import { CustomSelect } from './CustomSelect';
import { copyTextToClipboard, getShareableStorefrontUrl } from '../utils/urlRouting';
import {
  formatFCFA,
  formatPolicyDuration,
  isUnbrandedBrand,
  normalizePolicyUnit,
} from '../utils/marketplaceStorage';
import { useLanguage } from '../utils/i18n';
import { ANALYTICS_UPDATED_EVENT, getProductViewCount } from '../utils/storeAnalytics';
import { resolveProductVariantChips } from '../utils/productVariants';

interface ProductDetailPageProps {
  products?: Product[];
  product: Product;
  siteSettings?: SiteSettings;
  managedReviews?: ManagedReview[];
  defaultReviewerName?: string;
  isWishlisted: boolean;
  wishlistIds: string[];
  restockAlertIds?: string[];
  justAddedId: string | null;
  onAddToCart: (product: Product, qty?: number) => void;
  onBuyNow: (product: Product, qty: number) => void;
  onToggleWishlist: (productId: string) => void;
  onToggleRestockAlert?: (product: Product) => void;
  onSubmitReview?: (input: {
    product: Product;
    author: string;
    rating: number;
    comment: string;
  }) => void;
  onNavigateHome: () => void;
  onNavigateCategory: (slug: CategorySlug, subSlug?: string) => void;
  onNavigateBrand: (brand: BrandName) => void;
  onOpenProduct: (product: Product) => void;
}

export const ProductDetailPage: React.FC<ProductDetailPageProps> = ({
  products,
  product,
  siteSettings,
  managedReviews,
  defaultReviewerName = '',
  isWishlisted,
  wishlistIds,
  restockAlertIds = [],
  justAddedId,
  onAddToCart,
  onBuyNow,
  onToggleWishlist,
  onToggleRestockAlert,
  onSubmitReview,
  onNavigateHome,
  onNavigateCategory,
  onNavigateBrand,
  onOpenProduct,
}) => {
  const catalogProducts = products ?? PRODUCTS;
  const isAvailable = product.inStock && product.stockCount > 0;
  const hasRestockAlert = restockAlertIds.includes(product.id);

  // Deduplicated unique product photos with primary image first
  const galleryImages = useMemo(() => {
    const rawList = [
      product.image,
      ...(product.gallery || []),
    ].filter((src): src is string => Boolean(src && src.trim().length > 0));
    return Array.from(new Set(rawList));
  }, [product]);

  // Strictly up to 3 product images in the slider (only as many as the product actually has)
  const sliderImages = useMemo(() => galleryImages.slice(0, 3), [galleryImages]);

  const [activeIndex, setActiveIndex] = useState(0);
  const [isZooming, setIsZooming] = useState(false);
  const [isDraggingSlide, setIsDraggingSlide] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState<{ x: number; y: number }>({ x: 50, y: 50 });
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [lightboxIndex, setLightboxIndex] = useState(0);
  const [lightboxZoomed, setLightboxZoomed] = useState(false);
  const didSwipeSlideRef = useRef(false);
  const [quantity, setQuantity] = useState(1);
  const [activeTab, setActiveTab] = useState<'specs' | 'reviews'>('specs');
  const [localFallbackReviews, setLocalFallbackReviews] = useState<ProductReview[]>(product.reviews);
  const [reviewAuthor, setReviewAuthor] = useState(defaultReviewerName);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState('');
  const [addedBtn, setAddedBtn] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [shareMenuOpen, setShareMenuOpen] = useState(false);
  const [bundleAdded, setBundleAdded] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const [viewCount, setViewCount] = useState<number>(() => Math.max(1, getProductViewCount(product.id)));

  const touchStartX = useRef<number | null>(null);
  const sliderTouchStartX = useRef<number | null>(null);
  const shareMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const syncViews = () => {
      setViewCount(Math.max(1, getProductViewCount(product.id)));
    };
    syncViews();
    window.addEventListener(ANALYTICS_UPDATED_EVENT, syncViews);
    return () => window.removeEventListener(ANALYTICS_UPDATED_EVENT, syncViews);
  }, [product.id]);

  const displayedReviews: ProductReview[] = useMemo(() => {
    if (managedReviews) {
      return managedReviews
        .filter((r) => r.productId === product.id && r.status === 'published')
        .sort((a, b) => b.createdAt - a.createdAt);
    }
    return localFallbackReviews;
  }, [managedReviews, product.id, localFallbackReviews]);

  useEffect(() => {
    setActiveIndex(0);
    setIsZooming(false);
    setIsDraggingSlide(false);
    setZoomOrigin({ x: 50, y: 50 });
    setLightboxOpen(false);
    setLightboxIndex(0);
    setQuantity(1);
    setLocalFallbackReviews(product.reviews);
    if (defaultReviewerName) {
      setReviewAuthor((prev) => prev || defaultReviewerName);
    }
    setAddedBtn(false);
    setLinkCopied(false);
    setShareMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, [product, defaultReviewerName]);

  useEffect(() => {
    if (!shareMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (shareMenuRef.current && !shareMenuRef.current.contains(e.target as Node)) {
        setShareMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [shareMenuOpen]);

  useEffect(() => {
    if (!lightboxOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxOpen(false);
      } else if (e.key === 'ArrowRight' && sliderImages.length > 1) {
        setLightboxIndex((prev) => (prev + 1) % sliderImages.length);
      } else if (e.key === 'ArrowLeft' && sliderImages.length > 1) {
        setLightboxIndex((prev) => (prev - 1 + sliderImages.length) % sliderImages.length);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [lightboxOpen, sliderImages.length]);

  const openLightboxAt = (index: number) => {
    setLightboxIndex(Math.min(index, Math.max(0, sliderImages.length - 1)));
    setLightboxOpen(true);
  };

  const { lang } = useLanguage();

  const productShareUrl = useMemo(
    () => getShareableStorefrontUrl({ view: 'product-detail', productId: product.id }),
    [product.id]
  );

  const productImageAbsoluteUrl = useMemo(() => {
    const rawImg = sliderImages[activeIndex] || product.image || '';
    if (!rawImg || rawImg.startsWith('data:')) return '';
    if (/^https?:\/\//i.test(rawImg)) return rawImg;
    if (typeof window !== 'undefined') {
      const normalized = rawImg.startsWith('/') ? rawImg : `/${rawImg}`;
      return `${window.location.origin}${normalized}`;
    }
    return rawImg;
  }, [sliderImages, activeIndex, product.image]);

  const fcfaRate = siteSettings?.fcfaRate ?? 600;
  const storeName = siteSettings?.storeName || 'Gladyns Marketplace';
  const rawWhatsappPhone = (siteSettings?.whatsappPhone || '+2250500619923').trim();
  const whatsappDigits = rawWhatsappPhone.replace(/[^0-9]/g, '');
  const rawCallPhone = (
    siteSettings?.supportPhone ||
    siteSettings?.whatsappPhone ||
    '+2250500619923'
  ).trim();
  const callPhoneHref = `tel:${rawCallPhone.replace(/[^0-9+]/g, '')}`;

  // Keep page OpenGraph tags synced with the active product so WhatsApp link previews show product details
  useEffect(() => {
    if (typeof document === 'undefined') return;
    const setMeta = (selector: string, content: string) => {
      const el = document.querySelector<HTMLMetaElement>(selector);
      if (el && content) el.setAttribute('content', content);
    };
    const unitFcfa = formatFCFA(product.price, fcfaRate);
    setMeta('meta[property="og:title"]', `${product.brand} ${product.name} — ${unitFcfa}`);
    setMeta('meta[property="og:description"]', product.shortDesc || product.keySpec);
    if (productImageAbsoluteUrl) {
      setMeta('meta[property="og:image"]', productImageAbsoluteUrl);
    }
  }, [product, fcfaRate, productImageAbsoluteUrl]);

  const savingsAmount =
    product.originalPrice && product.originalPrice > product.price
      ? product.originalPrice - product.price
      : 0;
  const highlightSpecs = (product.specs || []).slice(0, 4);

  const whatsappOrderHref = useMemo(() => {
    const unitFcfa = formatFCFA(product.price, fcfaRate);
    const totalFcfa = formatFCFA(product.price * quantity, fcfaRate);
    const origFcfa =
      product.originalPrice && product.originalPrice > product.price
        ? formatFCFA(product.originalPrice, fcfaRate)
        : '';
    const specSummary = (product.specs || [])
      .slice(0, 5)
      .map((s) => `   - ${s.label}: ${s.value}`);

    const lines =
      lang === 'fr'
        ? [
            productShareUrl,
            ``,
            `Bonjour Responsable ${storeName},`,
            isAvailable
              ? `S'il vous plaît, je souhaiterais commander ce produit :`
              : `S'il vous plaît, je souhaiterais vérifier la disponibilité de ce produit :`,
            ``,
            `*Produit :* ${product.brand} ${product.name}`,
            `*Catégorie :* ${product.categoryName}`,
            `*Prix :* ${unitFcfa}${origFcfa ? ` (au lieu de ${origFcfa}${product.discountPercent ? ` · -${product.discountPercent}%` : ''})` : ''}`,
            `*Quantité :* ${quantity}${quantity > 1 ? ` — *Total :* ${totalFcfa}` : ''}`,
            `*Résumé :* ${product.keySpec}`,
            ...(product.sku ? [`*Réf / SKU :* ${product.sku}`] : []),
            ...(specSummary.length > 0 ? [`*Caractéristiques :*`, ...specSummary] : []),
            ``,
            `Merci de me confirmer la disponibilité et la livraison.`,
          ]
        : [
            productShareUrl,
            ``,
            `Hello ${storeName} Shop Manager,`,
            isAvailable
              ? `Please, I would like to order this product:`
              : `Please, I would like to check restock availability for this product:`,
            ``,
            `*Product:* ${product.brand} ${product.name}`,
            `*Category:* ${product.categoryName}`,
            `*Price:* ${unitFcfa}${origFcfa ? ` (was ${origFcfa}${product.discountPercent ? ` · -${product.discountPercent}%` : ''})` : ''}`,
            `*Quantity:* ${quantity}${quantity > 1 ? ` — *Total:* ${totalFcfa}` : ''}`,
            `*Key Spec:* ${product.keySpec}`,
            ...(product.sku ? [`*SKU:* ${product.sku}`] : []),
            ...(specSummary.length > 0 ? [`*Specifications:*`, ...specSummary] : []),
            ``,
            `Please confirm availability and delivery details. Thank you!`,
          ];

    return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(lines.join('\n'))}`;
  }, [
    lang,
    product,
    quantity,
    fcfaRate,
    storeName,
    whatsappDigits,
    isAvailable,
    productShareUrl,
  ]);

  const cleanShareTitle = useMemo(() => {
    const name = (product.name || '').trim();
    const brand = (product.brand || '').trim();
    if (!brand || isUnbrandedBrand(brand) || name.toLowerCase().startsWith(brand.toLowerCase())) {
      return name;
    }
    return `${brand} ${name}`;
  }, [product.brand, product.name]);

  const shareMessage = useMemo(
    () =>
      `${cleanShareTitle} · ${formatFCFA(product.price, fcfaRate)}\n${productShareUrl}`,
    [cleanShareTitle, product.price, fcfaRate, productShareUrl]
  );

  const handleCopyProductLink = async () => {
    const ok = await copyTextToClipboard(productShareUrl);
    if (ok) {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2200);
    }
  };

  const handleNativeOrMenuShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `${product.brand} ${product.name} — ${storeName}`,
          text: `${product.brand} ${product.name} · ${formatFCFA(product.price, fcfaRate)}`,
          url: productShareUrl,
        });
        return;
      } catch {
        // User dismissed or iframe restricted Web Share API — open clean inline share sheet
      }
    }
    setShareMenuOpen((prev) => !prev);
  };

  const variantGroup = useMemo(
    () => resolveProductVariantChips(product, catalogProducts),
    [product, catalogProducts]
  );

  const relatedProducts = useMemo(() => {
    const prodCat = (product.category || '').trim().toLowerCase();
    const prodSub = (product.subCategory || '').trim().toLowerCase();
    const prodBrand = (product.brand || '').trim().toLowerCase();

    const candidates = catalogProducts.filter((p) => p.id !== product.id);

    // Tier 1: Same category + same sub-category (closest match)
    const sameSubCategory = prodSub
      ? candidates.filter(
          (p) =>
            (p.category || '').trim().toLowerCase() === prodCat &&
            (p.subCategory || '').trim().toLowerCase() === prodSub
        )
      : [];

    // Tier 2: Same category (same brand ranked first)
    const sameCategory = candidates.filter(
      (p) =>
        (p.category || '').trim().toLowerCase() === prodCat &&
        (!prodSub || (p.subCategory || '').trim().toLowerCase() !== prodSub)
    );

    // Tier 3: Same brand (only used if the category itself has fewer than 4 related items)
    const sameBrand =
      sameSubCategory.length + sameCategory.length < 4 && prodBrand
        ? candidates.filter(
            (p) =>
              (p.category || '').trim().toLowerCase() !== prodCat &&
              (p.brand || '').trim().toLowerCase() === prodBrand
          )
        : [];

    const sortByRelevance = (list: Product[]) =>
      [...list].sort((a, b) => {
        const aInStock = a.inStock && a.stockCount > 0 ? 1 : 0;
        const bInStock = b.inStock && b.stockCount > 0 ? 1 : 0;
        if (bInStock !== aInStock) return bInStock - aInStock;
        const aSameBrand = (a.brand || '').trim().toLowerCase() === prodBrand ? 1 : 0;
        const bSameBrand = (b.brand || '').trim().toLowerCase() === prodBrand ? 1 : 0;
        if (bSameBrand !== aSameBrand) return bSameBrand - aSameBrand;
        return Math.abs(a.price - product.price) - Math.abs(b.price - product.price);
      });

    const combined = [
      ...sortByRelevance(sameSubCategory),
      ...sortByRelevance(sameCategory),
      ...sortByRelevance(sameBrand),
    ];

    const seen = new Set<string>();
    const unique: Product[] = [];
    for (const item of combined) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      unique.push(item);
      if (unique.length >= 12) break;
    }
    return unique;
  }, [catalogProducts, product]);

  const bundleCompanion = useMemo(() => {
    const others = catalogProducts.filter(
      (p) => p.id !== product.id && p.inStock && p.stockCount > 0
    );
    const sameCatAccessory = others.find(
      (p) =>
        p.category === product.category &&
        p.price <= Math.max(product.price * 0.65, 180)
    );
    const universalAccessory = others.find(
      (p) =>
        (p.category === 'gadgets-storage' ||
          p.category === 'phones-parts' ||
          p.category === 'audio-headphones') &&
        p.price <= Math.max(product.price * 0.75, 220)
    );
    return sameCatAccessory || universalAccessory || null;
  }, [catalogProducts, product]);

  const bilingualFaqs = useMemo(() => {
    const refundDays = siteSettings?.refundPolicyDays ?? 14;
    const refundUnit = normalizePolicyUnit(siteSettings?.refundPolicyUnit, 'days');
    const warrantyMonths = siteSettings?.warrantyMonths ?? 12;
    const warrantyUnit = normalizePolicyUnit(siteSettings?.warrantyUnit, 'months');
    const warrantyFr = formatPolicyDuration(warrantyMonths, warrantyUnit, { lang: 'fr' });
    const refundFr = formatPolicyDuration(refundDays, refundUnit, { lang: 'fr' });
    const warrantyEn = formatPolicyDuration(warrantyMonths, warrantyUnit, {
      hyphenated: true,
      lowercase: true,
    });
    const refundEn = formatPolicyDuration(refundDays, refundUnit, {
      hyphenated: true,
      lowercase: true,
    });
    return [
      {
        q:
          lang === 'fr'
            ? `Livrez-vous ${product.name} rapidement à Abidjan ?`
            : `How fast is delivery for ${product.name} in Abidjan?`,
        a:
          lang === 'fr'
            ? `Oui — livraison express le jour même à Abidjan (Cocody, Marcory, Plateau, Treichville, Yopougon, Bingerville) et expédition partout en Côte d'Ivoire.`
            : `Same-day express dispatch across Abidjan (Cocody, Marcory, Plateau, Treichville, Yopougon, Bingerville) and fast nationwide courier delivery.`,
      },
      {
        q:
          lang === 'fr'
            ? `Quelle garantie et politique de retour s'appliquent ?`
            : `What warranty & return policy covers this item?`,
        a:
          lang === 'fr'
            ? `Produit 100% neuf avec garantie officielle de ${warrantyFr} et échange/retour gratuit sous ${refundFr}. Vérifiez le colis à la livraison.`
            : `Includes an official ${warrantyEn} warranty and ${refundEn} return/exchange guarantee. Inspect packaging before completing Cash on Delivery.`,
      },
      {
        q:
          lang === 'fr'
            ? `Puis-je payer via Wave, Orange Money, MTN MoMo ou à la livraison ?`
            : `Can I pay with Wave, Orange Money, MTN MoMo, or Cash on Delivery?`,
        a:
          lang === 'fr'
            ? `Oui — payez en espèces à la livraison (FCFA), par Wave, Orange Money, MTN MoMo ou carte bancaire.`
            : `Yes! Pay Cash on Delivery (FCFA), or via Wave, Orange Money, MTN MoMo, and Visa/Mastercard at checkout.`,
      },
    ];
  }, [
    lang,
    product.name,
    siteSettings?.refundPolicyDays,
    siteSettings?.refundPolicyUnit,
    siteSettings?.warrantyMonths,
    siteSettings?.warrantyUnit,
  ]);

  const handleSubmitReview = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewAuthor.trim() || !reviewText.trim()) return;
    if (onSubmitReview) {
      onSubmitReview({
        product,
        author: reviewAuthor.trim(),
        rating: reviewRating,
        comment: reviewText.trim(),
      });
    } else {
      const newRev: ProductReview = {
        id: `rev-${Date.now()}`,
        author: reviewAuthor.trim(),
        rating: reviewRating,
        date: new Date().toISOString().slice(0, 10),
        comment: reviewText.trim(),
      };
      setLocalFallbackReviews((prev) => [newRev, ...prev]);
    }
    setReviewAuthor(defaultReviewerName);
    setReviewRating(5);
    setReviewText('');
  };

  const renderPrimaryOverlayBadges = () => (
    <>
      {/* Top-left Status Badge */}
      {product.discountPercent ? (
        <span className="absolute top-4 left-4 z-10 inline-flex items-center gap-1 bg-[#DC2626] text-white text-xs font-extrabold px-3 py-1.5 rounded-xl tabular-nums shadow-md ring-1 ring-white/20">
          <Flame className="w-3.5 h-3.5 shrink-0" />
          <span>{`Save ${product.discountPercent}%`}</span>
        </span>
      ) : product.isNewArrival ? (
        <span className="absolute top-4 left-4 z-10 inline-flex items-center gap-1 bg-[#16A34A] text-white text-xs font-extrabold px-3 py-1.5 rounded-xl shadow-md ring-1 ring-white/20">
          <Sparkles className="w-3.5 h-3.5 shrink-0" />
          <span>New Arrival</span>
        </span>
      ) : null}

      {/* Top-right Floating Wishlist Trigger */}
      <button
        type="button"
        onMouseEnter={() => setIsZooming(false)}
        onClick={(e) => {
          e.stopPropagation();
          onToggleWishlist(product.id);
        }}
        aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
        className={`absolute top-4 right-4 z-10 w-10 h-10 rounded-full backdrop-blur-md flex items-center justify-center transition-all shadow-md ring-1 cursor-pointer ${
          isWishlisted
            ? 'bg-rose-50/95 text-[#E11D48] ring-rose-200'
            : 'bg-white/95 text-slate-700 hover:text-[#E11D48] ring-blue-100'
        }`}
      >
        <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
      </button>
    </>
  );

  return (
    <div className="w-full bg-white">
      {/* Clean Breadcrumb Bar */}
      <div className="border-b border-blue-100/80 bg-white">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-3 flex items-center">
          <nav
            aria-label="Breadcrumb"
            className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500 min-w-0"
          >
            <button
              type="button"
              onClick={onNavigateHome}
              className="hover:text-[#1D4ED8] font-medium transition-colors cursor-pointer"
            >
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <button
              type="button"
              onClick={() => onNavigateCategory(product.category)}
              className="hover:text-[#1D4ED8] font-medium transition-colors cursor-pointer"
            >
              {product.categoryName}
            </button>
            {product.subCategory && product.subCategoryName && (
              <>
                <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
                <button
                  type="button"
                  onClick={() => onNavigateCategory(product.category, product.subCategory)}
                  className="hover:text-[#1D4ED8] font-semibold text-[#1D4ED8]/85 transition-colors cursor-pointer"
                >
                  {product.subCategoryName}
                </button>
              </>
            )}
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <button
              type="button"
              onClick={() => onNavigateBrand(product.brand)}
              className="hover:text-[#1D4ED8] font-medium transition-colors cursor-pointer"
            >
              {product.brand}
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />
            <span className="text-slate-900 font-semibold truncate">{product.name}</span>
          </nav>
        </div>
      </div>

      {/* UNIFIED 2-COLUMN DESKTOP / EDGE-TO-EDGE MOBILE PRODUCT WORKSPACE */}
      <div className="max-w-[1360px] mx-auto px-0 sm:px-6 pt-0 sm:pt-6 lg:pt-8 pb-8 sm:pb-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-y-6 lg:gap-x-10 lg:gap-y-8 items-start">
          {/* LEFT COLUMN ROW 1 (Order 1): Studio Product Gallery */}
          <section
            aria-label="Product gallery"
            className="order-1 lg:col-span-6 xl:col-span-7 w-full"
          >
            <div
              className={`w-full relative bg-[#F8FAFF] rounded-none sm:rounded-3xl ring-0 sm:ring-1 sm:ring-blue-100/90 shadow-none sm:shadow-[0_18px_42px_-24px_rgba(15,23,42,0.18)] overflow-hidden select-none ${
                isDraggingSlide ? 'cursor-grabbing' : 'cursor-zoom-in'
              }`}
              onTouchStart={(e) => {
                setIsZooming(false);
                didSwipeSlideRef.current = false;
                sliderTouchStartX.current = e.touches[0].clientX;
              }}
              onTouchEnd={(e) => {
                if (sliderTouchStartX.current === null || sliderImages.length <= 1) return;
                const diff = sliderTouchStartX.current - e.changedTouches[0].clientX;
                if (Math.abs(diff) > 35) {
                  didSwipeSlideRef.current = true;
                  if (diff > 35) {
                    setActiveIndex((prev) => (prev + 1) % sliderImages.length);
                  } else {
                    setActiveIndex((prev) => (prev - 1 + sliderImages.length) % sliderImages.length);
                  }
                }
                sliderTouchStartX.current = null;
              }}
              onMouseEnter={() => {
                if (!isDraggingSlide) setIsZooming(true);
              }}
              onMouseMove={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                if (rect.width > 0 && rect.height > 0) {
                  const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
                  const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
                  setZoomOrigin({ x, y });
                }
                if (sliderTouchStartX.current !== null && Math.abs(sliderTouchStartX.current - e.clientX) > 12) {
                  setIsDraggingSlide(true);
                  didSwipeSlideRef.current = true;
                  setIsZooming(false);
                }
              }}
              onMouseDown={(e) => {
                didSwipeSlideRef.current = false;
                if (sliderImages.length <= 1) return;
                sliderTouchStartX.current = e.clientX;
              }}
              onMouseUp={(e) => {
                if (sliderTouchStartX.current !== null && sliderImages.length > 1) {
                  const diff = sliderTouchStartX.current - e.clientX;
                  if (diff > 45) {
                    didSwipeSlideRef.current = true;
                    setActiveIndex((prev) => (prev + 1) % sliderImages.length);
                  } else if (diff < -45) {
                    didSwipeSlideRef.current = true;
                    setActiveIndex((prev) => (prev - 1 + sliderImages.length) % sliderImages.length);
                  }
                }
                sliderTouchStartX.current = null;
                setIsDraggingSlide(false);
              }}
              onMouseLeave={() => {
                sliderTouchStartX.current = null;
                setIsDraggingSlide(false);
                setIsZooming(false);
              }}
              onClick={() => {
                if (didSwipeSlideRef.current) {
                  didSwipeSlideRef.current = false;
                  return;
                }
                setLightboxZoomed(false);
                openLightboxAt(activeIndex);
              }}
            >
              <div className="relative w-full aspect-square lg:aspect-auto lg:h-[560px] xl:h-[620px] overflow-hidden bg-gradient-to-b from-white via-[#FAFCFF] to-[#F4F8FF]">
                {/* Smooth Horizontal Sliding Track */}
                <div
                  onContextMenu={(e) => e.preventDefault()}
                  onDragStart={(e) => e.preventDefault()}
                  className="flex w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] will-change-transform select-none"
                  style={{ transform: `translateX(-${activeIndex * 100}%)` }}
                >
                  {sliderImages.map((imgSrc, idx) => {
                    const isZoomedActive = idx === activeIndex && isZooming && !isDraggingSlide;
                    return (
                      <div
                        key={`${product.id}-slide-${idx}`}
                        className="w-full h-full shrink-0 relative overflow-hidden flex items-center justify-center p-0 sm:p-4 lg:p-5"
                      >
                        <div
                          className="w-full h-full transition-transform duration-200 ease-out will-change-transform flex items-center justify-center"
                          style={{
                            transform: isZoomedActive ? 'scale(1.85)' : 'scale(1)',
                            transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                          }}
                        >
                          <ResilientImage
                            src={imgSrc}
                            alt={`${product.name} — view ${idx + 1}`}
                            className="w-full h-full object-cover sm:object-contain object-center pointer-events-none sm:drop-shadow-[0_14px_28px_rgba(15,23,42,0.12)]"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Top-left Status Badge & Top-right Wishlist */}
                <div onClick={(e) => e.stopPropagation()}>{renderPrimaryOverlayBadges()}</div>

                {/* Subtle Bottom Tap-for-Full-Screen Pill */}
                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#0B1F4D]/75 text-white text-[11px] font-semibold backdrop-blur-md shadow-sm">
                  <Maximize2 className="w-3 h-3 text-blue-200" />
                  <span>Tap photo for full screen</span>
                </div>

                <button
                  type="button"
                  onMouseEnter={() => setIsZooming(false)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxZoomed(false);
                    openLightboxAt(activeIndex);
                  }}
                  aria-label="Open full-screen photo"
                  className="absolute top-4 right-16 z-10 w-10 h-10 rounded-full bg-white/95 hover:bg-[#EFF6FF] text-slate-700 hover:text-[#1D4ED8] backdrop-blur-md shadow-md ring-1 ring-blue-100 flex items-center justify-center transition-all cursor-pointer"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Clean Below-Image Thumbnail & Zoom Bar (Nested inside Left Column) */}
            <div className="px-4 sm:px-1 pt-3 flex flex-wrap items-center justify-between gap-3">
              {sliderImages.length > 1 ? (
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2">
                    {sliderImages.map((img, idx) => {
                      const isActive = idx === activeIndex;
                      return (
                        <button
                          key={`${product.id}-below-thumb-${idx}`}
                          type="button"
                          aria-label={`Slide to image ${idx + 1}`}
                          onClick={() => setActiveIndex(idx)}
                          className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-white transition-all duration-200 cursor-pointer ${
                            isActive
                              ? 'ring-2 ring-[#2563EB] shadow-sm opacity-100'
                              : 'ring-1 ring-blue-100 opacity-65 hover:opacity-100'
                          }`}
                        >
                          <ResilientImage
                            src={img}
                            alt={`${product.name} view ${idx + 1}`}
                            className="w-full h-full object-contain p-1"
                          />
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-col gap-1.5 pl-1">
                    <span className="text-xs font-bold text-[#1D4ED8] tabular-nums">
                      {activeIndex + 1} / {sliderImages.length}
                    </span>
                    <div className="flex items-center gap-1.5" role="tablist" aria-label="Slide selector">
                      {sliderImages.map((_, idx) => {
                        const isActive = idx === activeIndex;
                        return (
                          <button
                            key={`${product.id}-dot-${idx}`}
                            type="button"
                            role="tab"
                            aria-selected={isActive}
                            aria-label={`View slide ${idx + 1}`}
                            onClick={() => setActiveIndex(idx)}
                            className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                              isActive
                                ? 'w-6 bg-[#2563EB]'
                                : 'w-2 bg-blue-200 hover:bg-blue-300'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div />
              )}

              <div className="hidden sm:inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                <ZoomIn className="w-3.5 h-3.5 text-[#2563EB] shrink-0" />
                <span>Hover image to zoom</span>
                {sliderImages.length > 1 && (
                  <>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span>Drag or select to slide</span>
                  </>
                )}
              </div>
            </div>
          </section>

          {/* LEFT COLUMN ROW 2 (Order 3 on Mobile, Left Col Row 2 on Desktop): Description + Quick Highlights + Specs & Reviews + Bundle + FAQ */}
          <div className="order-3 lg:order-3 lg:col-span-6 xl:col-span-7 px-4 sm:px-0">
            {product.shortDesc && (
              <div className="mb-8 rounded-2xl bg-[#F8FAFF] border border-blue-100/90 p-5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1D4ED8] mb-2">
                  Product Overview
                </p>
                <p className="text-sm sm:text-[15px] text-slate-700 leading-relaxed">
                  {product.shortDesc}
                </p>
              </div>
            )}
            {/* Quick Highlights Bar (Clean Architectural Spec Grid) */}
            {highlightSpecs.length > 0 && (
              <div className="mb-8">
                <p className="text-xs font-bold text-slate-900 mb-3">Quick Highlights</p>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  {highlightSpecs.map((spec) => (
                    <div
                      key={`${product.id}-hl-${spec.label}`}
                      className="rounded-2xl bg-[#F4F8FF]/70 border border-blue-100/90 px-3.5 py-3"
                    >
                      <p className="text-[11px] font-medium text-slate-400 truncate">
                        {spec.label}
                      </p>
                      <p className="text-xs font-bold text-slate-900 truncate mt-0.5">
                        {spec.value}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Specifications & Customer Reviews Tabs */}
            <div>
              <div className="flex items-center gap-1.5 p-1 bg-[#F4F8FF] border border-blue-100/80 rounded-2xl w-fit mb-5">
                <button
                  type="button"
                  onClick={() => setActiveTab('specs')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'specs'
                      ? 'bg-white text-[#1D4ED8] shadow-xs ring-1 ring-blue-100'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Specifications
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('reviews')}
                  className={`px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    activeTab === 'reviews'
                      ? 'bg-white text-[#1D4ED8] shadow-xs ring-1 ring-blue-100'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Customer Reviews ({displayedReviews.length})
                </button>
              </div>

              {activeTab === 'specs' ? (
                <div className="rounded-2xl border border-blue-100 overflow-hidden bg-white">
                  <table className="w-full text-xs sm:text-sm">
                    <tbody className="divide-y divide-blue-50">
                      {product.specs.map((spec, idx) => (
                        <tr
                          key={spec.label}
                          className={idx % 2 === 0 ? 'bg-[#F8FAFF]' : 'bg-white'}
                        >
                          <td className="px-4 sm:px-5 py-3.5 font-semibold text-slate-500 w-2/5">
                            {spec.label}
                          </td>
                          <td className="px-4 sm:px-5 py-3.5 font-semibold text-slate-900">
                            {spec.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="space-y-5">
                  {displayedReviews.length === 0 ? (
                    <div className="p-6 rounded-2xl border border-blue-100 bg-[#F8FAFF] text-center">
                      <p className="text-xs font-medium text-slate-500">
                        Be the first verified buyer to review {product.name}.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {displayedReviews.map((rev) => (
                        <div
                          key={rev.id}
                          className="p-4 sm:p-5 rounded-2xl border border-blue-100/90 bg-[#F8FAFF]/65"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs font-bold text-slate-900">{rev.author}</span>
                            <span className="text-[11px] text-slate-400 tabular-nums">{rev.date}</span>
                          </div>
                          <div className="flex items-center gap-0.5 mb-2">
                            {Array.from({ length: 5 }).map((_, i) => (
                              <Star
                                key={i}
                                className={`w-3.5 h-3.5 ${
                                  i < rev.rating
                                    ? 'fill-amber-400 text-amber-400'
                                    : 'text-slate-300'
                                }`}
                              />
                            ))}
                          </div>
                          <p className="text-xs text-slate-700 leading-relaxed">{rev.comment}</p>
                          {rev.adminReply && (
                            <div className="mt-3 p-3.5 rounded-xl bg-blue-50/90 border border-blue-100">
                              <div className="flex items-center justify-between gap-2 mb-1">
                                <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8]">
                                  <BadgeCheck className="w-3.5 h-3.5" />
                                  <span>{storeName} Official Reply</span>
                                </span>
                                {rev.adminReplyDate && (
                                  <span className="text-[10px] text-slate-400 tabular-nums">
                                    {rev.adminReplyDate}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-700 leading-relaxed">
                                {rev.adminReply}
                              </p>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <form
                    onSubmit={handleSubmitReview}
                    className="p-5 rounded-2xl border border-blue-100 bg-[#F4F8FF]/70 space-y-3"
                  >
                    <p className="text-xs font-bold text-slate-900">Write a Review</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        required
                        value={reviewAuthor}
                        onChange={(e) => setReviewAuthor(e.target.value)}
                        placeholder="Your name"
                        className="h-10 px-3.5 rounded-xl bg-white border border-blue-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                      <CustomSelect
                        ariaLabel="Select review rating"
                        sheetKicker="Your Rating"
                        sheetTitle="Rate This Product"
                        icon={<Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />}
                        value={String(reviewRating)}
                        onChange={(val) => setReviewRating(Number(val))}
                        options={[
                          { value: '5', label: '5 Stars — Outstanding', description: 'Exceeded expectations' },
                          { value: '4', label: '4 Stars — Very Good', description: 'Great quality & value' },
                          { value: '3', label: '3 Stars — Solid', description: 'Good everyday performance' },
                          { value: '2', label: '2 Stars — Fair', description: 'Needs improvement' },
                          { value: '1', label: '1 Star — Poor', description: 'Not satisfied' },
                        ]}
                        className="w-full h-10 px-3.5 rounded-xl bg-white border border-blue-100 text-xs font-semibold text-slate-800 shadow-2xs"
                        align="left"
                      />
                    </div>
                    <textarea
                      required
                      rows={2}
                      value={reviewText}
                      onChange={(e) => setReviewText(e.target.value)}
                      placeholder="Share your experience..."
                      className="w-full p-3.5 rounded-xl bg-white border border-blue-100 text-xs focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <button
                      type="submit"
                      className="px-4 h-9 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:from-[#1E40AF] hover:to-[#1D4ED8] text-white text-xs font-semibold inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Submit Review</span>
                    </button>
                  </form>
                </div>
              )}
            </div>

            {/* Smart Frequently Bought Together Bundle */}
            {isAvailable && bundleCompanion && (
              <div className="mt-8 rounded-3xl bg-[#F4F8FF]/85 border border-blue-100 p-4 sm:p-5 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#1D4ED8]">
                      Smart Setup Bundle
                    </p>
                    <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                      Frequently Bought Together
                    </h3>
                  </div>
                  <span className="text-xs font-extrabold text-[#1D4ED8] tabular-nums">
                    {formatFCFA(product.price + bundleCompanion.price, fcfaRate)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="flex items-center gap-3 p-2.5 rounded-2xl bg-white ring-1 ring-blue-100/80">
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#F4F8FF] shrink-0">
                      <ResilientImage
                        src={product.image}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900 truncate">{product.name}</p>
                      <p className="text-[11px] font-bold text-[#1D4ED8] tabular-nums">
                        {formatFCFA(product.price, fcfaRate)}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onOpenProduct(bundleCompanion)}
                    className="flex items-center gap-3 p-2.5 rounded-2xl bg-white ring-1 ring-blue-100/80 hover:ring-[#1D4ED8]/45 text-left transition-colors cursor-pointer"
                  >
                    <div className="w-12 h-12 rounded-xl overflow-hidden bg-[#F4F8FF] shrink-0">
                      <ResilientImage
                        src={bundleCompanion.image}
                        alt={bundleCompanion.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase text-emerald-700">+ Recommended Add-on</p>
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {bundleCompanion.name}
                      </p>
                      <p className="text-[11px] font-bold text-[#1D4ED8] tabular-nums">
                        {formatFCFA(bundleCompanion.price, fcfaRate)}
                      </p>
                    </div>
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, 1);
                    onAddToCart(bundleCompanion, 1);
                    setBundleAdded(true);
                    window.setTimeout(() => setBundleAdded(false), 1800);
                  }}
                  className={`w-full h-10 rounded-full text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                    bundleAdded
                      ? 'bg-emerald-600 text-white'
                      : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                  }`}
                >
                  {bundleAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Both Items Added to Cart!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-3.5 h-3.5" />
                      <span>
                        Add Both to Cart · {formatFCFA(product.price + bundleCompanion.price, fcfaRate)}
                      </span>
                    </>
                  )}
                </button>
              </div>
            )}

            {/* Bilingual Customer FAQ (Matches FAQPage JSON-LD Schema) */}
            <div className="mt-8 space-y-2.5">
              <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900">
                {lang === 'fr' ? 'Questions Fréquentes' : 'Frequently Asked Questions'}
              </h3>
              <div className="space-y-2">
                {bilingualFaqs.map((faq, idx) => {
                  const isOpen = openFaqIdx === idx;
                  return (
                    <div
                      key={faq.q}
                      className="rounded-2xl border border-blue-100/90 bg-white overflow-hidden"
                    >
                      <button
                        type="button"
                        onClick={() => setOpenFaqIdx(isOpen ? null : idx)}
                        className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-slate-900 hover:bg-[#F4F8FF]/60 transition-colors cursor-pointer"
                      >
                        <span>{faq.q}</span>
                        <ChevronDown
                          className={`w-4 h-4 text-[#1D4ED8] shrink-0 transition-transform ${
                            isOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </button>
                      {isOpen && (
                        <div className="px-4 pb-3.5 text-xs text-slate-600 leading-relaxed border-t border-blue-50 pt-2.5">
                          {faq.a}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN (Order 2 on Mobile, Sticky Right Column beside Photo on Desktop): Product Identity + Purchase Card */}
          <aside className="order-2 lg:order-2 lg:col-span-6 xl:col-span-5 lg:col-start-7 xl:col-start-8 lg:row-start-1 lg:row-span-2 lg:sticky lg:top-24 px-4 sm:px-0 space-y-5">
            {/* Above-the-Fold Product Identity */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                {isUnbrandedBrand(product.brand) ? (
                  <button
                    type="button"
                    onClick={() => onNavigateCategory(product.category)}
                    className="inline-flex items-center gap-2 hover:underline cursor-pointer"
                  >
                    <VerifiedBadge
                      label={`Verified Quality · ${product.subCategoryName || product.categoryName}`}
                    />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onNavigateBrand(product.brand)}
                    className="inline-flex items-center gap-2 hover:underline cursor-pointer"
                  >
                    <VerifiedBadge label={`${product.brand} Official Store`} />
                  </button>
                )}
                {isAvailable ? (
                  product.stockCount <= 5 ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full">
                      <PackageCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>Only {product.stockCount} left in stock</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                      <PackageCheck className="w-4 h-4 shrink-0" />
                      <span>In Stock · Same-Day Abidjan Dispatch</span>
                    </span>
                  )
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#E11D48]">
                    <PackageX className="w-4 h-4 shrink-0" />
                    <span>Sold Out · Currently Unavailable</span>
                  </span>
                )}
              </div>

              <h1 className="font-display text-2xl sm:text-[26px] xl:text-[30px] font-extrabold text-slate-900 tracking-tight leading-snug mb-1.5">
                {product.name}
              </h1>

              {product.keySpec && (
                <p className="text-xs sm:text-sm font-semibold text-[#1D4ED8]/90 mb-3">
                  {product.keySpec}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                {displayedReviews.length > 0 ? (
                  <>
                    <span className="inline-flex items-center gap-1 font-bold text-slate-900 tabular-nums">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      {(
                        displayedReviews.reduce((sum, r) => sum + r.rating, 0) /
                        displayedReviews.length
                      ).toFixed(1)}
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <button
                      type="button"
                      onClick={() => setActiveTab('reviews')}
                      className="tabular-nums hover:text-[#1D4ED8] transition-colors cursor-pointer"
                    >
                      {displayedReviews.length}{' '}
                      {displayedReviews.length === 1 ? 'review' : 'reviews'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => setActiveTab('reviews')}
                    className="text-slate-500 hover:text-[#1D4ED8] font-medium transition-colors cursor-pointer"
                  >
                    No reviews yet — be the first to review
                  </button>
                )}
                <span className="text-slate-300" aria-hidden="true">
                  ·
                </span>
                <span className="inline-flex items-center gap-1 font-semibold text-slate-700 tabular-nums">
                  <Eye className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                  <span>
                    {viewCount.toLocaleString()} {viewCount === 1 ? 'view' : 'views'}
                  </span>
                </span>
                {product.sku && (
                  <>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-slate-400 font-mono text-[11px]">
                      SKU: {product.sku}
                    </span>
                  </>
                )}
              </div>
            </div>

            <div className="bg-white rounded-3xl border border-blue-100/90 shadow-[0_20px_50px_-20px_rgba(29,78,216,0.16)] overflow-hidden">
              {/* Soft Royal Sapphire Pricing Header */}
              <div className="bg-gradient-to-br from-[#F4F8FF] via-[#EFF6FF]/75 to-white border-b border-blue-100/80 px-5 py-5 sm:px-7 sm:py-6">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    {product.brand}
                  </span>
                  {isAvailable ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700">
                      <PackageCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>In Stock</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E11D48]">
                      <PackageX className="w-3.5 h-3.5 shrink-0" />
                      <span>Out of Stock</span>
                    </span>
                  )}
                </div>

                <div className="flex items-baseline justify-between gap-3">
                  <div className="flex items-baseline flex-wrap gap-x-2.5 gap-y-1">
                    <span className="font-display text-2xl sm:text-3xl font-extrabold text-[#1D4ED8] tabular-nums tracking-tight">
                      {formatFCFA(product.price * quantity, fcfaRate)}
                    </span>
                    {product.originalPrice && (
                      <span className="text-sm text-[#DC2626] decoration-[#DC2626] line-through tabular-nums">
                        {formatFCFA(product.originalPrice * quantity, fcfaRate)}
                      </span>
                    )}
                  </div>
                  {product.discountPercent && (
                    <span className="text-xs font-extrabold px-2.5 py-1 rounded-lg bg-[#DC2626] text-white tabular-nums shadow-xs shrink-0">
                      -{product.discountPercent}%
                    </span>
                  )}
                </div>

                {savingsAmount > 0 && (
                  <p className="text-xs font-semibold text-emerald-700 mt-1.5 tabular-nums flex items-center gap-1">
                    <span>You save</span>
                    <span>{formatFCFA(savingsAmount * quantity, fcfaRate)}</span>
                  </p>
                )}
              </div>

              {/* Clickable Linked Model / Variant Switcher Pills (e.g. iPhone 11 | iPhone 11 Pro | iPhone 11 Pro Max) */}
              {variantGroup && variantGroup.chips.length > 1 && (
                <div className="px-5 py-4 sm:px-7 border-b border-blue-100/80 bg-[#F8FAFF]/60 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-extrabold text-slate-900 flex items-center gap-1.5">
                      <Link2 className="w-3.5 h-3.5 text-[#1D4ED8] shrink-0" />
                      <span>{variantGroup.title}</span>
                    </p>
                    <span className="text-[11px] font-semibold text-slate-400 tabular-nums">
                      {variantGroup.chips.length} models
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {variantGroup.chips.map((chip) => {
                      const href = `/product/${encodeURIComponent(chip.product.id)}`;
                      return (
                        <a
                          key={`variant-chip-${chip.product.id}`}
                          href={href}
                          onClick={(e) => {
                            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
                            e.preventDefault();
                            if (!chip.isCurrent) {
                              onOpenProduct(chip.product);
                            }
                          }}
                          aria-current={chip.isCurrent ? 'page' : undefined}
                          title={`${chip.product.name} — ${formatFCFA(chip.product.price, fcfaRate)}`}
                          className={`group inline-flex flex-col items-start px-3 py-2 rounded-xl border text-left transition-all duration-150 ${
                            chip.isCurrent
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-[0_10px_22px_-10px_rgba(29,78,216,0.7)] ring-2 ring-[#1D4ED8]/20'
                              : chip.inStock
                                ? 'bg-white border-slate-200 hover:border-[#1D4ED8] hover:bg-blue-50/50 text-slate-900 shadow-2xs'
                                : 'bg-slate-50 border-slate-200/80 text-slate-400 hover:border-slate-300'
                          }`}
                        >
                          <span className="inline-flex items-center gap-1 text-xs font-extrabold leading-tight">
                            {chip.isCurrent && <Check className="w-3 h-3 shrink-0" />}
                            <span>{chip.label}</span>
                          </span>
                          <span
                            className={`text-[10px] font-bold tabular-nums mt-0.5 ${
                              chip.isCurrent
                                ? 'text-blue-100'
                                : chip.inStock
                                  ? 'text-[#1D4ED8]'
                                  : 'text-rose-500'
                            }`}
                          >
                            {chip.inStock ? formatFCFA(chip.product.price, fcfaRate) : 'Sold out'}
                          </span>
                        </a>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Action Controls & Guarantees */}
              <div className="p-5 sm:p-7 space-y-3.5">
                {isAvailable ? (
                  <div className="space-y-3">
                    {/* Symmetrical Full-Width Quantity Selector Row */}
                    <div className="flex items-center justify-between gap-3 rounded-2xl bg-[#F8FAFF] border border-blue-100/90 px-4 py-2.5">
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900">Quantity</p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {product.stockCount} available
                        </p>
                      </div>

                      <div className="flex items-center rounded-xl h-10 bg-white border border-blue-100 shadow-2xs shrink-0">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          disabled={quantity <= 1}
                          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                          className="w-9 h-full flex items-center justify-center text-slate-600 hover:text-[#1D4ED8] disabled:opacity-35 transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-extrabold text-slate-900 tabular-nums select-none">
                          {quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={quantity >= product.stockCount}
                          onClick={() => setQuantity((q) => Math.min(product.stockCount, q + 1))}
                          className="w-9 h-full flex items-center justify-center text-slate-600 hover:text-[#1D4ED8] disabled:opacity-35 transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Primary Single-Line Add to Cart + Wishlist Row */}
                    <div className="flex items-center gap-2.5">
                      <AddToCartButton
                        added={addedBtn}
                        onClick={() => {
                          onAddToCart(product, quantity);
                          setAddedBtn(true);
                          setTimeout(() => setAddedBtn(false), 1400);
                        }}
                        addedLabel="Added to Cart"
                        size="lg"
                        className="flex-1"
                      />

                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label="Toggle wishlist"
                        className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isWishlisted
                            ? 'bg-rose-50 border-rose-200 text-[#E11D48]'
                            : 'bg-[#F4F8FF] border-blue-100 text-slate-500 hover:text-[#E11D48] hover:bg-rose-50/60'
                        }`}
                      >
                        <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {/* Express Checkout CTA */}
                    <button
                      type="button"
                      onClick={() => onBuyNow(product, quantity)}
                      className="w-full h-12 px-4 rounded-xl bg-[#0B1F4D] hover:bg-[#1E3A8A] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-colors shadow-sm cursor-pointer"
                    >
                      <Zap className="w-4 h-4 shrink-0" />
                      <span>Buy Now — Express Checkout</span>
                    </button>

                    {/* Prominent Direct WhatsApp Order + Call Shop Row (Visible Right in Buy Box) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                      <a
                        href={whatsappOrderHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-12 px-4 rounded-xl bg-gradient-to-r from-[#25D366] to-[#128C7E] hover:from-[#20BD5A] hover:to-[#0F766E] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap shadow-[0_10px_22px_-8px_rgba(37,211,102,0.7)] transition-all active:scale-[0.98]"
                      >
                        <svg
                          className="w-4.5 h-4.5 shrink-0"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.79 14.01c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.2-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.14.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.7-.17 1.38z" />
                        </svg>
                        <span>Order on WhatsApp</span>
                      </a>

                      <a
                        href={callPhoneHref}
                        title={`Call ${rawCallPhone}`}
                        className="h-12 px-3 rounded-xl bg-[#F4F8FF] hover:bg-blue-100/80 border border-blue-200 text-[#1D4ED8] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 min-w-0 overflow-hidden whitespace-nowrap transition-colors active:scale-[0.98]"
                      >
                        <Phone className="w-4 h-4 shrink-0" />
                        <span className="truncate">Call Shop</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="rounded-2xl bg-rose-50 border border-rose-100 p-4 flex items-start gap-3">
                      <span className="w-9 h-9 rounded-xl bg-[#E11D48] text-white flex items-center justify-center shrink-0">
                        <PackageX className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="text-xs font-extrabold text-slate-900">
                          This item is currently finished / sold out
                        </p>
                        <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed">
                          Turn on Restock Alert below and you&apos;ll receive an instant notification
                          with the product photo as soon as it returns.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onToggleRestockAlert?.(product)}
                        className={`flex-1 h-12 px-4 rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                          hasRestockAlert
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white'
                        }`}
                      >
                        {hasRestockAlert ? (
                          <>
                            <BellRing className="w-4 h-4 shrink-0" />
                            <span>Restock Alert Active</span>
                          </>
                        ) : (
                          <>
                            <Bell className="w-4 h-4 shrink-0" />
                            <span>Notify Me When Back</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleWishlist(product.id)}
                        aria-label="Toggle wishlist"
                        className={`w-12 h-12 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                          isWishlisted
                            ? 'bg-rose-50 border-rose-200 text-[#E11D48]'
                            : 'bg-[#F4F8FF] border-blue-100 text-slate-500 hover:text-[#E11D48]'
                        }`}
                      >
                        <Heart className={`w-5 h-5 ${isWishlisted ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    {/* Direct WhatsApp Inquiry + Call Shop Row (Visible on Sold-Out Products Too) */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-0.5">
                      <a
                        href={whatsappOrderHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-12 px-4 rounded-xl bg-gradient-to-r from-[#25D366] to-[#128C7E] hover:from-[#20BD5A] hover:to-[#0F766E] text-white text-xs sm:text-sm font-bold flex items-center justify-center gap-2 whitespace-nowrap shadow-[0_10px_22px_-8px_rgba(37,211,102,0.7)] transition-all active:scale-[0.98]"
                      >
                        <svg
                          className="w-4.5 h-4.5 shrink-0"
                          viewBox="0 0 24 24"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.79 14.01c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.2-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.14.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.7-.17 1.38z" />
                        </svg>
                        <span>Ask on WhatsApp</span>
                      </a>

                      <a
                        href={callPhoneHref}
                        title={`Call ${rawCallPhone}`}
                        className="h-12 px-3 rounded-xl bg-[#F4F8FF] hover:bg-blue-100/80 border border-blue-200 text-[#1D4ED8] text-xs sm:text-sm font-bold flex items-center justify-center gap-2 min-w-0 overflow-hidden whitespace-nowrap transition-colors active:scale-[0.98]"
                      >
                        <Phone className="w-4 h-4 shrink-0" />
                        <span className="truncate">Call Shop</span>
                      </a>
                    </div>
                  </div>
                )}

                {/* Balanced 2-Column Utility Row (Copy Link + Share Product) */}
                <div className="grid grid-cols-2 gap-2.5 pt-1" ref={shareMenuRef}>
                  <button
                    type="button"
                    onClick={handleCopyProductLink}
                    className={`h-11 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                      linkCopied
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                        : 'border-blue-100 bg-[#F4F8FF]/70 hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-slate-700'
                    }`}
                  >
                    {linkCopied ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600 shrink-0" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-4 h-4 text-[#1D4ED8] shrink-0" />
                        <span>Copy Link</span>
                      </>
                    )}
                  </button>

                  <div className="relative">
                    <button
                      type="button"
                      onClick={handleNativeOrMenuShare}
                      aria-expanded={shareMenuOpen}
                      className={`w-full h-11 px-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 whitespace-nowrap transition-colors cursor-pointer ${
                        shareMenuOpen
                          ? 'border-[#1D4ED8] bg-blue-50 text-[#1D4ED8]'
                          : 'border-blue-100 bg-[#F4F8FF]/70 hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-slate-700'
                      }`}
                    >
                      <Share2 className="w-4 h-4 shrink-0" />
                      <span>Share Product</span>
                    </button>

                    {shareMenuOpen && (
                      <div className="absolute right-0 bottom-full mb-2 w-64 rounded-2xl bg-white border border-blue-100 shadow-xl p-3 z-30 space-y-1.5">
                        <div className="flex items-center justify-between px-2 pb-1.5 border-b border-slate-100">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            Share This Product
                          </span>
                          <button
                            type="button"
                            onClick={() => setShareMenuOpen(false)}
                            aria-label="Close share menu"
                            className="w-6 h-6 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleCopyProductLink}
                          className="w-full px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left text-xs font-semibold text-slate-800 flex items-center justify-between gap-2 cursor-pointer"
                        >
                          <span className="inline-flex items-center gap-2">
                            {linkCopied ? (
                              <Check className="w-4 h-4 text-emerald-600" />
                            ) : (
                              <Link2 className="w-4 h-4 text-[#1D4ED8]" />
                            )}
                            <span>{linkCopied ? 'Link Copied!' : 'Copy Product Link'}</span>
                          </span>
                        </button>

                        <a
                          href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setShareMenuOpen(false)}
                          className="w-full px-2.5 py-2 rounded-xl hover:bg-emerald-50 text-left text-xs font-semibold text-slate-800 flex items-center gap-2"
                        >
                          <svg className="w-4 h-4 text-[#25D366] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2zm5.79 14.01c-.24.68-1.42 1.3-1.95 1.38-.5.08-1.13.11-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.94-4.37-.14-.2-1.18-1.57-1.18-3s.75-2.13 1.01-2.42c.27-.29.58-.36.77-.36.19 0 .39 0 .56.01.18.01.42-.07.66.5.24.58.82 2 .89 2.15.07.15.12.32.02.51-.1.19-.15.32-.29.49-.14.17-.31.38-.44.51-.15.15-.3.31-.13.6.17.29.75 1.24 1.62 2.01 1.11.99 2.05 1.3 2.34 1.44.29.15.46.12.63-.07.17-.19.72-.84.91-1.13.19-.29.39-.24.65-.15.27.1 1.7.8 1.99.95.29.15.49.22.56.34.07.12.07.7-.17 1.38z" />
                          </svg>
                          <span>Share on WhatsApp</span>
                        </a>

                        <a
                          href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(productShareUrl)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setShareMenuOpen(false)}
                          className="w-full px-2.5 py-2 rounded-xl hover:bg-blue-50 text-left text-xs font-semibold text-slate-800 flex items-center gap-2"
                        >
                          <svg className="w-4 h-4 text-[#1877F2] shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987h-2.54V12h2.54V9.797c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
                          </svg>
                          <span>Share on Facebook</span>
                        </a>

                        <a
                          href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(`${cleanShareTitle} on ${storeName}`)}&url=${encodeURIComponent(productShareUrl)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setShareMenuOpen(false)}
                          className="w-full px-2.5 py-2 rounded-xl hover:bg-slate-100 text-left text-xs font-semibold text-slate-800 flex items-center gap-2"
                        >
                          <svg className="w-4 h-4 text-slate-900 shrink-0" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                            <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                          </svg>
                          <span>Share on X</span>
                        </a>

                        <a
                          href={`mailto:?subject=${encodeURIComponent(`${cleanShareTitle} — ${storeName}`)}&body=${encodeURIComponent(shareMessage)}`}
                          onClick={() => setShareMenuOpen(false)}
                          className="w-full px-2.5 py-2 rounded-xl hover:bg-slate-50 text-left text-xs font-semibold text-slate-800 flex items-center gap-2"
                        >
                          <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                          <span>Send via Email</span>
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </aside>
        </div>

        {/* Related Products (Strictly Same Sub-Category / Category / Brand) */}
        {relatedProducts.length > 0 && (
          <section className="mt-14 pt-8 border-t border-blue-100/80 px-4 sm:px-0">
            <div className="flex items-end justify-between gap-3 mb-6">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#1D4ED8]">
                  {product.subCategoryName
                    ? `More in ${product.subCategoryName}`
                    : `More in ${product.categoryName}`}
                </p>
                <h2 className="font-display text-xl sm:text-2xl font-extrabold text-slate-900 mt-0.5">
                  Related Products
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-400 tabular-nums">
                {relatedProducts.length} {relatedProducts.length === 1 ? 'item' : 'items'}
              </span>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-5">
              {relatedProducts.map((item) => (
                <CatalogProductCard
                  key={item.id}
                  product={item}
                  isWishlisted={wishlistIds.includes(item.id)}
                  justAdded={justAddedId === item.id}
                  onAddToCart={(p) => onAddToCart(p, 1)}
                  onToggleWishlist={onToggleWishlist}
                  onOpenProduct={onOpenProduct}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {/* TRUE FULL-SCREEN EDGE-TO-EDGE IMAGE PAGE (Opens on direct tap anywhere on product photo) */}
      {lightboxOpen &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] bg-black flex flex-col justify-between"
            role="dialog"
            aria-modal="true"
            aria-label={`${product.name} full-screen photo`}
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0].clientX;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null || sliderImages.length <= 1 || lightboxZoomed) return;
              const diff = touchStartX.current - e.changedTouches[0].clientX;
              if (diff > 40) {
                setLightboxZoomed(false);
                setLightboxIndex((prev) => (prev + 1) % sliderImages.length);
              } else if (diff < -40) {
                setLightboxZoomed(false);
                setLightboxIndex((prev) => (prev - 1 + sliderImages.length) % sliderImages.length);
              }
              touchStartX.current = null;
            }}
          >
            {/* Top Full-Screen Bar */}
            <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 bg-black/80 backdrop-blur-md border-b border-white/10 text-white shrink-0 z-20">
              <div className="min-w-0">
                <p className="font-display text-sm sm:text-base font-bold truncate">
                  {product.name}
                </p>
                <p className="text-xs font-semibold text-blue-300 tabular-nums">
                  {formatFCFA(product.price)} · Photo {lightboxIndex + 1} of {sliderImages.length}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setLightboxZoomed((z) => !z)}
                  className="h-9 px-3 rounded-full bg-white/15 hover:bg-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                  <span>{lightboxZoomed ? '1× Fit' : '2× Zoom'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLightboxZoomed(false);
                    setLightboxOpen(false);
                  }}
                  aria-label="Close full-screen photo"
                  className="w-10 h-10 rounded-full bg-white text-slate-900 hover:bg-blue-50 flex items-center justify-center transition-colors cursor-pointer shadow-md"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Full-Viewport Edge-to-Edge Image Stage (Not a tiny square!) */}
            <div
              className="relative flex-1 w-full min-h-0 flex items-center justify-center overflow-auto bg-black p-0 sm:p-4"
              onClick={() => setLightboxZoomed((z) => !z)}
            >
              {sliderImages.length > 1 && (
                <button
                  type="button"
                  aria-label="Previous product image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxZoomed(false);
                    setLightboxIndex((prev) => (prev - 1 + sliderImages.length) % sliderImages.length);
                  }}
                  className="fixed left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/20 hover:bg-white text-white hover:text-[#0B1F4D] backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
              )}

              <div
                onContextMenu={(e) => e.preventDefault()}
                onDragStart={(e) => e.preventDefault()}
                className={`w-full h-full flex items-center justify-center transition-transform duration-300 select-none ${
                  lightboxZoomed ? 'cursor-zoom-out scale-[1.85]' : 'cursor-zoom-in scale-100'
                }`}
              >
                <ResilientImage
                  key={`lb-img-${lightboxIndex}-${sliderImages[lightboxIndex] || product.image}`}
                  src={sliderImages[lightboxIndex] || product.image}
                  alt={`${product.name} — view ${lightboxIndex + 1}`}
                  darkFallback
                  className="w-full h-full max-w-[100vw] max-h-[84vh] object-contain select-none pointer-events-none"
                />
              </div>

              {sliderImages.length > 1 && (
                <button
                  type="button"
                  aria-label="Next product image"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxZoomed(false);
                    setLightboxIndex((prev) => (prev + 1) % sliderImages.length);
                  }}
                  className="fixed right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-white/20 hover:bg-white text-white hover:text-[#0B1F4D] backdrop-blur-md flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              )}
            </div>

            {/* Bottom Thumbnail Switcher */}
            {sliderImages.length > 1 && (
              <div className="flex items-center justify-center gap-2.5 px-4 py-3 bg-black/85 border-t border-white/10 overflow-x-auto shrink-0 z-20">
                {sliderImages.map((img, idx) => (
                  <button
                    key={`lb-thumb-${idx}`}
                    type="button"
                    onClick={() => {
                      setLightboxZoomed(false);
                      setLightboxIndex(idx);
                    }}
                    aria-label={`View image ${idx + 1}`}
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden bg-white p-1 shrink-0 transition-all cursor-pointer ${
                      idx === lightboxIndex
                        ? 'ring-2 ring-[#3B82F6] scale-105 opacity-100'
                        : 'ring-1 ring-white/25 opacity-60 hover:opacity-100'
                    }`}
                  >
                    <ResilientImage
                      src={img}
                      alt={`${product.name} thumbnail ${idx + 1}`}
                      className="w-full h-full object-contain"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>,
          document.body
        )}
    </div>
  );
};
