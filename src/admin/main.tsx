import { createRoot } from 'react-dom/client';
import { AdminApp } from './AdminApp';
import { LanguageProvider } from '../utils/i18n';
import { STORAGE_KEYS } from '../utils/marketplaceStorage';
import { initPwaInstallListener } from '../utils/pwaInstall';
import { registerNotificationServiceWorker } from '../utils/pushNotifications';
import '../index.css';

// Capture beforeinstallprompt early & register isolated Admin Service Worker (/admin-sw.js, scope /admin)
initPwaInstallListener();
void registerNotificationServiceWorker();

createRoot(document.getElementById('admin-root')!).render(
  <LanguageProvider storageKey={STORAGE_KEYS.adminLanguage}>
    <AdminApp />
  </LanguageProvider>
);
