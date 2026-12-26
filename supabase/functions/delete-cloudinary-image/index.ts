// Supabase Edge Function (Deno): Secure Cloudinary Image Deletion
// Deploy with:
//   supabase secrets set CLOUDINARY_URL="cloudinary://<API_KEY>:<API_SECRET>@<CLOUD_NAME>"
//   supabase secrets set GLADYNS_EDGE_DELETE_SECRET="<your-strong-random-secret>"
//   supabase functions deploy delete-cloudinary-image --no-verify-jwt

const DELETABLE_PREFIXES = [
  'gladyns/products/',
  'gladyns/categories/',
  'gladyns/hero-ads/',
  'gladyns/brand-sections/',
  'gladyns/avatars/',
  'gladyns/general/',
];

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-gladyns-edge-secret',
};

interface CloudinaryCfg {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function parseCloudinaryUrl(): CloudinaryCfg | null {
  const raw = (Deno.env.get('CLOUDINARY_URL') || '').trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'cloudinary:') return null;
    const cloudName = decodeURIComponent(parsed.hostname || '').trim();
    const apiKey = decodeURIComponent(parsed.username || '').trim();
    const apiSecret = decodeURIComponent(parsed.password || '').trim();
    if (!cloudName || !apiKey || !apiSecret) return null;
    return { cloudName, apiKey, apiSecret };
  } catch {
    return null;
  }
}

function extractCloudinaryPublicId(rawUrl: string, expectedCloudName: string): string | null {
  try {
    const u = new URL(rawUrl.trim());
    if (u.hostname.toLowerCase() !== 'res.cloudinary.com') return null;
    const parts = u.pathname.split('/').filter(Boolean);
    if (parts.length < 4) return null;
    if (parts[0].toLowerCase() !== expectedCloudName.toLowerCase()) return null;
    const uploadIdx = parts.findIndex((seg) => seg === 'upload');
    if (uploadIdx < 1 || uploadIdx >= parts.length - 1) return null;

    let rest = parts.slice(uploadIdx + 1);
    const vIdx = rest.findIndex((seg) => /^v\d+$/.test(seg));
    if (vIdx >= 0) {
      rest = rest.slice(vIdx + 1);
    } else {
      // Strip leading transformation segments (contain commas or known transform prefixes)
      while (rest.length > 1 && (rest[0].includes(',') || /^[a-z]{1,2}_/.test(rest[0]))) {
        rest = rest.slice(1);
      }
    }
    if (rest.length === 0) return null;
    const joined = decodeURIComponent(rest.join('/'));
    const withoutExt = joined.replace(/\.[a-zA-Z0-9]{2,5}$/, '').trim();
    if (!withoutExt) return null;
    return DELETABLE_PREFIXES.some((prefix) => withoutExt.startsWith(prefix)) ? withoutExt : null;
  } catch {
    return null;
  }
}

async function sha1Hex(input: string): Promise<string> {
  const data = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-1', data);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }
  if (req.method !== 'POST') {
    return Response.json({ ok: false, error: 'Method Not Allowed' }, { status: 405, headers: CORS_HEADERS });
  }

  const expectedSecret = (Deno.env.get('GLADYNS_EDGE_DELETE_SECRET') || '').trim();
  if (expectedSecret) {
    const provided = (req.headers.get('x-gladyns-edge-secret') || '').trim();
    if (!provided || provided !== expectedSecret) {
      return Response.json({ ok: false, error: 'Unauthorized' }, { status: 401, headers: CORS_HEADERS });
    }
  }

  const cfg = parseCloudinaryUrl();
  if (!cfg) {
    return Response.json(
      { ok: false, error: 'Missing CLOUDINARY_URL secret in Supabase Edge Function.' },
      { status: 503, headers: CORS_HEADERS }
    );
  }

  let body: { urls?: unknown; publicIds?: unknown } = {};
  try {
    body = (await req.json()) as { urls?: unknown; publicIds?: unknown };
  } catch {
    return Response.json({ ok: false, error: 'Invalid JSON body.' }, { status: 400, headers: CORS_HEADERS });
  }

  const publicIdSet = new Set<string>();
  const skipped: string[] = [];

  if (Array.isArray(body.urls)) {
    for (const item of body.urls.slice(0, 20)) {
      if (typeof item !== 'string' || !item.trim()) continue;
      const pid = extractCloudinaryPublicId(item, cfg.cloudName);
      if (pid) publicIdSet.add(pid);
      else skipped.push(item);
    }
  }

  if (Array.isArray(body.publicIds)) {
    for (const item of body.publicIds.slice(0, 20)) {
      if (typeof item !== 'string') continue;
      const pid = item.trim();
      if (DELETABLE_PREFIXES.some((prefix) => pid.startsWith(prefix))) {
        publicIdSet.add(pid);
      } else if (pid) {
        skipped.push(pid);
      }
    }
  }

  const deleted: string[] = [];
  const notFound: string[] = [];
  const failed: Array<{ publicId: string; error: string }> = [];

  for (const publicId of publicIdSet) {
    try {
      const timestamp = String(Math.floor(Date.now() / 1000));
      const signature = await sha1Hex(
        `invalidate=true&public_id=${publicId}&timestamp=${timestamp}${cfg.apiSecret}`
      );
      const form = new FormData();
      form.append('public_id', publicId);
      form.append('invalidate', 'true');
      form.append('timestamp', timestamp);
      form.append('api_key', cfg.apiKey);
      form.append('signature', signature);

      const resp = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cfg.cloudName)}/image/destroy`,
        { method: 'POST', body: form }
      );
      const data = (await resp.json().catch(() => ({}))) as {
        result?: string;
        error?: { message?: string };
      };
      if (resp.ok && data.result === 'ok') {
        deleted.push(publicId);
      } else if (resp.ok && data.result === 'not found') {
        notFound.push(publicId);
      } else {
        failed.push({ publicId, error: data.error?.message || data.result || `HTTP ${resp.status}` });
      }
    } catch (err) {
      failed.push({ publicId, error: err instanceof Error ? err.message : 'Destroy request failed' });
    }
  }

  return Response.json(
    {
      ok: true,
      deletedCount: deleted.length,
      deleted,
      notFound,
      skipped,
      failed,
    },
    { status: 200, headers: CORS_HEADERS }
  );
});
