import { createRoot } from 'react-dom/client';
import { AdminApp } from './AdminApp';
import { LanguageProvider } from '../utils/i18n';
import { STORAGE_KEYS } from '../utils/marketplaceStorage';
import { initPwaInstallListener } from '../utils/pwaInstall';
import { registerNotificationServiceWorker } from '../utils/pushNotifications';
import { isDedicatedAdminHost } from '../utils/urlRouting';
import '../index.css';

const hostname = (typeof window !== 'undefined' ? window.location.hostname : '').toLowerCase();
const isLocalDev = hostname === 'localhost' || hostname === '127.0.0.1';
const isAllowedAdminDomain = isLocalDev || isDedicatedAdminHost(hostname);

if (!isAllowedAdminDomain) {
  document.title = '404 Page Not Found — Gladyns Marketplace';
  createRoot(document.getElementById('admin-root')!).render(
    <div className="min-h-screen flex flex-col items-center justify-center bg-white px-5 text-center">
      <h1 className="font-display text-5xl font-extrabold text-[#1D4ED8]">404</h1>
      <p className="mt-2 text-lg font-bold text-slate-900">Page Not Found</p>
      <p className="mt-1 text-sm text-slate-500 max-w-sm">
        The page you requested does not exist on Gladyns Marketplace.
      </p>
      <a
        href="/"
        className="mt-5 inline-flex items-center justify-center h-11 px-6 rounded-full bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-xs font-bold transition-colors"
      >
        Back to Storefront
      </a>
    </div>
  );
} else {
  // Capture beforeinstallprompt early & register isolated Admin Service Worker
  initPwaInstallListener();
  void registerNotificationServiceWorker();

  createRoot(document.getElementById('admin-root')!).render(
    <LanguageProvider storageKey={STORAGE_KEYS.adminLanguage}>
      <AdminApp />
    </LanguageProvider>
  );
}
