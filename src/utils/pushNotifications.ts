/**
 * Gladyns Marketplace — Service Worker & Web Push Notification Client
 *
 * Manages:
 *  - Registering `/sw.js` at root scope `/`
 *  - Requesting browser/OS notification permissions
 *  - Subscribing / unsubscribing via standard Web Push (VAPID) backed by Supabase Cloud
 *  - Sending instant native OS notifications through the Service Worker when live
 *    Supabase realtime events arrive (with per-device deduplication)
 *  - Dispatching real background Web Push alerts for new orders, order updates,
 *    new products/deals, restocks, and Admin broadcast announcements
 */

export type PushRole = 'customer' | 'admin';

export interface PushCounts {
  total: number;
  customers: number;
  admins: number;
}

export interface PushNotificationState {
  supported: boolean;
  pushManagerSupported: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  endpoint: string | null;
  isIosNeedsHomescreen: boolean;
  counts?: PushCounts;
}

export interface SwNotificationPayload {
  title: string;
  body: string;
  url?: string;
  image?: string;
  tag?: string;
  role?: PushRole;
  requireInteraction?: boolean;
}

const SEEN_TAGS_STORAGE_KEY = 'gladyns_sw_seen_notification_tags_v1';
const MAX_SEEN_TAGS = 160;

const swRegistrationPromises = new Map<string, Promise<ServiceWorkerRegistration | null>>();

function resolveServiceWorkerConfig(): { scriptUrl: string; scope: string } {
  if (typeof window !== 'undefined') {
    const host = (window.location.hostname || '').toLowerCase();
    if (host === 'hq.gladyns.store' || /^(hq|admin|ops|portal|console)\./i.test(host)) {
      return { scriptUrl: '/admin-sw.js', scope: '/' };
    }
    const p = window.location.pathname || '/';
    if (p === '/admin' || p === '/admin.html' || p.startsWith('/admin/')) {
      return { scriptUrl: '/admin-sw.js', scope: '/admin' };
    }
  }
  return { scriptUrl: '/sw.js', scope: '/' };
}

function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

function detectIosNeedsHomescreen(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isIos =
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  if (!isIos) return false;
  const isStandalone =
    window.matchMedia?.('(display-mode: standalone)')?.matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone);
  return !isStandalone;
}

function hasSeenTag(tag: string): boolean {
  try {
    const raw = localStorage.getItem(SEEN_TAGS_STORAGE_KEY);
    if (!raw) return false;
    const list = JSON.parse(raw) as unknown;
    return Array.isArray(list) && list.includes(tag);
  } catch {
    return false;
  }
}

function markTagSeen(tag: string): void {
  try {
    const raw = localStorage.getItem(SEEN_TAGS_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const list = Array.isArray(parsed)
      ? parsed.filter((item): item is string => typeof item === 'string')
      : [];
    if (list.includes(tag)) return;
    const next = [tag, ...list].slice(0, MAX_SEEN_TAGS);
    localStorage.setItem(SEEN_TAGS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function isServiceWorkerNotificationSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'Notification' in window &&
    window.isSecureContext
  );
}

/**
 * Registers the isolated Service Worker once per route scope:
 * - `/admin-sw.js` (`scope: '/admin'`) on Admin routes
 * - `/sw.js` (`scope: '/'`) on Storefront routes
 */
export function registerNotificationServiceWorker(): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator) || !window.isSecureContext) {
    return Promise.resolve(null);
  }
  const { scriptUrl, scope } = resolveServiceWorkerConfig();
  const existing = swRegistrationPromises.get(scope);
  if (existing) return existing;

  const registrationPromise = navigator.serviceWorker
    .register(scriptUrl, { scope })
    .then((reg) => {
      // Trigger background check for updated SW without blocking
      reg.update().catch(() => {});
      return reg;
    })
    .catch(() => null);

  swRegistrationPromises.set(scope, registrationPromise);
  return registrationPromise;
}

