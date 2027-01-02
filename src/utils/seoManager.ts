import { CATEGORIES } from '../data/marketplace';
import { AppView, BrandName, CategoryInfo, CategorySlug, Product, SiteSettings } from '../types/marketplace';
import {
  formatFCFA,
  formatPolicyDuration,
  loadManagedCategories,
  normalizePolicyUnit,
  policyDurationToDays,
  toFCFA,
} from './marketplaceStorage';
import { VIEW_PAGE_TITLES } from './urlRouting';
import { resolveCloudinaryAsset } from './cloudinaryAssets';
import { buildProductSeoPath } from './productSlug';

const JSON_LD_SCRIPT_ID = 'gladyns-seo-jsonld';

const PRIVATE_NOINDEX_VIEWS = new Set<AppView>([
  'login',
  'register',
  'profile',
  'orders',
  'checkout',
  'wishlist',
  'admin',
]);

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  if (typeof document === 'undefined') return;
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!tag) {
    tag = document.createElement('meta');
    tag.setAttribute(attr, key);
    document.head.appendChild(tag);
  }
  tag.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  if (typeof document === 'undefined') return;
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

function upsertJsonLd(schemas: Record<string, unknown>[]): void {
  if (typeof document === 'undefined') return;
  let script = document.getElementById(JSON_LD_SCRIPT_ID) as HTMLScriptElement | null;
  if (!script) {
    script = document.createElement('script');
    script.id = JSON_LD_SCRIPT_ID;
    script.type = 'application/ld+json';
    document.head.appendChild(script);
  }
  script.textContent = JSON.stringify(
    schemas.length === 1 ? schemas[0] : { '@context': 'https://schema.org', '@graph': schemas }
  );
}

