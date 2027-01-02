import type { IncomingMessage, ServerResponse } from 'node:http';
import { createClient } from '@supabase/supabase-js';
import { BRANDS, CATEGORIES, PRODUCTS, UNAVAILABLE_PRODUCTS } from '../src/data/marketplace.js';
import {
  BUDGET_DEAL_TIERS,
  LOCAL_DELIVERY_ZONES,
  SEO_BUYING_GUIDES,
} from '../src/data/seoCollections.js';
import { buildProductSeoSlug } from '../src/utils/productSlug.js';

const SITE_URL = (process.env.SITE_BASE_URL || 'https://gladyns.store').replace(/\/+$/, '');
const STATE_TABLE = 'gladyns_store_state';

const STATIC_PAGES = [
  { path: '/', changefreq: 'daily', priority: '1.0' },
  { path: '/all-products', changefreq: 'daily', priority: '0.95' },
  { path: '/hot-deals', changefreq: 'daily', priority: '0.9' },
  { path: '/new-arrivals', changefreq: 'daily', priority: '0.9' },
  { path: '/for-you', changefreq: 'daily', priority: '0.85' },
  { path: '/categories', changefreq: 'daily', priority: '0.85' },
  { path: '/brands', changefreq: 'weekly', priority: '0.85' },
  { path: '/location', changefreq: 'monthly', priority: '0.8' },
  { path: '/about', changefreq: 'monthly', priority: '0.7' },
  { path: '/delivery', changefreq: 'weekly', priority: '0.85' },
  { path: '/guides', changefreq: 'weekly', priority: '0.85' },
  { path: '/deals', changefreq: 'daily', priority: '0.85' },
  { path: '/terms', changefreq: 'yearly', priority: '0.4' },
  { path: '/refund-policy', changefreq: 'yearly', priority: '0.4' },
] as const;

interface SitemapEntry {
  lastmod: string | null;
  changefreq: string;
  priority: string;
  image?: {
    loc: string;
    title?: string;
    caption?: string;
  };
}

interface VercelLikeRequest extends IncomingMessage {
  method?: string;
}

interface VercelLikeResponse extends ServerResponse {
  status?: (code: number) => VercelLikeResponse;
  send?: (body: string) => void;
}

