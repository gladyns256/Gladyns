import {
  STORAGE_KEYS,
  registerStorageWriteHook,
} from './marketplaceStorage';
import {
  SUPABASE_PROJECT_ID,
  SUPABASE_STATE_TABLE,
  SUPABASE_URL,
  getSupabaseClient,
  isSupabaseConfigured,
} from './supabaseClient';

export const CLOUD_SYNC_UPDATED_EVENT = 'gladyns-cloud-sync-updated';
export const CLOUD_SYNC_ERROR_EVENT = 'gladyns-cloud-sync-error';

/**
 * Every store & admin dataset synced globally via Supabase Cloud so localhost, Vercel,
 * desktop, and mobile always display and edit the exact same live state.
 * Only per-device browser preferences (language, guest/signed-in browser flag) remain local.
 */
export const ADMIN_ONLY_SYNC_KEYS: ReadonlySet<string> = new Set<string>([
  STORAGE_KEYS.customProducts,
  STORAGE_KEYS.deletedProductIds,
  STORAGE_KEYS.productOverrides,
  STORAGE_KEYS.brandSections,
  STORAGE_KEYS.stockOverrides,
  STORAGE_KEYS.stockQuantities,
  STORAGE_KEYS.brands,
  STORAGE_KEYS.categories,
  STORAGE_KEYS.heroAds,
  STORAGE_KEYS.siteSettings,
  STORAGE_KEYS.adminName,
]);

export const CLOUD_SYNC_KEYS: ReadonlySet<string> = new Set<string>([
  STORAGE_KEYS.customProducts,
  STORAGE_KEYS.deletedProductIds,
  STORAGE_KEYS.productOverrides,
  STORAGE_KEYS.brandSections,
  STORAGE_KEYS.stockOverrides,
  STORAGE_KEYS.stockQuantities,
  STORAGE_KEYS.brands,
  STORAGE_KEYS.categories,
  STORAGE_KEYS.heroAds,
  STORAGE_KEYS.siteSettings,
  STORAGE_KEYS.orders,
  STORAGE_KEYS.customers,
  STORAGE_KEYS.notifications,
  STORAGE_KEYS.reviews,
  STORAGE_KEYS.restockAlertsByCustomer,
  STORAGE_KEYS.activityLogs,
  STORAGE_KEYS.activityStats,
  STORAGE_KEYS.productViews,
  STORAGE_KEYS.searchAnalytics,
  STORAGE_KEYS.siteTraffic,
  STORAGE_KEYS.adminName,
  STORAGE_KEYS.cartsByCustomer,
  STORAGE_KEYS.wishlistsByCustomer,
  STORAGE_KEYS.addressesByCustomer,
  STORAGE_KEYS.recentByCustomer,
  'arcmarket_customer_preferences',
  'arcmarket_promos_by_customer',
]);

let activeAdminAuthToken: string | null = null;
let publicRpcAvailable: boolean | null = null;

/** Called by AdminApp when Admin signs in or locks out so admin writes use server-verified RPC */
export function setSupabaseAdminAuthToken(token: string | null): void {
  activeAdminAuthToken = token && token.trim() ? token.trim() : null;
}

export interface SupabaseCloudStatus {
  configured: boolean;
  projectId: string;
  url: string;
  reachable: boolean;
  tableReady: boolean;
  syncedKeysCount: number;
  lastSyncedAt: number | null;
  rpcActive?: boolean;
  rlsAdminAuthHidden?: boolean;
  serviceRoleConfigured?: boolean;
  error?: string;
}

interface StoreStateRow {
  key: string;
  value: unknown;
  updated_at?: string;
}

const pendingPushTimers = new Map<string, ReturnType<typeof setTimeout>>();
const pendingPushValues = new Map<string, unknown>();
const inFlightKeys = new Set<string>();
const recentLocalWriteAt = new Map<string, number>();
const lastPushedSerialized = new Map<string, string>();
const LOCAL_WRITE_PROTECTION_MS = 15000;

function isKeyLocallyProtected(key: string): boolean {
  if (pendingPushValues.has(key) || inFlightKeys.has(key)) return true;
  const lastWrite = recentLocalWriteAt.get(key);
  return typeof lastWrite === 'number' && Date.now() - lastWrite < LOCAL_WRITE_PROTECTION_MS;
}