async function fetchPushPublicKeyAndCounts(): Promise<{
  publicKey: string | null;
  counts?: PushCounts;
}> {
  try {
    const resp = await fetch('/api/push/public-key');
    if (!resp.ok) return { publicKey: null };
    const data = (await resp.json()) as {
      ok?: boolean;
      publicKey?: string;
      counts?: PushCounts;
    };
    return {
      publicKey: data.ok && typeof data.publicKey === 'string' ? data.publicKey : null,
      counts: data.counts,
    };
  } catch {
    return { publicKey: null };
  }
}

/**
 * Inspects current browser SW, Notification permission, and active PushSubscription state.
 */
export async function getPushSubscriptionState(
  includeServerCounts = false
): Promise<PushNotificationState> {
  const isIosNeedsHomescreen = detectIosNeedsHomescreen();
  const supported = isServiceWorkerNotificationSupported();
  const pushManagerSupported = supported && 'PushManager' in window;

  if (!supported) {
    return {
      supported: false,
      pushManagerSupported: false,
      permission: 'unsupported',
      subscribed: false,
      endpoint: null,
      isIosNeedsHomescreen,
    };
  }

  const permission = Notification.permission;
  let subscribed = false;
  let endpoint: string | null = null;

  try {
    const reg = await registerNotificationServiceWorker();
    if (reg && pushManagerSupported && reg.pushManager) {
      const existing = await reg.pushManager.getSubscription();
      if (existing) {
        subscribed = true;
        endpoint = existing.endpoint;
      }
    }
  } catch {
    // Ignore read errors
  }

  let counts: PushCounts | undefined;
  if (includeServerCounts) {
    const info = await fetchPushPublicKeyAndCounts();
    counts = info.counts;
  }

  return {
    supported,
    pushManagerSupported,
    permission,
    subscribed,
    endpoint,
    isIosNeedsHomescreen,
    counts,
  };
}

/**
 * Syncs an already-granted browser push subscription with the server (e.g. when a customer
 * logs in or switches accounts, or when Admin authenticates).
 */
export async function syncExistingPushSubscription(options: {
  role: PushRole;
  customerId?: string;
  adminToken?: string;
}): Promise<boolean> {
  if (!isServiceWorkerNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }
  try {
    const reg = await registerNotificationServiceWorker();
    const sub = await reg?.pushManager?.getSubscription();
    if (!sub) return false;

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (options.role === 'admin' && options.adminToken) {
      headers.Authorization = `Bearer ${options.adminToken}`;
    }

    const resp = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subscription: sub.toJSON(),
        role: options.role,
        customerId: options.role === 'customer' ? options.customerId : undefined,
      }),
    });
    return resp.ok;
  } catch {
    return false;
  }
}

/**
 * Requests browser permission, subscribes to Web Push through `/sw.js`, and saves the
 * subscription in Supabase Cloud via `/api/push/subscribe`.
 */
