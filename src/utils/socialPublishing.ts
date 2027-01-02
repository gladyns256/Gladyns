import { Product, SiteSettings } from '../types/marketplace';
import { resolveCloudinaryAsset } from './cloudinaryAssets';
import { formatFCFA, isUnbrandedBrand } from './marketplaceStorage';
import { buildProductSeoPath } from './productSlug';

export interface FacebookStatusResult {
  ok: boolean;
  configured: boolean;
  pageId: string;
  pageName: string;
}

export interface FacebookPostResult {
  ok: boolean;
  pageName?: string;
  postId?: string;
  photoId?: string;
  postUrl?: string;
  error?: string;
}

export async function getFacebookAutoPostStatus(
  adminToken?: string
): Promise<FacebookStatusResult> {
  if (!adminToken) {
    return { ok: false, configured: false, pageId: '', pageName: 'Gladyns marketplace' };
  }
  try {
    const resp = await fetch('/api/admin/social/facebook/status', {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
    });
    const data = (await resp.json().catch(() => null)) as Partial<FacebookStatusResult> | null;
    if (!resp.ok || !data?.ok) {
      return { ok: false, configured: false, pageId: '', pageName: 'Gladyns marketplace' };
    }
    return {
      ok: true,
      configured: Boolean(data.configured),
      pageId: data.pageId || '',
      pageName: data.pageName || 'Gladyns marketplace',
    };
  } catch {
    return { ok: false, configured: false, pageId: '', pageName: 'Gladyns marketplace' };
  }
}

export async function publishProductToFacebook(
  product: Product,
  siteSettings: SiteSettings | undefined,
  adminToken?: string
): Promise<FacebookPostResult> {
  if (!adminToken) {
    return { ok: false, error: 'Admin session required to post to Facebook.' };
  }
  const fcfaRate = siteSettings?.fcfaRate ?? 600;
  const priceFormatted = formatFCFA(product.price, fcfaRate);
  const originalPriceFormatted =
    product.originalPrice && product.originalPrice > product.price
      ? formatFCFA(product.originalPrice, fcfaRate)
      : undefined;
  const discountPercent =
    product.discountPercent ||
    (product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0);

  try {
    const resp = await fetch('/api/admin/social/facebook/post', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        productId: product.id,
        name: product.name,
        brand: isUnbrandedBrand(product.brand) ? '' : product.brand,
        priceFormatted,
        originalPriceFormatted,
        discountPercent,
        keySpec: product.keySpec,
        shortDesc: product.shortDesc,
        imageUrl: resolveCloudinaryAsset(product.image),
        productUrl: `https://gladyns.store${buildProductSeoPath(product)}`,
        whatsappPhone: siteSettings?.whatsappPhone || '+2250500619923',
        storeName: siteSettings?.storeName || 'Gladyns Marketplace',
      }),
    });
    const data = (await resp.json().catch(() => null)) as FacebookPostResult | null;
    if (!resp.ok || !data?.ok) {
      return {
        ok: false,
        error: data?.error || `Facebook post failed (HTTP ${resp.status}).`,
      };
    }
    return data;
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error posting to Facebook.',
    };
  }
}

function loadCrossOriginImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const w of words) {
    const next = current ? `${current} ${w}` : w;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = w;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/**
 * Generates a crisp 1080x1920 vertical 9:16 WhatsApp Status poster with product photo,
 * bold FCFA price, discount badge, store branding & WhatsApp order number, copies the
 * ready caption to clipboard, and opens native Share Sheet (or downloads PNG on desktop).
 */
export async function shareProductWhatsAppStatus(
  product: Product,
  siteSettings?: SiteSettings
): Promise<{ ok: boolean; mode: 'shared' | 'downloaded'; message: string }> {
  const fcfaRate = siteSettings?.fcfaRate ?? 600;
  const storeName = (siteSettings?.storeName || 'Gladyns Marketplace').trim();
  const whatsappPhone = (siteSettings?.whatsappPhone || '+2250500619923').trim();
  const priceStr = formatFCFA(product.price, fcfaRate);
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const origStr = hasDiscount && product.originalPrice ? formatFCFA(product.originalPrice, fcfaRate) : '';
  const discountPct =
    product.discountPercent ||
    (hasDiscount && product.originalPrice
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0);
  const cleanBrand = isUnbrandedBrand(product.brand) ? '' : product.brand;
  const fullTitle =
    cleanBrand && !product.name.toLowerCase().startsWith(cleanBrand.toLowerCase())
      ? `${cleanBrand} ${product.name}`
      : product.name;
  const productUrl = `https://gladyns.store/product/${encodeURIComponent(product.id)}`;

  const caption = [
    discountPct > 0 ? `🔥 PROMO -${discountPct}% · ${fullTitle}` : `✨ ${fullTitle}`,
    `💰 ${priceStr}${origStr ? ` (au lieu de ${origStr})` : ''}`,
    `✅ Livraison rapide à Abidjan · Wave / Orange / MTN / Cash`,
    `🛒 ${productUrl}`,
    `📲 WhatsApp : ${whatsappPhone}`,
  ].join('\n');

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(caption);
    }
  } catch {
    // Clipboard optional
  }

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return { ok: false, mode: 'downloaded', message: 'Canvas unavailable on this browser.' };
  }

  // Studio Royal Blue gradient backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 1080, 1920);
  bgGrad.addColorStop(0, '#0B1F4D');
  bgGrad.addColorStop(0.55, '#1D4ED8');
  bgGrad.addColorStop(1, '#0F172A');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1080, 1920);

  // Top Store Branding Header
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 48px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(storeName.toUpperCase(), 540, 130);

  ctx.fillStyle = '#BFDBFE';
  ctx.font = '600 28px "DM Sans", Arial, sans-serif';
  ctx.fillText('ABIDJAN · LIVRAISON EXPRESS LE JOUR MÊME', 540, 178);

  // Crisp White Product Photo Frame (960x960 centered)
  const cardX = 60;
  const cardY = 230;
  const cardSize = 960;
  ctx.save();
  drawRoundedRect(ctx, cardX, cardY, cardSize, cardSize, 48);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();
  ctx.clip();

  const imgSrc = resolveCloudinaryAsset(product.image);
  const loadedImg = await loadCrossOriginImage(imgSrc);
  if (loadedImg && loadedImg.naturalWidth > 0) {
    const scale = Math.max(cardSize / loadedImg.naturalWidth, cardSize / loadedImg.naturalHeight);
    const drawW = loadedImg.naturalWidth * scale;
    const drawH = loadedImg.naturalHeight * scale;
    const dx = cardX + (cardSize - drawW) / 2;
    const dy = cardY + (cardSize - drawH) / 2;
    ctx.drawImage(loadedImg, dx, dy, drawW, drawH);
  }
  ctx.restore();

  // Red Discount Badge or Green NEW Badge on Photo
  if (discountPct > 0) {
    drawRoundedRect(ctx, cardX + 34, cardY + 34, 210, 74, 22);
    ctx.fillStyle = '#DC2626';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 38px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`-${discountPct}%`, cardX + 139, cardY + 84);
  } else if (product.isNewArrival) {
    drawRoundedRect(ctx, cardX + 34, cardY + 34, 190, 70, 22);
    ctx.fillStyle = '#16A34A';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 34px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('NEW', cardX + 129, cardY + 81);
  }

  // Subtle gladyns.store corner stamp on photo
  drawRoundedRect(ctx, cardX + cardSize - 290, cardY + cardSize - 78, 256, 52, 16);
  ctx.fillStyle = 'rgba(15, 23, 42, 0.72)';
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '700 26px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('gladyns.store', cardX + cardSize - 162, cardY + cardSize - 43);

  // Product Title below photo
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 50px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  const titleLines = wrapCanvasText(ctx, fullTitle, 940, 2);
  let cursorY = 1285;
  for (const line of titleLines) {
    ctx.fillText(line, 540, cursorY);
    cursorY += 62;
  }

  // Bold Price Card
  const priceBoxY = cursorY + 24;
  drawRoundedRect(ctx, 110, priceBoxY, 860, hasDiscount ? 195 : 155, 36);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill();

  ctx.fillStyle = '#1D4ED8';
  ctx.font = '900 76px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(priceStr, 540, priceBoxY + (hasDiscount ? 105 : 102));

  if (hasDiscount && origStr) {
    ctx.fillStyle = '#DC2626';
    ctx.font = '700 36px Arial, sans-serif';
    ctx.fillText(origStr, 540, priceBoxY + 158);
    const strikeW = ctx.measureText(origStr).width;
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(540 - strikeW / 2 - 6, priceBoxY + 146);
    ctx.lineTo(540 + strikeW / 2 + 6, priceBoxY + 146);
    ctx.stroke();
  }

  // Bottom WhatsApp & Payment Strip
  ctx.fillStyle = '#22C55E';
  drawRoundedRect(ctx, 140, 1690, 800, 92, 46);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '800 36px Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`WhatsApp : ${whatsappPhone}`, 540, 1749);

  ctx.fillStyle = '#CBD5E1';
  ctx.font = '600 28px Arial, sans-serif';
  ctx.fillText('Wave · Orange Money · MTN MoMo · Paiement à la livraison', 540, 1842);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 0.95)
  );
  if (!blob) {
    return { ok: false, mode: 'downloaded', message: 'Could not generate poster image.' };
  }

  const safeSlug = product.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 36);
  const fileName = `gladyns-status-${safeSlug || product.id}.png`;
  const file = new File([blob], fileName, { type: 'image/png' });

  // Prefer Native Mobile Share Sheet (opens WhatsApp Status directly on Android/iOS!)
  if (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [file] })
  ) {
    try {
      await navigator.share({
        title: fullTitle,
        text: caption,
        files: [file],
      });
      return {
        ok: true,
        mode: 'shared',
        message: 'WhatsApp Status poster opened in Share Sheet (caption copied!).',
      };
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return { ok: true, mode: 'shared', message: 'Share canceled (caption copied to clipboard).' };
      }
    }
  }

  // Fallback: Download crisp 9:16 PNG + caption already copied to clipboard
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);

  return {
    ok: true,
    mode: 'downloaded',
    message: '9:16 WhatsApp Status poster downloaded & caption copied — ready to upload to Status!',
  };
}