function toAbsoluteUrl(pathOrUrl: string): string {
  const mapped = resolveCloudinaryAsset(pathOrUrl);
  if (/^https?:\/\//i.test(mapped)) return mapped;
  if (typeof window === 'undefined') return mapped;
  if (!mapped || mapped.startsWith('data:')) {
    return resolveCloudinaryAsset('/src/assets/images/hero_keyboard_mouse_1794782506971.jpg');
  }
  const normalized = mapped.startsWith('/') ? mapped : `/${mapped}`;
  return `${window.location.origin}${normalized}`;
}

function toSocialOgImageUrl(rawUrl: string): string {
  const abs = toAbsoluteUrl(rawUrl);
  if (abs.includes('res.cloudinary.com/') && abs.includes('/image/upload/')) {
    const cleaned = abs
      .replace(/\/image\/upload\/(?:[^/]+,[^/]+\/)?/, '/image/upload/')
      .replace(/\.(webp|png|avif|gif|heic)(\?.*)?$/i, '.jpg');
    return cleaned.replace(
      '/image/upload/',
      '/image/upload/c_limit,w_1080,h_1080,e_sharpen:30,f_jpg,q_85/'
    );
  }
  return abs;
}

export interface StorefrontSeoInput {
  view: AppView;
  siteSettings: SiteSettings;
  categories?: CategoryInfo[];
  selectedProduct?: Product;
  selectedBrand?: BrandName;
  selectedCategory?: 'all' | CategorySlug;
  selectedSubCategory?: 'all' | string;
}

/**
 * Synchronizes document title, SEO meta tags, Open Graph, Twitter Cards, canonical URL,
 * robots directives, and Schema.org JSON-LD structured data for the active storefront view.
 */
export function syncStorefrontSeo({
  view,
  siteSettings,
  categories,
  selectedProduct,
  selectedBrand,
  selectedCategory = 'all',
  selectedSubCategory = 'all',
}: StorefrontSeoInput): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const storeName = (siteSettings.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const city = siteSettings.city || 'Abidjan';
  const country = siteSettings.country || "Côte d'Ivoire";
  const fcfaRate = siteSettings.fcfaRate || 600;
  const origin = window.location.origin.replace(/^https?:\/\/www\.gladyns\.store$/i, 'https://gladyns.store');
  const canonicalUrl =
    view === 'product-detail' && selectedProduct
      ? `${origin}${buildProductSeoPath(selectedProduct)}`
      : `${origin}${window.location.pathname}${window.location.search}`;
  const defaultImage = toAbsoluteUrl('/src/assets/images/hero_keyboard_mouse_1794782506971.jpg');

  let title = `${storeName} — Multi-Category Tech, Home & Lifestyle in ${city}`;
  let description =
    siteSettings.storeTagline ||
    `Shop verified official brand stores across laptops, studio audio, smartphones, smart home living, watches, and storage gear on ${storeName} in ${city}, ${country}.`;
  let keywords = `${storeName}, ${city} online shopping, ${country} tech store, Apple, Samsung, HP, JBL, Sony, Lenovo, Cash on Delivery, Wave, Orange Money`;
  let ogType = 'website';
  let ogImage = defaultImage;

  const schemas: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: storeName,
      url: origin,
      image: defaultImage,
      telephone: siteSettings.whatsappPhone || siteSettings.supportPhone || undefined,
      email: siteSettings.supportEmail || undefined,
      priceRange: 'FCFA',
      sameAs: [
        'https://www.trustpilot.com/review/gladyns.store',
        ...(siteSettings.socialLinks || [])
          .filter((s) => s.active && s.url && /^https?:\/\//i.test(s.url))
          .map((s) => s.url.trim()),
      ],
      address: {
        '@type': 'PostalAddress',
        streetAddress: siteSettings.locationAddress || 'Adjamé Mirador, Abidjan, Côte d’Ivoire',
        addressLocality: city,
        addressCountry: country,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: storeName,
      url: origin,
      potentialAction: {
        '@type': 'SearchAction',
        target: `${origin}/search?q={search_term_string}`,
        'query-input': 'required name=search_term_string',
      },
    },
  ];

  if (view === 'product-detail' && selectedProduct) {
    const fcfaPrice = toFCFA(selectedProduct.price, fcfaRate);
    const formattedPrice = formatFCFA(selectedProduct.price, fcfaRate);
    title = `${selectedProduct.name} (${formattedPrice}) — ${storeName}`;
    description = `${selectedProduct.brand} ${selectedProduct.name} — ${selectedProduct.keySpec}. ${selectedProduct.shortDesc} Available on ${storeName} in ${city} with fast local delivery.`;
    keywords = `${selectedProduct.name}, ${selectedProduct.brand}, ${selectedProduct.categoryName}, buy ${selectedProduct.name} ${city}, ${storeName}`;
    ogType = 'product';
    ogImage = toAbsoluteUrl(selectedProduct.image);

    const refundDays = siteSettings.refundPolicyDays ?? 14;
    const refundUnit = normalizePolicyUnit(siteSettings.refundPolicyUnit, 'days');
    const refundTotalDays = policyDurationToDays(refundDays, refundUnit);
    const warrantyMonths = siteSettings.warrantyMonths ?? 12;
    const warrantyUnit = normalizePolicyUnit(siteSettings.warrantyUnit, 'months');
    const refundHyphenLower = formatPolicyDuration(refundDays, refundUnit, {
      hyphenated: true,
      lowercase: true,
    });
    const warrantyHyphenLower = formatPolicyDuration(warrantyMonths, warrantyUnit, {
      hyphenated: true,
      lowercase: true,
    });
    const deliveryXof = toFCFA(siteSettings.standardDeliveryFeeUsd ?? 12, fcfaRate);
    const freeOverXof = toFCFA(siteSettings.freeDeliveryThresholdUsd ?? 150, fcfaRate);

    const productSchema: Record<string, unknown> = {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: selectedProduct.name,
      image: [
        toAbsoluteUrl(selectedProduct.image),
        ...(selectedProduct.gallery || []).map(toAbsoluteUrl),
      ].filter((v, i, a) => a.indexOf(v) === i),
      description: selectedProduct.shortDesc || selectedProduct.keySpec,
      sku: selectedProduct.sku || selectedProduct.id,
      mpn: selectedProduct.sku || selectedProduct.id,
      brand: {
        '@type': 'Brand',
        name: selectedProduct.brand,
      },
      category: selectedProduct.categoryName,
      offers: {
        '@type': 'Offer',
        url: canonicalUrl,
        priceCurrency: 'XOF',
        price: fcfaPrice,
        availability:
          selectedProduct.inStock && selectedProduct.stockCount > 0
            ? 'https://schema.org/InStock'
            : 'https://schema.org/OutOfStock',
        itemCondition: 'https://schema.org/NewCondition',
        hasMerchantReturnPolicy: {
          '@type': 'MerchantReturnPolicy',
          applicableCountry: 'CI',
          returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
          merchantReturnDays: refundTotalDays,
          returnMethod: 'https://schema.org/ReturnInStore',
          returnFees: 'https://schema.org/FreeReturn',
        },
        shippingDetails: {
          '@type': 'OfferShippingDetails',
          shippingRate: {
            '@type': 'MonetaryAmount',
            value: freeOverXof > 0 && fcfaPrice >= freeOverXof ? 0 : deliveryXof,
            currency: 'XOF',
          },
          shippingDestination: {
            '@type': 'DefinedRegion',
            addressCountry: 'CI',
          },
        },
        seller: {
          '@type': 'Organization',
          name: storeName,
        },
      },
    };

    if (selectedProduct.reviewCount > 0 && selectedProduct.rating > 0) {
      productSchema.aggregateRating = {
        '@type': 'AggregateRating',
        ratingValue: selectedProduct.rating.toFixed(1),
        reviewCount: selectedProduct.reviewCount,
      };
    }

    schemas.push(productSchema);

    // Bilingual FAQPage Schema for Google Rich Results & AI Assistants
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: `Is ${selectedProduct.name} delivered quickly in Abidjan? / La livraison à Abidjan est-elle rapide ?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Yes — ${storeName} delivers ${selectedProduct.name} same-day across Abidjan (Cocody, Marcory, Plateau, Treichville, Yopougon, Bingerville) and nationwide in Côte d'Ivoire.`,
          },
        },
        {
          '@type': 'Question',
          name: `What warranty & return policy covers ${selectedProduct.name}? / Quelle garantie et retour ?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Every unit on ${storeName} includes a ${warrantyHyphenLower} official warranty and a ${refundHyphenLower} hassle-free exchange or refund guarantee. You can inspect packaging on delivery.`,
          },
        },
        {
          '@type': 'Question',
          name: `Can I pay by Wave, Orange Money, MTN MoMo, or Cash on Delivery?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: `Yes — pay on delivery in cash (FCFA), or via Wave, Orange Money, MTN MoMo, and Visa/Mastercard at checkout.`,
          },
        },
      ],
    });
    const breadcrumbItems: Record<string, unknown>[] = [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: selectedProduct.categoryName,
        item: `${origin}/category/${encodeURIComponent(selectedProduct.category)}`,
      },
    ];
    if (selectedProduct.subCategory && selectedProduct.subCategoryName) {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: selectedProduct.subCategoryName,
        item: `${origin}/category/${encodeURIComponent(selectedProduct.category)}/${encodeURIComponent(selectedProduct.subCategory)}`,
      });
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 4,
        name: selectedProduct.name,
        item: canonicalUrl,
      });
    } else {
      breadcrumbItems.push({
        '@type': 'ListItem',
        position: 3,
        name: selectedProduct.name,
        item: canonicalUrl,
      });
    }
    schemas.push({
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: breadcrumbItems,
    });
  } else if (view === 'brand-store' && selectedBrand) {
    title = `${selectedBrand} Official Store — ${storeName}`;
    description = `Explore authentic factory-sealed ${selectedBrand} products in ${city}, ${country} on ${storeName} with official warranty and express delivery.`;
    keywords = `${selectedBrand} ${city}, ${selectedBrand} ${country}, official ${selectedBrand} store, ${storeName}`;
  } else if (view === 'categories') {
    const liveCategories = categories && categories.length > 0 ? categories : loadManagedCategories();
    const cat =
      selectedCategory !== 'all'
        ? liveCategories.find((c) => c.slug === selectedCategory) ||
          CATEGORIES.find((c) => c.slug === selectedCategory)
        : null;
    const sub =
      cat && selectedSubCategory && selectedSubCategory !== 'all'
        ? (cat.subCategories ?? []).find((s) => s.slug === selectedSubCategory) || null
        : null;

    if (cat && sub) {
      title = `${sub.name} · ${cat.name} — ${storeName}`;
      description = `Shop verified ${sub.name} in ${cat.name} on ${storeName} in ${city}, ${country}. Official warranty, FCFA pricing & fast delivery.`;
      keywords = `${sub.name}, ${cat.name}, ${sub.name} ${city}, ${storeName}, ${country}`;
      if (sub.image || cat.image) {
        ogImage = toAbsoluteUrl(sub.image || cat.image);
      }
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          {
            '@type': 'ListItem',
            position: 2,
            name: cat.name,
            item: `${origin}/category/${encodeURIComponent(cat.slug)}`,
          },
          { '@type': 'ListItem', position: 3, name: sub.name, item: canonicalUrl },
        ],
      });
    } else if (cat) {
      title = `${cat.name} — ${storeName}`;
      description = `Browse ${cat.name} (${cat.subtitle}) on ${storeName} in ${city}, ${country}.`;
      keywords = `${cat.name}, ${cat.name} ${city}, ${storeName}, ${country}`;
      if (cat.image) {
        ogImage = toAbsoluteUrl(cat.image);
      }
      schemas.push({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Home', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: cat.name, item: canonicalUrl },
        ],
      });
    } else {
      title = `All Categories — ${storeName}`;
      description = `Browse all tech, audio, smartphones, watches, and home categories on ${storeName}.`;
    }
  } else if (view === 'hot-deals') {
    title = `Hot Deals & Flash Offers — ${storeName}`;
    description = `Save on verified flagship tech, audio, and lifestyle hardware with limited-time deals on ${storeName} in ${city}.`;
  } else if (view === 'new-arrivals') {
    title = `New Arrivals — ${storeName}`;
    description = `Discover the latest factory-sealed laptops, phones, audio gear, and smart devices just landed on ${storeName}.`;
  } else if (view === 'location') {
    title = `Our Locations & Pickup Hubs in ${city} — ${storeName}`;
    description = `Visit ${storeName} showrooms and express pickup hubs in ${city}, ${country}. View live map, hours, and directions.`;
  } else if (view === 'about') {
    title = `About Us — ${storeName}`;
    description = siteSettings.aboutSubtitle || `Learn about ${storeName}, ${city}'s trusted multi-category tech and lifestyle marketplace.`;
  } else if (view !== 'home' && VIEW_PAGE_TITLES[view]) {
    title = `${VIEW_PAGE_TITLES[view]} — ${storeName}`;
  }

  const robotsContent = PRIVATE_NOINDEX_VIEWS.has(view)
    ? 'noindex, nofollow'
    : 'index, follow, max-image-preview:large, max-snippet:-1';

  document.title = title;
  upsertMeta('name', 'description', description);
  upsertMeta('name', 'keywords', keywords);
  upsertMeta('name', 'robots', robotsContent);
  upsertMeta('property', 'og:site_name', storeName);
  upsertMeta('property', 'og:type', ogType);
  upsertMeta('property', 'og:title', title);
  upsertMeta('property', 'og:description', description);
  upsertMeta('property', 'og:url', canonicalUrl);
  const socialOgImage = toSocialOgImageUrl(ogImage);
  upsertMeta('property', 'og:image', socialOgImage);
  upsertMeta('property', 'og:image:secure_url', socialOgImage);
  upsertMeta('property', 'og:image:type', 'image/jpeg');
  upsertMeta('property', 'og:image:width', '1080');
  upsertMeta('property', 'og:image:height', '1080');
  upsertMeta('name', 'twitter:card', 'summary_large_image');
  upsertMeta('name', 'twitter:title', title);
  upsertMeta('name', 'twitter:description', description);
  upsertMeta('name', 'twitter:image', socialOgImage);
  upsertCanonical(canonicalUrl);
  upsertJsonLd(schemas);
}
