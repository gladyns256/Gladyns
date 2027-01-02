/**
 * Optional zero-bloat marketing pixel loader (GA4 + Meta Pixel).
 * Only loads external tracking scripts when VITE_GA4_ID or VITE_META_PIXEL_ID
 * is explicitly configured in environment variables (e.g. Vercel Project Settings).
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
    fbq?: (...args: unknown[]) => void;
    _fbq?: unknown;
  }
}

const GA4_ID = String(import.meta.env.VITE_GA4_ID || '').trim();
const META_PIXEL_ID = String(import.meta.env.VITE_META_PIXEL_ID || '').trim();

let initialized = false;

export function initMarketingPixels(): void {
  if (initialized || typeof window === 'undefined' || typeof document === 'undefined') return;
  initialized = true;

  if (GA4_ID) {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag(...args: unknown[]) {
      window.dataLayer?.push(args);
    };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID, { send_page_view: true });

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_ID)}`;
    document.head.appendChild(script);
  }

  if (META_PIXEL_ID) {
    if (!window.fbq) {
      const fbqFn: any = function (...args: unknown[]) {
        if (fbqFn.callMethod) {
          fbqFn.callMethod.apply(fbqFn, args);
        } else {
          fbqFn.queue.push(args);
        }
      };
      fbqFn.push = fbqFn;
      fbqFn.loaded = true;
      fbqFn.version = '2.0';
      fbqFn.queue = [];
      window.fbq = fbqFn;
      window._fbq = fbqFn;

      const script = document.createElement('script');
      script.async = true;
      script.src = 'https://connect.facebook.net/en_US/fbevents.js';
      document.head.appendChild(script);
    }
    window.fbq?.('init', META_PIXEL_ID);
    window.fbq?.('track', 'PageView');
  }
}

export function trackPageView(path: string, title?: string): void {
  if (typeof window === 'undefined') return;
  if (GA4_ID && window.gtag) {
    window.gtag('event', 'page_view', {
      page_path: path,
      page_title: title || document.title,
    });
  }
  if (META_PIXEL_ID && window.fbq) {
    window.fbq('track', 'PageView');
  }
}

export function trackViewProduct(product: {
  id: string;
  name: string;
  price: number;
  category?: string;
}): void {
  if (typeof window === 'undefined') return;
  if (GA4_ID && window.gtag) {
    window.gtag('event', 'view_item', {
      currency: 'XOF',
      value: Number(product.price) || 0,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: product.category || 'Electronics',
          price: Number(product.price) || 0,
          quantity: 1,
        },
      ],
    });
  }
  if (META_PIXEL_ID && window.fbq) {
    window.fbq('track', 'ViewContent', {
      content_ids: [product.id],
      content_name: product.name,
      content_category: product.category || 'Electronics',
      content_type: 'product',
      value: Number(product.price) || 0,
      currency: 'XOF',
    });
  }
}

export function trackAddToCart(product: {
  id: string;
  name: string;
  price: number;
  quantity?: number;
  category?: string;
}): void {
  if (typeof window === 'undefined') return;
  const qty = Math.max(1, Number(product.quantity) || 1);
  const value = (Number(product.price) || 0) * qty;
  if (GA4_ID && window.gtag) {
    window.gtag('event', 'add_to_cart', {
      currency: 'XOF',
      value,
      items: [
        {
          item_id: product.id,
          item_name: product.name,
          item_category: product.category || 'Electronics',
          price: Number(product.price) || 0,
          quantity: qty,
        },
      ],
    });
  }
  if (META_PIXEL_ID && window.fbq) {
    window.fbq('track', 'AddToCart', {
      content_ids: [product.id],
      content_name: product.name,
      content_type: 'product',
      value,
      currency: 'XOF',
    });
  }
}

export function trackPurchase(order: {
  orderId: string;
  total: number;
  items: Array<{ id: string; name: string; price: number; quantity: number }>;
}): void {
  if (typeof window === 'undefined') return;
  const value = Number(order.total) || 0;
  if (GA4_ID && window.gtag) {
    window.gtag('event', 'purchase', {
      transaction_id: order.orderId,
      currency: 'XOF',
      value,
      items: order.items.map((item) => ({
        item_id: item.id,
        item_name: item.name,
        price: Number(item.price) || 0,
        quantity: Math.max(1, Number(item.quantity) || 1),
      })),
    });
  }
  if (META_PIXEL_ID && window.fbq) {
    window.fbq('track', 'Purchase', {
      content_ids: order.items.map((item) => item.id),
      content_type: 'product',
      num_items: order.items.reduce((sum, item) => sum + Math.max(1, Number(item.quantity) || 1), 0),
      value,
      currency: 'XOF',
    });
  }
}
