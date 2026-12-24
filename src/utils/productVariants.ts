import { Product } from '../types/marketplace';
import { isUnbrandedBrand } from './marketplaceStorage';

export interface ProductVariantChip {
  product: Product;
  label: string;
  isCurrent: boolean;
  inStock: boolean;
}

export interface ResolvedProductVariantGroup {
  title: string;
  chips: ProductVariantChip[];
  isAutoMatched: boolean;
}

interface PartFamilyRule {
  id: string;
  heading: string;
  pattern: RegExp;
}

const PART_FAMILY_RULES: PartFamilyRule[] = [
  {
    id: 'tempered-glass',
    heading: 'Choose Glass Model',
    pattern: /\b(tempered\s*glass|screen\s*protector|verre\s*tremp[eé]|anti[- ]casse|privacy\s*glass)\b/i,
  },
  {
    id: 'screen',
    heading: 'Choose Screen Model',
    pattern: /\b(screen|lcd|oled|amoled|incell|display|[eé]cran|digitizer|touch\s*panel|vitre)\b/i,
  },
  {
    id: 'battery',
    heading: 'Choose Battery Model',
    pattern: /\b(battery|batterie|batt|bl-\w+|eb-b\w+)\b/i,
  },
  {
    id: 'back-cover',
    heading: 'Choose Back Cover Model',
    pattern: /\b(back\s*cover|back\s*glass|housing|coque\s*arri[eè]re|cache\s*batterie|ch[aâ]ssis)\b/i,
  },
  {
    id: 'charging-port',
    heading: 'Choose Charging Port Model',
    pattern: /\b(charging\s*port|charge\s*board|sub\s*board|connecteur\s*de\s*charge|dock\s*flex)\b/i,
  },
  {
    id: 'camera',
    heading: 'Choose Camera Model',
    pattern: /\b(camera\s*module|rear\s*camera|front\s*camera|camera\s*lens|cam[eé]ra|lentille)\b/i,
  },
  {
    id: 'speaker',
    heading: 'Choose Speaker / Mic Model',
    pattern: /\b(earpiece|loudspeaker|ringer|buzzer|haut[- ]parleur|flex\s*mic)\b/i,
  },
  {
    id: 'case',
    heading: 'Choose Case Model',
    pattern: /\b(phone\s*case|silicone\s*case|magsafe\s*case|pouch|pochette|coque)\b/i,
  },
  {
    id: 'cable',
    heading: 'Choose Cable Version',
    pattern: /\b(cable|c[aâ]ble|duraline|usb[- ]?c\s*to|lightning\s*cable|charging\s*cord)\b/i,
  },
  {
    id: 'charger',
    heading: 'Choose Charger Version',
    pattern: /\b(charger|chargeur|wall\s*adapter|power\s*adapter|gan\s*\d+w)\b/i,
  },
  {
    id: 'ram',
    heading: 'Choose RAM Capacity',
    pattern: /\b(ram|ddr3|ddr4|ddr5|sodimm|memory\s*module)\b/i,
  },
  {
    id: 'ssd',
    heading: 'Choose Storage Capacity',
    pattern: /\b(ssd|nvme|m\.2|solid\s*state|hard\s*drive|disque\s*dur)\b/i,
  },
];

const PHONE_FAMILY_PATTERNS: { key: string; pattern: RegExp }[] = [
  { key: 'iphone', pattern: /\biphone\b/i },
  { key: 'ipad', pattern: /\bipad\b/i },
  { key: 'samsung', pattern: /\b(samsung|galaxy)\b/i },
  { key: 'infinix', pattern: /\binfinix\b/i },
  { key: 'tecno', pattern: /\btecno\b/i },
  { key: 'itel', pattern: /\bitel\b/i },
  { key: 'xiaomi', pattern: /\b(xiaomi|redmi|poco)\b/i },
  { key: 'oppo', pattern: /\boppo\b/i },
  { key: 'vivo', pattern: /\bvivo\b/i },
  { key: 'realme', pattern: /\brealme\b/i },
  { key: 'huawei', pattern: /\b(huawei|honor)\b/i },
  { key: 'pixel', pattern: /\b(google\s*pixel|pixel\s*\d)\b/i },
  { key: 'nokia', pattern: /\bnokia\b/i },
  { key: 'motorola', pattern: /\b(motorola|moto\s*[a-z0-9])\b/i },
];

