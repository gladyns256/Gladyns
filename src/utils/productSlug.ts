/**
 * Shared SEO product slug helper used by Frontend SPA, Express SSR/Googlebot renderer,
 * Sitemap (/api/sitemap.ts), Google Merchant Feed, IndexNow, and Facebook Autopilot.
 *
 * Format: `<keyword-slug>--<productId>`
 * Example: `power-bank-regrsi-rs-pbg226-20000-mah--adm-1796631720492`
 *
 * Benefits:
 *  - Keyword-rich readable URLs in Google Search results (like `gladyns.store › product › power-bank-regrsi...`)
 *  - Guaranteed unique & collision-free even when two products share similar titles
 *  - 100% backwards-compatible: old `/product/<id>` URLs still resolve instantly
 */

const UNBRANDED_RE = /^(no brand|unbranded|generic|none|n\/a)$/i;

export function slugifySeoText(input: string, maxLength = 68): string {
  const cleaned = String(input || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');

  if (cleaned.length <= maxLength) return cleaned;
  const sliced = cleaned.slice(0, maxLength);
  const lastDash = sliced.lastIndexOf('-');
  return (lastDash > 24 ? sliced.slice(0, lastDash) : sliced).replace(/-+$/g, '');
}

export function buildProductSeoSlug(product: {
  id: string;
  name?: string;
  brand?: string;
}): string {
  const id = String(product.id || '').trim();
  if (!id) return '';

  const rawName = String(product.name || '').trim();
  const rawBrand = String(product.brand || '').trim();
  const cleanBrand = rawBrand && !UNBRANDED_RE.test(rawBrand) ? rawBrand : '';

  const combined =
    cleanBrand && rawName && !rawName.toLowerCase().includes(cleanBrand.toLowerCase())
      ? `${cleanBrand} ${rawName}`
      : rawName || cleanBrand;

  const keywordPart = slugifySeoText(combined, 64);
  if (!keywordPart) return id;
  if (keywordPart === id.toLowerCase()) return id;
  return `${keywordPart}--${id}`;
}

export function buildProductSeoPath(product: {
  id: string;
  name?: string;
  brand?: string;
}): string {
  return `/product/${encodeURIComponent(buildProductSeoSlug(product))}`;
}

/**
 * Extracts the canonical product ID from either a pretty SEO slug (`<keywords>--<id>`)
 * or a legacy bare ID (`adm-1796631720492` or `macbook-pro-m3`).
 */
export function extractProductIdFromSlug(rawSegment: string): string {
  const trimmed = String(rawSegment || '').trim();
  if (!trimmed) return '';
  const sepIdx = trimmed.lastIndexOf('--');
  if (sepIdx !== -1 && sepIdx + 2 < trimmed.length) {
    return trimmed.slice(sepIdx + 2).trim();
  }
  return trimmed;
}