let tableReadyState: boolean | null = null;
let lastSyncedTimestamp: number | null = null;
let realtimeSubscribed = false;
let hookRegistered = false;
let hasCompletedInitialHydration = false;
let unloadFlushRegistered = false;
let activeHydrationPromise: Promise<{
  ok: boolean;
  tableReady: boolean;
  updatedKeys: string[];
}> | null = null;

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === 'PGRST205' || error.code === '42P01') return true;
  const msg = (error.message || '').toLowerCase();
  return msg.includes('could not find the table') || msg.includes('does not exist');
}

function dispatchCloudSyncError(key: string, message: string): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(
    new CustomEvent<{ key: string; message: string; at: number }>(CLOUD_SYNC_ERROR_EVENT, {
      detail: { key, message, at: Date.now() },
    })
  );
}

function dispatchCloudSyncEvent(keys: string[]): void {
  if (typeof window === 'undefined' || keys.length === 0) return;
  window.dispatchEvent(
    new CustomEvent<{ keys: string[]; syncedAt: number }>(CLOUD_SYNC_UPDATED_EVENT, {
      detail: { keys, syncedAt: Date.now() },
    })
  );
}

function applyRemoteRowToLocalStorage(key: string, value: unknown): boolean {
  if (!CLOUD_SYNC_KEYS.has(key) || isKeyLocallyProtected(key)) return false;
  try {
    const serialized = JSON.stringify(value);
    const existing = localStorage.getItem(key);
    lastPushedSerialized.set(key, serialized);
    if (existing === serialized) return false;
    localStorage.setItem(key, serialized);
    return true;
  } catch {
    return false;
  }
}

function isMissingRpcError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === 'PGRST202' || error.code === '42883') return true;
  const msg = (error.message || '').toLowerCase();
  return msg.includes('could not find the function') || msg.includes('does not exist');
}

