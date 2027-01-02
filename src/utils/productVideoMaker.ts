import { Product, SiteSettings } from '../types/marketplace';
import { resolveCloudinaryAsset } from './cloudinaryAssets';
import { formatFCFA, isUnbrandedBrand } from './marketplaceStorage';
import { buildProductSeoPath } from './productSlug';

export interface GeneratedProductVideo {
  blob: Blob;
  objectUrl: string;
  mimeType: string;
  filename: string;
  title: string;
  caption: string;
  sizeBytes: number;
}

function easeOutCubic(t: number): number {
  const c = Math.max(0, Math.min(1, t));
  return 1 - Math.pow(1 - c, 3);
}

function clamp01(t: number): number {
  return Math.max(0, Math.min(1, t));
}

function loadCorsImage(url: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    const timer = window.setTimeout(() => resolve(null), 6000);
    img.onload = () => {
      window.clearTimeout(timer);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timer);
      resolve(null);
    };
    img.src = url;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (ctx.measureText(next).width <= maxWidth) {
      current = next;
    } else {
      if (current) lines.push(current);
      current = word;
      if (lines.length === maxLines - 1) break;
    }
  }
  if (current && lines.length < maxLines) lines.push(current);
  return lines;
}

function drawImageCover(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  zoom = 1,
  panX = 0,
  panY = 0
) {
  const imgRatio = img.naturalWidth / Math.max(1, img.naturalHeight);
  const boxRatio = w / Math.max(1, h);
  let drawW = w * zoom;
  let drawH = h * zoom;
  if (imgRatio > boxRatio) {
    drawH = h * zoom;
    drawW = drawH * imgRatio;
  } else {
    drawW = w * zoom;
    drawH = drawW / imgRatio;
  }
  const dx = x + (w - drawW) / 2 + panX;
  const dy = y + (h - drawH) / 2 + panY;
  ctx.drawImage(img, dx, dy, drawW, drawH);
}

