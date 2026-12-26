import { useCallback, useEffect, useState } from 'react';

export type PwaAppVariant = 'storefront' | 'admin';

export interface BeforeInstallPromptEvent extends Event {
  readonly platforms: string[];
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

interface PwaStoreSnapshot {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isStandalone: boolean;
  justInstalled: boolean;
}

type Listener = () => void;

const listeners = new Set<Listener>();
let initialized = false;

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: window-controls-overlay)').matches ||
      Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
    );
  } catch {
    return false;
  }
}

export function detectIsIos(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return (
    /iPad|iPhone|iPod/.test(ua) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  );
}

export function detectIsAndroid(): boolean {
  if (typeof navigator === 'undefined') return false;
  return /Android/i.test(navigator.userAgent || '');
}

const snapshot: PwaStoreSnapshot = {
  deferredPrompt: null,
  isStandalone: detectStandalone(),
  justInstalled: false,
};

function emitChange(): void {
  listeners.forEach((fn) => {
    try {
      fn();
    } catch {
      // Ignore subscriber errors
    }
  });
}

/**
 * Attaches global `beforeinstallprompt`, `appinstalled`, and display-mode listeners once.
 * Call this early in `src/main.tsx` and `src/admin/main.tsx` so the browser install event
 * is captured even before React finishes mounting.
 */
export function initPwaInstallListener(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  snapshot.isStandalone = detectStandalone();

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    snapshot.deferredPrompt = event as BeforeInstallPromptEvent;
    snapshot.justInstalled = false;
    emitChange();
  });

  window.addEventListener('appinstalled', () => {
    snapshot.deferredPrompt = null;
    snapshot.justInstalled = true;
    emitChange();
  });

  try {
    const mql = window.matchMedia('(display-mode: standalone)');
    const handleDisplayModeChange = () => {
      snapshot.isStandalone = detectStandalone();
      emitChange();
    };
    if (typeof mql.addEventListener === 'function') {
      mql.addEventListener('change', handleDisplayModeChange);
    }
  } catch {
    // Ignore unsupported matchMedia listeners
  }
}

// Automatically attach as soon as this module is evaluated in a browser context
initPwaInstallListener();

export interface PwaAppMeta {
  variant: PwaAppVariant;
  appName: string;
  shortName: string;
  iconSrc: string;
  tagline: string;
  otherAppName: string;
  manifestPath: string;
  scopePath: string;
}

export function getPwaAppMeta(variant: PwaAppVariant): PwaAppMeta {
  if (variant === 'admin') {
    const isDedicatedHost =
      typeof window !== 'undefined' &&
      /^(hq|admin|ops|portal|console)\./i.test(window.location.hostname || '');
    return {
      variant: 'admin',
      appName: isDedicatedHost ? 'Gladyns Admin HQ' : 'Gladyns Admin',
      shortName: isDedicatedHost ? 'Gladyns HQ' : 'Gladyns Admin',
      iconSrc: '/admin-icon-192.png',
      tagline: 'Standalone operations console with instant order alerts',
      otherAppName: 'Gladyns Marketplace',
      manifestPath: isDedicatedHost
        ? '/hq-admin-manifest.webmanifest'
        : '/admin-manifest.webmanifest',
      scopePath: isDedicatedHost ? '/' : '/admin',
    };
  }
  return {
    variant: 'storefront',
    appName: 'Gladyns Marketplace',
    shortName: 'Gladyns',
    iconSrc: '/icon-192.png',
    tagline: 'Faster shopping, deals & order tracking from your Home Screen',
    otherAppName: 'Gladyns Admin',
    manifestPath: '/manifest.webmanifest',
    scopePath: '/',
  };
}

export function usePwaInstall(variant: PwaAppVariant) {
  const [, setTick] = useState(0);
  const [installing, setInstalling] = useState(false);
  const [showManualGuide, setShowManualGuide] = useState(false);
  const [installResult, setInstallResult] = useState<'idle' | 'accepted' | 'dismissed'>('idle');

  useEffect(() => {
    initPwaInstallListener();
    const onUpdate = () => setTick((n) => n + 1);
    listeners.add(onUpdate);
    return () => {
      listeners.delete(onUpdate);
    };
  }, []);

  const isStandalone = snapshot.isStandalone;
  const isInstalled = isStandalone || snapshot.justInstalled;
  const canNativeInstall = Boolean(snapshot.deferredPrompt) && !isInstalled;
  const isIos = detectIsIos();
  const isAndroid = detectIsAndroid();
  const meta = getPwaAppMeta(variant);

  const triggerInstall = useCallback(async (): Promise<'accepted' | 'dismissed' | 'manual'> => {
    if (isInstalled) return 'accepted';

    const promptEvent = snapshot.deferredPrompt;
    if (!promptEvent) {
      setShowManualGuide(true);
      return 'manual';
    }

    setInstalling(true);
    try {
      await promptEvent.prompt();
      const choice = await promptEvent.userChoice;
      if (choice.outcome === 'accepted') {
        snapshot.deferredPrompt = null;
        snapshot.justInstalled = true;
        setInstallResult('accepted');
        emitChange();
        return 'accepted';
      }
      setInstallResult('dismissed');
      return 'dismissed';
    } catch {
      setShowManualGuide(true);
      return 'manual';
    } finally {
      setInstalling(false);
    }
  }, [isInstalled]);

  return {
    meta,
    canNativeInstall,
    isStandalone,
    isInstalled,
    isIos,
    isAndroid,
    installing,
    installResult,
    showManualGuide,
    openManualGuide: () => setShowManualGuide(true),
    closeManualGuide: () => setShowManualGuide(false),
    triggerInstall,
  };
}
