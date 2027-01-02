import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ArrowRightLeft,
  ArrowUpRight,
  Barcode,
  Bell,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Film,
  Flame,
  Globe,
  Hash,
  Image as ImageIcon,
  Layers,
  Link2,
  Loader2,
  MessageCircle,
  Plus,
  Search,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Star,
  Store,
  Tag,
  Trash2,
  Upload,
  Wand2,
  X,
} from 'lucide-react';
import {
  BrandInfo,
  BrandName,
  CategoryInfo,
  CategorySlug,
  Product,
  ProductAllocation,
  SiteSettings,
} from '../types/marketplace';
import { uploadImageFileToCloudinary, uploadToCloudinary } from '../utils/cloudinaryMedia';
import {
  FbAutopilotState,
  getFacebookAutopilotStatus,
  getFacebookAutoPostStatus,
  pingIndexNow,
  prepareProductForFacebookMarketplace,
  publishProductToFacebook,
  publishProductVideoToFacebook,
  shareProductWhatsAppStatus,
  triggerFacebookAutopilotNow,
  updateFacebookAutopilotSettings,
} from '../utils/socialPublishing';
import {
  GeneratedProductVideo,
  generateAnimatedProductVideo,
} from '../utils/productVideoMaker';
import { ResilientImage } from '../components/ResilientImage';
import { CustomSelect } from '../components/CustomSelect';
import {
  formatFCFA,
  formatFCFAExact,
  fromFCFA,
  generateEAN13Barcode,
  generateStructuredSKU,
  isUnbrandedBrand,
  toFCFA,
  UNBRANDED_BRAND_VALUE,
} from '../utils/marketplaceStorage';
import {
  PRODUCT_SPEC_TEMPLATES,
  ProductSpecTemplateId,
  TemplateGroup,
  TemplateQuickPreset,
  buildTitleFromSpecs,
  detectProductSpecTemplate,
  getSpecTemplateById,
  parseSpecsFromTitle,
} from './productSpecTemplates';
import { suggestVariantChipLabel } from '../utils/productVariants';

export const CURATED_STUDIO_IMAGES: { src: string; label: string }[] = [
  { src: '/src/assets/images/prod_laptop_silver_1794953195870.jpg', label: 'Silver Laptop' },
  { src: '/src/assets/images/prod_laptop_black_1794953197428.jpg', label: 'Pro Black Laptop' },
  { src: '/src/assets/images/prod_phone_titanium_1794953198308.jpg', label: 'Titanium Phone' },
  { src: '/src/assets/images/prod_anc_earbuds_1794953198544.jpg', label: 'ANC Earbuds' },
  { src: '/src/assets/images/prod_planar_headphones_1794782512519.jpg', label: 'Studio Headphones' },
  { src: '/src/assets/images/prod_smartwatch_titan_1794953199342.jpg', label: 'Titanium Watch' },
  { src: '/src/assets/images/prod_portable_speaker_1794953197073.jpg', label: 'Portable Speaker' },
  { src: '/src/assets/images/prod_oled_monitor_1794782509161.jpg', label: 'OLED Monitor' },
  { src: '/src/assets/images/prod_tablet_stylus_1794953199552.jpg', label: 'Pro Tablet' },
  { src: '/src/assets/images/prod_portable_ssd_1794953199269.jpg', label: 'Portable SSD' },
  { src: '/src/assets/images/prod_vr_headset_1794782510655.jpg', label: 'VR Headset' },
  { src: '/src/assets/images/prod_smart_purifier_1794953199447.jpg', label: 'Smart Purifier' },
  { src: '/src/assets/images/prod_mech_keyboard_1794782509044.jpg', label: 'Mechanical Keyboard' },
  { src: '/src/assets/images/prod_gaming_mouse_1794782509368.jpg', label: 'Precision Mouse' },
  { src: '/src/assets/images/prod_studio_mic_1794782510484.jpg', label: 'Studio Mic' },
  { src: '/src/assets/images/prod_foldable_drone_1794782509914.jpg', label: 'Cinema Drone' },
];

// 24 Distinct Curated Product Taglines for the Admin Tagline Dropdown
export const PRODUCT_TAGLINE_OPTIONS: string[] = [
  'Flagship Edition · Official Warranty',
  'Limited Release · Express Dispatch',
  'Best Seller · Customer Favorite',
  'Studio Grade · Precision Engineered',
  'Pro Performance · Built for Creators',
  'Ultra-Portable · All-Day Battery',
  'Next-Gen Hardware · Factory Sealed',
  "Editor's Choice · Top Rated Pick",
  'Smart Home Ready · Eco Efficient',
  'Flash Drop · Special Launch Price',
  "Collector's Finish · Titanium Craft",
  'Noise-Free Focus · Acoustic Mastery',
  'Workstation Power · Zero Compromise',
  'Everyday Essential · Trusted Quality',
  'Travel Ready · Featherweight Build',
  'High-Refresh Visuals · True Color',
  'Fast-Charge Ready · Power Unlocked',
  'Verified Authentic · Direct from Brand',
  'Gift-Ready Packaging · Premium Box',
  'Water & Dust Resistant · Adventure Ready',
  'Ergonomic Design · All-Day Comfort',
  'Creator Approved · Studio Tested',
  'Zero-Latency Speed · Pro Responsive',
  'Exclusive Online Drop · Limited Stock',
];

const BADGE_OPTIONS: {
  value: ProductAllocation;
  title: string;
  desc: string;
  pillLabel: string;
  pillClass: string;
  activeRing: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    value: 'new_arrival',
    title: 'New',
    desc: 'New Arrivals',
    pillLabel: 'New',
    pillClass: 'bg-blue-50 text-[#1D4ED8]',
    activeRing: 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15 bg-blue-50/60',
    icon: Sparkles,
  },
  {
    value: 'hot_deal',
    title: 'Deal',
    desc: 'Hot Deals',
    pillLabel: 'Deal',
    pillClass: 'bg-blue-100 text-[#1D4ED8]',
    activeRing: 'border-[#2563EB] ring-2 ring-[#2563EB]/20 bg-blue-50/70',
    icon: Flame,
  },
  {
    value: 'featured',
    title: 'Top',
    desc: 'Featured',
    pillLabel: 'Top',
    pillClass: 'bg-blue-100/70 text-blue-700',
    activeRing: 'border-blue-600 ring-2 ring-blue-600/15 bg-blue-50/60',
    icon: Star,
  },
  {
    value: 'standard',
    title: 'Std',
    desc: 'Catalog',
    pillLabel: 'Std',
    pillClass: 'bg-slate-100 text-slate-700',
    activeRing: 'border-slate-700 ring-2 ring-slate-700/15 bg-slate-50',
    icon: Tag,
  },
];

export interface ProductFormDraft {
  editingProductId: string | null;
  prodName: string;
  prodBrand: BrandName;
  prodCategory: CategorySlug;
  prodSubCategory: string;
  prodBadge: ProductAllocation;
  prodTagline: string;
  prodPrice: string;
  prodCostPrice?: string;
  prodOriginalPrice: string;
  prodStockCount: string;
  prodInStock: boolean;
  prodKeySpec: string;
  prodDesc: string;
  specTemplateId: ProductSpecTemplateId;
  templateGroupFilter: 'All' | TemplateGroup;
  showExtraFields: boolean;
  manualTemplateOverride: boolean;
  templateValues: Record<string, string>;
  customSpecs: { id: string; label: string; value: string }[];
  identifierTab: 'barcode' | 'sku';
  prodBarcode: string;
  prodSku: string;
  galleryImages: string[];
  activeSlotIdx: number;
  previewImgIdx: number;
  prodVariantLabel?: string;
  prodVariantGroupTitle?: string;
  linkedProductIds?: string[];
  disableAutoVariantLinks?: boolean;
  returnBannerMessage?: string;
}

interface AdminProductsWorkspaceProps {
  allProducts: Product[];
  customProductIds: Set<string>;
  brands: BrandInfo[];
  categories: CategoryInfo[];
  fcfaRate?: number;
  siteSettings?: SiteSettings;
  adminToken?: string;
  onShowToast?: (message: string) => void;
  initialMode?: 'list' | 'create';
  initialProductName?: string;
  initialSearchQuery?: string;
  initialDraft?: ProductFormDraft | null;
  onCreateProduct: (product: Product) => void;
  onUpdateProduct: (productId: string, updated: Product) => void;
  onDeleteCustomProduct: (productId: string) => void;
  onBulkTransferCategory?: (
    productIds: string[],
    targetCategory: CategoryInfo,
    targetSubCategory?: { slug: string; name: string } | null
  ) => void;
  onQuickAddBrand?: (draft: ProductFormDraft) => void;
  onQuickAddCategory?: (draft: ProductFormDraft) => void;
  onQuickAddSubCategory?: (draft: ProductFormDraft, categorySlug: CategorySlug) => void;
}

/** Official Facebook "f" icon glyph for 1-tap Page publishing */
const FacebookGlyph: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
    <path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.56c0-.93.26-1.56 1.59-1.56h1.7V3.14A22.8 22.8 0 0 0 14.31 3c-2.46 0-4.14 1.5-4.14 4.26v2.34H7.4v3.2h2.77V21h3.33Z" />
  </svg>
);

/** Crisp SVG Visual Barcode Preview generated deterministically from any barcode string */
const BarcodeVisual: React.FC<{ code: string }> = ({ code }) => {
  const digits = code.replace(/[^0-9A-Za-z]/g, '') || '8901000000000';
  const bars: { x: number; w: number }[] = [];
  let cursor = 8;
  for (let i = 0; i < digits.length; i++) {
    const val = digits.charCodeAt(i);
    const w1 = (val % 3) + 1;
    const gap1 = ((val >> 1) % 2) + 1;
    const w2 = ((val >> 2) % 2) + 1;
    const gap2 = ((val >> 3) % 2) + 2;
    bars.push({ x: cursor, w: w1 });
    cursor += w1 + gap1;
    bars.push({ x: cursor, w: w2 });
    cursor += w2 + gap2;
  }
  const totalWidth = Math.max(160, cursor + 8);

  return (
    <div className="rounded-xl bg-white border border-slate-200 px-4 py-3 flex flex-col items-center justify-center">
      <svg
        viewBox={`0 0 ${totalWidth} 44`}
        className="w-full max-w-[240px] h-11 text-slate-900"
        aria-hidden="true"
      >
        {bars.map((b, idx) => (
          <rect key={idx} x={b.x} y={2} width={b.w} height={40} fill="currentColor" rx={0.4} />
        ))}
      </svg>
      <span className="font-mono text-xs font-bold tracking-[0.22em] text-slate-700 mt-1.5">
        {code || 'NO BARCODE'}
      </span>
    </div>
  );
};

