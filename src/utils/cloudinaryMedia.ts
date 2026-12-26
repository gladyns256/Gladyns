/**
 * Client-side helper that routes all storefront & admin image uploads through the
 * Express server (/api/media/upload) into Cloudinary (never exposing API secrets).
 */

export type CloudinaryFolder =
  | 'products'
  | 'categories'
  | 'hero-ads'
  | 'brand-sections'
  | 'avatars'
  | 'catalog'
  | 'general';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (!result) {
        reject(new Error('Invalid image file data.'));
        return;
      }
      resolve(result);
    };
    reader.readAsDataURL(file);
  });
}

function optimizeImageDataUrl(
  rawDataUrl: string,
  maxDimension: number,
  quality: number
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onerror = () => resolve(rawDataUrl);
    img.onload = () => {
      if (img.width <= maxDimension && img.height <= maxDimension && rawDataUrl.length < 1_500_000) {
        resolve(rawDataUrl);
        return;
      }
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      let out = '';
      try {
        out = canvas.toDataURL('image/webp', quality);
      } catch {
        out = '';
      }
      if (!out || !out.startsWith('data:image/webp')) {
        out = canvas.toDataURL('image/jpeg', quality);
      }
      resolve(out || rawDataUrl);
    };
    img.src = rawDataUrl;
  });
}

/**
 * Sends a data:image/... URI or remote https:// image URL to /api/media/upload
 * and returns the permanent Cloudinary CDN secure_url.
 */
export async function uploadToCloudinary(
  fileInput: string,
  folder: CloudinaryFolder = 'general',
  publicId?: string
): Promise<string> {
  if (/^https?:\/\/res\.cloudinary\.com\//i.test(fileInput.trim())) {
    return fileInput.trim();
  }

  const response = await fetch('/api/media/upload', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      file: fileInput,
      folder,
      publicId,
    }),
  });

  let payload: { ok?: boolean; url?: string; error?: string } | null = null;
  try {
    payload = (await response.json()) as { ok?: boolean; url?: string; error?: string };
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.ok || !payload.url) {
    throw new Error(payload?.error || `Cloudinary upload failed (${response.status}).`);
  }

  return payload.url;
}

/**
 * Validates, optimizes, and uploads a browser File directly to Cloudinary.
 */
export async function uploadImageFileToCloudinary(
  file: File,
  folder: CloudinaryFolder = 'general',
  options?: { maxDimension?: number; quality?: number }
): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (JPG, PNG, WebP, or GIF).');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('Image file must be under 15 MB.');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const maxDim = options?.maxDimension ?? 1800;
  const quality = options?.quality ?? 0.88;
  const prepared =
    file.type === 'image/gif'
      ? rawDataUrl
      : await optimizeImageDataUrl(rawDataUrl, maxDim, quality);

  return uploadToCloudinary(prepared, folder);
}

export function isCloudinaryAssetUrl(url: string | undefined | null): boolean {
  if (!url) return false;
  return /^https?:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//i.test(url.trim());
}

export interface CloudinaryDeleteResult {
  ok: boolean;
  deletedCount: number;
  deleted: string[];
  notFound: string[];
  skipped: string[];
  failed: Array<{ publicId: string; error: string }>;
  error?: string;
}

/**
 * Deletes one or more uploaded Cloudinary images via the Admin-authenticated
 * backend/edge endpoint (/api/admin/media/delete). Never exposes Cloudinary secrets.
 */
export async function deleteCloudinaryImages(
  urls: string[],
  adminToken?: string
): Promise<CloudinaryDeleteResult> {
  const uniqueUrls = Array.from(
    new Set(urls.map((u) => (typeof u === 'string' ? u.trim() : '')).filter(isCloudinaryAssetUrl))
  );

  if (uniqueUrls.length === 0 || !adminToken) {
    return {
      ok: true,
      deletedCount: 0,
      deleted: [],
      notFound: [],
      skipped: [],
      failed: [],
    };
  }

  try {
    const response = await fetch('/api/admin/media/delete', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ urls: uniqueUrls }),
    });

    const payload = (await response.json().catch(() => null)) as Partial<CloudinaryDeleteResult> | null;
    if (!response.ok || !payload?.ok) {
      return {
        ok: false,
        deletedCount: 0,
        deleted: [],
        notFound: [],
        skipped: [],
        failed: [],
        error: payload?.error || `Cloudinary delete failed (${response.status}).`,
      };
    }

    return {
      ok: true,
      deletedCount: Number(payload.deletedCount ?? payload.deleted?.length ?? 0),
      deleted: Array.isArray(payload.deleted) ? payload.deleted : [],
      notFound: Array.isArray(payload.notFound) ? payload.notFound : [],
      skipped: Array.isArray(payload.skipped) ? payload.skipped : [],
      failed: Array.isArray(payload.failed) ? payload.failed : [],
    };
  } catch (err) {
    return {
      ok: false,
      deletedCount: 0,
      deleted: [],
      notFound: [],
      skipped: [],
      failed: [],
      error: err instanceof Error ? err.message : 'Network error deleting Cloudinary image.',
    };
  }
}
