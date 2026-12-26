/* eslint-disable no-restricted-globals */
/**
 * Gladyns Marketplace — Background Notification Service Worker (sw.js)
 * Pops native device notifications from the background (even when the browser/app is closed):
 *  1. High-priority Web Push (`push` event) with real PNG icon + monochrome Android status-bar badge
 *  2. Foreground / Realtime SW alerts via postMessage (`SHOW_NOTIFICATION`)
 *  3. Auto re-subscription on `pushsubscriptionchange` so background alerts never expire
 *  4. Deep-link routing on tap (`notificationclick`) straight to the product, order, or admin view
 */

const SW_VERSION = 'gladyns-sw-v4';
const IS_ADMIN_SW =
  typeof self.registration?.scope === 'string' &&
  (/\/admin\/?$/i.test(self.registration.scope) ||
    /^https?:\/\/(?:hq|admin|ops|portal|console)\./i.test(self.registration.scope));
const DEFAULT_ICON = IS_ADMIN_SW ? '/admin-icon-192.png' : '/icon-192.png';
const DEFAULT_BADGE = '/badge-96.png';
const DEFAULT_URL = IS_ADMIN_SW
  ? /^https?:\/\/(?:hq|admin|ops|portal|console)\./i.test(self.location.origin)
    ? '/overview'
    : '/admin'
  : '/';

self.addEventListener('install', (event) => {
  event.waitUntil(self.skipWaiting());
});

self.addEventListener('activate', (event) => {
  event.waitUntil(self.clients.claim());
});

// Network-first navigation handler with clean offline fallback so all mobile & desktop
// browsers recognize both Customer (/) and Admin (/admin) as installable standalone PWAs.
self.addEventListener('fetch', (event) => {
  if (event.request.mode !== 'navigate') return;
  event.respondWith(
    fetch(event.request).catch(
      () =>
        new Response(
          `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${
            IS_ADMIN_SW ? 'Gladyns Admin — Offline' : 'Gladyns Marketplace — Offline'
          }</title><style>body{font-family:system-ui,-apple-system,sans-serif;display:flex;min-height:100vh;margin:0;align-items:center;justify-content:center;background:${
            IS_ADMIN_SW ? '#0F172A;color:#F8FAFC' : '#F4F8FF;color:#0F172A'
          };padding:24px;text-align:center}.card{max-width:360px;padding:28px;border-radius:20px;background:${
            IS_ADMIN_SW ? '#1E293B' : '#FFFFFF'
          };box-shadow:0 20px 40px -20px rgba(15,23,42,.35)}button{margin-top:16px;padding:10px 20px;border:0;border-radius:12px;background:#1D4ED8;color:#fff;font-weight:700;cursor:pointer}</style></head><body><div class="card"><h2>You are offline</h2><p>Reconnect to the internet to continue using ${
            IS_ADMIN_SW ? 'Gladyns Admin' : 'Gladyns Marketplace'
          }.</p><button onclick="location.reload()">Try Again</button></div></body></html>`,
          { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } }
        )
    )
  );
});

function urlBase64ToUint8Array(base64String) {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = atob(base64);
  const output = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; i += 1) {
    output[i] = rawData.charCodeAt(i);
  }
  return output;
}

function buildNotificationOptions(rawPayload) {
  const payload = rawPayload && typeof rawPayload === 'object' ? rawPayload : {};
  const title =
    typeof payload.title === 'string' && payload.title.trim()
      ? payload.title.trim()
      : 'Gladyns Marketplace';
  const body =
    typeof payload.body === 'string' && payload.body.trim()
      ? payload.body.trim()
      : 'You have a new update from Gladyns Marketplace.';
  const targetUrl =
    typeof payload.url === 'string' && payload.url.trim()
      ? payload.url.trim()
      : DEFAULT_URL;
  const tag =
    typeof payload.tag === 'string' && payload.tag.trim()
      ? payload.tag.trim()
      : `gladyns-${Date.now()}`;

  const options = {
    body,
    icon:
      typeof payload.icon === 'string' && payload.icon.trim()
        ? payload.icon.trim()
        : DEFAULT_ICON,
    badge:
      typeof payload.badge === 'string' && payload.badge.trim()
        ? payload.badge.trim()
        : DEFAULT_BADGE,
    tag,
    renotify: true,
    silent: false,
    requireInteraction: Boolean(payload.requireInteraction),
    vibrate: [200, 100, 200, 100, 200],
    timestamp: typeof payload.timestamp === 'number' ? payload.timestamp : Date.now(),
    actions: [
      {
        action: 'open',
        title: payload.role === 'admin' ? 'View Order' : 'View Now',
      },
    ],
    data: {
      url: targetUrl,
      notificationId: payload.notificationId || tag,
      role: payload.role || 'customer',
      swVersion: SW_VERSION,
    },
  };

  if (typeof payload.image === 'string' && /^https?:\/\//i.test(payload.image.trim())) {
    options.image = payload.image.trim();
  }

  return { title, options };
}

// 1. Real background Web Push — wakes device & pops up OS banner even when site/browser is closed
self.addEventListener('push', (event) => {
  let payload = {};
  if (event.data) {
    try {
      payload = event.data.json();
    } catch {
      try {
        payload = { body: event.data.text() };
      } catch {
        payload = {};
      }
    }
  }

  const { title, options } = buildNotificationOptions(payload);
  event.waitUntil(self.registration.showNotification(title, options));
});

// 2. Direct page -> Service Worker command (live realtime alerts while tab is open/backgrounded)
self.addEventListener('message', (event) => {
  const msg = event.data;
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }

  if (msg.type === 'SHOW_NOTIFICATION') {
    const { title, options } = buildNotificationOptions(msg.payload);
    event.waitUntil(self.registration.showNotification(title, options));
  }
});

// 3. Automatic background re-subscription if OS/browser rotates the push endpoint
self.addEventListener('pushsubscriptionchange', (event) => {
  event.waitUntil(
    (async () => {
      try {
        const keyResp = await fetch('/api/push/public-key');
        if (!keyResp.ok) return;
        const keyData = await keyResp.json();
        if (!keyData || !keyData.publicKey) return;

        const newSub = await self.registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(keyData.publicKey),
        });

        await fetch('/api/push/subscribe', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            subscription: newSub.toJSON(),
            role: 'customer',
          }),
        });
      } catch {
        // Best-effort silent refresh
      }
    })()
  );
});

// 4. Tap/click on the background notification -> open or focus the exact destination page
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const rawUrl =
    (event.notification &&
      event.notification.data &&
      typeof event.notification.data.url === 'string' &&
      event.notification.data.url) ||
    DEFAULT_URL;

  const destinationUrl = new URL(rawUrl, self.location.origin).href;
  const isAdminDestination = new URL(destinationUrl).pathname.startsWith('/admin');

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then((windowClients) => {
        for (const client of windowClients) {
          try {
            const clientPath = new URL(client.url).pathname;
            const clientIsAdmin = clientPath.startsWith('/admin');
            if (clientIsAdmin === isAdminDestination && 'focus' in client) {
              if ('navigate' in client && client.url !== destinationUrl) {
                return client.navigate(destinationUrl).then((navigated) =>
                  navigated && 'focus' in navigated ? navigated.focus() : client.focus()
                );
              }
              return client.focus();
            }
          } catch {
            // Fall through to openWindow
          }
        }
        if (self.clients.openWindow) {
          return self.clients.openWindow(destinationUrl);
        }
        return undefined;
      })
  );
});
