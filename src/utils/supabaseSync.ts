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

/**
 * Shared store keys synced across browsers & devices via Supabase.
 * Per-device session keys (auth state, active user id, UI language) remain browser-local.
 */
export const CLOUD_SYNC_KEYS: ReadonlySet<string> = new Set<string>([
  STORAGE_KEYS.customProducts,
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
  STORAGE_KEYS.productViews,
  STORAGE_KEYS.searchAnalytics,
]);

export interface SupabaseCloudStatus {
  configured: boolean;
  projectId: string;
  url: string;
  reachable: boolean;
  tableReady: boolean;
  syncedKeysCount: number;
  lastSyncedAt: number | null;
  error?: string;
}

interface StoreStateRow {
  key: string;
  value: unknown;
  updated_at?: string;
}

const pendingPushTimers = new Map<string, ReturnType<typeof setTimeout>>();
const pendingPushValues = new Map<string, unknown>();
const lastPushedSerialized = new Map<string, string>();

let tableReadyState: boolean | null = null;
let lastSyncedTimestamp: number | null = null;
let realtimeSubscribed = false;
let hookRegistered = false;

function isMissingTableError(error: { code?: string; message?: string } | null | undefined): boolean {
  if (!error) return false;
  if (error.code === 'PGRST205' || error.code === '42P01') return true;
  const msg = (error.message || '').toLowerCase();
  return msg.includes('could not find the table') || msg.includes('does not exist');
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
  if (!CLOUD_SYNC_KEYS.has(key)) return false;
  try {
    const serialized = JSON.stringify(value);
    const existing = localStorage.getItem(key);
    if (existing === serialized) return false;
    lastPushedSerialized.set(key, serialized);
    localStorage.setItem(key, serialized);
    return true;
  } catch {
    return false;
  }
}

async function flushKeyToSupabase(key: string): Promise<void> {
  const client = getSupabaseClient();
  if (!client || tableReadyState === false) return;
  const value = pendingPushValues.get(key);
  pendingPushValues.delete(key);
  if (value === undefined) return;

  try {
    const serialized = JSON.stringify(value);
    if (lastPushedSerialized.get(key) === serialized) return;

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
    // Keep offline/localStorage flow uninterrupted
  }
}

/**
 * Schedules a debounced upsert for a synced store key into Supabase.
 */
export function scheduleCloudSyncPush(key: string, value: unknown): void {
  if (!CLOUD_SYNC_KEYS.has(key) || !isSupabaseConfigured() || tableReadyState === false) {
    return;
  }
  pendingPushValues.set(key, value);
  const existingTimer = pendingPushTimers.get(key);
  if (existingTimer) clearTimeout(existingTimer);
  const timer = setTimeout(() => {
    pendingPushTimers.delete(key);
    void flushKeyToSupabase(key);
  }, 450);
  pendingPushTimers.set(key, timer);
}

/**
 * Registers the automatic writeStorage -> Supabase hook once per browser session.
 */
export function ensureCloudWriteHook(): void {
  if (hookRegistered) return;
  hookRegistered = true;
  registerStorageWriteHook((key, value) => {
    scheduleCloudSyncPush(key, value);
  });
}

/**
 * Pulls all shared store keys from Supabase into localStorage and notifies React state.
 * If the Supabase table is ready and empty, seeds it from existing local data.
 */
export async function hydrateStoreFromSupabase(): Promise<{
  ok: boolean;
  tableReady: boolean;
  updatedKeys: string[];
}> {
  ensureCloudWriteHook();
  const client = getSupabaseClient();
  if (!client) {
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

    // Seed any local keys that do not yet exist in Supabase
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
        // Ignore unparseable local entries
      }
    }

    if (rowsToSeed.length > 0) {
      await client
        .from(SUPABASE_STATE_TABLE)
        .upsert(rowsToSeed, { onConflict: 'key' });
    }

    if (updatedKeys.length > 0) {
      dispatchCloudSyncEvent(updatedKeys);
    }

    return { ok: true, tableReady: true, updatedKeys };
  } catch {
    return { ok: false, tableReady: tableReadyState === true, updatedKeys: [] };
  }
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
    return {
      configured: true,
      projectId: SUPABASE_PROJECT_ID,
      url: SUPABASE_URL,
      reachable: true,
      tableReady: true,
      syncedKeysCount: Array.isArray(data) ? data.length : 0,
      lastSyncedAt: lastSyncedTimestamp,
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