function getSupportedVideoMimeTypes(): string[] {
  if (typeof MediaRecorder === 'undefined') return [];
  // Note: avc1.42E01E is Level 3.0 (max 720x576) and crashes MediaRecorder at 720x1280 on Chrome/Edge!
  // Always use Level 4.0 (avc1.42E028 / avc1.640028) or VP8/VP9 WebM, with automatic fallback.
  const candidates = [
    'video/mp4;codecs=avc1.42E028',
    'video/mp4;codecs=avc1.640028',
    'video/mp4',
    'video/webm;codecs=vp8',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  const supported: string[] = [];
  for (const mime of candidates) {
    try {
      if (MediaRecorder.isTypeSupported(mime)) {
        supported.push(mime);
      }
    } catch {
      // Ignore unsupported probe
    }
  }
  // Always append '' (browser default codec) as a final safe fallback
  supported.push('');
  return supported;
}

/**
 * Generates an animated 9:16 vertical HD (720x1280) Gladyns Marketplace promo video
 * directly in the browser (~7.5 seconds) ready for Facebook Video / Reels, WhatsApp Status, or TikTok.
 */
export async function generateAnimatedProductVideo(
  product: Product,
  siteSettings: SiteSettings | undefined,
  onProgress?: (percent: number) => void
): Promise<GeneratedProductVideo> {
  const candidateMimeTypes = getSupportedVideoMimeTypes();
  if (
    candidateMimeTypes.length === 0 ||
    typeof MediaRecorder === 'undefined' ||
    typeof HTMLCanvasElement === 'undefined'
  ) {
    throw new Error('This browser does not support in-browser video recording. Try Chrome or Edge.');
  }

  onProgress?.(5);

  const fcfaRate = siteSettings?.fcfaRate ?? 600;
  const storeName = (siteSettings?.storeName || 'Gladyns Marketplace').trim() || 'Gladyns Marketplace';
  const whatsappPhone = (siteSettings?.whatsappPhone || '+2250500619923').trim();
  const cleanBrand = isUnbrandedBrand(product.brand) ? '' : product.brand.trim();
  const fullTitle =
    cleanBrand && !product.name.toLowerCase().startsWith(cleanBrand.toLowerCase())
      ? `${cleanBrand} ${product.name}`
      : product.name;
  const priceLabel = formatFCFA(product.price, fcfaRate);
  const origLabel =
    product.originalPrice && product.originalPrice > product.price
      ? formatFCFA(product.originalPrice, fcfaRate)
      : '';
  const discountPct =
    product.discountPercent ||
    (product.originalPrice && product.originalPrice > product.price
      ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)
      : 0);
  const productUrl = `https://gladyns.store${buildProductSeoPath(product)}`;

  // Load up to 3 distinct product images
  const rawUrls = Array.from(
    new Set([product.image, ...(product.gallery || [])].filter(Boolean).map((u) => resolveCloudinaryAsset(u)))
  ).slice(0, 3);
  const loadedImgs = (await Promise.all(rawUrls.map((u) => loadCorsImage(u)))).filter(
    (img): img is HTMLImageElement => Boolean(img && img.naturalWidth > 0 && img.naturalHeight > 0)
  );
  const primaryImg = loadedImgs[0] || null;
  const secondImg = loadedImgs[1] || primaryImg;

  onProgress?.(15);

  const W = 720;
  const H = 1280;
  const DURATION_MS = 7500;
  const FPS = 30;

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  // Mount off-screen during recording so Chromium/Safari compositors always push frames reliably
  canvas.style.position = 'fixed';
  canvas.style.left = '-99999px';
  canvas.style.top = '0';
  canvas.style.width = '1px';
  canvas.style.height = '1px';
  canvas.style.opacity = '0';
  canvas.style.pointerEvents = 'none';
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) {
    canvas.remove();
    throw new Error('Canvas 2D context unavailable.');
  }

  const badgeText =
    discountPct > 0
      ? `-${discountPct}% PROMO`
      : product.isNewArrival
        ? 'NOUVEL ARRIVAGE'
        : 'EN STOCK · ABIDJAN';
  const badgeColor =
    discountPct > 0 ? '#DC2626' : product.isNewArrival ? '#16A34A' : '#1D4ED8';

  const specItems: string[] = [];
  if (product.keySpec) specItems.push(product.keySpec);
  for (const s of (product.specs || []).slice(0, 3)) {
    if (s?.label && s?.value && specItems.length < 3) {
      specItems.push(`${s.label}: ${s.value}`);
    }
  }
  if (specItems.length === 0) {
    specItems.push('Produit neuf & garanti officiel', 'Livraison express le jour même à Abidjan');
  }

  const drawFrame = (elapsedMs: number) => {
    const t = clamp01(elapsedMs / DURATION_MS);

    // 1. Animated Royal Blue Studio Background
    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, '#071538');
    grad.addColorStop(0.55, '#0F2A6B');
    grad.addColorStop(1, '#1D4ED8');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Subtle floating glow orbs
    const orbX = W * (0.2 + 0.6 * Math.sin(t * Math.PI));
    const orbY = H * (0.18 + 0.1 * Math.cos(t * Math.PI * 2));
    const glow = ctx.createRadialGradient(orbX, orbY, 20, orbX, orbY, 340);
    glow.addColorStop(0, 'rgba(96, 165, 250, 0.34)');
    glow.addColorStop(1, 'rgba(29, 78, 216, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // 2. Top Brand Header Pill
    drawRoundedRect(ctx, 44, 48, W - 88, 72, 36);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 26px "Plus Jakarta Sans", Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(storeName.toUpperCase(), 76, 93);

    ctx.fillStyle = '#BFDBFE';
    ctx.font = '700 20px "DM Sans", Arial, sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText('ABIDJAN · CI', W - 76, 92);

    // Top Progress Bar
    drawRoundedRect(ctx, 44, 136, W - 88, 6, 3);
    ctx.fillStyle = 'rgba(255,255,255,0.2)';
    ctx.fill();
    drawRoundedRect(ctx, 44, 136, Math.max(12, (W - 88) * t), 6, 3);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();

    // Scene Timings:
    // Scene 1: 0 - 2900ms (Hero Product Reveal)
    // Scene 2: 2900 - 5400ms (Specs & Second Angle)
    // Scene 3: 5400 - 7500ms (Conversion Outro)
    if (elapsedMs < 5400) {
      const isScene2 = elapsedMs >= 2900;
      const localMs = isScene2 ? elapsedMs - 2900 : elapsedMs;
      const localT = clamp01(localMs / (isScene2 ? 2500 : 2900));
      const enter = easeOutCubic(clamp01(localMs / 550));

      // Product Card Stage
      const cardX = 44;
      const cardY = 170 + (1 - enter) * 28;
      const cardW = W - 88;
      const cardH = 630;

      ctx.save();
      drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 36);
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
      ctx.clip();

      const activeImg = isScene2 ? secondImg : primaryImg;
      if (activeImg) {
        const zoom = isScene2 ? 1.04 + 0.08 * localT : 1.0 + 0.09 * localT;
        const panX = isScene2 ? -18 * localT : 14 * localT;
        drawImageCover(ctx, activeImg, cardX, cardY, cardW, cardH, zoom, panX, 0);
      }

      // Subtle bottom scrim inside photo card
      const imgScrim = ctx.createLinearGradient(0, cardY + cardH - 130, 0, cardY + cardH);
      imgScrim.addColorStop(0, 'rgba(11, 31, 77, 0)');
      imgScrim.addColorStop(1, 'rgba(11, 31, 77, 0.45)');
      ctx.fillStyle = imgScrim;
      ctx.fillRect(cardX, cardY + cardH - 130, cardW, 130);
      ctx.restore();

      // Animated Status Pill on Top-Left of Card
      const pulse = 1 + 0.04 * Math.sin(elapsedMs / 160);
      ctx.save();
      ctx.translate(cardX + 28, cardY + 28);
      ctx.scale(pulse, pulse);
      ctx.font = '800 24px "Plus Jakarta Sans", Arial, sans-serif';
      const bw = ctx.measureText(badgeText).width + 44;
      drawRoundedRect(ctx, 0, 0, bw, 52, 16);
      ctx.fillStyle = badgeColor;
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'left';
      ctx.fillText(badgeText, 22, 34);
      ctx.restore();

      // Lower Info Area
      const infoY = 836 + (1 - enter) * 24;
      ctx.textAlign = 'left';

      if (!isScene2) {
        if (cleanBrand) {
          ctx.fillStyle = '#93C5FD';
          ctx.font = '800 24px "DM Sans", Arial, sans-serif';
          ctx.fillText(cleanBrand.toUpperCase(), 50, infoY);
        }

        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 40px "Plus Jakarta Sans", Arial, sans-serif';
        const titleLines = wrapText(ctx, fullTitle, W - 100, 2);
        titleLines.forEach((line, idx) => {
          ctx.fillText(line, 50, infoY + (cleanBrand ? 48 : 22) + idx * 50);
        });

        // Glowing Price Banner
        const priceY = infoY + (cleanBrand ? 168 : 142);
        drawRoundedRect(ctx, 44, priceY, W - 88, 114, 28);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();

        ctx.fillStyle = '#0B1F4D';
        ctx.font = '900 54px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(priceLabel, 76, priceY + 74);

        if (origLabel) {
          ctx.fillStyle = '#DC2626';
          ctx.font = '700 26px "DM Sans", Arial, sans-serif';
          const origW = ctx.measureText(origLabel).width;
          const origX = W - 76 - origW;
          ctx.fillText(origLabel, origX, priceY + 68);
          ctx.strokeStyle = '#DC2626';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(origX - 4, priceY + 59);
          ctx.lineTo(origX + origW + 4, priceY + 59);
          ctx.stroke();
        }
      } else {
        // Scene 2: Spec Highlights
        ctx.fillStyle = '#93C5FD';
        ctx.font = '800 22px "DM Sans", Arial, sans-serif';
        ctx.fillText('POINTS FORTS & GARANTIE', 50, infoY);

        specItems.slice(0, 3).forEach((spec, idx) => {
          const pillY = infoY + 24 + idx * 78;
          const itemEnter = easeOutCubic(clamp01((localMs - idx * 140) / 420));
          const offsetX = (1 - itemEnter) * 40;
          drawRoundedRect(ctx, 44 + offsetX, pillY, W - 88, 64, 20);
          ctx.fillStyle = 'rgba(255,255,255,0.14)';
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 25px "DM Sans", Arial, sans-serif';
          const clipped = wrapText(ctx, `✓  ${spec}`, W - 136, 1)[0] || spec;
          ctx.fillText(clipped, 70 + offsetX, pillY + 41);
        });

        // Bottom Price Strip
        drawRoundedRect(ctx, 44, 1110, W - 88, 76, 22);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.fillStyle = '#0B1F4D';
        ctx.font = '900 38px "Plus Jakarta Sans", Arial, sans-serif';
        ctx.fillText(priceLabel, 72, 1161);
        ctx.fillStyle = '#1D4ED8';
        ctx.font = '800 24px "DM Sans", Arial, sans-serif';
        ctx.textAlign = 'right';
        ctx.fillText('gladyns.store', W - 72, 1157);
      }
    } else {
      // Scene 3: Conversion Finale Card
      const localMs = elapsedMs - 5400;
      const enter = easeOutCubic(clamp01(localMs / 500));
      const yShift = (1 - enter) * 32;

      // Centered Product Thumbnail Circle/Rounded Card
      const thumbSize = 270;
      const thumbX = (W - thumbSize) / 2;
      const thumbY = 200 + yShift;
      ctx.save();
      drawRoundedRect(ctx, thumbX, thumbY, thumbSize, thumbSize, 42);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.clip();
      if (primaryImg) {
        drawImageCover(ctx, primaryImg, thumbX, thumbY, thumbSize, thumbSize, 1.04);
      }
      ctx.restore();

      ctx.textAlign = 'center';
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 38px "Plus Jakarta Sans", Arial, sans-serif';
      const titleLines = wrapText(ctx, fullTitle, W - 100, 2);
      titleLines.forEach((line, idx) => {
        ctx.fillText(line, W / 2, 534 + yShift + idx * 48);
      });

      // Giant Price Pill
      drawRoundedRect(ctx, 96, 650 + yShift, W - 192, 110, 32);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.fillStyle = '#1D4ED8';
      ctx.font = '900 54px "Plus Jakarta Sans", Arial, sans-serif';
      ctx.fillText(priceLabel, W / 2, 723 + yShift);

      // Delivery & Payment Trust Stack
      const trustLines = [
        '🚚 Livraison Express le Jour Même à Abidjan',
        '💳 Cash · Wave · Orange Money · MTN MoMo',
        `📲 WhatsApp : ${whatsappPhone}`,
      ];
      trustLines.forEach((line, idx) => {
        ctx.fillStyle = idx === 2 ? '#86EFAC' : '#E0F2FE';
        ctx.font = idx === 2 ? '800 28px "DM Sans", Arial, sans-serif' : '700 25px "DM Sans", Arial, sans-serif';
        ctx.fillText(line, W / 2, 845 + yShift + idx * 54);
      });

      // CTA Button Pill (auto-fitted so text never overflows left/right edges)
      const ctaPulse = 1 + 0.03 * Math.sin(localMs / 150);
      const ctaLabel = 'COMMANDER SUR GLADYNS.STORE';
      ctx.save();
      ctx.translate(W / 2, 1072 + yShift);
      ctx.scale(ctaPulse, ctaPulse);
      ctx.font = '900 26px "Plus Jakarta Sans", Arial, sans-serif';
      const ctaTextW = ctx.measureText(ctaLabel).width;
      const pillW = Math.min(W - 88, Math.max(520, ctaTextW + 76));
      drawRoundedRect(ctx, -pillW / 2, -46, pillW, 92, 46);
      ctx.fillStyle = '#25D366';
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText(ctaLabel, 0, 10, pillW - 48);
      ctx.restore();
    }

    // Footer domain bar (positioned cleanly above Facebook/Reels bottom scrub bar)
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '700 20px "DM Sans", Arial, sans-serif';
    ctx.fillText('https://gladyns.store', W / 2, H - 52);
  };

  const recordWithMime = async (
    candidateMime: string
  ): Promise<{ blob: Blob; actualMime: string }> => {
    // Paint Frame 0 BEFORE capturing stream so encoders never see an empty/uninitialized surface
    drawFrame(0);
    const stream = canvas.captureStream(FPS);
    const chunks: BlobPart[] = [];

    let recorder: MediaRecorder;
    try {
      const options: MediaRecorderOptions = candidateMime
        ? { mimeType: candidateMime, videoBitsPerSecond: 1_800_000 }
        : { videoBitsPerSecond: 1_800_000 };
      recorder = new MediaRecorder(stream, options);
    } catch {
      // Retry without bitrate constraint if browser rejects options object
      recorder = candidateMime
        ? new MediaRecorder(stream, { mimeType: candidateMime })
        : new MediaRecorder(stream);
    }

    let aborted = false;
    let rafId = 0;

    try {
      const recordingDone = new Promise<Blob>((resolve, reject) => {
        recorder.ondataavailable = (ev) => {
          if (ev.data && ev.data.size > 0) chunks.push(ev.data);
        };
        recorder.onerror = (ev: Event) => {
          aborted = true;
          if (rafId) cancelAnimationFrame(rafId);
          const errDetail = (ev as unknown as { error?: { message?: string; name?: string } })?.error;
          reject(
            new Error(
              errDetail?.message || errDetail?.name || `Encoder rejected ${candidateMime || 'default'}`
            )
          );
        };
        recorder.onstop = () => {
          const finalType = recorder.mimeType || candidateMime || 'video/webm';
          const outBlob = new Blob(chunks, { type: finalType });
          if (outBlob.size === 0) {
            reject(new Error('Recorded video was empty.'));
            return;
          }
          resolve(outBlob);
        };
      });

      recorder.start(250);
      const startTime = performance.now();

      await new Promise<void>((resolve) => {
        const step = () => {
          if (aborted || recorder.state === 'inactive') {
            resolve();
            return;
          }
          const elapsed = performance.now() - startTime;
          drawFrame(Math.min(elapsed, DURATION_MS));
          onProgress?.(Math.min(96, Math.round(15 + (elapsed / DURATION_MS) * 80)));
          if (elapsed >= DURATION_MS) {
            resolve();
            return;
          }
          rafId = requestAnimationFrame(step);
        };
        rafId = requestAnimationFrame(step);
      });

      if (!aborted && recorder.state !== 'inactive') {
        try {
          recorder.requestData?.();
        } catch {
          // Optional flush
        }
        recorder.stop();
      }

      const blob = await recordingDone;
      const actualMime = (recorder.mimeType || blob.type || candidateMime || 'video/webm').split(';')[0];
      return { blob, actualMime };
    } finally {
      if (rafId) cancelAnimationFrame(rafId);
      if (recorder.state !== 'inactive') {
        try {
          recorder.stop();
        } catch {
          // Ignore cleanup stop errors
        }
      }
      stream.getTracks().forEach((tr) => tr.stop());
    }
  };

  let blob: Blob | null = null;
  let actualMime = 'video/webm';
  let lastError: unknown = null;

  try {
    for (const candidateMime of candidateMimeTypes) {
      try {
        const result = await recordWithMime(candidateMime);
        blob = result.blob;
        actualMime = result.actualMime;
        break;
      } catch (err) {
        lastError = err;
        // Automatically retry with the next supported codec (e.g. MP4 -> VP8 WebM)
      }
    }
  } finally {
    canvas.remove();
  }

  if (!blob) {
    throw new Error(
      lastError instanceof Error
        ? `Video recording failed: ${lastError.message}`
        : 'Video recording error. Please try Chrome or Edge.'
    );
  }

  onProgress?.(100);

  const ext = actualMime.includes('mp4') ? 'mp4' : 'webm';
  const safeName = fullTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40) || product.id;
  const caption = [
    discountPct > 0
      ? `🔥 PROMO -${discountPct}% CHEZ ${storeName.toUpperCase()} — ABIDJAN !`
      : `🎬 DÉCOUVREZ ${fullTitle.toUpperCase()} CHEZ ${storeName.toUpperCase()} !`,
    '',
    `📌 ${fullTitle}`,
    `💰 Prix : ${priceLabel}${origLabel && discountPct > 0 ? ` (au lieu de ${origLabel})` : ''}`,
    '',
    `✅ Produit neuf garanti · Livraison express le jour même à Abidjan`,
    `💳 Paiement à la livraison, Wave, Orange Money & MTN MoMo`,
    `🛒 Commander ici : ${productUrl}`,
    `📲 WhatsApp : ${whatsappPhone}`,
    '',
    `#GladynsMarketplace #Abidjan #CoteDIvoire #TechAbidjan${
      cleanBrand ? ` #${cleanBrand.replace(/[^a-zA-Z0-9]/g, '')}` : ''
    }`,
  ].join('\n');

  return {
    blob,
    objectUrl: URL.createObjectURL(blob),
    mimeType: actualMime,
    filename: `gladyns-${safeName}.${ext}`,
    title: `${fullTitle} — ${priceLabel}`,
    caption,
    sizeBytes: blob.size,
  };
}