export async function enablePushNotifications(options: {
  role: PushRole;
  customerId?: string;
  adminToken?: string;
}): Promise<{
  ok: boolean;
  permission: NotificationPermission | 'unsupported';
  subscribed: boolean;
  endpoint?: string;
  counts?: PushCounts;
  error?: string;
}> {
  if (!isServiceWorkerNotificationSupported()) {
    const iosHint = detectIosNeedsHomescreen()
      ? 'On iPhone/iPad, tap Share -> "Add to Home Screen", then open the app to enable Push Notifications.'
      : 'Push notifications require a modern HTTPS browser.';
    return {
      ok: false,
      permission: 'unsupported',
      subscribed: false,
      error: iosHint,
    };
  }

  let permission = Notification.permission;
  if (permission === 'default') {
    permission = await Notification.requestPermission();
  }

  if (permission !== 'granted') {
    return {
      ok: false,
      permission,
      subscribed: false,
      error:
        permission === 'denied'
          ? 'Notifications are blocked in your browser settings. Allow notifications for this site and try again.'
          : 'Notification permission was dismissed.',
    };
  }

  const reg = await registerNotificationServiceWorker();
  if (!reg) {
    return {
      ok: false,
      permission,
      subscribed: false,
      error: 'Service Worker could not be registered on this browser.',
    };
  }

  // Wait until SW is active
  const readyReg = await navigator.serviceWorker.ready.catch(() => reg);

  if (!('PushManager' in window) || !readyReg.pushManager) {
    // Still allow local SW notifications even if PushManager is unavailable
    return {
      ok: true,
      permission,
      subscribed: false,
    };
  }

  const { publicKey } = await fetchPushPublicKeyAndCounts();
  if (!publicKey) {
    return {
      ok: true,
      permission,
      subscribed: false,
      error: 'Browser alerts enabled locally (background push key unavailable).',
    };
  }

  try {
    let sub = await readyReg.pushManager.getSubscription();
    if (!sub) {
      sub = await readyReg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
    }

    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (options.role === 'admin' && options.adminToken) {
      headers.Authorization = `Bearer ${options.adminToken}`;
    }

    const saveResp = await fetch('/api/push/subscribe', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        subscription: sub.toJSON(),
        role: options.role,
        customerId: options.role === 'customer' ? options.customerId : undefined,
      }),
    });

    const saveData = (await saveResp.json().catch(() => ({}))) as {
      ok?: boolean;
      error?: string;
      counts?: PushCounts;
    };

    if (!saveResp.ok || !saveData.ok) {
      return {
        ok: false,
        permission,
        subscribed: false,
        error: saveData.error || 'Unable to register device subscription on server.',
      };
    }

    return {
      ok: true,
      permission,
      subscribed: true,
      endpoint: sub.endpoint,
      counts: saveData.counts,
    };
  } catch (err) {
    return {
      ok: false,
      permission,
      subscribed: false,
      error:
        err instanceof Error
          ? err.message
          : 'Could not subscribe this device to push notifications.',
    };
  }
}

/**
 * Unsubscribes this device from Web Push and removes it from Supabase Cloud.
 */
export async function disablePushNotifications(): Promise<{ ok: boolean; error?: string }> {
  if (!isServiceWorkerNotificationSupported()) {
    return { ok: true };
  }
  try {
    const reg = await registerNotificationServiceWorker();
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      const endpoint = sub.endpoint;
      await sub.unsubscribe().catch(() => {});
      await fetch('/api/push/unsubscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint }),
      }).catch(() => {});
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Unable to disable push notifications.',
    };
  }
}

/**
 * Displays a native OS notification directly via the active Service Worker (`sw.js`),
 * deduplicated by `tag` so the same notification is never popped twice on one device.
 */
export async function triggerServiceWorkerNotification(
  payload: SwNotificationPayload,
  options?: { deduplicate?: boolean }
): Promise<boolean> {
  if (!isServiceWorkerNotificationSupported() || Notification.permission !== 'granted') {
    return false;
  }
  const deduplicate = options?.deduplicate !== false;
  const tag = payload.tag || `gladyns-${payload.title}`;
  if (deduplicate && hasSeenTag(tag)) {
    return false;
  }

  try {
    const reg = await registerNotificationServiceWorker();
    const readyReg = reg ? await navigator.serviceWorker.ready.catch(() => reg) : null;
    if (readyReg) {
      const notifOptions: NotificationOptions & {
        image?: string;
        renotify?: boolean;
        silent?: boolean;
      } = {
        body: payload.body,
        icon: '/icon-192.png',
        badge: '/badge-96.png',
        tag,
        renotify: true,
        silent: false,
        requireInteraction: Boolean(payload.requireInteraction),
        data: {
          url: payload.url || '/',
          role: payload.role || 'customer',
        },
      };
      if (payload.image && /^https?:\/\//i.test(payload.image)) {
        notifOptions.image = payload.image;
      }
      await readyReg.showNotification(payload.title, notifOptions);
      if (deduplicate) markTagSeen(tag);
      return true;
    }
  } catch {
    // Fallback to Window Notification API below
  }

  try {
    new Notification(payload.title, {
      body: payload.body,
      icon: '/icon-192.png',
      tag,
    });
    if (deduplicate) markTagSeen(tag);
    return true;
  } catch {
    return false;
  }
}