async function flushKeyToSupabase(key: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client || tableReadyState === false) return;
  const value = pendingPushValues.get(key);
  pendingPushValues.delete(key);
  if (value === undefined) return;

  inFlightKeys.add(key);
  try {
    const serialized = JSON.stringify(value);
    if (lastPushedSerialized.get(key) === serialized) return;

    // 1. Admin-protected keys MUST go through authenticated server RPC proxy when Admin is signed in
    if (ADMIN_ONLY_SYNC_KEYS.has(key)) {
      if (activeAdminAuthToken) {
        let lastErr = 'Unable to reach Admin cloud sync server.';
        for (let attempt = 0; attempt < 2; attempt += 1) {
          try {
            const resp = await fetch('/api/admin/state/upsert', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${activeAdminAuthToken}`,
              },
              body: JSON.stringify({ key, value }),
            });
            if (resp.ok) {
              tableReadyState = true;
              lastPushedSerialized.set(key, serialized);
              lastSyncedTimestamp = Date.now();
              return;
            }
            let errMsg = `Cloud save rejected (HTTP ${resp.status})`;
            try {
              const payload = (await resp.json()) as { error?: string };
              if (typeof payload?.error === 'string' && payload.error.trim()) {
                errMsg = payload.error.trim();
              }
            } catch {
              // ignore non-JSON
            }
            lastErr = errMsg;
            if (resp.status >= 400 && resp.status < 500) {
              break;
            }
          } catch (err) {
            lastErr =
              err instanceof Error ? err.message : 'Unable to reach Admin cloud sync server.';
          }
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 600));
          }
        }
        dispatchCloudSyncError(key, lastErr);
        return;
      } else {
        // Non-admin storefront visitor must NEVER overwrite admin-only catalog/pricing keys
        return;
      }
    }

    // 2. Public storefront telemetry/customer keys use hardened SECURITY DEFINER RPC first
    if (!ADMIN_ONLY_SYNC_KEYS.has(key) && publicRpcAvailable !== false) {
      const { error: rpcError } = await client.rpc('gladyns_rpc_write_public_state', {
        p_key: key,
        p_value: value,
      });
      if (!rpcError) {
        publicRpcAvailable = true;
        tableReadyState = true;
        lastPushedSerialized.set(key, serialized);
        lastSyncedTimestamp = Date.now();
        return;
      }
      if (isMissingRpcError(rpcError)) {
        publicRpcAvailable = false;
      } else {
        // RPC exists and rejected the write (e.g. RLS/size guard) — do not bypass
        return;
      }
    }

    // 3. Backwards-compatible REST upsert fallback (only when hardened RPC SQL hasn't been installed yet)
    const { error } = await client
      .from(SUPABASE_STATE_TABLE)
      .upsert(
        {
          key,
          value,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'key' }
      );

    if (error) {
      if (isMissingTableError(error)) {
        tableReadyState = false;
      }
      return;
    }

    tableReadyState = true;
    lastPushedSerialized.set(key, serialized);
    lastSyncedTimestamp = Date.now();
  } catch {
    // Keep UI responsive if momentarily offline
  } finally {
    inFlightKeys.delete(key);
    if (pendingPushValues.has(key) && !pendingPushTimers.has(key)) {
      void flushKeyToSupabase(key);
    }
  }
}

export function flushAllPendingCloudWrites(): void {
  for (const [key, timer] of pendingPushTimers.entries()) {
    clearTimeout(timer);
    pendingPushTimers.delete(key);
    void flushKeyToSupabase(key);
  }
}

/**
 * Immediately marks a key as locally written and pushes it to Supabase,
 * protecting it from being overwritten by any in-flight hydration or tab-focus refresh.
 */
export function pushKeyToSupabaseNow(key: string, value: unknown): void {
  if (!CLOUD_SYNC_KEYS.has(key)) return;
  recentLocalWriteAt.set(key, Date.now());
  if (!isSupabaseConfigured() || tableReadyState === false) return;
  pendingPushValues.set(key, value);
  const existingTimer = pendingPushTimers.get(key);
  if (existingTimer) {
    clearTimeout(existingTimer);
    pendingPushTimers.delete(key);
  }
  void flushKeyToSupabase(key);
}

/**
 * Schedules a fast debounced upsert for a synced store key into Supabase.
 * Guarded by `hasCompletedInitialHydration` so a newly opened browser never overwrites
 * cloud data with default initial state during its first React mount.
 */
export function scheduleCloudSyncPush(key: string, value: unknown): void {
  if (
    !hasCompletedInitialHydration ||
    !CLOUD_SYNC_KEYS.has(key) ||
    !isSupabaseConfigured() ||
    tableReadyState === false
  ) {
    return;
  }
  try {
    const serialized = JSON.stringify(value);
    if (lastPushedSerialized.get(key) === serialized) return;
  } catch {
    return;
  }
  recentLocalWriteAt.set(key, Date.now());
  pendingPushValues.set(key, value);
  const existingTimer = pendingPushTimers.get(key);
  if (existingTimer) clearTimeout(existingTimer);
  const timer = setTimeout(() => {
    pendingPushTimers.delete(key);
    void flushKeyToSupabase(key);
  }, 40);
  pendingPushTimers.set(key, timer);
}

/**
 * Registers the automatic writeStorage -> Supabase hook and unload flush once per tab.
 */
export function ensureCloudWriteHook(): void {
  if (!hookRegistered) {
    hookRegistered = true;
    registerStorageWriteHook((key, value) => {
      scheduleCloudSyncPush(key, value);
    });
  }
  if (!unloadFlushRegistered && typeof window !== 'undefined') {
    unloadFlushRegistered = true;
    window.addEventListener('pagehide', () => flushAllPendingCloudWrites());
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushAllPendingCloudWrites();
      } else if (document.visibilityState === 'visible') {
        void hydrateStoreFromSupabase();
      }
    });
  }
}

/**
 * Pulls all shared store keys from Supabase into local cache and notifies React state.
 * Supabase is ALWAYS the single source of truth on boot; local keys are only seeded up
 * if they do not exist in Supabase yet.
 */
export async function hydrateStoreFromSupabase(): Promise<{
  ok: boolean;
  tableReady: boolean;
  updatedKeys: string[];
}> {
  ensureCloudWriteHook();
  if (activeHydrationPromise) return activeHydrationPromise;

  activeHydrationPromise = (async () => {
    const client = getSupabaseClient();
    if (!client) {
      hasCompletedInitialHydration = true;
      return { ok: false, tableReady: false, updatedKeys: [] };
    }

    try {
      const { data, error } = await client
        .from(SUPABASE_STATE_TABLE)
        .select('key, value, updated_at');

      if (error) {
        if (isMissingTableError(error)) {
          tableReadyState = false;
        }
        hasCompletedInitialHydration = true;
        return { ok: false, tableReady: false, updatedKeys: [] };
      }

      tableReadyState = true;
      lastSyncedTimestamp = Date.now();

      const rows = (data ?? []) as StoreStateRow[];
      const remoteKeys = new Set<string>();
      const updatedKeys: string[] = [];

      for (const row of rows) {
        if (!row || typeof row.key !== 'string') continue;
        remoteKeys.add(row.key);
        if (applyRemoteRowToLocalStorage(row.key, row.value)) {
          updatedKeys.push(row.key);
        }
      }

      // Seed ONLY keys that do not yet exist in Supabase
      const rowsToSeed: { key: string; value: unknown; updated_at: string }[] = [];
      const nowIso = new Date().toISOString();
      for (const key of CLOUD_SYNC_KEYS) {
        if (remoteKeys.has(key)) continue;
        try {
          const raw = localStorage.getItem(key);
          if (!raw) continue;
          const parsed = JSON.parse(raw) as unknown;
          rowsToSeed.push({ key, value: parsed, updated_at: nowIso });
          lastPushedSerialized.set(key, raw);
        } catch {
          // Ignore invalid local entries
        }
      }

      if (rowsToSeed.length > 0) {
        await client
          .from(SUPABASE_STATE_TABLE)
          .upsert(rowsToSeed, { onConflict: 'key' });
      }

      hasCompletedInitialHydration = true;

      if (updatedKeys.length > 0) {
        dispatchCloudSyncEvent(updatedKeys);
      }

      return { ok: true, tableReady: true, updatedKeys };
    } catch {
      hasCompletedInitialHydration = true;
      return { ok: false, tableReady: tableReadyState === true, updatedKeys: [] };
    } finally {
      activeHydrationPromise = null;
    }
  })();

  return activeHydrationPromise;
}

/**
 * Forces an immediate push of all local synced keys to Supabase (used by Admin "Sync Now").
 */
export async function forcePushAllLocalToSupabase(): Promise<{
  ok: boolean;
  pushedCount: number;
  error?: string;
}> {
  const client = getSupabaseClient();
  if (!client) {
    return { ok: false, pushedCount: 0, error: 'Supabase is not configured.' };
  }

  const rows: { key: string; value: unknown; updated_at: string }[] = [];
  const nowIso = new Date().toISOString();

  for (const key of CLOUD_SYNC_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as unknown;
      rows.push({ key, value: parsed, updated_at: nowIso });
    } catch {
      // Skip invalid entries
    }
  }

  if (rows.length === 0) {
    return { ok: true, pushedCount: 0 };
  }

  try {
    // Prefer server-verified Admin RPC proxy when Admin is signed in
    if (activeAdminAuthToken) {
      const proxyResp = await fetch('/api/admin/state/upsert', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${activeAdminAuthToken}`,
        },
        body: JSON.stringify({
          rows: rows.map((r) => ({ key: r.key, value: r.value })),
        }),
      });
      if (proxyResp.ok) {
        tableReadyState = true;
        hasCompletedInitialHydration = true;
        lastSyncedTimestamp = Date.now();
        for (const r of rows) {
          try {
            lastPushedSerialized.set(r.key, JSON.stringify(r.value));
          } catch {
            // ignore
          }
        }
        return { ok: true, pushedCount: rows.length };
      }
    }

    const { error } = await client
      .from(SUPABASE_STATE_TABLE)
      .upsert(rows, { onConflict: 'key' });

    if (error) {
      if (isMissingTableError(error)) {
        tableReadyState = false;
        return {
          ok: false,
          pushedCount: 0,
          error: 'Table public.gladyns_store_state not created yet. Run the setup SQL once in Supabase.',
        };
      }
      return { ok: false, pushedCount: 0, error: error.message };
    }

    tableReadyState = true;
    hasCompletedInitialHydration = true;
    lastSyncedTimestamp = Date.now();
    for (const r of rows) {
      try {
        lastPushedSerialized.set(r.key, JSON.stringify(r.value));
      } catch {
        // ignore
      }
    }
    return { ok: true, pushedCount: rows.length };
  } catch (err) {
    return {
      ok: false,
      pushedCount: 0,
      error: err instanceof Error ? err.message : 'Unable to reach Supabase.',
    };
  }
}

