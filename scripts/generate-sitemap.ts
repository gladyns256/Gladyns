import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@supabase/supabase-js';
import { BRANDS, CATEGORIES, PRODUCTS, UNAVAILABLE_PRODUCTS } from '../src/data/marketplace.js';

const BASE_URL = (process.env.SITE_BASE_URL || 'https://www.gladyns.store').replace(/\/+$/, '');
const SUPABASE_URL = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ''
).trim();
const SUPABASE_KEY = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
  ''
).trim();
const STATE_TABLE = 'gladyns_store_state';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function toAbsoluteImageUrl(raw: string): string {
  const trimmed = (raw || '').trim();
  if (!trimmed) return `${BASE_URL}/icon-512.png`;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${BASE_URL}${trimmed}`;
  return `${BASE_URL}/${trimmed}`;
}

function formatFcfa(amount: number): string {
  return `${Math.round(amount)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, ' ')} FCFA`;
}

async function fetchSupabaseState(): Promise<Map<string, unknown>> {
  const map = new Map<string, unknown>();
  if (!SUPABASE_URL || !SUPABASE_KEY) {
    console.warn('⚠️  Supabase env vars missing; falling back to local catalog data.');
    return map;
  }

  const client = createClient(SUPABASE_URL, SUPABASE_KEY, {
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

  const { data, error } = await client
    .from(STATE_TABLE)
    .select('key, value')
    .in('key', keys);

  if (error) {
    console.warn(`⚠️  Could not read Supabase (${error.message}); falling back to local catalog.`);
    return map;
  }

  for (const row of data ?? []) {
    if (row && typeof row.key === 'string') {
      map.set(row.key, row.value);
    }
  }
  return map;
}

async function checkVercelEndpoint(url: string): Promise<{ ok: boolean; status: number; bytes: number }> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Gladyns-Sitemap-Verifier/1.0' },
    });
    const text = await res.text();
    return { ok: res.ok, status: res.status, bytes: Buffer.byteLength(text, 'utf8') };
  } catch {
    return { ok: false, status: 0, bytes: 0 };
  }
}

async function main() {
  console.log('🔍 Scanning live Gladyns catalog on Supabase...');
  const state = await fetchSupabaseState();

  const settings = (state.get('arcmarket_site_settings') as Record<string, unknown> | undefined) ?? {};
  const storeName =
    typeof settings.storeName === 'string' && settings.storeName.trim()
      ? settings.storeName.trim()
      : 'Gladyns Marketplace';
  const fcfaRate =
    typeof settings.fcfaRate === 'number' && settings.fcfaRate > 0 ? settings.fcfaRate : 600;

  const customProducts = Array.isArray(state.get('arcmarket_custom_products'))
    ? (state.get('arcmarket_custom_products') as Array<Record<string, unknown>>)
    : [];
  const deletedIds = new Set<string>(
    Array.isArray(state.get('arcmarket_deleted_product_ids'))
      ? (state.get('arcmarket_deleted_product_ids') as string[])
      : []
  );
  const productOverrides =
    (state.get('arcmarket_product_overrides') as Record<string, Record<string, unknown>> | undefined) ??
    {};
  const stockOverrides =
    (state.get('arcmarket_stock_overrides') as Record<string, boolean> | undefined) ?? {};
  const stockQuantities =
    (state.get('arcmarket_stock_quantities') as Record<string, number> | undefined) ?? {};

  const rawBrands = Array.isArray(state.get('arcmarket_brands'))
    ? (state.get('arcmarket_brands') as Array<Record<string, unknown>>)
    : (BRANDS as unknown as Array<Record<string, unknown>>);
  const rawCategories = Array.isArray(state.get('arcmarket_categories'))
    ? (state.get('arcmarket_categories') as Array<Record<string, unknown>>)
    : (CATEGORIES as unknown as Array<Record<string, unknown>>);

  const rawPool: Array<Record<string, unknown>> = [
    ...customProducts,
    ...(PRODUCTS as unknown as Array<Record<string, unknown>>),
    ...(UNAVAILABLE_PRODUCTS as unknown as Array<Record<string, unknown>>),
  ];

  const seenIds = new Set<string>();
  const products: Array<{
    id: string;
    name: string;
    brand: string;
    priceXof: number;
    inStock: boolean;
    image: string;
    shortDesc: string;
    url: string;
  }> = [];

  for (const raw of rawPool) {
    const id = String(raw.id || '').trim();
    if (!id || seenIds.has(id) || deletedIds.has(id)) continue;
    seenIds.add(id);

    const merged = productOverrides[id] ? { ...raw, ...productOverrides[id] } : raw;
    const stockQty =
      typeof stockQuantities[id] === 'number'
        ? stockQuantities[id]
        : Number(merged.stockCount ?? 0);
    const inStock =
      typeof stockOverrides[id] === 'boolean'
        ? stockOverrides[id] && stockQty > 0
        : Boolean(merged.inStock) && stockQty > 0;

    products.push({
      id,
      name: String(merged.name || 'Product').trim(),
      brand: String(merged.brand || 'Official Brand').trim(),
      priceXof: Math.round((Number(merged.price) || 0) * fcfaRate),
      inStock,
      image: toAbsoluteImageUrl(String(merged.image || '')),
      shortDesc: String(merged.shortDesc || merged.keySpec || '').trim(),
      url: `${BASE_URL}/product/${encodeURIComponent(id)}`,
    });
  }

  const today = new Date().toISOString().slice(0, 10);
  const staticEntries = [
    { loc: `${BASE_URL}/`, priority: '1.0', changefreq: 'daily' },
    { loc: `${BASE_URL}/hot-deals`, priority: '0.9', changefreq: 'daily' },
    { loc: `${BASE_URL}/new-arrivals`, priority: '0.9', changefreq: 'daily' },
    { loc: `${BASE_URL}/for-you`, priority: '0.85', changefreq: 'daily' },
    { loc: `${BASE_URL}/categories`, priority: '0.85', changefreq: 'daily' },
    { loc: `${BASE_URL}/brands`, priority: '0.85', changefreq: 'weekly' },
    { loc: `${BASE_URL}/location`, priority: '0.8', changefreq: 'monthly' },
    { loc: `${BASE_URL}/about`, priority: '0.7', changefreq: 'monthly' },
    { loc: `${BASE_URL}/terms`, priority: '0.4', changefreq: 'yearly' },
    { loc: `${BASE_URL}/refund-policy`, priority: '0.4', changefreq: 'yearly' },
  ];

  const subCategoryBlocks: string[] = [];
  const categoryBlocks: string[] = [];

  for (const c of rawCategories) {
    const slug = String(c.slug || '').trim();
    const name = String(c.name || slug).trim();
    if (!slug) continue;
    const catImage = toAbsoluteImageUrl(String(c.image || ''));
    categoryBlocks.push(
      `  <url>\n` +
        `    <loc>${escapeXml(`${BASE_URL}/category/${encodeURIComponent(slug)}`)}</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `    <changefreq>daily</changefreq>\n` +
        `    <priority>0.85</priority>\n` +
        `    <image:image>\n` +
        `      <image:loc>${escapeXml(catImage)}</image:loc>\n` +
        `      <image:title>${escapeXml(`${name} — ${storeName}`)}</image:title>\n` +
        `    </image:image>\n` +
        `  </url>`
    );

    const subs = Array.isArray(c.subCategories)
      ? (c.subCategories as Array<Record<string, unknown>>)
      : [];
    for (const s of subs) {
      const subSlug = String(s?.slug || '').trim();
      const subName = String(s?.name || subSlug).trim();
      if (!subSlug) continue;
      const subImage = s?.image ? toAbsoluteImageUrl(String(s.image)) : catImage;
      subCategoryBlocks.push(
        `  <url>\n` +
          `    <loc>${escapeXml(
            `${BASE_URL}/category/${encodeURIComponent(slug)}/${encodeURIComponent(subSlug)}`
          )}</loc>\n` +
          `    <lastmod>${today}</lastmod>\n` +
          `    <changefreq>daily</changefreq>\n` +
          `    <priority>0.8</priority>\n` +
          `    <image:image>\n` +
          `      <image:loc>${escapeXml(subImage)}</image:loc>\n` +
          `      <image:title>${escapeXml(`${subName} · ${name} — ${storeName}`)}</image:title>\n` +
          `    </image:image>\n` +
          `  </url>`
      );
    }
  }

  const brandBlocks = rawBrands
    .map((b) => String(b.name || '').trim())
    .filter(Boolean)
    .map(
      (name) =>
        `  <url>\n` +
        `    <loc>${escapeXml(`${BASE_URL}/brand/${encodeURIComponent(name)}`)}</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `    <changefreq>weekly</changefreq>\n` +
        `    <priority>0.8</priority>\n` +
        `  </url>`
    );

  const productBlocks = products.map(
    (p) =>
      `  <url>\n` +
      `    <loc>${escapeXml(p.url)}</loc>\n` +
      `    <lastmod>${today}</lastmod>\n` +
      `    <changefreq>daily</changefreq>\n` +
      `    <priority>${p.inStock ? '0.9' : '0.6'}</priority>\n` +
      `    <image:image>\n` +
      `      <image:loc>${escapeXml(p.image)}</image:loc>\n` +
      `      <image:title>${escapeXml(`${p.brand} ${p.name} (${formatFcfa(p.priceXof)})`)}</image:title>\n` +
      `      <image:caption>${escapeXml(p.shortDesc || `${p.brand} ${p.name} at ${storeName}`)}</image:caption>\n` +
      `    </image:image>\n` +
      `  </url>`
  );

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">',
    ...staticEntries.map(
      (u) =>
        `  <url>\n` +
        `    <loc>${escapeXml(u.loc)}</loc>\n` +
        `    <lastmod>${today}</lastmod>\n` +
        `    <changefreq>${u.changefreq}</changefreq>\n` +
        `    <priority>${u.priority}</priority>\n` +
        `  </url>`
    ),
    ...categoryBlocks,
    ...subCategoryBlocks,
    ...brandBlocks,
    ...productBlocks,
    '</urlset>',
  ].join('\n');

  const outDir = path.resolve(process.cwd(), 'artifacts');
  fs.mkdirSync(outDir, { recursive: true });
  const outPath = path.join(outDir, 'sitemap-preview.xml');
  fs.writeFileSync(outPath, xml, 'utf8');

  const totalUrls =
    staticEntries.length +
    categoryBlocks.length +
    subCategoryBlocks.length +
    brandBlocks.length +
    productBlocks.length;
  const inStockCount = products.filter((p) => p.inStock).length;
  const missingImages = products.filter((p) => p.image.endsWith('/icon-512.png'));

  console.log('\n✅ Supabase Sitemap Generated & Reviewed');
  console.log('────────────────────────────────────────────');
  console.log(`  Store:          ${storeName}`);
  console.log(`  Base URL:       ${BASE_URL}`);
  console.log(`  Total URLs:     ${totalUrls}`);
  console.log(`  Products:       ${products.length} (${inStockCount} in stock, ${products.length - inStockCount} out of stock)`);
  console.log(`  Categories:     ${categoryBlocks.length}`);
  console.log(`  Sub-Categories: ${subCategoryBlocks.length}`);
  console.log(`  Brands:         ${brandBlocks.length}`);
  console.log(`  Preview File:   ${outPath}`);
  if (missingImages.length > 0) {
    console.log(`  ⚠️  Products using fallback icon: ${missingImages.length}`);
  } else {
    console.log('  Images:         All products have valid image URLs');
  }

  console.log('\n🌐 Checking live Vercel endpoints...');
  const [liveSitemap, liveFeed] = await Promise.all([
    checkVercelEndpoint(`${BASE_URL}/sitemap.xml`),
    checkVercelEndpoint(`${BASE_URL}/api/google-merchant-feed.xml`),
  ]);

  console.log(
    `  /sitemap.xml                  -> ${liveSitemap.ok ? 'OK' : 'NOT LIVE YET'} (HTTP ${liveSitemap.status}, ${liveSitemap.bytes} bytes)`
  );
  console.log(
    `  /api/google-merchant-feed.xml -> ${liveFeed.ok ? 'OK' : 'NOT LIVE YET'} (HTTP ${liveFeed.status}, ${liveFeed.bytes} bytes)`
  );
  console.log(`  Live JSON Review:             -> ${BASE_URL}/api/sitemap/review`);
  console.log('────────────────────────────────────────────\n');
}

main().catch((err) => {
  console.error('❌ Sitemap generator failed:', err);
  process.exit(1);
});
