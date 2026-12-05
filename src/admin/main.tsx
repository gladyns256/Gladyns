import { createRoot } from 'react-dom/client';
import { AdminApp } from './AdminApp';
import { LanguageProvider } from '../utils/i18n';
import { STORAGE_KEYS } from '../utils/marketplaceStorage';
import '../index.css';

createRoot(document.getElementById('admin-root')!).render(
  <LanguageProvider storageKey={STORAGE_KEYS.adminLanguage}>
    <AdminApp />
  </LanguageProvider>
);
