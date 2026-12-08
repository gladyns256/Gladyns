import React from 'react';
import {
  CheckCircle2,
  Download,
  MoreVertical,
  PlusSquare,
  Share,
  ShieldCheck,
  Smartphone,
  Sparkles,
  X,
} from 'lucide-react';
import { PwaAppVariant, usePwaInstall } from '../utils/pwaInstall';

interface PwaInstallButtonProps {
  variant: PwaAppVariant;
  layout?: 'compact' | 'sidebar-card' | 'pill' | 'icon-only';
  darkSurface?: boolean;
  onActionDone?: () => void;
  className?: string;
}

/**
 * Dual-PWA Install Trigger + Native/iOS Install Guide Modal.
 * - `variant="storefront"` installs "Gladyns Marketplace" (Royal Blue icon, scope `/`).
 * - `variant="admin"` installs "Gladyns Admin" (Obsidian Navy + Gold icon, scope `/admin`).
 * Automatically hides itself once the user is running inside the installed standalone app.
 */
export const PwaInstallButton: React.FC<PwaInstallButtonProps> = ({
  variant,
  layout = 'compact',
  darkSurface = false,
  onActionDone,
  className = '',
}) => {
  const {
    meta,
    canNativeInstall,
    isStandalone,
    isInstalled,
    isIos,
    isAndroid,
    installing,
    showManualGuide,
    closeManualGuide,
    triggerInstall,
  } = usePwaInstall(variant);

  // Hide completely when already running inside the installed standalone app
  if (isStandalone) return null;

  const isAdmin = variant === 'admin';

  const handleClick = async () => {
    const outcome = await triggerInstall();
    if (outcome === 'accepted' && onActionDone) {
      onActionDone();
    }
  };

  const renderTrigger = () => {
    if (isInstalled) {
      if (layout === 'icon-only' || layout === 'compact') {
        return (
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 h-8 rounded-full text-[11px] font-bold ${
              isAdmin
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                : darkSurface
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-400/30'
                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
            } ${className}`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            <span>Installed</span>
          </span>
        );
      }

      return (
        <div
          className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-2xl bg-emerald-50 border border-emerald-200/80 text-emerald-800 ${className}`}
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <div className="min-w-0">
            <p className="text-xs font-extrabold leading-tight">{meta.appName} Installed</p>
            <p className="text-[11px] text-emerald-700/85 leading-snug">
              Open it anytime from your Home Screen.
            </p>
          </div>
        </div>
      );
    }

    if (layout === 'icon-only') {
      return (
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={installing}
          aria-label={`Install ${meta.appName}`}
          title={`Install ${meta.appName}`}
          className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all cursor-pointer active:scale-95 ${
            isAdmin
              ? 'bg-[#0F172A] hover:bg-slate-800 text-amber-300 shadow-xs'
              : 'bg-[#1D4ED8] hover:bg-[#1E40AF] text-white shadow-xs'
          } ${className}`}
        >
          <Download className="w-[17px] h-[17px]" />
        </button>
      );
    }

    if (layout === 'compact') {
      return (
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={installing}
          aria-label={`Install ${meta.appName}`}
          title={`Install ${meta.appName} as a standalone app`}
          className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-bold transition-all cursor-pointer active:scale-95 whitespace-nowrap ${
            isAdmin
              ? 'bg-[#0F172A] hover:bg-slate-800 text-white ring-1 ring-amber-400/35 shadow-[0_6px_16px_-8px_rgba(15,23,42,0.65)]'
              : darkSurface
                ? 'bg-[#FACC15] hover:bg-yellow-300 text-black shadow-xs'
                : 'bg-[#F4F8FF] hover:bg-blue-50 text-[#1D4ED8] ring-1 ring-[#1D4ED8]/25 hover:ring-[#1D4ED8]/45'
          } ${className}`}
        >
          <Download
            className={`w-3.5 h-3.5 shrink-0 ${isAdmin ? 'text-amber-300' : ''}`}
          />
          <span className="hidden sm:inline">
            {installing ? 'Installing...' : isAdmin ? 'Install Admin App' : 'Install App'}
          </span>
          <span className="sm:hidden">{installing ? '...' : 'Install'}</span>
        </button>
      );
    }

    if (layout === 'pill') {
      return (
        <button
          type="button"
          onClick={() => void handleClick()}
          disabled={installing}
          className={`inline-flex items-center justify-center gap-2 h-10 px-4 rounded-2xl text-xs font-bold transition-all cursor-pointer active:scale-[0.98] ${
            isAdmin
              ? 'bg-[#0F172A] hover:bg-slate-800 text-white border border-slate-700/80 shadow-[0_10px_24px_-12px_rgba(15,23,42,0.55)]'
              : 'bg-gradient-to-r from-[#1D4ED8] to-[#2563EB] hover:from-[#1E40AF] hover:to-[#1D4ED8] text-white shadow-[0_10px_24px_-12px_rgba(29,78,216,0.6)]'
          } ${className}`}
        >
          <img
            src={meta.iconSrc}
            alt=""
            className="w-5 h-5 rounded-md object-cover shrink-0 ring-1 ring-white/25"
          />
          <span>
            {installing
              ? 'Preparing Install...'
              : isAdmin
                ? 'Install Gladyns Admin App'
                : 'Install Gladyns App'}
          </span>
          <Download className={`w-3.5 h-3.5 shrink-0 ${isAdmin ? 'text-amber-300' : 'text-blue-100'}`} />
        </button>
      );
    }

    // layout === 'sidebar-card'
    return (
      <button
        type="button"
        onClick={() => void handleClick()}
        disabled={installing}
        className={`w-full text-left group relative overflow-hidden rounded-2xl p-3 transition-all cursor-pointer active:scale-[0.99] ${
          isAdmin
            ? 'bg-gradient-to-br from-[#0F172A] via-[#1E293B] to-[#0F172A] text-white ring-1 ring-slate-700/80 shadow-[0_14px_28px_-14px_rgba(15,23,42,0.65)] hover:ring-amber-400/50'
            : 'bg-gradient-to-br from-[#1D4ED8] via-[#2563EB] to-[#1E40AF] text-white ring-1 ring-blue-400/30 shadow-[0_14px_28px_-14px_rgba(29,78,216,0.6)] hover:brightness-105'
        } ${className}`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-8 -right-6 w-24 h-24 rounded-full blur-2xl ${
            isAdmin ? 'bg-amber-400/20' : 'bg-sky-300/30'
          }`}
        />
        <div className="relative flex items-center gap-3">
          <img
            src={meta.iconSrc}
            alt={meta.appName}
            className="w-10 h-10 rounded-xl object-cover shrink-0 ring-2 ring-white/20 shadow-sm"
          />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <p className="font-display text-xs font-extrabold tracking-tight text-white truncate">
                {installing
                  ? 'Installing...'
                  : isAdmin
                    ? 'Install Admin App'
                    : 'Install Gladyns App'}
              </p>
              {canNativeInstall && (
                <span
                  className={`text-[9px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-full shrink-0 ${
                    isAdmin ? 'bg-amber-400/20 text-amber-300' : 'bg-white/20 text-white'
                  }`}
                >
                  1-Tap
                </span>
              )}
            </div>
            <p
              className={`text-[10.5px] leading-snug mt-0.5 line-clamp-1 ${
                isAdmin ? 'text-slate-300' : 'text-blue-100/90'
              }`}
            >
              {isAdmin ? 'Separate console · /admin icon' : 'Shop faster from your Home Screen'}
            </p>
          </div>
          <span
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-transform group-hover:scale-105 ${
              isAdmin ? 'bg-amber-400 text-slate-950' : 'bg-white text-[#1D4ED8]'
            }`}
          >
            <Download className="w-4 h-4" />
          </span>
        </div>
      </button>
    );
  };

  return (
    <>
      {renderTrigger()}

      {showManualGuide && (
        <div
          className="fixed inset-0 z-[120] flex items-end sm:items-center justify-center p-3 sm:p-4 bg-slate-950/55 backdrop-blur-xs"
          onClick={closeManualGuide}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Install ${meta.appName}`}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-white rounded-3xl shadow-[0_30px_70px_-16px_rgba(15,23,42,0.45)] overflow-hidden ring-1 ring-slate-200/80"
          >
            {/* Header Band */}
            <div
              className={`relative px-5 py-4 text-white overflow-hidden ${
                isAdmin
                  ? 'bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A]'
                  : 'bg-gradient-to-r from-[#1D4ED8] via-[#2563EB] to-[#1E3A8A]'
              }`}
            >
              <div className="relative flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={meta.iconSrc}
                    alt={meta.appName}
                    className="w-11 h-11 rounded-2xl object-cover ring-2 ring-white/25 shadow-md shrink-0"
                  />
                  <div className="min-w-0">
                    <span
                      className={`inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider ${
                        isAdmin ? 'text-amber-300' : 'text-blue-200'
                      }`}
                    >
                      {isAdmin ? (
                        <ShieldCheck className="w-3 h-3" />
                      ) : (
                        <Sparkles className="w-3 h-3" />
                      )}
                      <span>{isAdmin ? 'Standalone Admin App' : 'Standalone Shopping App'}</span>
                    </span>
                    <h3 className="font-display text-base font-extrabold text-white truncate">
                      Install {meta.appName}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeManualGuide}
                  aria-label="Close install guide"
                  className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                {meta.appName} installs as its own separate app (independent from{' '}
                <span className="font-bold text-slate-800">{meta.otherAppName}</span>), with its
                own icon and instant launch.
              </p>

              {isIos ? (
                <ol className="space-y-2.5">
                  <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#F4F8FF] border border-blue-100">
                    <span className="w-6 h-6 rounded-full bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div className="text-xs text-slate-700 leading-relaxed">
                      Tap the{' '}
                      <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                        <Share className="w-3.5 h-3.5 text-[#1D4ED8]" /> Share
                      </span>{' '}
                      button in Safari&apos;s toolbar.
                    </div>
                  </li>
                  <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#F4F8FF] border border-blue-100">
                    <span className="w-6 h-6 rounded-full bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div className="text-xs text-slate-700 leading-relaxed">
                      Scroll down and tap{' '}
                      <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                        <PlusSquare className="w-3.5 h-3.5 text-[#1D4ED8]" /> Add to Home Screen
                      </span>
                      , then tap <span className="font-bold text-slate-900">Add</span>.
                    </div>
                  </li>
                </ol>
              ) : isAndroid ? (
                <ol className="space-y-2.5">
                  <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#F4F8FF] border border-blue-100">
                    <span className="w-6 h-6 rounded-full bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div className="text-xs text-slate-700 leading-relaxed">
                      Tap the browser menu{' '}
                      <span className="inline-flex items-center gap-0.5 font-bold text-slate-900">
                        <MoreVertical className="w-3.5 h-3.5 text-[#1D4ED8]" /> (3 dots)
                      </span>{' '}
                      at the top right of Chrome.
                    </div>
                  </li>
                  <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#F4F8FF] border border-blue-100">
                    <span className="w-6 h-6 rounded-full bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div className="text-xs text-slate-700 leading-relaxed">
                      Tap <span className="font-bold text-slate-900">Install app</span> (or{' '}
                      <span className="font-bold text-slate-900">Add to Home screen</span>) and
                      confirm <span className="font-bold text-slate-900">{meta.appName}</span>.
                    </div>
                  </li>
                </ol>
              ) : (
                <ol className="space-y-2.5">
                  <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#F4F8FF] border border-blue-100">
                    <span className="w-6 h-6 rounded-full bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      1
                    </span>
                    <div className="text-xs text-slate-700 leading-relaxed">
                      Look for the{' '}
                      <span className="inline-flex items-center gap-1 font-bold text-slate-900">
                        <Smartphone className="w-3.5 h-3.5 text-[#1D4ED8]" /> Install
                      </span>{' '}
                      icon on the right side of Chrome or Edge&apos;s address bar.
                    </div>
                  </li>
                  <li className="flex items-start gap-3 p-3 rounded-2xl bg-[#F4F8FF] border border-blue-100">
                    <span className="w-6 h-6 rounded-full bg-[#1D4ED8] text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                      2
                    </span>
                    <div className="text-xs text-slate-700 leading-relaxed">
                      Click <span className="font-bold text-slate-900">Install {meta.appName}</span>{' '}
                      (or open browser menu →{' '}
                      <span className="font-bold text-slate-900">Cast, save, and share → Install page as app</span>
                      ).
                    </div>
                  </li>
                </ol>
              )}

              <button
                type="button"
                onClick={closeManualGuide}
                className={`w-full h-11 rounded-2xl text-xs font-extrabold text-white transition-colors cursor-pointer ${
                  isAdmin
                    ? 'bg-[#0F172A] hover:bg-slate-800'
                    : 'bg-[#1D4ED8] hover:bg-[#1E40AF]'
                }`}
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