export const AdminProductsWorkspace: React.FC<AdminProductsWorkspaceProps> = ({
  allProducts,
  customProductIds,
  brands,
  categories,
  fcfaRate = 600,
  siteSettings,
  adminToken,
  onShowToast,
  initialMode = 'list',
  initialProductName = '',
  initialSearchQuery = '',
  initialDraft = null,
  onCreateProduct,
  onUpdateProduct,
  onDeleteCustomProduct,
  onBulkTransferCategory,
  onQuickAddBrand,
  onQuickAddCategory,
  onQuickAddSubCategory,
}) => {
  const [mode, setMode] = useState<'list' | 'form'>(
    initialDraft || initialMode === 'create' ? 'form' : 'list'
  );
  const [editingProductId, setEditingProductId] = useState<string | null>(
    initialDraft ? initialDraft.editingProductId : null
  );

  // Directory Filter State
  const [searchQuery, setSearchQuery] = useState(initialSearchQuery);

  // Facebook Auto-Post & WhatsApp Status Poster State
  const [fbConfigured, setFbConfigured] = useState(false);
  const [fbPageName, setFbPageName] = useState('Gladyns marketplace');
  const [autoPostToFacebook, setAutoPostToFacebook] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('gladyns_admin_fb_autopost');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [postingFbId, setPostingFbId] = useState<string | null>(null);
  const [postedFbIds, setPostedFbIds] = useState<Record<string, number>>(() => {
    try {
      const raw = localStorage.getItem('gladyns_admin_fb_posted_ids');
      return raw ? (JSON.parse(raw) as Record<string, number>) : {};
    } catch {
      return {};
    }
  });
  const [sharingWaId, setSharingWaId] = useState<string | null>(null);
  const [preparingMpId, setPreparingMpId] = useState<string | null>(null);
  const [pingingIndexNow, setPingingIndexNow] = useState(false);

  // Hands-Free Facebook Autopilot (3x/Day) State
  const [autopilotState, setAutopilotState] = useState<FbAutopilotState | null>(null);
  const [autopilotTodayCount, setAutopilotTodayCount] = useState(0);
  const [autopilotSecretReady, setAutopilotSecretReady] = useState(false);
  const [autopilotExpanded, setAutopilotExpanded] = useState(false);
  const [autopilotSaving, setAutopilotSaving] = useState(false);
  const [autopilotRunningNow, setAutopilotRunningNow] = useState(false);

  // 1-Tap Animated 9:16 Product Video / Reel Maker State
  const [videoModalProduct, setVideoModalProduct] = useState<Product | null>(null);
  const [videoProgress, setVideoProgress] = useState(0);
  const [videoGenerating, setVideoGenerating] = useState(false);
  const [generatedVideo, setGeneratedVideo] = useState<GeneratedProductVideo | null>(null);
  const [videoCaptionDraft, setVideoCaptionDraft] = useState('');
  const [videoPostingFb, setVideoPostingFb] = useState(false);
  const [videoPostedUrl, setVideoPostedUrl] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);

  const closeVideoModal = () => {
    if (generatedVideo?.objectUrl) {
      try {
        URL.revokeObjectURL(generatedVideo.objectUrl);
      } catch {
        // ignore
      }
    }
    setVideoModalProduct(null);
    setGeneratedVideo(null);
    setVideoGenerating(false);
    setVideoProgress(0);
    setVideoPostedUrl(null);
    setVideoError(null);
  };

  const handleOpenVideoMaker = async (product: Product) => {
    if (generatedVideo?.objectUrl) {
      try {
        URL.revokeObjectURL(generatedVideo.objectUrl);
      } catch {
        // ignore
      }
    }
    setVideoModalProduct(product);
    setGeneratedVideo(null);
    setVideoPostedUrl(null);
    setVideoError(null);
    setVideoProgress(5);
    setVideoGenerating(true);

    try {
      const result = await generateAnimatedProductVideo(product, siteSettings, (pct) => {
        setVideoProgress(pct);
      });
      setGeneratedVideo(result);
      setVideoCaptionDraft(result.caption);
    } catch (err) {
      setVideoError(err instanceof Error ? err.message : 'Unable to generate product video.');
    } finally {
      setVideoGenerating(false);
    }
  };

  const handleDownloadGeneratedVideo = () => {
    if (!generatedVideo) return;
    const a = document.createElement('a');
    a.href = generatedVideo.objectUrl;
    a.download = generatedVideo.filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    onShowToast?.(`Downloaded "${generatedVideo.filename}" — ready for WhatsApp Status, TikTok & Reels!`);
  };

  const handlePublishVideoToFacebook = async () => {
    if (!generatedVideo || !adminToken || videoPostingFb) return;
    setVideoPostingFb(true);
    setVideoError(null);
    try {
      const res = await publishProductVideoToFacebook({
        videoBlob: generatedVideo.blob,
        mimeType: generatedVideo.mimeType,
        title: generatedVideo.title,
        description: videoCaptionDraft.trim() || generatedVideo.caption,
        adminToken,
      });
      if (res.ok) {
        setVideoPostedUrl(res.postUrl || 'https://www.facebook.com/');
        if (videoModalProduct) markProductPostedToFb(videoModalProduct.id);
        const okMsg = `Uploaded promo video to Facebook (${res.pageName || fbPageName})!`;
        setStatusBanner(okMsg);
        onShowToast?.(okMsg);
      } else {
        setVideoError(res.error || 'Facebook video upload failed.');
      }
    } finally {
      setVideoPostingFb(false);
    }
  };

  const handleUpdateAutopilot = async (
    patch: Partial<
      Pick<FbAutopilotState, 'enabled' | 'postsPerDay' | 'poolMode' | 'captionStyle' | 'postFormat'>
    >
  ) => {
    if (!adminToken || autopilotSaving) return;
    setAutopilotSaving(true);
    try {
      const res = await updateFacebookAutopilotSettings(adminToken, patch);
      if (res.ok && res.state) {
        setAutopilotState(res.state);
        if (typeof res.todayCount === 'number') setAutopilotTodayCount(res.todayCount);
        const msg =
          typeof patch.enabled === 'boolean'
            ? patch.enabled
              ? `Facebook Autopilot ON (${res.state.postsPerDay} random posts/day)`
              : 'Facebook Autopilot paused'
            : `Saved Facebook Autopilot settings (${res.state.postsPerDay}/day)`;
        onShowToast?.(msg);
      } else {
        onShowToast?.(res.error || 'Could not save Facebook Autopilot settings');
      }
    } finally {
      setAutopilotSaving(false);
    }
  };

  const handleRunAutopilotNow = async () => {
    if (!adminToken || autopilotRunningNow) return;
    setAutopilotRunningNow(true);
    try {
      const res = await triggerFacebookAutopilotNow(adminToken);
      if (res.ok && res.posted) {
        if (res.state) setAutopilotState(res.state);
        if (typeof res.todayCount === 'number') setAutopilotTodayCount(res.todayCount);
        markProductPostedToFb(res.posted.productId);
        const msg = `Autopilot posted "${res.posted.productName}" to ${res.pageName || fbPageName}!`;
        setStatusBanner(msg);
        onShowToast?.(msg);
      } else {
        const errMsg = `Autopilot post failed: ${res.error || 'Check Facebook token'}`;
        setStatusBanner(errMsg);
        onShowToast?.(errMsg);
      }
    } finally {
      setAutopilotRunningNow(false);
    }
  };

  const handlePingIndexNowAll = async () => {
    if (!adminToken || pingingIndexNow) return;
    setPingingIndexNow(true);
    try {
      const res = await pingIndexNow(adminToken, { submitAllSitemap: true });
      if (res.ok) {
        const msg = `IndexNow pinged Bing, ChatGPT Search & DuckDuckGo with ${res.submittedCount || 0} live URLs!`;
        setStatusBanner(msg);
        onShowToast?.(msg);
      } else {
        const errMsg = `IndexNow ping failed: ${res.error || 'Check network or domain deployment'}`;
        setStatusBanner(errMsg);
        onShowToast?.(errMsg);
      }
    } finally {
      setPingingIndexNow(false);
    }
  };

  const markProductPostedToFb = (productId: string) => {
    setPostedFbIds((prev) => {
      const next = { ...prev, [productId]: Date.now() };
      try {
        localStorage.setItem('gladyns_admin_fb_posted_ids', JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  };

  useEffect(() => {
    let active = true;
    if (!adminToken) return;
    void getFacebookAutoPostStatus(adminToken).then((status) => {
      if (!active) return;
      setFbConfigured(status.configured);
      if (status.pageName) setFbPageName(status.pageName);
    });
    void getFacebookAutopilotStatus(adminToken).then((ap) => {
      if (!active || !ap) return;
      setAutopilotState(ap.state);
      setAutopilotTodayCount(ap.todayCount);
      setAutopilotSecretReady(ap.cronSecretConfigured);
      if (ap.configured) setFbConfigured(true);
      if (ap.pageName) setFbPageName(ap.pageName);
    });
    return () => {
      active = false;
    };
  }, [adminToken]);

  const handleToggleAutoPostFb = (checked: boolean) => {
    setAutoPostToFacebook(checked);
    try {
      localStorage.setItem('gladyns_admin_fb_autopost', String(checked));
    } catch {
      // ignore storage errors
    }
  };

  const handleManualPostToFacebook = async (product: Product) => {
    if (!adminToken) {
      onShowToast?.('Please sign in to Admin to post to Facebook.');
      return;
    }
    setPostingFbId(product.id);
    const result = await publishProductToFacebook(product, siteSettings, adminToken);
    setPostingFbId(null);
    if (result.ok) {
      markProductPostedToFb(product.id);
      const msg = `Posted "${product.name}" to Facebook Page (${result.pageName || fbPageName})!`;
      setStatusBanner(msg);
      onShowToast?.(msg);
    } else {
      const errMsg = `Facebook post failed: ${result.error || 'Unknown error'}`;
      setStatusBanner(errMsg);
      onShowToast?.(errMsg);
    }
  };

  const handleShareWhatsAppStatusPoster = async (product: Product) => {
    setSharingWaId(product.id);
    try {
      const result = await shareProductWhatsAppStatus(product, siteSettings);
      setStatusBanner(result.message);
      onShowToast?.(result.message);
    } finally {
      setSharingWaId(null);
    }
  };

  const handlePrepareFacebookMarketplace = async (product: Product) => {
    setPreparingMpId(product.id);
    try {
      const result = await prepareProductForFacebookMarketplace(product, siteSettings);
      setStatusBanner(result.message);
      onShowToast?.(result.message);
    } finally {
      setPreparingMpId(null);
    }
  };
  const [badgeFilter, setBadgeFilter] = useState<'all' | ProductAllocation>('all');
  const [brandFilter, setBrandFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [subCategoryFilter, setSubCategoryFilter] = useState<string>('all');
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low_stock' | 'sold_out'>('all');

  // Bulk Selection & Category Transfer State
  const [selectedProductIds, setSelectedProductIds] = useState<string[]>([]);
  const [transferCategorySlug, setTransferCategorySlug] = useState<CategorySlug>(
    categories[0]?.slug || 'laptops-computers'
  );
  const [transferSubCategorySlug, setTransferSubCategorySlug] = useState<string>('');

  // Form State
  const [prodName, setProdName] = useState(
    initialDraft ? initialDraft.prodName : initialProductName
  );
  const [prodBrand, setProdBrand] = useState<BrandName>(
    initialDraft ? initialDraft.prodBrand : brands[0]?.name || 'Apple'
  );
  const [prodCategory, setProdCategory] = useState<CategorySlug>(
    initialDraft ? initialDraft.prodCategory : categories[0]?.slug || 'laptops-computers'
  );
  const [prodSubCategory, setProdSubCategory] = useState<string>(
    initialDraft ? initialDraft.prodSubCategory : ''
  );
  const [prodBadge, setProdBadge] = useState<ProductAllocation>(
    initialDraft ? initialDraft.prodBadge : 'new_arrival'
  );
  const [prodTagline, setProdTagline] = useState<string>(
    initialDraft ? initialDraft.prodTagline : PRODUCT_TAGLINE_OPTIONS[0]
  );
  const [prodPrice, setProdPrice] = useState(initialDraft ? initialDraft.prodPrice : '299000');
  const [prodCostPrice, setProdCostPrice] = useState(
    initialDraft?.prodCostPrice ?? ''
  );
  const [prodOriginalPrice, setProdOriginalPrice] = useState(
    initialDraft ? initialDraft.prodOriginalPrice : '389000'
  );
  const [prodStockCount, setProdStockCount] = useState(
    initialDraft ? initialDraft.prodStockCount : '18'
  );
  const [prodInStock, setProdInStock] = useState(
    initialDraft ? initialDraft.prodInStock : true
  );
  const [prodKeySpec, setProdKeySpec] = useState(initialDraft ? initialDraft.prodKeySpec : '');
  const [prodDesc, setProdDesc] = useState(initialDraft ? initialDraft.prodDesc : '');
  const [aiDescBusy, setAiDescBusy] = useState(false);
  const [aiDescMsg, setAiDescMsg] = useState<string | null>(null);

  // Facebook Marketplace-style Dynamic Product Specifications State
  const [specTemplateId, setSpecTemplateId] = useState<ProductSpecTemplateId>(() =>
    initialDraft
      ? initialDraft.specTemplateId
      : detectProductSpecTemplate('', categories[0]?.slug || 'laptops-computers')
  );
  const [templateGroupFilter, setTemplateGroupFilter] = useState<'All' | TemplateGroup>(
    initialDraft ? initialDraft.templateGroupFilter : 'All'
  );
  const [showExtraFields, setShowExtraFields] = useState(
    initialDraft ? initialDraft.showExtraFields : false
  );
  const [manualTemplateOverride, setManualTemplateOverride] = useState(
    initialDraft ? initialDraft.manualTemplateOverride : false
  );
  const [templateValues, setTemplateValues] = useState<Record<string, string>>(
    initialDraft ? initialDraft.templateValues : {}
  );
  const [customSpecs, setCustomSpecs] = useState<{ id: string; label: string; value: string }[]>(
    initialDraft ? initialDraft.customSpecs : []
  );
  const [autoFillNotice, setAutoFillNotice] = useState<string | null>(null);

  // Barcode & SKU Tabs State
  const [identifierTab, setIdentifierTab] = useState<'barcode' | 'sku'>(
    initialDraft ? initialDraft.identifierTab : 'barcode'
  );
  const [prodBarcode, setProdBarcode] = useState(() =>
    initialDraft ? initialDraft.prodBarcode : generateEAN13Barcode()
  );
  const [prodSku, setProdSku] = useState(() =>
    initialDraft
      ? initialDraft.prodSku
      : generateStructuredSKU(brands[0]?.name || 'Apple', categories[0]?.slug || 'laptops-computers')
  );
  const [copiedIdType, setCopiedIdType] = useState<'barcode' | 'sku' | null>(null);

  // Linked Model / Number Switcher Chips State
  const [prodVariantLabel, setProdVariantLabel] = useState<string>(
    initialDraft?.prodVariantLabel || ''
  );
  const [prodVariantGroupTitle, setProdVariantGroupTitle] = useState<string>(
    initialDraft?.prodVariantGroupTitle || ''
  );
  const [linkedProductIds, setLinkedProductIds] = useState<string[]>(
    initialDraft?.linkedProductIds || []
  );
  const [disableAutoVariantLinks, setDisableAutoVariantLinks] = useState<boolean>(
    Boolean(initialDraft?.disableAutoVariantLinks)
  );
  const [linkPickerQuery, setLinkPickerQuery] = useState<string>('');

  // Up to 4 Product Images Gallery State
  const [galleryImages, setGalleryImages] = useState<string[]>(
    initialDraft && initialDraft.galleryImages.length > 0
      ? initialDraft.galleryImages
      : [CURATED_STUDIO_IMAGES[0].src]
  );
  const [activeSlotIdx, setActiveSlotIdx] = useState<number>(
    initialDraft ? initialDraft.activeSlotIdx : 0
  );
  const [urlInput, setUrlInput] = useState('');
  const [previewImgIdx, setPreviewImgIdx] = useState<number>(
    initialDraft ? initialDraft.previewImgIdx : 0
  );
  const [statusBanner, setStatusBanner] = useState<string | null>(
    initialDraft?.returnBannerMessage || null
  );
  const [formError, setFormError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const activeSpecTemplate = useMemo(
    () => getSpecTemplateById(specTemplateId),
    [specTemplateId]
  );

  const visibleTemplates = useMemo(() => {
    if (templateGroupFilter === 'All') return PRODUCT_SPEC_TEMPLATES;
    const grouped = PRODUCT_SPEC_TEMPLATES.filter((t) => t.group === templateGroupFilter);
    if (!grouped.some((t) => t.id === specTemplateId)) {
      return [activeSpecTemplate, ...grouped];
    }
    return grouped;
  }, [templateGroupFilter, specTemplateId, activeSpecTemplate]);

  const coreTemplateFields = useMemo(
    () => activeSpecTemplate.fields.filter((f) => f.priority !== 'extra'),
    [activeSpecTemplate]
  );
  const extraTemplateFields = useMemo(
    () => activeSpecTemplate.fields.filter((f) => f.priority === 'extra'),
    [activeSpecTemplate]
  );

  // Live title parser preview (Facebook Marketplace smart extraction)
  const detectedFromTitle = useMemo(
    () => parseSpecsFromTitle(prodName, specTemplateId),
    [prodName, specTemplateId]
  );
  const detectedTitleFieldCount = Object.keys(detectedFromTitle).length;

  const filledMarketplaceSpecs = useMemo(() => {
    const out: { label: string; value: string }[] = [];
    for (const field of activeSpecTemplate.fields) {
      const val = (templateValues[field.key] || '').trim();
      if (val) {
        out.push({ label: field.label, value: val });
      }
    }
    for (const custom of customSpecs) {
      const lbl = custom.label.trim();
      const val = custom.value.trim();
      if (lbl && val && !out.some((s) => s.label.toLowerCase() === lbl.toLowerCase())) {
        out.push({ label: lbl, value: val });
      }
    }
    return out;
  }, [activeSpecTemplate, templateValues, customSpecs]);

  const handleProductNameChange = (nextName: string) => {
    setProdName(nextName);
    const nextTplId = manualTemplateOverride
      ? specTemplateId
      : detectProductSpecTemplate(nextName, prodCategory, prodSubCategory);
    if (!manualTemplateOverride) {
      setSpecTemplateId(nextTplId);
    }
    // Auto-match brand if typed in title (e.g. "HP EliteBook..." -> selects HP)
    const lowerName = nextName.toLowerCase();
    const matchedBrand = brands.find((b) =>
      new RegExp(`\\b${b.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lowerName)
    );
    if (matchedBrand && !editingProductId) {
      setProdBrand(matchedBrand.name);
    }
  };

  const handleAutoFillFromTitle = () => {
    const nextTplId = manualTemplateOverride
      ? specTemplateId
      : detectProductSpecTemplate(prodName, prodCategory, prodSubCategory);
    if (!manualTemplateOverride) setSpecTemplateId(nextTplId);
    const parsed = parseSpecsFromTitle(prodName, nextTplId);
    const entries = Object.entries(parsed);
    if (entries.length === 0) return;

    setTemplateValues((prev) => ({ ...prev, ...parsed }));
    // Automatically reveal extra fields if any extra field was detected
    const tpl = getSpecTemplateById(nextTplId);
    if (entries.some(([k]) => tpl.fields.find((f) => f.key === k)?.priority === 'extra')) {
      setShowExtraFields(true);
    }
    setAutoFillNotice(`Auto-filled ${entries.length} product properties from title`);
    window.setTimeout(() => setAutoFillNotice(null), 3500);
  };

  const handleApplyQuickPreset = (preset: TemplateQuickPreset) => {
    setTemplateValues({ ...preset.values });
    if (!prodName.trim() || !editingProductId) {
      setProdName(preset.sampleTitle);
    }
    if (preset.suggestedBrand) {
      const matched = brands.find(
        (b) => b.name.toLowerCase() === preset.suggestedBrand!.toLowerCase()
      );
      if (matched) setProdBrand(matched.name);
    }
    setShowExtraFields(true);
    setAutoFillNotice(`Loaded "${preset.label}" template preset — edit any field below`);
    window.setTimeout(() => setAutoFillNotice(null), 3500);
  };

  const handleBuildTitleFromSpecs = () => {
    const generated = buildTitleFromSpecs(specTemplateId, prodBrand, templateValues);
    if (generated) {
      setProdName(generated);
      const summary = filledMarketplaceSpecs
        .slice(0, 5)
        .map((s) => `${s.label}: ${s.value}`)
        .join(' · ');
      if (summary) setProdKeySpec(summary);
      setAutoFillNotice('Generated full listing title & key highlight from your selected properties');
      window.setTimeout(() => setAutoFillNotice(null), 3500);
    }
  };

  const handleProductCategoryChange = (nextCat: CategorySlug) => {
    setProdCategory(nextCat);
    const nextCatObj = categories.find((c) => c.slug === nextCat);
    const validSubs = nextCatObj?.subCategories || [];
    const nextSub = validSubs.some((s) => s.slug === prodSubCategory) ? prodSubCategory : '';
    setProdSubCategory(nextSub);
    if (!manualTemplateOverride) {
      setSpecTemplateId(detectProductSpecTemplate(prodName, nextCat, nextSub));
    }
  };

  const handleProductSubCategoryChange = (nextSub: string) => {
    setProdSubCategory(nextSub);
    if (!manualTemplateOverride) {
      setSpecTemplateId(detectProductSpecTemplate(prodName, prodCategory, nextSub));
    }
  };

  const buildCurrentDraft = (): ProductFormDraft => ({
    editingProductId,
    prodName,
    prodBrand,
    prodCategory,
    prodSubCategory,
    prodBadge,
    prodTagline,
    prodPrice,
    prodCostPrice,
    prodOriginalPrice,
    prodStockCount,
    prodInStock,
    prodKeySpec,
    prodDesc,
    specTemplateId,
    templateGroupFilter,
    showExtraFields,
    manualTemplateOverride,
    templateValues,
    customSpecs,
    identifierTab,
    prodBarcode,
    prodSku,
    galleryImages,
    activeSlotIdx,
    previewImgIdx,
    prodVariantLabel,
    prodVariantGroupTitle,
    linkedProductIds,
    disableAutoVariantLinks,
  });

  const handleSelectSpecTemplate = (id: ProductSpecTemplateId) => {
    setSpecTemplateId(id);
    setManualTemplateOverride(true);
  };

  const handleSetTemplateFieldValue = (key: string, value: string) => {
    setTemplateValues((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddCustomSpecRow = () => {
    setCustomSpecs((prev) => [
      ...prev,
      { id: `cs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, label: '', value: '' },
    ]);
  };

  const handleUpdateCustomSpecRow = (id: string, field: 'label' | 'value', val: string) => {
    setCustomSpecs((prev) => prev.map((row) => (row.id === id ? { ...row, [field]: val } : row)));
  };

  const handleRemoveCustomSpecRow = (id: string) => {
    setCustomSpecs((prev) => prev.filter((row) => row.id !== id));
  };

  const handleApplySpecsToKeySpec = () => {
    if (filledMarketplaceSpecs.length === 0) return;
    const summary = filledMarketplaceSpecs
      .slice(0, 5)
      .map((s) => `${s.label}: ${s.value}`)
      .join(' · ');
    setProdKeySpec(summary);
  };

  const openCreateStudio = () => {
    const defaultBrand = brands[0]?.name || 'Apple';
    const defaultCat = categories[0]?.slug || 'laptops-computers';
    setEditingProductId(null);
    setProdName('');
    setProdBrand(defaultBrand);
    setProdCategory(defaultCat);
    setProdSubCategory('');
    setProdBadge('new_arrival');
    setProdTagline(PRODUCT_TAGLINE_OPTIONS[0]);
    setProdPrice('299000');
    setProdCostPrice('');
    setProdOriginalPrice('389000');
    setProdStockCount('18');
    setProdInStock(true);
    setProdKeySpec('');
    setProdDesc('');
    setSpecTemplateId(detectProductSpecTemplate('', defaultCat));
    setManualTemplateOverride(false);
    setTemplateValues({});
    setCustomSpecs([]);
    setProdBarcode(generateEAN13Barcode());
    setProdSku(generateStructuredSKU(defaultBrand, defaultCat));
    setIdentifierTab('barcode');
    setGalleryImages([CURATED_STUDIO_IMAGES[0].src]);
    setActiveSlotIdx(0);
    setPreviewImgIdx(0);
    setProdVariantLabel('');
    setProdVariantGroupTitle('');
    setLinkedProductIds([]);
    setDisableAutoVariantLinks(false);
    setLinkPickerQuery('');
    setUrlInput('');
    setFormError(null);
    setMode('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openEditStudio = (product: Product) => {
    setEditingProductId(product.id);
    setProdName(product.name);
    setProdBrand(product.brand);
    setProdCategory(product.category);
    setProdSubCategory(product.subCategory || '');
    setProdBadge(product.allocation);
    setProdTagline(product.tagline || PRODUCT_TAGLINE_OPTIONS[0]);
    setProdPrice(String(toFCFA(product.price, fcfaRate)));
    setProdCostPrice(product.costPrice ? String(toFCFA(product.costPrice, fcfaRate)) : '');
    setProdOriginalPrice(product.originalPrice ? String(toFCFA(product.originalPrice, fcfaRate)) : '');
    setProdStockCount(String(product.stockCount));
    setProdInStock(product.inStock && product.stockCount > 0);
    setProdKeySpec(product.keySpec || '');
    setProdDesc(product.shortDesc || '');

    // Hydrate dynamic marketplace attributes from existing product.specs
    const detectedId = detectProductSpecTemplate(
      product.name,
      product.category,
      product.subCategory
    );
    const detectedTpl = getSpecTemplateById(detectedId);
    const hydratedValues: Record<string, string> = {};
    const extraCustom: { id: string; label: string; value: string }[] = [];
    const systemSpecLabels = new Set([
      'brand',
      'category',
      'sub-category',
      'tagline',
      'sku',
      'barcode',
      'key highlight',
    ]);

    for (const sp of product.specs || []) {
      const normalizedLabel = sp.label.trim().toLowerCase();
      if (!normalizedLabel || !sp.value.trim() || systemSpecLabels.has(normalizedLabel)) continue;
      const matchedField = detectedTpl.fields.find(
        (f) => f.label.toLowerCase() === normalizedLabel
      );
      if (matchedField) {
        hydratedValues[matchedField.key] = sp.value;
      } else {
        extraCustom.push({
          id: `cs-edit-${extraCustom.length}-${Date.now()}`,
          label: sp.label,
          value: sp.value,
        });
      }
    }

    setSpecTemplateId(detectedId);
    setManualTemplateOverride(false);
    setTemplateValues(hydratedValues);
    setCustomSpecs(extraCustom);
    setShowExtraFields(
      Object.keys(hydratedValues).some(
        (k) => detectedTpl.fields.find((f) => f.key === k)?.priority === 'extra'
      )
    );
    setAutoFillNotice(null);

    setProdBarcode(product.barcode || generateEAN13Barcode());
    setProdSku(product.sku || generateStructuredSKU(product.brand, product.category));
    setIdentifierTab('barcode');
    const existingGallery =
      product.gallery && product.gallery.length > 0
        ? product.gallery.slice(0, 4)
        : [product.image];
    setGalleryImages(existingGallery);
    setActiveSlotIdx(0);
    setPreviewImgIdx(0);
    setProdVariantLabel(product.variantLabel || '');
    setProdVariantGroupTitle(product.variantGroupTitle || '');
    setLinkedProductIds(Array.isArray(product.linkedProductIds) ? product.linkedProductIds : []);
    setDisableAutoVariantLinks(Boolean(product.disableAutoVariantLinks));
    setLinkPickerQuery('');
    setUrlInput('');
    setFormError(null);
    setMode('form');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openDuplicateStudio = (product: Product) => {
    openEditStudio(product);
    setEditingProductId(null);
    setProdName(`${product.name} (Copy)`);
    setProdVariantLabel('');
    // Automatically link the duplicated variant to the original product & its sibling group
    const siblingGroup = Array.from(
      new Set([product.id, ...(Array.isArray(product.linkedProductIds) ? product.linkedProductIds : [])])
    );
    setLinkedProductIds(siblingGroup);
    setProdBarcode(generateEAN13Barcode());
    setProdSku(generateStructuredSKU(product.brand, product.category));
    setAutoFillNotice('Duplicated product & auto-linked as a sibling model — update name, chip label & price');
    window.setTimeout(() => setAutoFillNotice(null), 4000);
  };

  // Filtered Directory Products
  const activeFilterCategoryObj = useMemo(
    () => (categoryFilter !== 'all' ? categories.find((c) => c.slug === categoryFilter) : null),
    [categories, categoryFilter]
  );

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allProducts.filter((p) => {
      if (badgeFilter !== 'all' && p.allocation !== badgeFilter) return false;
      if (brandFilter !== 'all' && p.brand !== brandFilter) return false;
      if (categoryFilter !== 'all' && p.category !== categoryFilter) return false;
      if (
        categoryFilter !== 'all' &&
        subCategoryFilter !== 'all' &&
        (p.subCategory || '') !== subCategoryFilter
      ) {
        return false;
      }
      const isAvail = p.inStock && p.stockCount > 0;
      if (stockFilter === 'in_stock' && !isAvail) return false;
      if (stockFilter === 'low_stock' && (!isAvail || p.stockCount > 5)) return false;
      if (stockFilter === 'sold_out' && isAvail) return false;
      if (q) {
        const hitName = p.name.toLowerCase().includes(q);
        const hitBrand = p.brand.toLowerCase().includes(q);
        const hitCat = p.categoryName.toLowerCase().includes(q);
        const hitSubCat = (p.subCategoryName || '').toLowerCase().includes(q);
        const hitSku = (p.sku || '').toLowerCase().includes(q);
        const hitBarcode = (p.barcode || '').toLowerCase().includes(q);
        const hitTagline = (p.tagline || '').toLowerCase().includes(q);
        const hitSpec = (p.specs || []).some(
          (sp) => sp.label.toLowerCase().includes(q) || sp.value.toLowerCase().includes(q)
        );
        if (
          !hitName &&
          !hitBrand &&
          !hitCat &&
          !hitSubCat &&
          !hitSku &&
          !hitBarcode &&
          !hitTagline &&
          !hitSpec
        ) {
          return false;
        }
      }
      return true;
    });
  }, [
    allProducts,
    searchQuery,
    badgeFilter,
    brandFilter,
    categoryFilter,
    subCategoryFilter,
    stockFilter,
  ]);

  const selectedIdSet = useMemo(() => new Set(selectedProductIds), [selectedProductIds]);
  const allFilteredSelected =
    filteredProducts.length > 0 && filteredProducts.every((p) => selectedIdSet.has(p.id));
  const someFilteredSelected =
    filteredProducts.some((p) => selectedIdSet.has(p.id)) && !allFilteredSelected;

  const toggleSelectProduct = (id: string) => {
    setSelectedProductIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredSet = new Set(filteredProducts.map((p) => p.id));
      setSelectedProductIds((prev) => prev.filter((id) => !filteredSet.has(id)));
    } else {
      setSelectedProductIds((prev) => {
        const merged = new Set(prev);
        for (const p of filteredProducts) merged.add(p.id);
        return Array.from(merged);
      });
    }
  };

  const transferTargetCategory = useMemo(
    () => categories.find((c) => c.slug === transferCategorySlug) || categories[0],
    [categories, transferCategorySlug]
  );
  const transferTargetSubs = transferTargetCategory?.subCategories || [];

  const handleBulkTransferSubmit = () => {
    if (!onBulkTransferCategory || selectedProductIds.length === 0 || !transferTargetCategory) {
      return;
    }
    const subObj = transferSubCategorySlug
      ? transferTargetSubs.find((s) => s.slug === transferSubCategorySlug) || null
      : null;
    const count = selectedProductIds.length;
    onBulkTransferCategory(
      selectedProductIds,
      transferTargetCategory,
      subObj ? { slug: subObj.slug, name: subObj.name } : null
    );
    setSelectedProductIds([]);
    setStatusBanner(
      `Transferred ${count} ${count === 1 ? 'product' : 'products'} to "${
        transferTargetCategory.name
      }${subObj ? ` › ${subObj.name}` : ''}"!`
    );
    window.setTimeout(() => setStatusBanner(null), 5000);
  };

  // Image Gallery Helpers (up to 4 slots)
  const setImageAtSlot = (slotIdx: number, src: string) => {
    setGalleryImages((prev) => {
      const next = [...prev];
      if (slotIdx < next.length) {
        next[slotIdx] = src;
      } else if (next.length < 4) {
        next.push(src);
      }
      return next.slice(0, 4);
    });
    setPreviewImgIdx(Math.min(slotIdx, 3));
  };

  const handleUploadImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const slotTarget = activeSlotIdx;
    setUploadingImage(true);
    setFormError(null);
    setStatusBanner('Uploading product image to Cloudinary...');
    try {
      const cloudUrl = await uploadImageFileToCloudinary(file, 'products');
      setImageAtSlot(slotTarget, cloudUrl);
      setStatusBanner('Product image saved to Cloudinary CDN!');
    } catch (err) {
      setStatusBanner(
        err instanceof Error ? `Upload failed: ${err.message}` : 'Cloudinary upload failed.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleAddImageUrl = async () => {
    const trimmed = urlInput.trim();
    if (!trimmed) return;
    const slotTarget = activeSlotIdx;
    setUrlInput('');
    if (/^https?:\/\/res\.cloudinary\.com\//i.test(trimmed) || trimmed.startsWith('/')) {
      setImageAtSlot(slotTarget, trimmed);
      return;
    }
    setStatusBanner('Saving image URL to Cloudinary...');
    try {
      const cloudUrl = await uploadToCloudinary(trimmed, 'products');
      setImageAtSlot(slotTarget, cloudUrl);
      setStatusBanner('Image mirrored & saved to Cloudinary CDN!');
    } catch {
      setImageAtSlot(slotTarget, trimmed);
    }
  };

  const handleRemoveImageSlot = (idx: number) => {
    if (galleryImages.length <= 1) return;
    setGalleryImages((prev) => {
      const next = prev.filter((_, i) => i !== idx);
      return next.length > 0 ? next : [CURATED_STUDIO_IMAGES[0].src];
    });
    setActiveSlotIdx(0);
    setPreviewImgIdx(0);
  };

  const handleSetAsPrimary = (idx: number) => {
    if (idx === 0 || idx >= galleryImages.length) return;
    setGalleryImages((prev) => {
      const copy = [...prev];
      const [chosen] = copy.splice(idx, 1);
      copy.unshift(chosen);
      return copy;
    });
    setActiveSlotIdx(0);
    setPreviewImgIdx(0);
  };

  const handleCopyCode = (val: string, kind: 'barcode' | 'sku') => {
    try {
      navigator.clipboard.writeText(val);
    } catch {
      // Ignore clipboard unavailability
    }
    setCopiedIdType(kind);
    window.setTimeout(() => setCopiedIdType((prev) => (prev === kind ? null : prev)), 1500);
  };

  // Parse any FCFA entry cleanly (handles "299000", "299 000", "299,000", "299.000", "299 000 FCFA")
  const parseNumericDigits = (raw: string): number => {
    const digitsOnly = String(raw || '').replace(/[^0-9]/g, '');
    if (!digitsOnly) return 0;
    const num = Number(digitsOnly);
    return Number.isFinite(num) ? Math.round(num) : 0;
  };

  // Pricing Computations (Direct Côte d'Ivoire FCFA)
  const rawPriceFcfa = parseNumericDigits(prodPrice);
  const parsedPriceFcfa = rawPriceFcfa > 0 ? rawPriceFcfa : 0;
  const rawCostFcfa = parseNumericDigits(prodCostPrice);
  const parsedCostFcfa = rawCostFcfa > 0 ? rawCostFcfa : 0;
  const unitProfitFcfa = parsedCostFcfa > 0 && parsedPriceFcfa > 0 ? parsedPriceFcfa - parsedCostFcfa : null;
  const profitMarginPct =
    unitProfitFcfa !== null && parsedPriceFcfa > 0
      ? Math.round((unitProfitFcfa / parsedPriceFcfa) * 1000) / 10
      : null;
  const rawOrigFcfa = parseNumericDigits(prodOriginalPrice);
  const parsedOriginalFcfa =
    rawOrigFcfa > parsedPriceFcfa && parsedPriceFcfa > 0 ? rawOrigFcfa : undefined;
  const computedDiscount =
    parsedOriginalFcfa && parsedOriginalFcfa > parsedPriceFcfa
      ? Math.round(((parsedOriginalFcfa - parsedPriceFcfa) / parsedOriginalFcfa) * 100)
      : undefined;
  const savingsFcfa =
    parsedOriginalFcfa && parsedOriginalFcfa > parsedPriceFcfa
      ? parsedOriginalFcfa - parsedPriceFcfa
      : 0;

  const selectedCategoryInfo =
    categories.find((c) => c.slug === prodCategory) || categories[0];
  const availableSubCategories = selectedCategoryInfo?.subCategories || [];
  const selectedSubCategoryInfo = availableSubCategories.find((s) => s.slug === prodSubCategory);
  const selectedBadgeMeta =
    BADGE_OPTIONS.find((b) => b.value === prodBadge) || BADGE_OPTIONS[0];
  const PreviewBadgeIcon = selectedBadgeMeta.icon;
  const activePreviewImage = galleryImages[previewImgIdx] || galleryImages[0] || CURATED_STUDIO_IMAGES[0].src;

  const handleGenerateAiDescription = async () => {
    if (!prodName.trim()) {
      setAiDescMsg('Enter a Product Name first so AI knows what to write about.');
      return;
    }
    if (!adminToken) {
      setAiDescMsg('Admin session required to generate AI copy.');
      return;
    }
    setAiDescBusy(true);
    setAiDescMsg(null);
    try {
      const resp = await fetch('/api/admin/ai/generate-description', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({
          name: prodName.trim(),
          brand: prodBrand,
          categoryName: selectedCategoryInfo?.name || String(prodCategory),
          subCategoryName: selectedSubCategoryInfo?.name || '',
          priceFcfa: parseNumericDigits(prodPrice),
          specs: filledMarketplaceSpecs,
        }),
      });
      const data = (await resp.json().catch(() => null)) as {
        ok?: boolean;
        keySpec?: string;
        description?: string;
        usedAi?: boolean;
        error?: string;
      } | null;
      if (!resp.ok || !data?.ok) {
        setAiDescMsg(data?.error || 'Could not generate description right now.');
        return;
      }
      if (data.keySpec) setProdKeySpec(data.keySpec);
      if (data.description) setProdDesc(data.description);
      setAiDescMsg(
        data.usedAi
          ? 'Generated rich French SEO copy with Gemini AI!'
          : 'Generated French SEO copy ready for review!'
      );
    } catch {
      setAiDescMsg('Network error generating AI description.');
    } finally {
      setAiDescBusy(false);
    }
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!prodName.trim()) {
      setFormError('Please enter a Product Name before saving.');
      return;
    }
    if (rawPriceFcfa <= 0) {
      setFormError('Please enter a valid Selling Price in FCFA (e.g. 25000).');
      return;
    }
    if (uploadingImage) {
      setFormError('Please wait a moment for the image upload to finish before saving.');
      return;
    }

    const finalPriceFcfa = Math.max(1, rawPriceFcfa);
    const finalOriginalFcfa =
      rawOrigFcfa > finalPriceFcfa ? rawOrigFcfa : undefined;
    const finalDiscount =
      finalOriginalFcfa && finalOriginalFcfa > finalPriceFcfa
        ? Math.round(((finalOriginalFcfa - finalPriceFcfa) / finalOriginalFcfa) * 100)
        : undefined;
    const finalPrice = fromFCFA(finalPriceFcfa, fcfaRate);
    const finalCost = rawCostFcfa > 0 ? fromFCFA(rawCostFcfa, fcfaRate) : undefined;
    const finalOriginal =
      finalOriginalFcfa !== undefined ? fromFCFA(finalOriginalFcfa, fcfaRate) : undefined;

    const cleanGallery = galleryImages.filter(Boolean).slice(0, 4);
    const primaryImg = cleanGallery[0] || CURATED_STUDIO_IMAGES[0].src;
    const parsedStockNum = parseNumericDigits(prodStockCount);
    const finalStockCount = prodInStock ? Math.max(1, parsedStockNum || 18) : 0;
    const finalBarcode = prodBarcode.trim() || generateEAN13Barcode();
    const finalSku = prodSku.trim() || generateStructuredSKU(prodBrand, prodCategory);

    const existing = editingProductId
      ? allProducts.find((p) => p.id === editingProductId)
      : undefined;

    const autoSpecSummary =
      filledMarketplaceSpecs.length > 0
        ? filledMarketplaceSpecs
            .slice(0, 3)
            .map((s) => `${s.label}: ${s.value}`)
            .join(' · ')
        : '';

    const finalKeySpec = prodKeySpec.trim() || autoSpecSummary || prodTagline;

    const mergedSpecs: { label: string; value: string }[] = [...filledMarketplaceSpecs];
    const baseMetaSpecs: { label: string; value: string }[] = [
      ...(isUnbrandedBrand(prodBrand)
        ? []
        : [{ label: 'Brand', value: prodBrand }]),
      { label: 'Category', value: selectedCategoryInfo?.name || String(prodCategory) },
      ...(selectedSubCategoryInfo
        ? [{ label: 'Sub-Category', value: selectedSubCategoryInfo.name }]
        : []),
      { label: 'Tagline', value: prodTagline },
      { label: 'SKU', value: finalSku },
      { label: 'Barcode', value: finalBarcode },
      { label: 'Key Highlight', value: finalKeySpec },
    ];
    for (const meta of baseMetaSpecs) {
      if (!mergedSpecs.some((s) => s.label.toLowerCase() === meta.label.toLowerCase())) {
        mergedSpecs.push(meta);
      }
    }

    const builtProduct: Product = {
      id: editingProductId || `adm-${Date.now()}`,
      name: prodName.trim(),
      brand: prodBrand,
      category: prodCategory,
      categoryName: selectedCategoryInfo?.name || String(prodCategory),
      subCategory: selectedSubCategoryInfo ? selectedSubCategoryInfo.slug : undefined,
      subCategoryName: selectedSubCategoryInfo ? selectedSubCategoryInfo.name : undefined,
      allocation: prodBadge,
      isHotDeal: prodBadge === 'hot_deal',
      isNewArrival: prodBadge === 'new_arrival',
      isFeatured: prodBadge === 'featured',
      isStandard: prodBadge === 'standard',
      price: finalPrice,
      costPrice: finalCost,
      originalPrice: finalOriginal,
      discountPercent: finalDiscount,
      image: primaryImg,
      gallery: cleanGallery.length > 0 ? cleanGallery : [primaryImg],
      rating: existing?.rating ?? 0,
      reviewCount: existing?.reviewCount ?? 0,
      inStock: prodInStock && finalStockCount > 0,
      stockCount: finalStockCount,
      tagline: prodTagline,
      sku: finalSku,
      barcode: finalBarcode,
      keySpec: finalKeySpec,
      shortDesc:
        prodDesc.trim() ||
        `${prodBrand} ${prodName.trim()} — ${
          autoSpecSummary || prodTagline
        }. Official factory-sealed edition with express dispatch.`,
      specs: mergedSpecs,
      reviews: existing?.reviews ?? [],
      variantLabel: prodVariantLabel.trim() || undefined,
      variantGroupTitle: prodVariantGroupTitle.trim() || undefined,
      linkedProductIds: linkedProductIds.filter((id) => id && id !== editingProductId),
      disableAutoVariantLinks: disableAutoVariantLinks || undefined,
    };

    if (editingProductId) {
      onUpdateProduct(editingProductId, builtProduct);
      setStatusBanner(`Saved updates to "${builtProduct.name}" — live across Storefront!`);
    } else {
      onCreateProduct(builtProduct);
      const shouldAutoPostFb = autoPostToFacebook && fbConfigured && Boolean(adminToken);
      setStatusBanner(
        `"${builtProduct.name}" published as ${selectedBadgeMeta.title} with ${builtProduct.gallery.length} ${
          builtProduct.gallery.length === 1 ? 'image' : 'images'
        }${shouldAutoPostFb ? ` · Auto-posting to Facebook (${fbPageName})...` : ' — shoppers notified!'}`
      );
      if (shouldAutoPostFb) {
        void publishProductToFacebook(builtProduct, siteSettings, adminToken).then((fbRes) => {
          if (fbRes.ok) {
            markProductPostedToFb(builtProduct.id);
            const okMsg = `Posted "${builtProduct.name}" automatically to Facebook (${fbRes.pageName || fbPageName})!`;
            setStatusBanner(okMsg);
            onShowToast?.(okMsg);
          } else {
            const failMsg = `Published to website, but Facebook post failed: ${fbRes.error || 'Check Facebook token'}`;
            setStatusBanner(failMsg);
            onShowToast?.(failMsg);
          }
        });
      }
    }

    setMode('list');
    setEditingProductId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    window.setTimeout(() => setStatusBanner(null), 5000);
  };

  // =========================================================================
  // VIEW A: PRODUCTS DIRECTORY
  // =========================================================================
  if (mode === 'list') {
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
              className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Hands-Free Facebook Autopilot Control Strip (3x/Day Random In-Stock Rotation) */}
        {fbConfigured && autopilotState && (
          <div className="bg-white rounded-2xl border border-blue-200/80 shadow-[0_6px_22px_-16px_rgba(24,119,242,0.35)] overflow-hidden">
            <div className="px-4 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-[#F4F8FF] via-white to-[#EFF6FF]">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#1877F2] text-white font-display font-black text-lg flex items-center justify-center shrink-0 shadow-xs">
                  f
                </span>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                      Facebook Autopilot · {fbPageName}
                    </p>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                        autopilotState.enabled
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          autopilotState.enabled ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                        }`}
                      />
                      {autopilotState.enabled ? 'ON' : 'PAUSED'}
                    </span>
                    <span className="text-[11px] font-bold text-[#1D4ED8] bg-blue-50 px-2 py-0.5 rounded-full tabular-nums">
                      Today: {autopilotTodayCount} / {autopilotState.postsPerDay}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    Auto-picks random in-stock products (no repeats) at 09:00, 14:00 &amp; 19:00 GMT
                    {!autopilotSecretReady && ' · Add FB_AUTOPOST_SECRET in Vercel + GitHub to activate cron'}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={autopilotSaving}
                  onClick={() => handleUpdateAutopilot({ enabled: !autopilotState.enabled })}
                  className={`h-8 px-3 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer disabled:opacity-50 ${
                    autopilotState.enabled
                      ? 'bg-emerald-600 border-emerald-600 hover:bg-emerald-700 text-white'
                      : 'bg-white border-slate-200 hover:border-[#1877F2] text-slate-700'
                  }`}
                >
                  {autopilotState.enabled ? 'Pause Autopilot' : 'Turn Autopilot ON'}
                </button>

                <button
                  type="button"
                  disabled={autopilotRunningNow}
                  onClick={handleRunAutopilotNow}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#1877F2] hover:bg-[#166FE5] text-white text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {autopilotRunningNow ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{autopilotRunningNow ? 'Posting...' : 'Post Random Now'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAutopilotExpanded((prev) => !prev)}
                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-[11px] font-bold text-slate-600 cursor-pointer"
                >
                  <span>{autopilotExpanded ? 'Hide' : 'Settings & Log'}</span>
                  {autopilotExpanded ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            {autopilotExpanded && (
              <div className="px-4 py-3.5 border-t border-slate-100 space-y-3.5 bg-white">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Posts Per Day
                    </label>
                    <div className="flex items-center gap-1.5">
                      {[1, 2, 3, 4].map((count) => (
                        <button
                          key={count}
                          type="button"
                          disabled={autopilotSaving}
                          onClick={() => handleUpdateAutopilot({ postsPerDay: count })}
                          className={`flex-1 h-8 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            autopilotState.postsPerDay === count
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                              : 'bg-[#F4F8FF] border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
                          }`}
                        >
                          {count}/day
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Slide Format
                    </label>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: 'mix', label: 'Smart Mix' },
                          { id: 'carousel', label: '4-Slide' },
                          { id: 'single', label: 'Single' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={autopilotSaving}
                          onClick={() => handleUpdateAutopilot({ postFormat: opt.id })}
                          className={`flex-1 h-8 px-1.5 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                            (autopilotState.postFormat || 'mix') === opt.id
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                              : 'bg-[#F4F8FF] border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Product Selection Pool
                    </label>
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'all', label: 'All In-Stock' },
                          { id: 'deals_new', label: 'Deals & New' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={autopilotSaving}
                          onClick={() => handleUpdateAutopilot({ poolMode: opt.id })}
                          className={`flex-1 h-8 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            autopilotState.poolMode === opt.id
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                              : 'bg-[#F4F8FF] border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10.5px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                      Caption Language
                    </label>
                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          { id: 'fr', label: 'Français (CI)' },
                          { id: 'bilingual', label: 'FR + EN' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={autopilotSaving}
                          onClick={() => handleUpdateAutopilot({ captionStyle: opt.id })}
                          className={`flex-1 h-8 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                            autopilotState.captionStyle === opt.id
                              ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                              : 'bg-[#F4F8FF] border-slate-200 text-slate-700 hover:border-[#1D4ED8]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {autopilotState.lastError && (
                  <p className="text-[11px] font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
                    Last autopilot note: {autopilotState.lastError}
                  </p>
                )}

                {autopilotState.logs.length > 0 && (
                  <div className="space-y-1.5">
                    <p className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                      Recent Auto-Posted Products ({autopilotState.recentProductIds.length} in current no-repeat cycle)
                    </p>
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-100 overflow-hidden">
                      {autopilotState.logs.slice(0, 5).map((entry) => (
                        <div
                          key={entry.id}
                          className="px-3 py-2 flex items-center justify-between gap-2.5 bg-slate-50/50 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {entry.imageUrl && (
                              <img
                                src={entry.imageUrl}
                                alt={entry.productName}
                                className="w-8 h-8 rounded-lg object-cover border border-slate-200 shrink-0"
                              />
                            )}
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900 truncate">{entry.productName}</p>
                              <p className="text-[10.5px] text-slate-500">
                                {entry.priceFormatted} · {entry.dayKey} ·{' '}
                                {entry.format === 'carousel'
                                  ? `${entry.slideCount || 4}-Slide Showcase`
                                  : entry.slideCount && entry.slideCount > 1
                                    ? `${entry.slideCount}-Angle Gallery`
                                    : 'Branded Slide'}{' '}
                                · {entry.source === 'cron' ? 'Scheduled' : 'Manual Test'}
                              </p>
                            </div>
                          </div>
                          <a
                            href={entry.postUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-2.5 h-7 rounded-lg bg-white border border-slate-200 hover:border-[#1877F2] text-[#1877F2] text-[11px] font-bold shrink-0"
                          >
                            <span>View</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Action & Filter Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3.5">
          <div className="flex flex-wrap items-center gap-2 flex-1">
            <div className="relative flex-1 min-w-[220px] max-w-md">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by product name, SKU, barcode, brand, tagline..."
                className="w-full h-10 pl-9 pr-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
            </div>

            <div className="w-40">
              <CustomSelect
                value={badgeFilter}
                onChange={(v) => setBadgeFilter(v as 'all' | ProductAllocation)}
                options={[
                  { value: 'all', label: 'All Badges' },
                  { value: 'new_arrival', label: 'New Arrival' },
                  { value: 'hot_deal', label: 'Hot Deal' },
                  { value: 'featured', label: 'Featured' },
                  { value: 'standard', label: 'Standard' },
                ]}
                ariaLabel="Filter by badge"
                sheetTitle="Filter by Badge"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
              />
            </div>

            <div className="w-36 sm:w-40">
              <CustomSelect
                value={brandFilter}
                onChange={setBrandFilter}
                options={[
                  { value: 'all', label: 'All Brands' },
                  ...brands.map((b) => ({ value: b.name, label: b.name })),
                ]}
                ariaLabel="Filter by brand"
                sheetTitle="Filter by Brand"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
              />
            </div>

            <div className="w-40 sm:w-44">
              <CustomSelect
                value={categoryFilter}
                onChange={(nextCat) => {
                  setCategoryFilter(nextCat);
                  setSubCategoryFilter('all');
                }}
                options={[
                  { value: 'all', label: 'All Categories' },
                  ...categories.map((c) => ({ value: c.slug, label: c.name })),
                ]}
                ariaLabel="Filter by category"
                sheetTitle="Filter by Category"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
              />
            </div>

            {activeFilterCategoryObj && (activeFilterCategoryObj.subCategories?.length || 0) > 0 && (
              <div className="w-40 sm:w-44">
                <CustomSelect
                  value={subCategoryFilter}
                  onChange={setSubCategoryFilter}
                  options={[
                    { value: 'all', label: 'All Sub-Categories' },
                    ...(activeFilterCategoryObj.subCategories || []).map((s) => ({
                      value: s.slug,
                      label: s.name,
                    })),
                  ]}
                  ariaLabel="Filter by sub-category"
                  sheetTitle="Filter by Sub-Category"
                  className="w-full h-10 px-3 rounded-xl bg-[#EFF6FF] border border-blue-200 text-xs font-bold text-[#1D4ED8]"
                />
              </div>
            )}

            <div className="w-36">
              <CustomSelect
                value={stockFilter}
                onChange={(v) => setStockFilter(v as 'all' | 'in_stock' | 'low_stock' | 'sold_out')}
                options={[
                  { value: 'all', label: 'All Stock' },
                  { value: 'in_stock', label: 'In Stock' },
                  { value: 'low_stock', label: 'Low Stock (≤5)' },
                  { value: 'sold_out', label: 'Sold Out' },
                ]}
                ariaLabel="Filter by stock status"
                sheetTitle="Filter by Stock"
                className="w-full h-10 px-3 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-800"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePingIndexNowAll}
              disabled={pingingIndexNow || !adminToken}
              title="Submit all live catalog, category, brand & delivery URLs to Bing, ChatGPT Search, DuckDuckGo & Yandex via IndexNow"
              className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {pingingIndexNow ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Globe className="w-3.5 h-3.5" />
              )}
              <span>{pingingIndexNow ? 'Pinging...' : 'IndexNow Ping'}</span>
            </button>

            <button
              type="button"
              onClick={openCreateStudio}
              className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </button>
          </div>
        </div>

        {/* Bulk Category Transfer Action Bar (Appears when 1+ products are selected) */}
        {selectedProductIds.length > 0 && onBulkTransferCategory && (
          <div className="sticky top-16 z-20 rounded-2xl bg-gradient-to-r from-[#0B1F4D] via-[#1D4ED8] to-[#2563EB] text-white p-4 shadow-[0_16px_36px_-12px_rgba(29,78,216,0.55)] ring-1 ring-white/15 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center justify-center min-w-[28px] h-7 px-2 rounded-lg bg-white text-[#1D4ED8] text-xs font-extrabold tabular-nums">
                {selectedProductIds.length}
              </span>
              <div className="text-xs">
                <p className="font-extrabold text-white leading-tight">
                  {selectedProductIds.length}{' '}
                  {selectedProductIds.length === 1 ? 'Product' : 'Products'} Selected for Transfer
                </p>
                <p className="text-[11px] text-blue-100/90">
                  Pick a destination category (and optional sub-category) to move them all at once.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedProductIds([])}
                className="ml-1 px-2.5 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-[11px] font-bold text-white transition-colors cursor-pointer"
              >
                Clear
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="w-48 sm:w-52">
                <CustomSelect
                  value={transferCategorySlug}
                  onChange={(nextSlug) => {
                    setTransferCategorySlug(nextSlug as CategorySlug);
                    setTransferSubCategorySlug('');
                  }}
                  options={categories.map((c) => ({ value: c.slug, label: c.name }))}
                  ariaLabel="Destination category"
                  sheetTitle="Transfer to Category"
                  sheetKicker="Bulk Move"
                  className="w-full h-10 px-3 rounded-xl bg-white text-slate-900 text-xs font-bold shadow-xs"
                />
              </div>

              {transferTargetSubs.length > 0 && (
                <div className="w-48 sm:w-52">
                  <CustomSelect
                    value={transferSubCategorySlug || '__general__'}
                    onChange={(v) => setTransferSubCategorySlug(v === '__general__' ? '' : v)}
                    options={[
                      { value: '__general__', label: `General (${transferTargetCategory?.name || 'All'})` },
                      ...transferTargetSubs.map((s) => ({
                        value: s.slug,
                        label: s.name,
                        description: s.subtitle,
                      })),
                    ]}
                    ariaLabel="Destination sub-category"
                    sheetTitle="Transfer to Sub-Category"
                    sheetKicker="Optional Section"
                    className="w-full h-10 px-3 rounded-xl bg-white/95 text-slate-900 text-xs font-bold shadow-xs"
                  />
                </div>
              )}

              <button
                type="button"
                onClick={handleBulkTransferSubmit}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-white hover:bg-blue-50 text-[#1D4ED8] text-xs font-extrabold shadow-sm transition-colors cursor-pointer shrink-0"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" />
                <span>Transfer Selected</span>
              </button>
            </div>
          </div>
        )}

        {/* Product Directory List Table with Select All & Per-Row Checkboxes */}
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-4 sm:px-5 py-3 border-b border-slate-200 bg-[#F8FAFF] flex flex-wrap items-center justify-between gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-3">
              <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allFilteredSelected}
                  ref={(el) => {
                    if (el) el.indeterminate = someFilteredSelected;
                  }}
                  onChange={toggleSelectAllFiltered}
                  aria-label="Select all visible products"
                  className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8] cursor-pointer accent-[#1D4ED8]"
                />
                <span className="font-bold text-slate-800">
                  {allFilteredSelected
                    ? `All ${filteredProducts.length} Selected`
                    : 'Select All'}
                </span>
              </label>
              <span className="text-slate-300" aria-hidden="true">|</span>
              <span className="font-semibold text-slate-500 tabular-nums">
                Showing {filteredProducts.length} of {allProducts.length} products
              </span>
            </div>
            <span className="hidden md:inline text-[11px] text-slate-500">
              Check any products to transfer them to another category in one click
            </span>
          </div>

          {filteredProducts.length === 0 ? (
            <div className="p-12 text-center">
              <Layers className="w-9 h-9 text-slate-300 mx-auto mb-3" />
              <p className="font-display text-base font-bold text-slate-900">
                No products match your filters
              </p>
              <p className="text-xs text-slate-500 mt-1">
                Clear the search filter or add a new product to the catalog.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {/* Compact Desktop Column Header Row */}
              <div className="hidden lg:grid lg:grid-cols-12 gap-3 px-5 py-2.5 bg-slate-50/80 text-[10px] font-extrabold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                <div className="col-span-5 pl-7">Product &amp; SKU</div>
                <div className="col-span-2">Category / Sub-Category</div>
                <div className="col-span-2 text-right">Price (FCFA)</div>
                <div className="col-span-1 text-center">Stock</div>
                <div className="col-span-2 text-right">Actions</div>
              </div>

              {filteredProducts.map((p) => {
                const bMeta =
                  BADGE_OPTIONS.find((b) => b.value === p.allocation) || BADGE_OPTIONS[3];
                const BIcon = bMeta.icon;
                const isAvailable = p.inStock && p.stockCount > 0;
                const isChecked = selectedIdSet.has(p.id);

                return (
                  <div
                    key={p.id}
                    className={`px-4 sm:px-5 py-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center transition-colors ${
                      isChecked ? 'bg-[#EFF6FF]/90' : 'hover:bg-[#F4F8FF]/70'
                    }`}
                  >
                    {/* Col 1-5: Checkbox + Thumb + Product Info */}
                    <div className="lg:col-span-5 flex items-center gap-3 min-w-0">
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => toggleSelectProduct(p.id)}
                        aria-label={`Select ${p.name}`}
                        className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8] cursor-pointer accent-[#1D4ED8] shrink-0"
                      />
                      <div className="relative w-11 h-11 rounded-xl bg-[#F4F8FF] border border-slate-200 overflow-hidden shrink-0">
                        <ResilientImage
                          src={p.image}
                          alt={p.name}
                          className={`w-full h-full object-cover ${
                            isAvailable ? '' : 'grayscale opacity-70'
                          }`}
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9.5px] font-bold uppercase tracking-wide ${bMeta.pillClass}`}
                          >
                            <BIcon className="w-2.5 h-2.5" />
                            <span>{bMeta.pillLabel}</span>
                          </span>
                          <span className="text-[10.5px] font-bold text-slate-500">
                            {p.brand}
                          </span>
                          {p.sku && (
                            <span className="font-mono text-[10px] text-slate-400">
                              · {p.sku}
                            </span>
                          )}
                        </div>
                        <p className="font-display text-xs sm:text-sm font-extrabold text-slate-900 truncate mt-0.5">
                          {p.name}
                        </p>
                      </div>
                    </div>

                    {/* Col 6-7: Category & Sub-Category */}
                    <div className="lg:col-span-2 flex flex-wrap items-center gap-1 pl-7 lg:pl-0 min-w-0">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#F4F8FF] border border-blue-100 text-[11px] font-bold text-[#1D4ED8] truncate max-w-full">
                        {p.categoryName}
                      </span>
                      {p.subCategoryName && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 text-[10.5px] font-semibold text-slate-600 truncate max-w-full">
                          › {p.subCategoryName}
                        </span>
                      )}
                    </div>

                    {/* Col 8-9: Price */}
                    <div className="lg:col-span-2 flex items-baseline lg:flex-col lg:items-end gap-2 lg:gap-0 pl-7 lg:pl-0">
                      <span className="font-display text-xs sm:text-sm font-extrabold text-slate-900 tabular-nums">
                        {formatFCFA(p.price, fcfaRate)}
                      </span>
                      {p.originalPrice && p.originalPrice > p.price && (
                        <span className="text-[10.5px] text-slate-400 line-through tabular-nums">
                          {formatFCFA(p.originalPrice, fcfaRate)}
                        </span>
                      )}
                    </div>

                    {/* Col 10: Stock Badge */}
                    <div className="lg:col-span-1 pl-7 lg:pl-0 lg:text-center">
                      {isAvailable ? (
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10.5px] font-bold tabular-nums ${
                            p.stockCount <= 5
                              ? 'bg-amber-50 text-amber-700 border border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          }`}
                        >
                          {p.stockCount} qty
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-50 text-rose-700 border border-rose-200 text-[10.5px] font-bold">
                          Sold Out
                        </span>
                      )}
                    </div>

                    {/* Col 11-12: Actions */}
                    <div className="lg:col-span-2 flex items-center justify-end gap-1.5 pl-7 lg:pl-0">
                      <button
                        type="button"
                        onClick={() => openEditStudio(p)}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-xs font-bold text-slate-700 transition-colors cursor-pointer"
                      >
                        <Edit3 className="w-3 h-3" />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleManualPostToFacebook(p)}
                        disabled={postingFbId === p.id}
                        title={
                          postedFbIds[p.id]
                            ? `Already posted to Facebook (${fbPageName}) — tap to post again`
                            : fbConfigured
                              ? `1-tap post directly to Facebook Page (${fbPageName})`
                              : 'Post to Facebook Page (add FB_PAGE_ID & FB_PAGE_ACCESS_TOKEN in Vercel)'
                        }
                        aria-label={`Post ${p.name} to Facebook Page`}
                        className={`inline-flex items-center justify-center gap-1 h-8 px-2 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                          postedFbIds[p.id]
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-[#1877F2] hover:border-[#1877F2] hover:text-white'
                            : 'border-[#1877F2]/30 bg-[#1877F2] hover:bg-[#145DBF] text-white shadow-xs'
                        }`}
                      >
                        {postingFbId === p.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : postedFbIds[p.id] ? (
                          <>
                            <Check className="w-3 h-3" />
                            <FacebookGlyph className="w-3 h-3" />
                          </>
                        ) : (
                          <>
                            <FacebookGlyph className="w-3.5 h-3.5" />
                            <span className="hidden sm:inline">Post</span>
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleOpenVideoMaker(p)}
                        title="Create 9:16 Animated Promo Video & Post to Facebook / WhatsApp / TikTok"
                        aria-label={`Create promo video for ${p.name}`}
                        className="w-8 h-8 rounded-lg border border-purple-200 bg-purple-50/90 hover:bg-purple-600 hover:border-purple-600 text-purple-700 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Film className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handlePrepareFacebookMarketplace(p)}
                        disabled={preparingMpId === p.id}
                        title="Copy description, download photo & open Facebook Marketplace"
                        aria-label={`Prepare ${p.name} for Facebook Marketplace`}
                        className="w-8 h-8 rounded-lg border border-indigo-200 bg-indigo-50/80 hover:bg-indigo-600 hover:border-indigo-600 text-indigo-700 hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {preparingMpId === p.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Store className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleShareWhatsAppStatusPoster(p)}
                        disabled={sharingWaId === p.id}
                        title="Generate 9:16 WhatsApp Status Poster & Share"
                        aria-label={`Share ${p.name} to WhatsApp Status`}
                        className="w-8 h-8 rounded-lg border border-emerald-200 bg-emerald-50/80 hover:bg-[#16A34A] hover:border-[#16A34A] text-[#16A34A] hover:text-white flex items-center justify-center transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {sharingWaId === p.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <MessageCircle className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => openDuplicateStudio(p)}
                        title="Duplicate as new variant"
                        aria-label={`Duplicate ${p.name}`}
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-slate-500 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={`/product/${encodeURIComponent(p.id)}`}
                        title="Open on Storefront"
                        className="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 hover:text-[#1D4ED8] flex items-center justify-center transition-colors"
                      >
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                      {confirmDeleteId === p.id ? (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onDeleteCustomProduct(p.id);
                              setSelectedProductIds((prev) => prev.filter((id) => id !== p.id));
                              setConfirmDeleteId(null);
                              setStatusBanner(`Deleted "${p.name}" from the store.`);
                            }}
                            className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-bold transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Confirm</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Cancel delete"
                            className="w-7 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-500 flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(p.id)}
                          title={`Delete ${p.name}`}
                          aria-label={`Delete ${p.name}`}
                          className="w-8 h-8 rounded-lg border border-rose-200 bg-rose-50/70 hover:bg-rose-600 hover:border-rose-600 text-rose-700 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* 1-Tap Animated 9:16 Product Video / Reel Preview & Facebook Upload Modal */}
        {videoModalProduct && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Product Promo Video Studio"
            className="fixed inset-0 z-[80] bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={(e) => {
              if (e.target === e.currentTarget && !videoGenerating && !videoPostingFb) {
                closeVideoModal();
              }
            }}
          >
            <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl w-full max-w-2xl max-h-[92vh] overflow-y-auto">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="w-9 h-9 rounded-xl bg-purple-600 text-white flex items-center justify-center shrink-0">
                    <Film className="w-4.5 h-4.5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-display text-sm sm:text-base font-extrabold text-slate-900 truncate">
                      9:16 Animated Promo Video
                    </h3>
                    <p className="text-[11px] text-slate-500 truncate">
                      {videoModalProduct.name} · Reels, Facebook Video, TikTok &amp; WhatsApp Status
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled={videoGenerating || videoPostingFb}
                  onClick={closeVideoModal}
                  aria-label="Close video modal"
                  className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center cursor-pointer disabled:opacity-40"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 space-y-4">
                {videoGenerating ? (
                  <div className="py-12 text-center space-y-4">
                    <div className="w-14 h-14 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center mx-auto">
                      <Loader2 className="w-7 h-7 animate-spin" />
                    </div>
                    <div>
                      <p className="font-display text-sm font-extrabold text-slate-900">
                        Rendering animated 9:16 promo video... ({videoProgress}%)
                      </p>
                      <p className="text-xs text-slate-500 mt-1">
                        Animating product angles, FCFA price banner &amp; Abidjan delivery outro (~7 sec)
                      </p>
                    </div>
                    <div className="max-w-xs mx-auto h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full bg-gradient-to-r from-[#1D4ED8] to-purple-600 transition-all duration-200"
                        style={{ width: `${Math.max(8, videoProgress)}%` }}
                      />
                    </div>
                  </div>
                ) : generatedVideo ? (
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
                    <div className="md:col-span-5 flex flex-col items-center">
                      <div className="w-full max-w-[230px] aspect-[9/16] rounded-2xl overflow-hidden bg-slate-950 ring-2 ring-slate-200 shadow-lg">
                        <video
                          src={generatedVideo.objectUrl}
                          controls
                          autoPlay
                          loop
                          muted
                          playsInline
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <p className="text-[11px] text-slate-400 mt-2 tabular-nums">
                        720×1280 · {(generatedVideo.sizeBytes / (1024 * 1024)).toFixed(2)} MB ·{' '}
                        {generatedVideo.mimeType.includes('mp4') ? 'MP4' : 'WebM'}
                      </p>
                    </div>

                    <div className="md:col-span-7 space-y-3.5">
                      <div>
                        <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                          Facebook Video Caption
                        </label>
                        <textarea
                          rows={7}
                          value={videoCaptionDraft}
                          onChange={(e) => setVideoCaptionDraft(e.target.value)}
                          className="w-full rounded-xl bg-[#F4F8FF] border border-slate-200 p-3 text-xs text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                        />
                      </div>

                      {videoError && (
                        <p className="text-xs font-semibold text-rose-600 bg-rose-50 border border-rose-100 rounded-xl px-3 py-2">
                          {videoError}
                        </p>
                      )}

                      {videoPostedUrl && (
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-800 font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                            <span>Live on {fbPageName}!</span>
                          </span>
                          <a
                            href={videoPostedUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-[#1877F2] hover:underline shrink-0"
                          >
                            <span>View Video</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      )}

                      <div className="flex flex-col gap-2 pt-1">
                        <button
                          type="button"
                          disabled={videoPostingFb || !fbConfigured}
                          onClick={() => void handlePublishVideoToFacebook()}
                          className="w-full h-11 px-4 rounded-xl bg-[#1877F2] hover:bg-[#145DBF] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer disabled:opacity-50"
                        >
                          {videoPostingFb ? (
                            <>
                              <Loader2 className="w-4 h-4 animate-spin" />
                              <span>Uploading Video to Facebook...</span>
                            </>
                          ) : (
                            <>
                              <FacebookGlyph className="w-4 h-4" />
                              <span>Post Video Directly to Facebook Page</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleDownloadGeneratedVideo}
                          className="w-full h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                        >
                          <Download className="w-4 h-4 text-purple-600" />
                          <span>Download Video (WhatsApp Status / TikTok / Reels)</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="py-8 text-center space-y-3">
                    <p className="text-sm font-bold text-rose-600">
                      {videoError || 'Could not generate video.'}
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleOpenVideoMaker(videoModalProduct)}
                      className="h-9 px-4 rounded-xl bg-[#1D4ED8] text-white text-xs font-bold cursor-pointer"
                    >
                      Try Again
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // VIEW B: ADD / EDIT PRODUCT STUDIO
  // =========================================================================
  return (
    <div className="space-y-6">
      {/* Studio Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => {
            setMode('list');
            setEditingProductId(null);
          }}
          className="inline-flex items-center gap-2 h-9 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Products Catalog</span>
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold text-slate-500">
            {editingProductId ? 'Editing Existing Product' : 'Creating New Storefront Product'}
          </span>
          {editingProductId && (() => {
            const currentEditingProduct = allProducts.find((item) => item.id === editingProductId);
            if (!currentEditingProduct) return null;
            return (
              <>
                <button
                  type="button"
                  onClick={() => void handleManualPostToFacebook(currentEditingProduct)}
                  disabled={postingFbId === editingProductId}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#1877F2] hover:bg-[#145DBF] disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer shadow-xs"
                >
                  {postingFbId === editingProductId ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <FacebookGlyph className="w-3.5 h-3.5" />
                  )}
                  <span>{postedFbIds[editingProductId] ? 'Repost to Facebook' : 'Post to Facebook'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void handlePrepareFacebookMarketplace(currentEditingProduct)}
                  disabled={preparingMpId === editingProductId}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-indigo-200 bg-indigo-50 hover:bg-indigo-600 hover:border-indigo-600 text-indigo-700 hover:text-white disabled:opacity-50 text-xs font-bold transition-colors cursor-pointer"
                >
                  {preparingMpId === editingProductId ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Store className="w-3.5 h-3.5" />
                  )}
                  <span>FB Marketplace</span>
                </button>
              </>
            );
          })()}
          {editingProductId && (
            confirmDeleteId === editingProductId ? (
              <div className="inline-flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    const targetId = editingProductId;
                    const targetName = prodName.trim() || 'Product';
                    onDeleteCustomProduct(targetId);
                    setConfirmDeleteId(null);
                    setEditingProductId(null);
                    setMode('list');
                    setStatusBanner(`Deleted "${targetName}" from the store.`);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Confirm Delete</span>
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  className="h-9 px-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-600 cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmDeleteId(editingProductId)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:border-rose-600 text-rose-700 hover:text-white text-xs font-bold transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete Product</span>
              </button>
            )
          )}
        </div>
      </div>

      {statusBanner && (
        <div
          className={`rounded-2xl border px-5 py-3 flex items-center justify-between gap-3 text-xs font-semibold ${
            statusBanner.toLowerCase().includes('fail')
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-blue-50 border-blue-200 text-[#1D4ED8]'
          }`}
        >
          <span>{statusBanner}</span>
          <button
            type="button"
            onClick={() => setStatusBanner(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      <form
        noValidate
        onSubmit={handleSubmitForm}
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start"
      >
        {/* LEFT 7 COLS: Clean Structured Form Sections */}
        <div className="lg:col-span-7 space-y-5">
          {/* Card 1: Product Photos & Upload (Right at the Top for Fast Product Listing) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                  1. Product Photos &amp; Upload ({galleryImages.length} / 4 Images)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Upload up to 4 product photos straight to Cloudinary. Tap any slot below, upload from your phone/PC, or paste an image URL.
                </p>
              </div>
              <button
                type="button"
                disabled={uploadingImage}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-xs font-bold text-white shadow-sm transition-colors cursor-pointer shrink-0"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {uploadingImage
                    ? 'Uploading to Cloudinary...'
                    : `Upload Image (Slot ${activeSlotIdx + 1})`}
                </span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleUploadImage}
                className="hidden"
              />
            </div>

            {/* 4 Interactive Image Slots */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[0, 1, 2, 3].map((slotIdx) => {
                const imgSrc = galleryImages[slotIdx];
                const isSelected = activeSlotIdx === slotIdx;
                return (
                  <div
                    key={slotIdx}
                    onClick={() => {
                      setActiveSlotIdx(slotIdx);
                      if (imgSrc) setPreviewImgIdx(slotIdx);
                    }}
                    className={`relative rounded-xl border p-2 transition-all cursor-pointer ${
                      isSelected
                        ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15 bg-blue-50/30'
                        : 'border-slate-200 bg-[#F4F8FF] hover:border-slate-300'
                    }`}
                  >
                    <div className="relative aspect-square rounded-lg overflow-hidden bg-white border border-slate-200/80 flex items-center justify-center">
                      {imgSrc ? (
                        <ResilientImage
                          src={imgSrc}
                          alt={`Product slot ${slotIdx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="text-center p-2">
                          <Plus className="w-5 h-5 text-slate-300 mx-auto" />
                          <span className="text-[10px] font-semibold text-slate-400 block mt-1">
                            Add Photo {slotIdx + 1}
                          </span>
                        </div>
                      )}

                      {imgSrc && galleryImages.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleRemoveImageSlot(slotIdx);
                          }}
                          aria-label={`Remove image ${slotIdx + 1}`}
                          className="absolute top-1 right-1 w-6 h-6 rounded-full bg-slate-950/75 hover:bg-rose-600 text-white flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>

                    <div className="mt-2 flex items-center justify-between gap-1">
                      <span className="text-[10px] font-bold text-slate-700 truncate">
                        {slotIdx === 0 ? 'Cover Photo' : `Angle ${slotIdx + 1}`}
                      </span>
                      {imgSrc && slotIdx > 0 && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSetAsPrimary(slotIdx);
                          }}
                          className="text-[9px] font-bold text-[#1D4ED8] hover:underline cursor-pointer shrink-0"
                        >
                          Make Cover
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Paste URL into Active Slot */}
            <div className="flex gap-2">
              <input
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder={`Paste image URL for Slot ${activeSlotIdx + 1} (https://...)`}
                className="flex-1 h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              <button
                type="button"
                onClick={handleAddImageUrl}
                className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer shrink-0"
              >
                Apply URL
              </button>
            </div>

            {/* Quick Studio Image Picker */}
            <div>
              <p className="text-[11px] font-bold text-slate-500 mb-2 flex items-center gap-1.5">
                <ImageIcon className="w-3.5 h-3.5 text-[#1D4ED8]" />
                <span>Or pick a studio image for Slot {activeSlotIdx + 1}:</span>
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                {CURATED_STUDIO_IMAGES.map((img) => {
                  const isSlotMatch = galleryImages[activeSlotIdx] === img.src;
                  return (
                    <button
                      key={img.src}
                      type="button"
                      onClick={() => setImageAtSlot(activeSlotIdx, img.src)}
                      title={img.label}
                      className={`relative aspect-square rounded-lg overflow-hidden bg-slate-100 border transition-all cursor-pointer ${
                        isSlotMatch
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
            </div>
          </div>

          {/* Card 2: Core Product Identity & Tagline Dropdown */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div>
              <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                2. Product Identity &amp; Tagline
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Choose the product badge, brand, category, and headline tagline.
              </p>
            </div>

            {/* Compact Section Badge Selector */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-2">
                Section Badge
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {BADGE_OPTIONS.map((opt) => {
                  const Icon = opt.icon;
                  const active = prodBadge === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setProdBadge(opt.value)}
                      className={`px-2.5 py-2 rounded-xl border text-left transition-all cursor-pointer flex items-center gap-2 ${
                        active
                          ? opt.activeRing
                          : 'bg-white border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span
                        className={`inline-flex items-center justify-center w-7 h-7 rounded-lg shrink-0 ${opt.pillClass}`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-extrabold text-slate-900 leading-tight truncate">
                          {opt.title}
                        </p>
                        <p className="text-[10px] text-slate-500 leading-tight truncate">
                          {opt.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Product Name + Smart Spec Detector Bar */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Product Name
              </label>
              <input
                type="text"
                required
                value={prodName}
                onChange={(e) => handleProductNameChange(e.target.value)}
                placeholder="e.g. HP EliteBook 840 G5 Core i5 8th Gen 2.40GHz 8GB RAM DDR4 256GB SSD Windows 11"
                className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
              />
              {detectedTitleFieldCount > 0 ? (
                <div className="mt-2 rounded-xl bg-blue-50/80 border border-blue-200/80 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                  <div className="text-[11px] text-slate-700 min-w-0 flex-1">
                    <span className="font-bold text-[#1D4ED8]">
                      Detected {detectedTitleFieldCount} specs from title:
                    </span>{' '}
                    <span className="text-slate-600">
                      {Object.values(detectedFromTitle).slice(0, 6).join(' · ')}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleAutoFillFromTitle}
                    className="inline-flex items-center gap-1.5 h-7 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold transition-colors cursor-pointer shrink-0"
                  >
                    <Wand2 className="w-3 h-3" />
                    <span>Auto-Fill Properties</span>
                  </button>
                </div>
              ) : (
                <p className="text-[11px] text-slate-400 mt-1">
                  Tip: Type full details like{' '}
                  <strong>HP EliteBook Core i5 8th Gen 2.40GHz 8GB RAM DDR4 256GB SSD Windows 11</strong>{' '}
                  to auto-detect the template and extract every property in one click.
                </p>
              )}
            </div>

            {/* Brand, Category & Sub-Category Dropdowns with Instant "+" Creation */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* BRAND + INSTANT ADD BUTTON */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">Brand</label>
                  {onQuickAddBrand && (
                    <button
                      type="button"
                      onClick={() => onQuickAddBrand(buildCurrentDraft())}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New Brand</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <CustomSelect
                      value={prodBrand}
                      onChange={(v) => setProdBrand(v as BrandName)}
                      options={[
                        { value: UNBRANDED_BRAND_VALUE, label: 'No Brand (Generic / Unbranded)' },
                        ...brands.map((b) => ({ value: b.name, label: b.name })),
                      ]}
                      ariaLabel="Select Brand"
                      sheetTitle="Select Brand"
                      sheetKicker="Official Store or Unbranded"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-medium text-slate-900"
                    />
                  </div>
                  {onQuickAddBrand && (
                    <button
                      type="button"
                      onClick={() => onQuickAddBrand(buildCurrentDraft())}
                      title="Brand not listed? Click + to create it instantly and return here"
                      aria-label="Create new brand instantly"
                      className="w-11 h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center shrink-0 shadow-xs transition-colors cursor-pointer"
                    >
                      <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
                    </button>
                  )}
                </div>
              </div>

              {/* CATEGORY + INSTANT ADD BUTTON */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-700">Category</label>
                  {onQuickAddCategory && (
                    <button
                      type="button"
                      onClick={() => onQuickAddCategory(buildCurrentDraft())}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>New Category</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex-1 min-w-0">
                    <CustomSelect
                      value={prodCategory}
                      onChange={(v) => handleProductCategoryChange(v as CategorySlug)}
                      options={categories.map((c) => ({ value: c.slug, label: c.name }))}
                      ariaLabel="Select Category"
                      sheetTitle="Select Category"
                      sheetKicker="Department"
                      className="w-full h-11 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-medium text-slate-900"
                    />
                  </div>
                  {onQuickAddCategory && (
                    <button
                      type="button"
                      onClick={() => onQuickAddCategory(buildCurrentDraft())}
                      title="Category not listed? Click + to create it instantly and return here"
                      aria-label="Create new category instantly"
                      className="w-11 h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center shrink-0 shadow-xs transition-colors cursor-pointer"
                    >
                      <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* SUB-CATEGORY / PARTS SELECTOR + INSTANT "+" ADD BUTTON */}
            <div className="rounded-xl bg-[#F8FAFF] border border-blue-100 p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>
                    Sub-Category / Part Type inside {selectedCategoryInfo?.name || 'Category'}
                  </span>
                </label>
                {onQuickAddSubCategory && (
                  <button
                    type="button"
                    onClick={() => onQuickAddSubCategory(buildCurrentDraft(), prodCategory)}
                    className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Sub-Category to {selectedCategoryInfo?.name || 'Category'}</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2">
                <div className="flex-1 min-w-0">
                  <CustomSelect
                    value={prodSubCategory || '__general__'}
                    onChange={(v) =>
                      handleProductSubCategoryChange(v === '__general__' ? '' : v)
                    }
                    options={[
                      {
                        value: '__general__',
                        label: `General — All ${selectedCategoryInfo?.name || 'Category'}`,
                        description: 'Show in main department without a specific sub-category',
                      },
                      ...availableSubCategories.map((sub) => ({
                        value: sub.slug,
                        label: sub.name,
                        description: sub.subtitle,
                      })),
                    ]}
                    ariaLabel="Select Sub-Category"
                    sheetTitle={`Sub-Category in ${selectedCategoryInfo?.name || 'Category'}`}
                    sheetKicker="Parts & Sections"
                    className="w-full h-11 px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-900"
                  />
                </div>
                {onQuickAddSubCategory && (
                  <button
                    type="button"
                    onClick={() => onQuickAddSubCategory(buildCurrentDraft(), prodCategory)}
                    title="Sub-category not listed? Click + to add a part/sub-category (e.g. Screens, Batteries) and return here"
                    aria-label="Add new sub-category instantly"
                    className="w-11 h-11 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white flex items-center justify-center shrink-0 shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-4.5 h-4.5 stroke-[2.5]" />
                  </button>
                )}
              </div>

              {/* Quick 1-Tap Sub-Category Pills */}
              {availableSubCategories.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <button
                    type="button"
                    onClick={() => handleProductSubCategoryChange('')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                      !prodSubCategory
                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                        : 'bg-white border-slate-200 text-slate-600 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                    }`}
                  >
                    General
                  </button>
                  {availableSubCategories.map((sub) => {
                    const active = prodSubCategory === sub.slug;
                    return (
                      <button
                        key={sub.slug}
                        type="button"
                        onClick={() => handleProductSubCategoryChange(sub.slug)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                            : 'bg-white border-slate-200 text-slate-700 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                        }`}
                      >
                        {sub.name}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-[11px] text-slate-500">
                  No sub-categories in <strong>{selectedCategoryInfo?.name}</strong> yet — click{' '}
                  <strong>+</strong> to add sections like Screens, Batteries, or Accessories.
                </p>
              )}
            </div>

            {/* 24-Option Tagline Dropdown */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Product Tagline (24 Curated Presets)
                </label>
                <span className="text-[11px] font-semibold text-[#1D4ED8]">
                  Dropdown Selector
                </span>
              </div>
              <CustomSelect
                value={
                  PRODUCT_TAGLINE_OPTIONS.includes(prodTagline)
                    ? prodTagline
                    : PRODUCT_TAGLINE_OPTIONS[0]
                }
                onChange={(v) => setProdTagline(v)}
                options={PRODUCT_TAGLINE_OPTIONS.map((t, idx) => ({
                  value: t,
                  label: `${idx + 1}. ${t}`,
                }))}
                ariaLabel="Select Product Tagline"
                sheetTitle="Choose a Product Tagline"
                sheetKicker="24 Curated Taglines"
                className="w-full h-11 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-medium text-slate-900"
              />
            </div>

            {/* Key Spec + Rich French SEO Description with 1-Click AI Writer */}
            <div className="space-y-3 pt-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-slate-700">
                  Key Spec &amp; Product Description
                </label>
                <button
                  type="button"
                  disabled={aiDescBusy}
                  onClick={() => void handleGenerateAiDescription()}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-xl bg-gradient-to-r from-[#1D4ED8] to-violet-600 hover:from-[#1E40AF] hover:to-violet-700 text-white text-[11px] font-bold shadow-xs transition-all cursor-pointer disabled:opacity-60"
                >
                  {aiDescBusy ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5" />
                  )}
                  <span>{aiDescBusy ? 'Writing French SEO...' : 'AI French SEO Writer'}</span>
                </button>
              </div>

              {aiDescMsg && (
                <p className="text-[11px] font-semibold text-[#1D4ED8] bg-blue-50/80 border border-blue-100 rounded-xl px-3 py-2">
                  {aiDescMsg}
                </p>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Key Spec Highlight
                </label>
                <input
                  type="text"
                  value={prodKeySpec}
                  onChange={(e) => setProdKeySpec(e.target.value)}
                  placeholder="e.g. Bluetooth 5.3 · Réduction de bruit ENC · Écran LED"
                  className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs sm:text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Product Description (Rich French SEO improves Google &amp; ChatGPT rankings)
                </label>
                <textarea
                  rows={4}
                  value={prodDesc}
                  onChange={(e) => setProdDesc(e.target.value)}
                  placeholder="Click 'AI French SEO Writer' above or write a rich customer-facing description..."
                  className="w-full p-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs sm:text-sm text-slate-900 leading-relaxed focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>
          </div>

          {/* Card 2: Facebook Marketplace-Style Dynamic Product Specifications */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                    <SlidersHorizontal className="w-4 h-4 text-[#1D4ED8]" />
                    <span>3. Dynamic Product Details &amp; Properties</span>
                  </h2>
                  <span className="px-2 py-0.5 rounded-md bg-blue-50 border border-blue-200/80 text-[10px] font-bold text-[#1D4ED8]">
                    {manualTemplateOverride ? 'Selected' : 'Auto-Detected'}: {activeSpecTemplate.shortLabel} ({activeSpecTemplate.fields.length} options)
                  </span>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Adapts automatically like Facebook Marketplace — pick any product type (Laptop, RAM, SSD, Phone, GPU, Printer, Router, etc.) and fill its exact properties.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                {filledMarketplaceSpecs.length > 0 && (
                  <>
                    <button
                      type="button"
                      onClick={handleBuildTitleFromSpecs}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Build Title from Specs</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleApplySpecsToKeySpec}
                      className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-blue-200 bg-blue-50 hover:bg-[#1D4ED8] hover:text-white text-[11px] font-bold text-[#1D4ED8] transition-colors cursor-pointer"
                    >
                      <Wand2 className="w-3.5 h-3.5" />
                      <span>Sync to Key Spec</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setTemplateValues({})}
                      className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-[11px] font-bold text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      <span>Clear</span>
                    </button>
                  </>
                )}
              </div>
            </div>

            {autoFillNotice && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 flex items-center justify-between gap-2 text-xs font-semibold text-emerald-800">
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{autoFillNotice}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setAutoFillNotice(null)}
                  className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Product Type Template Strip Grouped by Department (19 Templates) */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1">
                  {(
                    [
                      'All',
                      'Computers & Parts',
                      'Mobile & Audio',
                      'Displays, Gaming & Media',
                      'Office, Power & Home',
                    ] as ('All' | TemplateGroup)[]
                  ).map((grp) => (
                    <button
                      key={grp}
                      type="button"
                      onClick={() => setTemplateGroupFilter(grp)}
                      className={`px-2.5 py-1 rounded-md text-[10.5px] font-bold transition-colors cursor-pointer ${
                        templateGroupFilter === grp
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {grp === 'All' ? `All (${PRODUCT_SPEC_TEMPLATES.length})` : grp}
                    </button>
                  ))}
                </div>
                {manualTemplateOverride && (
                  <button
                    type="button"
                    onClick={() => {
                      setManualTemplateOverride(false);
                      setSpecTemplateId(
                        detectProductSpecTemplate(prodName, prodCategory, prodSubCategory)
                      );
                    }}
                    className="text-[11px] font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                  >
                    Re-enable Auto Detect
                  </button>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {visibleTemplates.map((tpl) => {
                  const active = tpl.id === specTemplateId;
                  return (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleSelectSpecTemplate(tpl.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white shadow-2xs'
                          : 'bg-[#F4F8FF] border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300 hover:text-slate-900'
                      }`}
                    >
                      {tpl.shortLabel}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* One-Click Starter Presets (e.g. HP EliteBook Core i5 8th Gen, 8GB DDR4 RAM, iPhone 16 Pro) */}
            {activeSpecTemplate.quickPresets && activeSpecTemplate.quickPresets.length > 0 && (
              <div className="rounded-xl bg-blue-50/60 border border-blue-200/70 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-bold text-[#1D4ED8] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Quick Example Presets for {activeSpecTemplate.shortLabel}</span>
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    Click to pre-fill all fields
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {activeSpecTemplate.quickPresets.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => handleApplyQuickPreset(preset)}
                      className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-[#1D4ED8] hover:text-white border border-blue-200 text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Core Dynamic Template Attribute Inputs (Label : Value + Quick Suggestion Chips) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {coreTemplateFields.map((field) => {
                const currentVal = templateValues[field.key] || '';
                return (
                  <div
                    key={`${activeSpecTemplate.id}-${field.key}`}
                    className="rounded-xl bg-[#F4F8FF] border border-slate-200/90 p-3.5 space-y-2"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <label className="text-xs font-bold text-slate-800">{field.label}</label>
                      {currentVal.trim() && (
                        <button
                          type="button"
                          onClick={() => handleSetTemplateFieldValue(field.key, '')}
                          className="text-[10px] font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={currentVal}
                      onChange={(e) => handleSetTemplateFieldValue(field.key, e.target.value)}
                      placeholder={field.placeholder}
                      className="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    {field.suggestions.length > 0 && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {field.suggestions.map((opt) => {
                          const selected =
                            currentVal.trim().toLowerCase() === opt.toLowerCase();
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => handleSetTemplateFieldValue(field.key, opt)}
                              className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                                selected
                                  ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                  : 'bg-white border-slate-200 text-slate-600 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                              }`}
                            >
                              {opt}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Expandable Secondary Technical Details (Screen, GPU, Keyboard Layout, Battery, Ports, Warranty...) */}
            {extraTemplateFields.length > 0 && (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setShowExtraFields((prev) => !prev)}
                  className="w-full h-10 px-4 rounded-xl bg-[#F4F8FF] hover:bg-blue-50/70 border border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700 hover:text-[#1D4ED8] transition-colors cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-[#1D4ED8]" />
                    <span>
                      {showExtraFields
                        ? `Hide Additional Technical Details (${extraTemplateFields.length})`
                        : `Show More Technical Details (+${extraTemplateFields.length} options: ${extraTemplateFields
                            .slice(0, 3)
                            .map((f) => f.label)
                            .join(', ')}...)`}
                    </span>
                  </span>
                  {showExtraFields ? (
                    <ChevronUp className="w-4 h-4 shrink-0" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  )}
                </button>

                {showExtraFields && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {extraTemplateFields.map((field) => {
                      const currentVal = templateValues[field.key] || '';
                      return (
                        <div
                          key={`${activeSpecTemplate.id}-extra-${field.key}`}
                          className="rounded-xl bg-[#F4F8FF] border border-slate-200/90 p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <label className="text-xs font-bold text-slate-800">{field.label}</label>
                            {currentVal.trim() && (
                              <button
                                type="button"
                                onClick={() => handleSetTemplateFieldValue(field.key, '')}
                                className="text-[10px] font-semibold text-slate-400 hover:text-rose-600 cursor-pointer"
                              >
                                Clear
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={currentVal}
                            onChange={(e) => handleSetTemplateFieldValue(field.key, e.target.value)}
                            placeholder={field.placeholder}
                            className="w-full h-9 px-3 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                          />
                          {field.suggestions.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {field.suggestions.map((opt) => {
                                const selected =
                                  currentVal.trim().toLowerCase() === opt.toLowerCase();
                                return (
                                  <button
                                    key={opt}
                                    type="button"
                                    onClick={() => handleSetTemplateFieldValue(field.key, opt)}
                                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold border transition-colors cursor-pointer ${
                                      selected
                                        ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                        : 'bg-white border-slate-200 text-slate-600 hover:border-[#1D4ED8] hover:text-[#1D4ED8]'
                                    }`}
                                  >
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* Custom Key : Value Options (Add Any Extra Attribute) */}
            <div className="pt-2 border-t border-slate-100 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700">
                  Extra Custom Properties ({customSpecs.length})
                </span>
                <button
                  type="button"
                  onClick={handleAddCustomSpecRow}
                  className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-slate-200 bg-white hover:border-[#1D4ED8] hover:text-[#1D4ED8] text-[11px] font-bold text-slate-700 transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Custom Property</span>
                </button>
              </div>

              {customSpecs.length > 0 && (
                <div className="space-y-2">
                  {customSpecs.map((row) => (
                    <div key={row.id} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        value={row.label}
                        onChange={(e) =>
                          handleUpdateCustomSpecRow(row.id, 'label', e.target.value)
                        }
                        placeholder="Property name (e.g. Fingerprint, Backlit Keyboard)"
                        className="col-span-5 h-9 px-3 rounded-lg bg-[#F4F8FF] border border-slate-200 text-xs font-semibold text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                      <input
                        type="text"
                        value={row.value}
                        onChange={(e) =>
                          handleUpdateCustomSpecRow(row.id, 'value', e.target.value)
                        }
                        placeholder="Value (e.g. Yes / 1.2V)"
                        className="col-span-6 h-9 px-3 rounded-lg bg-[#F4F8FF] border border-slate-200 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                      />
                      <button
                        type="button"
                        onClick={() => handleRemoveCustomSpecRow(row.id)}
                        aria-label="Remove custom option"
                        className="col-span-1 h-9 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 hover:border-rose-200 text-slate-400 hover:text-rose-600 flex items-center justify-center cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Card 3: Pricing (Selling Price + Original Price) & Inventory */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                  4. Pricing &amp; Stock
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set both Selling Price and Original Compare-At Price to display savings automatically.
                </p>
              </div>
              {computedDiscount && (
                <span className="px-2.5 py-1 rounded-lg bg-rose-50 text-[#E11D48] text-xs font-extrabold tabular-nums">
                  Save {computedDiscount}% ({formatFCFAExact(savingsFcfa)} off)
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Selling Price (FCFA)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={prodPrice}
                  onChange={(e) => {
                    setProdPrice(e.target.value);
                    if (formError) setFormError(null);
                  }}
                  placeholder="e.g. 299000"
                  className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="flex items-center justify-between text-xs font-semibold text-slate-700 mb-1.5">
                  <span>Cost Price (FCFA)</span>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Admin Only
                  </span>
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={prodCostPrice}
                  onChange={(e) => setProdCostPrice(e.target.value)}
                  placeholder="Your purchase cost"
                  className="w-full h-11 px-4 rounded-xl bg-amber-50/45 border border-amber-200/80 text-sm font-bold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Original Price (FCFA)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={prodOriginalPrice}
                  onChange={(e) => setProdOriginalPrice(e.target.value)}
                  placeholder="Optional compare price"
                  className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-semibold text-slate-700 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Stock Quantity
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={prodStockCount}
                  onChange={(e) => {
                    setProdStockCount(e.target.value);
                    setProdInStock(parseNumericDigits(e.target.value) > 0);
                  }}
                  className="w-full h-11 px-4 rounded-xl bg-[#F4F8FF] border border-slate-200 text-sm font-semibold text-slate-900 tabular-nums focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                />
              </div>
            </div>

            {unitProfitFcfa !== null && profitMarginPct !== null && (
              <div
                className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs ${
                  unitProfitFcfa <= 0
                    ? 'bg-rose-50 border-rose-200 text-rose-800'
                    : profitMarginPct < 15
                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                      : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                }`}
              >
                <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
                  <span>
                    Unit Profit:{' '}
                    <strong className="tabular-nums">
                      {unitProfitFcfa >= 0 ? '+' : ''}
                      {formatFCFAExact(unitProfitFcfa)}
                    </strong>
                  </span>
                  <span>
                    Margin: <strong className="tabular-nums">{profitMarginPct}%</strong>
                  </span>
                  {parseNumericDigits(prodStockCount) > 0 && (
                    <span>
                      Stock Profit ({parseNumericDigits(prodStockCount)} units):{' '}
                      <strong className="tabular-nums">
                        {unitProfitFcfa >= 0 ? '+' : ''}
                        {formatFCFAExact(unitProfitFcfa * parseNumericDigits(prodStockCount))}
                      </strong>
                    </span>
                  )}
                </div>
                <span className="text-[11px] font-semibold opacity-80">
                  Private — hidden from customers
                </span>
              </div>
            )}
          </div>

          {/* Card 3: Barcode Number Tab & SKU Number Tab with Auto-Generate */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900">
                  5. Barcode &amp; SKU Identifiers
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Switch between Barcode Number and SKU Number tabs or auto-generate both instantly.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProdBarcode(generateEAN13Barcode());
                  setProdSku(generateStructuredSKU(prodBrand, prodCategory));
                }}
                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-[#F4F8FF] hover:bg-blue-50 hover:border-[#1D4ED8]/40 text-[11px] font-bold text-[#1D4ED8] transition-colors cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>Auto-Generate Both</span>
              </button>
            </div>

            {/* Clean Tab Switcher: Barcode Number Tab | SKU Number Tab */}
            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#F4F8FF] border border-slate-200">
              <button
                type="button"
                onClick={() => setIdentifierTab('barcode')}
                className={`h-10 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  identifierTab === 'barcode'
                    ? 'bg-white text-[#1D4ED8] shadow-2xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Barcode className="w-4 h-4" />
                <span>Barcode Number</span>
              </button>
              <button
                type="button"
                onClick={() => setIdentifierTab('sku')}
                className={`h-10 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  identifierTab === 'sku'
                    ? 'bg-white text-[#1D4ED8] shadow-2xs border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Hash className="w-4 h-4" />
                <span>SKU Number</span>
              </button>
            </div>

            {identifierTab === 'barcode' ? (
              <div className="space-y-3.5 pt-1">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={prodBarcode}
                      onChange={(e) => setProdBarcode(e.target.value)}
                      placeholder="13-digit EAN-13 Barcode"
                      className="w-full h-11 pl-4 pr-10 rounded-xl bg-[#F4F8FF] border border-slate-200 font-mono text-sm font-bold text-slate-900 tracking-wider focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyCode(prodBarcode, 'barcode')}
                      title="Copy Barcode"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg hover:bg-slate-200/70 text-slate-500 flex items-center justify-center cursor-pointer"
                    >
                      {copiedIdType === 'barcode' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProdBarcode(generateEAN13Barcode())}
                    className="h-11 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Auto Generate</span>
                  </button>
                </div>

                <BarcodeVisual code={prodBarcode} />
              </div>
            ) : (
              <div className="space-y-3.5 pt-1">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      value={prodSku}
                      onChange={(e) => setProdSku(e.target.value.toUpperCase())}
                      placeholder="e.g. APP-LAP-4821K"
                      className="w-full h-11 pl-4 pr-10 rounded-xl bg-[#F4F8FF] border border-slate-200 font-mono text-sm font-bold text-slate-900 tracking-wider focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    <button
                      type="button"
                      onClick={() => handleCopyCode(prodSku, 'sku')}
                      title="Copy SKU"
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 w-7 h-7 rounded-lg hover:bg-slate-200/70 text-slate-500 flex items-center justify-center cursor-pointer"
                    >
                      {copiedIdType === 'sku' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setProdSku(generateStructuredSKU(prodBrand, prodCategory))}
                    className="h-11 px-4 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer shrink-0"
                  >
                    <Wand2 className="w-3.5 h-3.5" />
                    <span>Auto Generate</span>
                  </button>
                </div>

                <div className="rounded-xl bg-[#F4F8FF] border border-slate-200 p-3.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-500">
                    Structured SKU format: <strong className="text-slate-800">BRAND-CAT-CODE</strong>
                  </span>
                  <span className="font-mono font-bold text-[#1D4ED8] bg-blue-50 px-2.5 py-1 rounded-lg">
                    {prodSku || 'UNASSIGNED'}
                  </span>
                </div>
              </div>
            )}

            {/* Quick Summary Strip of Both Active Identifiers */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] text-slate-500">
              <span>
                Active Barcode:{' '}
                <strong className="font-mono text-slate-800">{prodBarcode || '—'}</strong>
              </span>
              <span>·</span>
              <span>
                Active SKU: <strong className="font-mono text-slate-800">{prodSku || '—'}</strong>
              </span>
            </div>
          </div>

          {/* Card 6: Linked Model / Number Switcher Chips (Product Page Cross-Links) */}
          {(() => {
            const candidatePool = allProducts
              .filter((p) => p.id !== editingProductId)
              .filter((p) => {
                const q = linkPickerQuery.trim().toLowerCase();
                if (!q) return true;
                return (
                  p.name.toLowerCase().includes(q) ||
                  p.brand.toLowerCase().includes(q) ||
                  (p.subCategoryName || '').toLowerCase().includes(q) ||
                  (p.variantLabel || '').toLowerCase().includes(q) ||
                  (p.sku || '').toLowerCase().includes(q)
                );
              })
              .sort((a, b) => {
                const aLinked = linkedProductIds.includes(a.id) ? 1 : 0;
                const bLinked = linkedProductIds.includes(b.id) ? 1 : 0;
                if (bLinked !== aLinked) return bLinked - aLinked;
                const aSameCat = a.category === prodCategory ? 1 : 0;
                const bSameCat = b.category === prodCategory ? 1 : 0;
                if (bSameCat !== aSameCat) return bSameCat - aSameCat;
                const aSameBrand = a.brand === prodBrand ? 1 : 0;
                const bSameBrand = b.brand === prodBrand ? 1 : 0;
                if (bSameBrand !== aSameBrand) return bSameBrand - aSameBrand;
                return a.name.localeCompare(b.name, undefined, { numeric: true });
              });

            const selectedLinkedProducts = linkedProductIds
              .map((id) => allProducts.find((p) => p.id === id))
              .filter((p): p is Product => Boolean(p));

            const currentSuggestedChip = suggestVariantChipLabel({
              name: prodName || 'This Product',
              brand: prodBrand,
              variantLabel: prodVariantLabel,
            });

            const toggleLinkedProduct = (targetId: string) => {
              setLinkedProductIds((prev) =>
                prev.includes(targetId)
                  ? prev.filter((id) => id !== targetId)
                  : [...prev, targetId]
              );
            };

            return (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h2 className="font-display text-base sm:text-lg font-extrabold text-slate-900 flex items-center gap-2">
                      <Link2 className="w-4.5 h-4.5 text-[#1D4ED8]" />
                      <span>6. Linked Models / Number Chips</span>
                    </h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Link sibling models (e.g. <strong>iPhone 11</strong> ↔{' '}
                      <strong>iPhone 11 Pro</strong> ↔ <strong>iPhone 11 Pro Max</strong>) so
                      customers can tap any model chip right on the Product Page to switch instantly.
                      Linking works 2-way automatically.
                    </p>
                  </div>
                  {selectedLinkedProducts.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-[#1D4ED8] text-[11px] font-bold">
                      {selectedLinkedProducts.length} linked
                    </span>
                  )}
                </div>

                {/* Live Mini Preview of Chips */}
                <div className="rounded-xl bg-[#F4F8FF]/80 border border-blue-100 p-3.5 space-y-2">
                  <p className="text-[11px] font-bold text-slate-600">
                    {prodVariantGroupTitle.trim() || 'Choose Model'} (Live Storefront Preview)
                  </p>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[#1D4ED8] text-white text-xs font-bold shadow-xs">
                      <Check className="w-3 h-3" />
                      <span>{currentSuggestedChip}</span>
                    </span>
                    {selectedLinkedProducts.map((sp) => (
                      <span
                        key={`preview-chip-${sp.id}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-800 text-xs font-semibold"
                      >
                        <span>{suggestVariantChipLabel(sp)}</span>
                        <button
                          type="button"
                          onClick={() => toggleLinkedProduct(sp.id)}
                          aria-label={`Unlink ${sp.name}`}
                          className="text-slate-400 hover:text-rose-600 cursor-pointer"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                    {selectedLinkedProducts.length === 0 && (
                      <span className="text-[11px] text-slate-400 italic">
                        {disableAutoVariantLinks
                          ? 'Pick products below to show clickable model chips'
                          : 'Auto-links matching models of the same brand & part type, or tick specific products below'}
                      </span>
                    )}
                  </div>
                </div>

                {/* Chip Label & Group Heading Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Short Chip Label for This Product
                    </label>
                    <input
                      type="text"
                      value={prodVariantLabel}
                      onChange={(e) => setProdVariantLabel(e.target.value)}
                      placeholder={`Auto: ${currentSuggestedChip}`}
                      maxLength={32}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs sm:text-sm font-semibold text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      Switcher Heading (Optional)
                    </label>
                    <input
                      type="text"
                      value={prodVariantGroupTitle}
                      onChange={(e) => setProdVariantGroupTitle(e.target.value)}
                      placeholder="e.g. Choose Phone Model"
                      maxLength={40}
                      className="w-full h-10 px-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                  </div>
                </div>

                {/* Search & Tick Sibling Products */}
                <div className="space-y-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={linkPickerQuery}
                      onChange={(e) => setLinkPickerQuery(e.target.value)}
                      placeholder="Search sibling models to link (e.g. iPhone 11 Pro, Hot 9, A12)..."
                      className="w-full h-10 pl-9 pr-8 rounded-xl bg-[#F4F8FF] border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1D4ED8]"
                    />
                    {linkPickerQuery && (
                      <button
                        type="button"
                        onClick={() => setLinkPickerQuery('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100 bg-white">
                    {candidatePool.slice(0, 30).map((cand) => {
                      const isChecked = linkedProductIds.includes(cand.id);
                      const chipLbl = suggestVariantChipLabel(cand);
                      return (
                        <button
                          key={`link-cand-${cand.id}`}
                          type="button"
                          onClick={() => toggleLinkedProduct(cand.id)}
                          className={`w-full px-3 py-2.5 flex items-center gap-3 text-left transition-colors cursor-pointer ${
                            isChecked ? 'bg-blue-50/75' : 'hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                              isChecked
                                ? 'bg-[#1D4ED8] border-[#1D4ED8] text-white'
                                : 'bg-white border-slate-300'
                            }`}
                          >
                            {isChecked && <Check className="w-3.5 h-3.5" />}
                          </span>
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-slate-100 shrink-0">
                            <ResilientImage
                              src={cand.image}
                              alt={cand.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-slate-900 truncate">{cand.name}</p>
                            <p className="text-[11px] text-slate-500 truncate">
                              Chip: <strong className="text-[#1D4ED8]">{chipLbl}</strong> ·{' '}
                              {formatFCFA(cand.price, fcfaRate)}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                    {candidatePool.length === 0 && (
                      <p className="px-4 py-5 text-center text-xs text-slate-400">
                        No matching products found.
                      </p>
                    )}
                  </div>
                </div>

                {/* Auto-Link Fallback Toggle */}
                <label className="flex items-center gap-2.5 text-xs text-slate-600 cursor-pointer select-none pt-1">
                  <input
                    type="checkbox"
                    checked={!disableAutoVariantLinks}
                    onChange={(e) => setDisableAutoVariantLinks(!e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-[#1D4ED8] focus:ring-[#1D4ED8]"
                  />
                  <span>
                    Automatically show matching sibling models (same brand &amp; part type) when no
                    manual links are ticked
                  </span>
                </label>
              </div>
            );
          })()}

          {/* Inline Validation / Upload Feedback Right Above Save */}
          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2">
              <span>{formError}</span>
              <button
                type="button"
                onClick={() => setFormError(null)}
                className="text-rose-600 hover:text-rose-900 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Facebook Page Auto-Post Toggle (Create Product) */}
          {!editingProductId && (
            <label className="flex items-center justify-between gap-3 rounded-2xl border border-blue-100 bg-[#F4F8FF] px-4 py-3 cursor-pointer">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#1877F2] text-white flex items-center justify-center shrink-0">
                  <FacebookGlyph className="w-4 h-4" />
                </span>
                <div className="min-w-0">
                  <p className="text-xs font-extrabold text-slate-900 truncate">
                    Auto-post to Facebook Page ({fbPageName})
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {fbConfigured
                      ? 'Connected & active — publishes photo, FCFA price & direct product link automatically.'
                      : 'Add FB_PAGE_ID & FB_PAGE_ACCESS_TOKEN in Vercel Environment Variables to activate.'}
                  </p>
                </div>
              </div>
              <input
                type="checkbox"
                checked={autoPostToFacebook}
                onChange={(e) => handleToggleAutoPostFb(e.target.checked)}
                className="w-4 h-4 accent-[#1877F2] rounded cursor-pointer shrink-0"
              />
            </label>
          )}

          {/* Submit CTA */}
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={uploadingImage}
              className="flex-1 min-w-[220px] h-12 px-6 rounded-xl bg-[#1D4ED8] hover:bg-[#1E40AF] disabled:opacity-60 text-white text-sm font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              {editingProductId ? <Check className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              <span>
                {uploadingImage
                  ? 'Uploading Image to Cloudinary...'
                  : editingProductId
                    ? 'Save Product Changes'
                    : 'Publish Product & Send Customer Alert'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('list');
                setEditingProductId(null);
                setConfirmDeleteId(null);
              }}
              className="h-12 px-5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer"
            >
              Cancel
            </button>
            {editingProductId && (
              confirmDeleteId === editingProductId ? (
                <button
                  type="button"
                  onClick={() => {
                    const targetId = editingProductId;
                    const targetName = prodName.trim() || 'Product';
                    onDeleteCustomProduct(targetId);
                    setConfirmDeleteId(null);
                    setEditingProductId(null);
                    setMode('list');
                    setStatusBanner(`Deleted "${targetName}" from the store.`);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="h-12 px-5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Confirm Delete</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(editingProductId)}
                  className="h-12 px-5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-600 hover:border-rose-600 text-rose-700 hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Delete Product</span>
                </button>
              )
            )}
          </div>
        </div>

        {/* RIGHT 5 COLS: Sticky Interactive Live Preview */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-24">
          {/* Interactive Storefront Product Card Preview */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Live Storefront Card Preview
              </span>
              <span className="text-[11px] font-mono font-semibold text-slate-400">
                {galleryImages.length} {galleryImages.length === 1 ? 'photo' : 'photos'}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 overflow-hidden bg-white">
              <div className="relative aspect-[16/10] bg-slate-100 overflow-hidden">
                <ResilientImage
                  src={activePreviewImage}
                  alt={prodName || 'Preview'}
                  className="w-full h-full object-cover"
                />
                <span
                  className={`absolute top-2.5 left-2.5 inline-flex items-center gap-0.5 px-2 py-1 rounded-md text-[9.5px] leading-none font-extrabold uppercase tracking-wide ${
                    prodBadge === 'hot_deal'
                      ? 'bg-[#E11D48] text-white'
                      : prodBadge === 'new_arrival'
                        ? 'bg-[#1D4ED8] text-white'
                        : prodBadge === 'featured'
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-800 text-white'
                  }`}
                >
                  <PreviewBadgeIcon className="w-2.5 h-2.5" />
                  <span>
                    {prodBadge === 'hot_deal' && computedDiscount
                      ? `-${computedDiscount}%`
                      : selectedBadgeMeta.pillLabel}
                  </span>
                </span>
              </div>

              {/* Thumbnail Strip when > 1 image */}
              {galleryImages.length > 1 && (
                <div className="px-3.5 pt-3 flex items-center gap-2">
                  {galleryImages.map((src, i) => (
                    <button
                      key={`${src}-${i}`}
                      type="button"
                      onClick={() => setPreviewImgIdx(i)}
                      className={`w-11 h-11 rounded-lg overflow-hidden border transition-all cursor-pointer ${
                        previewImgIdx === i
                          ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/25'
                          : 'border-slate-200 opacity-70 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        src={src}
                        alt={`Angle ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              <div className="p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#1D4ED8] truncate">
                    {prodBrand} · {selectedCategoryInfo?.name}
                    {selectedSubCategoryInfo ? ` › ${selectedSubCategoryInfo.name}` : ''}
                  </span>
                  <span className="font-mono text-[10px] text-slate-400 shrink-0">{prodSku}</span>
                </div>
                <p className="font-display text-sm font-extrabold text-slate-900 truncate">
                  {prodName.trim() || 'Product Title Preview'}
                </p>
                <p className="text-[11px] font-medium text-blue-700 truncate">{prodTagline}</p>
                {prodKeySpec.trim() && (
                  <p className="text-[11px] text-slate-500 truncate">{prodKeySpec.trim()}</p>
                )}
                {filledMarketplaceSpecs.length > 0 && (
                  <div className="pt-1.5 flex flex-wrap gap-1.5">
                    {filledMarketplaceSpecs.slice(0, 10).map((spec) => (
                      <span
                        key={spec.label}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#F4F8FF] border border-slate-200 text-[10px] text-slate-700"
                      >
                        <span className="text-slate-400 font-semibold">{spec.label}:</span>
                        <span className="font-bold text-slate-900">{spec.value}</span>
                      </span>
                    ))}
                    {filledMarketplaceSpecs.length > 10 && (
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 text-[10px] font-bold text-[#1D4ED8]">
                        +{filledMarketplaceSpecs.length - 10} more
                      </span>
                    )}
                  </div>
                )}
                <div className="flex flex-wrap items-baseline gap-2 pt-1.5">
                  <span className="font-display text-base font-extrabold text-slate-900 tabular-nums">
                    {formatFCFAExact(parsedPriceFcfa)}
                  </span>
                  {parsedOriginalFcfa && (
                    <span className="text-xs text-slate-400 line-through tabular-nums">
                      {formatFCFAExact(parsedOriginalFcfa)}
                    </span>
                  )}
                  {computedDiscount && (
                    <span className="text-[11px] font-extrabold text-[#E11D48] tabular-nums">
                      Save {computedDiscount}%
                    </span>
                  )}
                </div>
                <p className="text-[10px] font-medium text-slate-400">
                  Côte d&apos;Ivoire Official Price · Franc CFA (XOF)
                </p>
              </div>
            </div>
          </div>

          {/* Live Customer Notification Preview (for New Product Drops) */}
          {!editingProductId && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Bell className="w-3.5 h-3.5 text-[#1D4ED8]" />
                  <span>Customer Notification Preview</span>
                </span>
                <span className="text-[10px] font-semibold text-slate-400">Real-Time Alert</span>
              </div>

              <div className="p-3.5 rounded-xl bg-[#F4F8FF] border border-slate-200 flex items-start gap-3">
                <div className="w-14 h-14 rounded-xl overflow-hidden bg-white border border-slate-200 shrink-0">
                  <ResilientImage
                    src={galleryImages[0] || CURATED_STUDIO_IMAGES[0].src}
                    alt={prodName || 'Preview'}
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <span
                    className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md text-[9.5px] font-extrabold uppercase tracking-wide mb-1 ${selectedBadgeMeta.pillClass}`}
                  >
                    <PreviewBadgeIcon className="w-2.5 h-2.5" />
                    <span>{selectedBadgeMeta.pillLabel}</span>
                  </span>
                  <p className="text-xs font-extrabold text-slate-900 truncate">
                    {prodName.trim() || 'Your New Product'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{prodTagline}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </form>
    </div>
  );
};