/**
 * 1-click safe helper for posting a product to personal Facebook Marketplace:
 * copies a ready-to-paste Abidjan listing description (title, FCFA price, specs,
 * delivery & WhatsApp), downloads the clean unwatermarked product photo, and opens
 * facebook.com/marketplace/create/item in a new tab.
 */
export async function prepareProductForFacebookMarketplace(
  product: Product,
  siteSettings?: SiteSettings
): Promise<{ ok: boolean; message: string }> {
  const fcfaRate = siteSettings?.fcfaRate ?? 600;
  const storeName = (siteSettings?.storeName || 'Gladyns Marketplace').trim();
  const whatsappPhone = (siteSettings?.whatsappPhone || '+2250500619923').trim();
  const priceFcfa = formatFCFA(product.price, fcfaRate);
  const hasDiscount = Boolean(product.originalPrice && product.originalPrice > product.price);
  const origStr =
    hasDiscount && product.originalPrice ? formatFCFA(product.originalPrice, fcfaRate) : '';
  const cleanBrand = isUnbrandedBrand(product.brand) ? '' : product.brand;
  const fullTitle =
    cleanBrand && !product.name.toLowerCase().startsWith(cleanBrand.toLowerCase())
      ? `${cleanBrand} ${product.name}`
      : product.name;
  const productUrl = `https://gladyns.store/product/${encodeURIComponent(product.id)}`;

  const specsLines = Array.isArray(product.specs)
    ? product.specs
        .filter((s) => s && s.label && s.value)
        .slice(0, 6)
        .map((s) => `• ${s.label}: ${s.value}`)
    : [];

  const listingText = [
    fullTitle,
    `Prix : ${priceFcfa}${origStr ? ` (au lieu de ${origStr})` : ''}`,
    `État : Neuf sous scellé`,
    '',
    ...(product.keySpec ? [product.keySpec] : []),
    ...(specsLines.length > 0 ? specsLines : []),
    '',
    `✅ Disponible en stock chez ${storeName} (Abidjan)`,
    `🚚 Livraison express le jour même : Cocody, Marcory, Plateau, Yopougon, Treichville, Adjamé, Abobo, Koumassi, Bingerville`,
    `💳 Paiement à la livraison (FCFA), Wave, Orange Money & MTN MoMo`,
    `📲 WhatsApp : ${whatsappPhone}`,
    `🛒 Commander sur le site : ${productUrl}`,
  ].join('\n');

  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(listingText);
    }
  } catch {
    // Clipboard permission optional
  }

  // Open Facebook Marketplace Create Item tab immediately (inside click gesture so popups aren't blocked)
  try {
    window.open('https://www.facebook.com/marketplace/create/item', '_blank', 'noopener,noreferrer');
  } catch {
    // Ignore popup errors
  }

  // Download the clean unwatermarked product photo automatically
  const cleanImgUrl = resolveCloudinaryAsset(product.image);
  let downloadedPhoto = false;
  if (cleanImgUrl && /^https?:\/\//i.test(cleanImgUrl)) {
    try {
      const resp = await fetch(cleanImgUrl, { mode: 'cors' });
      if (resp.ok) {
        const blob = await resp.blob();
        const ext = blob.type.includes('png')
          ? 'png'
          : blob.type.includes('webp')
            ? 'webp'
            : 'jpg';
        const safeSlug = product.name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '')
          .slice(0, 36);
        const dlUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = dlUrl;
        a.download = `gladyns-mp-${safeSlug || product.id}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.setTimeout(() => URL.revokeObjectURL(dlUrl), 5000);
        downloadedPhoto = true;
      }
    } catch {
      downloadedPhoto = false;
    }
  }

  return {
    ok: true,
    message: downloadedPhoto
      ? `Copied listing & downloaded photo for "${fullTitle}" (${priceFcfa}) — paste into Facebook Marketplace!`
      : `Copied listing for "${fullTitle}" (${priceFcfa}) and opened Facebook Marketplace!`,
  };
}

export interface IndexNowPingResult {
  ok: boolean;
  submittedCount: number;
  statusCode?: number;
  error?: string;
}

/**
 * Pings IndexNow (Bing, ChatGPT Search, DuckDuckGo, Yandex) via the Admin-authenticated
 * backend endpoint so new/updated products get indexed within hours.
 */
export async function pingIndexNow(
  adminToken: string | undefined,
  options: { urls?: string[]; submitAllSitemap?: boolean }
): Promise<IndexNowPingResult> {
  if (!adminToken) {
    return { ok: false, submittedCount: 0, error: 'Admin session required.' };
  }
  try {
    const resp = await fetch('/api/admin/seo/indexnow', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(options),
    });
    const data = (await resp.json().catch(() => null)) as Partial<IndexNowPingResult> | null;
    if (!resp.ok || !data?.ok) {
      return {
        ok: false,
        submittedCount: 0,
        statusCode: resp.status,
        error: data?.error || `IndexNow ping failed (HTTP ${resp.status}).`,
      };
    }
    return {
      ok: true,
      submittedCount: Number(data.submittedCount || 0),
      statusCode: data.statusCode,
    };
  } catch (err) {
    return {
      ok: false,
      submittedCount: 0,
      error: err instanceof Error ? err.message : 'Network error pinging IndexNow.',
    };
  }
}

export interface FbAutopilotLogEntry {
  id: string;
  productId: string;
  productName: string;
  priceFormatted: string;
  imageUrl: string;
  postId: string;
  postUrl: string;
  postedAt: number;
  dayKey: string;
  source: 'cron' | 'manual';
  format?: 'single' | 'carousel' | 'video';
  slideCount?: number;
}

export interface FbAutopilotState {
  enabled: boolean;
  postsPerDay: number;
  poolMode: 'all' | 'deals_new';
  captionStyle: 'fr' | 'bilingual';
  postFormat?: 'mix' | 'single' | 'carousel';
  recentProductIds: string[];
  dailyCounts: Record<string, number>;
  logs: FbAutopilotLogEntry[];
  lastRunAt?: number;
  lastError?: string;
}

export interface FbAutopilotStatusResponse {
  ok: boolean;
  configured: boolean;
  pageName: string;
  cronSecretConfigured: boolean;
  todayKey: string;
  todayCount: number;
  state: FbAutopilotState;
  error?: string;
}

export async function getFacebookAutopilotStatus(
  adminToken?: string
): Promise<FbAutopilotStatusResponse | null> {
  if (!adminToken) return null;
  try {
    const resp = await fetch('/api/admin/social/facebook/autopilot', {
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
    });
    const data = (await resp.json().catch(() => null)) as FbAutopilotStatusResponse | null;
    if (!resp.ok || !data?.ok) return null;
    return data;
  } catch {
    return null;
  }
}

export async function updateFacebookAutopilotSettings(
  adminToken: string | undefined,
  patch: Partial<
    Pick<FbAutopilotState, 'enabled' | 'postsPerDay' | 'poolMode' | 'captionStyle' | 'postFormat'>
  >
): Promise<{ ok: boolean; todayCount?: number; state?: FbAutopilotState; error?: string }> {
  if (!adminToken) return { ok: false, error: 'Admin session required.' };
  try {
    const resp = await fetch('/api/admin/social/facebook/autopilot', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    });
    const data = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      todayCount?: number;
      state?: FbAutopilotState;
      error?: string;
    } | null;
    if (!resp.ok || !data?.ok) {
      return { ok: false, error: data?.error || `Save failed (HTTP ${resp.status}).` };
    }
    return { ok: true, todayCount: data.todayCount, state: data.state };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error updating autopilot settings.',
    };
  }
}

export async function triggerFacebookAutopilotNow(
  adminToken?: string
): Promise<{
  ok: boolean;
  pageName?: string;
  posted?: FbAutopilotLogEntry;
  todayCount?: number;
  postsPerDay?: number;
  state?: FbAutopilotState;
  error?: string;
}> {
  if (!adminToken) return { ok: false, error: 'Admin session required.' };
  try {
    const resp = await fetch('/api/admin/social/facebook/autopilot/run-now', {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
    });
    const data = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      pageName?: string;
      posted?: FbAutopilotLogEntry;
      todayCount?: number;
      postsPerDay?: number;
      state?: FbAutopilotState;
      error?: string;
    } | null;
    if (!resp.ok || !data?.ok) {
      return { ok: false, error: data?.error || `Autopilot post failed (HTTP ${resp.status}).` };
    }
    return {
      ok: true,
      pageName: data.pageName,
      posted: data.posted,
      todayCount: data.todayCount,
      postsPerDay: data.postsPerDay,
      state: data.state,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error triggering autopilot post.',
    };
  }
}

export async function publishProductVideoToFacebook(params: {
  videoBlob: Blob;
  mimeType: string;
  title: string;
  description: string;
  adminToken?: string;
}): Promise<{ ok: boolean; videoId?: string; postUrl?: string; pageName?: string; error?: string }> {
  const { videoBlob, mimeType, title, description, adminToken } = params;
  if (!adminToken) return { ok: false, error: 'Admin session required to upload Facebook video.' };

  try {
    const videoBase64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Could not read video blob.'));
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.readAsDataURL(videoBlob);
    });

    const resp = await fetch('/api/admin/social/facebook/video', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        videoBase64,
        mimeType,
        title,
        description,
      }),
    });
    const data = (await resp.json().catch(() => null)) as {
      ok?: boolean;
      videoId?: string;
      postUrl?: string;
      pageName?: string;
      error?: string;
    } | null;
    if (!resp.ok || !data?.ok) {
      return { ok: false, error: data?.error || `Facebook video upload failed (HTTP ${resp.status}).` };
    }
    return {
      ok: true,
      videoId: data.videoId,
      postUrl: data.postUrl,
      pageName: data.pageName,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Network error uploading Facebook video.',
    };
  }
}