function escapeXml(value = ''): string {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function validDate(value: unknown): string | null {
  if (!value) return null;
  const date = new Date(String(value));
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

function toAbsoluteImageUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return `${SITE_URL}/icon-512.png`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${SITE_URL}${trimmed}`;
  return `${SITE_URL}/${trimmed}`;
}

function formatFcfa(amount: number): string {
  return `${Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

function addUrl(
  urls: Map<string, SitemapEntry>,
  url: string,
  entry: SitemapEntry
): void {
  if (!url || urls.has(url)) return;
  urls.set(url, entry);
}

function sendResponse(
  res: VercelLikeResponse,
  statusCode: number,
  body?: string
): void {
  if (typeof res.status === 'function') {
    const r = res.status(statusCode);
    if (body === undefined) {
      r.end();
    } else if (typeof r.send === 'function') {
      r.send(body);
    } else {
      r.end(body);
    }
    return;
  }
  res.statusCode = statusCode;
  res.end(body);
}

async function fetchStoreStateFromSupabase(): Promise<{
  values: Map<string, unknown>;
  updatedAtByKey: Map<string, string>;
}> {
  const values = new Map<string, unknown>();
  const updatedAtByKey = new Map<string, string>();

  const supabaseUrl = (
    process.env.SUPABASE_URL ||
    process.env.VITE_SUPABASE_URL ||
    ''
  ).trim();
  const supabaseKey = (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    ''
  ).trim();

  if (!supabaseUrl || !supabaseKey) {
    return { values, updatedAtByKey };
  }

  const supabase = createClient(supabaseUrl, supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const keys = [
    'arcmarket_custom_products',
    'arcmarket_deleted_product_ids',
    'arcmarket_product_overrides',
    'arcmarket_stock_overrides',
    'arcmarket_stock_quantities',
    'arcmarket_brands',
    'arcmarket_categories',
    'arcmarket_site_settings',
  ];

  const { data, error } = await supabase
    .from(STATE_TABLE)
    .select('key, value, updated_at')
    .in('key', keys);

  if (error) {
    throw new Error(`Supabase state query failed: ${error.message}`);
  }

  for (const row of data ?? []) {
    if (row && typeof row.key === 'string') {
      values.set(row.key, row.value);
      const iso = validDate(row.updated_at);
      if (iso) updatedAtByKey.set(row.key, iso);
    }
  }

  return { values, updatedAtByKey };
}

export default async function handler(
  req: VercelLikeRequest,
  res: VercelLikeResponse
): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.setHeader('Allow', 'GET, HEAD');
    sendResponse(res, 405, 'Method Not Allowed');
    return;
  }

  try {
    const { values, updatedAtByKey } = await fetchStoreStateFromSupabase();

    const settings =
      (values.get('arcmarket_site_settings') as Record<string, unknown> | undefined) ?? {};
    const storeName =
      typeof settings.storeName === 'string' && settings.storeName.trim()
        ? settings.storeName.trim()
        : 'Gladyns Marketplace';
    const fcfaRate =
      typeof settings.fcfaRate === 'number' && settings.fcfaRate > 0 ? settings.fcfaRate : 600;

    const customProducts = Array.isArray(values.get('arcmarket_custom_products'))
      ? (values.get('arcmarket_custom_products') as Array<Record<string, unknown>>)
      : [];
    const deletedIds = new Set<string>(
      Array.isArray(values.get('arcmarket_deleted_product_ids'))
        ? (values.get('arcmarket_deleted_product_ids') as string[])
        : []
    );
    const productOverrides =
      (values.get('arcmarket_product_overrides') as
        | Record<string, Record<string, unknown>>
        | undefined) ?? {};
    const stockOverrides =
      (values.get('arcmarket_stock_overrides') as Record<string, boolean> | undefined) ?? {};
    const stockQuantities =
      (values.get('arcmarket_stock_quantities') as Record<string, number> | undefined) ?? {};

    const rawBrands = Array.isArray(values.get('arcmarket_brands'))
      ? (values.get('arcmarket_brands') as Array<Record<string, unknown>>)
      : (BRANDS as unknown as Array<Record<string, unknown>>);
    const rawCategories = Array.isArray(values.get('arcmarket_categories'))
      ? (values.get('arcmarket_categories') as Array<Record<string, unknown>>)
      : (CATEGORIES as unknown as Array<Record<string, unknown>>);

    const catalogLastmod =
      updatedAtByKey.get('arcmarket_custom_products') ||
      updatedAtByKey.get('arcmarket_product_overrides') ||
      null;
    const categoryLastmod = updatedAtByKey.get('arcmarket_categories') || catalogLastmod;
    const brandLastmod = updatedAtByKey.get('arcmarket_brands') || catalogLastmod;

    const urls = new Map<string, SitemapEntry>();

    // 1. Static storefront pages
    for (const page of STATIC_PAGES) {
      addUrl(urls, `${SITE_URL}${page.path}`, {
        lastmod: page.path === '/' ? catalogLastmod : null,
        changefreq: page.changefreq,
        priority: page.priority,
      });
    }

    // 2. Collect live products first so we only include populated categories, subcategories, and brands
    const rawPool: Array<Record<string, unknown>> = [
      ...customProducts,
      ...(PRODUCTS as unknown as Array<Record<string, unknown>>),
      ...(UNAVAILABLE_PRODUCTS as unknown as Array<Record<string, unknown>>),
    ];

    const seenProductIds = new Set<string>();
    const populatedCatSlugs = new Set<string>();
    const populatedSubKeys = new Set<string>();
    const populatedBrandNames = new Set<string>();
    const populatedBrandCatPairs = new Map<string, { brand: string; catSlug: string }>();
    const productEntries: Array<{ url: string; entry: SitemapEntry }> = [];

    for (const raw of rawPool) {
      const id = String(raw.id || '').trim();
      if (!id || seenProductIds.has(id) || deletedIds.has(id)) continue;
      seenProductIds.add(id);

      const merged = productOverrides[id] ? { ...raw, ...productOverrides[id] } : raw;
      const stockQty =
        typeof stockQuantities[id] === 'number'
          ? stockQuantities[id]
          : Number(merged.stockCount ?? 0);
      const inStock =
        typeof stockOverrides[id] === 'boolean'
          ? stockOverrides[id] && stockQty > 0
          : Boolean(merged.inStock) && stockQty > 0;

      const name = String(merged.name || 'Product').trim();
      const rawBrand = String(merged.brand || '').trim();
      const brand = /^(no brand|unbranded|generic|none|n\/a)$/i.test(rawBrand) ? '' : rawBrand;
      const catSlug = String(merged.category || '').trim().toLowerCase();
      const subSlug = String(merged.subCategory || '').trim().toLowerCase();
      const subName = String(merged.subCategoryName || '').trim().toLowerCase();

      if (catSlug) populatedCatSlugs.add(catSlug);
      if (catSlug && subSlug) populatedSubKeys.add(`${catSlug}::${subSlug}`);
      if (catSlug && subName) populatedSubKeys.add(`${catSlug}::${subName}`);
      if (brand) populatedBrandNames.add(brand.toLowerCase());
      if (brand && catSlug) {
        const pairKey = `${brand.toLowerCase()}::${catSlug}`;
        if (!populatedBrandCatPairs.has(pairKey)) {
          populatedBrandCatPairs.set(pairKey, { brand, catSlug });
        }
      }

      const priceXof = Math.round((Number(merged.price) || 0) * fcfaRate);
      const image = toAbsoluteImageUrl(String(merged.image || ''));
      const cleanTitle =
        brand && !name.toLowerCase().startsWith(brand.toLowerCase())
          ? `${brand} ${name}`
          : name;
      const caption = String(
        merged.shortDesc || merged.keySpec || `${cleanTitle} at ${storeName}`
      ).trim();
      const lastmod =
        validDate(merged.updatedAt || merged.createdAt) || catalogLastmod;

      const seoSlug = buildProductSeoSlug({ id, name, brand });
      productEntries.push({
        url: `${SITE_URL}/product/${encodeURIComponent(seoSlug)}`,
        entry: {
          lastmod,
          changefreq: inStock ? 'daily' : 'weekly',
          priority: inStock ? '0.9' : '0.5',
          image: {
            loc: image,
            title: `${cleanTitle} (${formatFcfa(priceXof)})`,
            caption,
          },
        },
      });
    }

    // 3. Populated Category & Sub-Category pages only (prevents 0-product thin pages in Google)
    for (const c of rawCategories) {
      const slug = String(c.slug || '').trim();
      const name = String(c.name || slug).trim();
      if (!slug || !populatedCatSlugs.has(slug.toLowerCase())) continue;

      const catImage = toAbsoluteImageUrl(String(c.image || ''));
      addUrl(urls, `${SITE_URL}/category/${encodeURIComponent(slug)}`, {
        lastmod: categoryLastmod,
        changefreq: 'daily',
        priority: '0.85',
        image: {
          loc: catImage,
          title: `${name} — ${storeName}`,
        },
      });

      const subs = Array.isArray(c.subCategories)
        ? (c.subCategories as Array<Record<string, unknown>>)
        : [];
      for (const s of subs) {
        const subSlug = String(s?.slug || '').trim();
        const subName = String(s?.name || subSlug).trim();
        if (!subSlug) continue;
        const hasSubProducts =
          populatedSubKeys.has(`${slug.toLowerCase()}::${subSlug.toLowerCase()}`) ||
          populatedSubKeys.has(`${slug.toLowerCase()}::${subName.toLowerCase()}`);
        if (!hasSubProducts) continue;
        const subImage = s?.image ? toAbsoluteImageUrl(String(s.image)) : catImage;
        addUrl(
          urls,
          `${SITE_URL}/category/${encodeURIComponent(slug)}/${encodeURIComponent(subSlug)}`,
          {
            lastmod: categoryLastmod,
            changefreq: 'daily',
            priority: '0.8',
            image: {
              loc: subImage,
              title: `${subName} · ${name} — ${storeName}`,
            },
          }
        );
      }
    }

    // 4. Populated Brand pages + Brand+Category intersection pages
    for (const b of rawBrands) {
      const name = String(b.name || '').trim();
      if (!name || !populatedBrandNames.has(name.toLowerCase())) continue;
      addUrl(urls, `${SITE_URL}/brand/${encodeURIComponent(name)}`, {
        lastmod: brandLastmod,
        changefreq: 'weekly',
        priority: '0.8',
      });
    }

    for (const pair of populatedBrandCatPairs.values()) {
      addUrl(
        urls,
        `${SITE_URL}/brand/${encodeURIComponent(pair.brand)}/${encodeURIComponent(pair.catSlug)}`,
        {
          lastmod: catalogLastmod,
          changefreq: 'daily',
          priority: '0.82',
        }
      );
    }

    // 4b. Local Abidjan / Côte d'Ivoire Delivery Zones, Bilingual Buying Guides & Budget Deal Tiers
    for (const z of LOCAL_DELIVERY_ZONES) {
      addUrl(urls, `${SITE_URL}/delivery/${z.slug}`, {
        lastmod: catalogLastmod,
        changefreq: 'weekly',
        priority: '0.82',
      });
    }
    for (const g of SEO_BUYING_GUIDES) {
      addUrl(urls, `${SITE_URL}/guides/${g.slug}`, {
        lastmod: catalogLastmod,
        changefreq: 'weekly',
        priority: '0.82',
      });
    }
    for (const d of BUDGET_DEAL_TIERS) {
      addUrl(urls, `${SITE_URL}/deals/${d.slug}`, {
        lastmod: catalogLastmod,
        changefreq: 'daily',
        priority: '0.85',
      });
    }

    // 5. Add all live Product pages
    let includedProducts = 0;
    for (const item of productEntries) {
      addUrl(urls, item.url, item.entry);
      includedProducts++;
    }

    // 5. Build XML
    const xmlLines = [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ];

    for (const [url, info] of urls.entries()) {
      xmlLines.push('  <url>');
      xmlLines.push(`    <loc>${escapeXml(url)}</loc>`);
      if (info.lastmod) {
        xmlLines.push(`    <lastmod>${escapeXml(info.lastmod)}</lastmod>`);
      }
      if (info.changefreq) {
        xmlLines.push(`    <changefreq>${escapeXml(info.changefreq)}</changefreq>`);
      }
      if (info.priority) {
        xmlLines.push(`    <priority>${escapeXml(info.priority)}</priority>`);
      }
      if (info.image) {
        xmlLines.push('    <image:image>');
        xmlLines.push(`      <image:loc>${escapeXml(info.image.loc)}</image:loc>`);
        if (info.image.title) {
          xmlLines.push(`      <image:title>${escapeXml(info.image.title)}</image:title>`);
        }
        if (info.image.caption) {
          xmlLines.push(`      <image:caption>${escapeXml(info.image.caption)}</image:caption>`);
        }
        xmlLines.push('    </image:image>');
      }
      xmlLines.push('  </url>');
    }

    xmlLines.push('</urlset>');
    const xml = xmlLines.join('\n');

    res.setHeader('Content-Type', 'application/xml; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.setHeader('X-Sitemap-Product-Count', String(includedProducts));
    res.setHeader('X-Sitemap-URL-Count', String(urls.size));

    if (req.method === 'HEAD') {
      sendResponse(res, 200);
      return;
    }

    sendResponse(res, 200, xml);
  } catch (error) {
    console.error('[api/sitemap] Generation failed:', error);
    sendResponse(res, 500, 'Unable to generate sitemap');
  }
}