/**
 * Subscribes to live Supabase Realtime updates on public.gladyns_store_state.
 */
export function startSupabaseRealtimeSync(): () => void {
  ensureCloudWriteHook();
  const client = getSupabaseClient();
  if (!client || realtimeSubscribed) {
    return () => {};
  }
  realtimeSubscribed = true;

  const channel = client
    .channel('gladyns-store-state-sync')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: SUPABASE_STATE_TABLE,
      },
      (payload) => {
        const nextRow = (payload.new || null) as StoreStateRow | null;
        if (!nextRow || typeof nextRow.key !== 'string') return;
        if (applyRemoteRowToLocalStorage(nextRow.key, nextRow.value)) {
          lastSyncedTimestamp = Date.now();
          dispatchCloudSyncEvent([nextRow.key]);
        }
      }
    )
    .subscribe();

  return () => {
    realtimeSubscribed = false;
    void client.removeChannel(channel);
  };
}

/**
 * Checks live Supabase reachability and schema readiness (for Admin Settings status card).
 */
export async function checkSupabaseCloudStatus(): Promise<SupabaseCloudStatus> {
  if (!isSupabaseConfigured()) {
    return {
      configured: false,
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      reachable: false,
      tableReady: false,
      syncedKeysCount: 0,
      lastSyncedAt: lastSyncedTimestamp,
      error: 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY in .env.',
    };
  }

  const client = getSupabaseClient();
  if (!client) {
    return {
      configured: false,
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      reachable: false,
      tableReady: false,
      syncedKeysCount: 0,
      lastSyncedAt: lastSyncedTimestamp,
    };
  }

  try {
    const { data, error } = await client
      .from(SUPABASE_STATE_TABLE)
      .select('key');

    if (error) {
      if (isMissingTableError(error)) {
        tableReadyState = false;
        return {
          configured: true,
          projectId: SUPABASE_PROJECT_ID,
          url: SUPABASE_URL,
          reachable: true,
          tableReady: false,
          syncedKeysCount: 0,
          lastSyncedAt: lastSyncedTimestamp,
          error: 'Connected to Supabase! Run the 1-time SQL setup to create public.gladyns_store_state.',
        };
      }
      return {
        configured: true,
        projectId: SUPABASE_PROJECT_ID,
        url: SUPABASE_URL,
        reachable: true,
        tableReady: false,
        syncedKeysCount: 0,
        lastSyncedAt: lastSyncedTimestamp,
        error: error.message,
      };
    }

    tableReadyState = true;
    let rpcActive: boolean | undefined;
    let rlsAdminAuthHidden: boolean | undefined;
    let serviceRoleConfigured: boolean | undefined;

    if (activeAdminAuthToken) {
      try {
        const secResp = await fetch('/api/admin/security/rpc-status', {
          headers: { Authorization: `Bearer ${activeAdminAuthToken}` },
        });
        if (secResp.ok) {
          const secData = (await secResp.json()) as {
            rpcActive?: boolean;
            rlsAdminAuthHidden?: boolean;
            serviceRoleConfigured?: boolean;
          };
          rpcActive = secData.rpcActive;
          rlsAdminAuthHidden = secData.rlsAdminAuthHidden;
          serviceRoleConfigured = secData.serviceRoleConfigured;
        }
      } catch {
        // Ignore audit fetch errors
      }
    }

    return {
      configured: true,
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      reachable: true,
      tableReady: true,
      syncedKeysCount: Array.isArray(data) ? data.length : 0,
      lastSyncedAt: lastSyncedTimestamp,
      rpcActive,
      rlsAdminAuthHidden,
      serviceRoleConfigured,
    };
  } catch (err) {
    return {
      configured: true,
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      reachable: false,
      tableReady: false,
      syncedKeysCount: 0,
      lastSyncedAt: lastSyncedTimestamp,
      error: err instanceof Error ? err.message : 'Unable to reach Supabase.',
    };
  }
}