/**
 * Marks existing notification IDs as already seen on initial page load so old notifications
 * do not pop up as OS alerts when the user first opens the site.
 */
export function seedSeenNotificationTags(tags: string[]): void {
  for (const tag of tags) {
    if (tag) markTagSeen(tag);
  }
}

/**
 * Sends a real end-to-end Web Push test notification to this device (with optional delay
 * so the user can minimize or close the browser to verify true background delivery).
 */
export async function sendTestPushNotification(
  role: PushRole,
  delaySec = 0
): Promise<{
  ok: boolean;
  via: 'web-push' | 'service-worker' | 'none';
  error?: string;
}> {
  if (!isServiceWorkerNotificationSupported() || Notification.permission !== 'granted') {
    return {
      ok: false,
      via: 'none',
      error: 'Please enable notifications first.',
    };
  }

  const safeDelay = Math.max(0, Math.min(8, Math.round(delaySec)));

  try {
    const reg = await registerNotificationServiceWorker();
    const sub = await reg?.pushManager?.getSubscription();
    if (sub) {
      const resp = await fetch('/api/push/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ endpoint: sub.endpoint, role, delaySec: safeDelay }),
      });
      if (resp.ok) {
        const data = (await resp.json().catch(() => ({}))) as { ok?: boolean };
        if (data.ok) {
          return { ok: true, via: 'web-push' };
        }
      }
    }
  } catch {
    // Fall through to local SW notification test
  }

  if (safeDelay > 0) {
    await new Promise((resolve) => window.setTimeout(resolve, safeDelay * 1000));
  }

  const shown = await triggerServiceWorkerNotification(
    {
      title: role === 'admin' ? 'Gladyns Admin Notifications Active' : 'Gladyns Notifications Active',
      body:
        role === 'admin'
          ? 'Your Admin notification service worker is active and ready for live order alerts.'
          : 'Your Gladyns notification service worker is active for order updates & deals.',
      url: role === 'admin' ? '/admin/orders' : '/hot-deals',
      tag: `gladyns-local-test-${Date.now()}`,
      role,
    },
    { deduplicate: false }
  );

  return shown
    ? { ok: true, via: 'service-worker' }
    : { ok: false, via: 'none', error: 'Unable to display test notification.' };
}

/**
 * Notifies subscribed Admin devices when a customer places a new order.
 */
export async function notifyAdminsOfNewOrder(payload: {
  orderId: string;
  customerName: string;
  totalFormatted: string;
  itemSummary?: string;
  image?: string;
}): Promise<void> {
  try {
    await fetch('/api/push/notify-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
  } catch {
    // Non-blocking background alert
  }
}

/**
 * Admin-authenticated Web Push dispatcher (order updates, new products, restocks, custom broadcasts).
 */
export async function sendAdminPushNotification(
  adminToken: string | undefined,
  payload: {
    audience: 'all' | 'customers' | 'admins' | 'customer' | 'customers_list';
    customerId?: string;
    customerIds?: string[];
    title: string;
    body: string;
    url?: string;
    image?: string;
    tag?: string;
  }
): Promise<{
  ok: boolean;
  sent: number;
  failed: number;
  totalTargets: number;
  error?: string;
}> {
  if (!adminToken) {
    return { ok: false, sent: 0, failed: 0, totalTargets: 0, error: 'Admin session required.' };
  }
  try {
    const resp = await fetch('/api/push/send', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(payload),
    });
    const data = (await resp.json().catch(() => ({}))) as {
      ok?: boolean;
      sent?: number;
      failed?: number;
      totalTargets?: number;
      error?: string;
    };
    return {
      ok: Boolean(resp.ok && data.ok),
      sent: Number(data.sent || 0),
      failed: Number(data.failed || 0),
      totalTargets: Number(data.totalTargets || 0),
      error: data.error,
    };
  } catch (err) {
    return {
      ok: false,
      sent: 0,
      failed: 0,
      totalTargets: 0,
      error: err instanceof Error ? err.message : 'Network error sending push notification.',
    };
  }
}