export function detectPartFamily(product: Product): PartFamilyRule | null {
  const haystack = `${product.name || ''} ${product.subCategoryName || ''} ${product.subCategory || ''}`;
  for (const rule of PART_FAMILY_RULES) {
    if (rule.pattern.test(haystack)) {
      return rule;
    }
  }
  return null;
}

function detectDeviceFamilyKey(product: Product): string {
  const name = product.name || '';
  for (const pf of PHONE_FAMILY_PATTERNS) {
    if (pf.pattern.test(name)) return pf.key;
  }
  if (!isUnbrandedBrand(product.brand)) {
    return (product.brand || '').trim().toLowerCase();
  }
  return (product.subCategory || product.category || '').trim().toLowerCase();
}

/**
 * Extracts a clean, short model/variant chip label from a product's full title
 * (e.g. "iPhone 11 Pro Replacement OLED Screen" -> "iPhone 11 Pro",
 *       "Infinix Hot 8 Lite Replacement Battery" -> "Hot 8 Lite",
 *       "oraimo DuraLine 2 Fast Charging Type-C Cable (2.5m)" -> "Type-C · 2.5m").
 */
export function suggestVariantChipLabel(product: Pick<Product, 'name' | 'brand' | 'variantLabel'>): string {
  if (product.variantLabel && product.variantLabel.trim()) {
    return product.variantLabel.trim();
  }

  const raw = (product.name || '').replace(/\s+/g, ' ').trim();
  if (!raw) return 'Model';

  // 1. Apple iPhone / iPad model numbers
  const iphoneMatch = raw.match(
    /\biPhone\s+(?:SE(?:\s*\(?\d{4}\)?)?|XR|XS\s*Max|XS|X|\d{1,2}(?:\s*(?:Pro\s*Max|Pro|Plus|Mini|Air|e))?)\b/i
  );
  if (iphoneMatch) {
    return iphoneMatch[0]
      .replace(/^iphone/i, 'iPhone')
      .replace(/\bpro\s*max\b/i, 'Pro Max')
      .replace(/\bpro\b/i, 'Pro')
      .replace(/\bplus\b/i, 'Plus')
      .replace(/\bmini\b/i, 'Mini')
      .replace(/\s+/g, ' ')
      .trim();
  }

  const ipadMatch = raw.match(
    /\biPad\s+(?:Pro|Air|Mini)?(?:\s*\d{1,2}(?:\.\d)?)?(?:\s*(?:Gen|th|nd|rd))?/i
  );
  if (ipadMatch && ipadMatch[0].trim().length > 4) {
    return ipadMatch[0].replace(/^ipad/i, 'iPad').replace(/\s+/g, ' ').trim();
  }

  // 2. Samsung Galaxy S / A / M / F / J / Note / Z Fold / Z Flip
  const galaxyMatch = raw.match(
    /\b(?:Galaxy\s+)?(?:Z\s*Fold|Z\s*Flip|Note|S|A|M|F|J)\s*\d{1,3}[a-z]?(?:\s*(?:Ultra|Plus|\+|FE|5G|4G|Pro|Lite|Core))?\b/i
  );
  if (galaxyMatch && /\d/.test(galaxyMatch[0])) {
    return galaxyMatch[0]
      .replace(/^galaxy\s+/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  // 3. Infinix / Tecno / Redmi / Poco / Pixel / Oppo / Realme / Itel / Huawei series
  const androidSeriesMatch = raw.match(
    /\b(?:Hot|Smart|Note|Zero|GT|Spark|Camon|Pop|Pova|Phantom|Redmi(?:\s*Note)?|Poco|Pixel|Reno|Narzo|Find\s*X|Mate|Nova|Moto\s*[A-Z]|Vision|A\d{2})\s*\d{1,3}[a-z]?(?:\s*(?:Pro\+|Pro\s*Max|Pro|Plus|Lite|Play|Go|Prime|Ultra|5G|4G|NFC|X|i|s|c|t))?\b/i
  );
  if (androidSeriesMatch && /\d/.test(androidSeriesMatch[0])) {
    return androidSeriesMatch[0].replace(/\s+/g, ' ').trim();
  }

  // 4. Cable / connector / length / storage variants
  const connector = raw.match(/\b(Type[- ]?C|USB[- ]?C|Lightning|Micro[- ]?USB|MagSafe)\b/i)?.[0];
  const lengthOrCap = raw.match(/\b(\d+(?:\.\d+)?\s*(?:m|cm|W|GB|TB|mAh))\b/i)?.[0];
  if (connector && lengthOrCap) {
    return `${connector} · ${lengthOrCap}`;
  }
  if (connector) {
    return connector;
  }
  if (lengthOrCap && /\b(ram|ssd|nvme|ddr\d|storage|memory|power\s*bank|charger)\b/i.test(raw)) {
    return lengthOrCap;
  }

  // 5. Fallback: strip brand name & generic part descriptors
  let cleaned = raw;
  if (!isUnbrandedBrand(product.brand) && product.brand) {
    const escapedBrand = product.brand.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    cleaned = cleaned.replace(new RegExp(`^${escapedBrand}\\s+`, 'i'), '');
  }
  cleaned = cleaned
    .replace(
      /\b(original|oem|genuine|replacement|for|pour|with|avec|screen|lcd|oled|amoled|display|[eé]cran|battery|batterie|back\s*cover|housing|tempered\s*glass|cable|c[aâ]ble|fast\s*charging)\b/gi,
      ' '
    )
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[-–—·|]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned) cleaned = raw;
  if (cleaned.length <= 24) return cleaned;
  return `${cleaned.slice(0, 22).trim()}…`;
}

function sortVariantProducts(products: Product[], currentId: string): Product[] {
  return [...products].sort((a, b) => {
    const labelA = suggestVariantChipLabel(a);
    const labelB = suggestVariantChipLabel(b);
    const cmp = labelA.localeCompare(labelB, undefined, { numeric: true, sensitivity: 'base' });
    if (cmp !== 0) return cmp;
    if (a.id === currentId) return -1;
    if (b.id === currentId) return 1;
    return a.name.localeCompare(b.name, undefined, { numeric: true, sensitivity: 'base' });
  });
}

function buildDeduplicatedChips(sorted: Product[], currentId: string): ProductVariantChip[] {
  const rawLabels = sorted.map((p) => suggestVariantChipLabel(p));
  const counts = new Map<string, number>();
  for (const lbl of rawLabels) {
    const key = lbl.toLowerCase();
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  return sorted.map((p, idx) => {
    let label = rawLabels[idx];
    if ((counts.get(label.toLowerCase()) || 0) > 1 && !p.variantLabel?.trim()) {
      // Disambiguate duplicate auto-labels using model code in parentheses or short distinguishing token
      const parenCode = p.name.match(/\(([A-Za-z0-9-]{3,14})\)/)?.[1];
      if (parenCode && !label.toLowerCase().includes(parenCode.toLowerCase())) {
        label = `${label} (${parenCode})`;
      } else if (p.keySpec && p.keySpec.length <= 16) {
        label = `${label} · ${p.keySpec}`;
      }
    }
    return {
      product: p,
      label,
      isCurrent: p.id === currentId,
      inStock: Boolean(p.inStock && p.stockCount > 0),
    };
  });
}

/**
 * Resolves the clickable Model / Variant chips to show on a Product Detail Page.
 * Priority 1: Explicit Admin-linked products (2-way cluster: A -> B also surfaces on B).
 * Priority 2: Smart automatic sibling detection for matching Brand/Device Family + Part Type
 *             (e.g. all iPhone Screens, all Infinix Batteries, all Samsung Back Covers).
 */
export function resolveProductVariantChips(
  currentProduct: Product,
  catalogProducts: Product[]
): ResolvedProductVariantGroup | null {
  if (!currentProduct || !Array.isArray(catalogProducts) || catalogProducts.length < 2) {
    return null;
  }

  const byId = new Map<string, Product>();
  for (const p of catalogProducts) {
    byId.set(p.id, p);
  }
  byId.set(currentProduct.id, currentProduct);

  // 1. Collect explicit manual links (both outgoing from currentProduct AND incoming from siblings)
  const manualSet = new Set<string>();
  if (Array.isArray(currentProduct.linkedProductIds)) {
    for (const id of currentProduct.linkedProductIds) {
      if (id && id !== currentProduct.id && byId.has(id)) {
        manualSet.add(id);
      }
    }
  }
  for (const p of catalogProducts) {
    if (
      p.id !== currentProduct.id &&
      Array.isArray(p.linkedProductIds) &&
      p.linkedProductIds.includes(currentProduct.id)
    ) {
      manualSet.add(p.id);
    }
  }

  if (manualSet.size > 0) {
    const manualProducts = [
      currentProduct,
      ...Array.from(manualSet)
        .map((id) => byId.get(id))
        .filter((p): p is Product => Boolean(p)),
    ];
    const sorted = sortVariantProducts(manualProducts, currentProduct.id);
    const detectedPart = detectPartFamily(currentProduct);
    const title =
      currentProduct.variantGroupTitle?.trim() ||
      sorted.find((p) => p.variantGroupTitle?.trim())?.variantGroupTitle?.trim() ||
      detectedPart?.heading ||
      'Choose Model / Version';

    return {
      title,
      chips: buildDeduplicatedChips(sorted, currentProduct.id),
      isAutoMatched: false,
    };
  }

  // 2. Smart automatic sibling detection (unless explicitly disabled by Admin)
  if (currentProduct.disableAutoVariantLinks) {
    return null;
  }

  const partFamily = detectPartFamily(currentProduct);
  if (!partFamily) {
    return null;
  }

  const deviceFamily = detectDeviceFamilyKey(currentProduct);
  if (!deviceFamily) {
    return null;
  }

  const currentCat = (currentProduct.category || '').trim().toLowerCase();
  const autoSiblings = catalogProducts.filter((candidate) => {
    if (candidate.id === currentProduct.id) return false;
    if (candidate.disableAutoVariantLinks) return false;
    if ((candidate.category || '').trim().toLowerCase() !== currentCat) return false;
    const candPart = detectPartFamily(candidate);
    if (!candPart || candPart.id !== partFamily.id) return false;
    return detectDeviceFamilyKey(candidate) === deviceFamily;
  });

  if (autoSiblings.length === 0) {
    return null;
  }

  const sortedAll = sortVariantProducts([currentProduct, ...autoSiblings], currentProduct.id);
  // Keep at most 16 chips centered around current product if there are dozens
  let capped = sortedAll;
  if (sortedAll.length > 16) {
    const curIdx = sortedAll.findIndex((p) => p.id === currentProduct.id);
    const start = Math.max(0, Math.min(curIdx - 7, sortedAll.length - 16));
    capped = sortedAll.slice(start, start + 16);
  }

  return {
    title: currentProduct.variantGroupTitle?.trim() || partFamily.heading,
    chips: buildDeduplicatedChips(capped, currentProduct.id),
    isAutoMatched: true,
  };
}
