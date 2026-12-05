import React, { useState } from 'react';
import { Check, Link2 } from 'lucide-react';
import {
  StorefrontRouteState,
  copyTextToClipboard,
  getShareableStorefrontUrl,
} from '../utils/urlRouting';

interface ShareLinkButtonProps {
  route?: StorefrontRouteState;
  label?: string;
  copiedLabel?: string;
  variant?: 'light' | 'glass' | 'subtle';
  className?: string;
  onCopied?: (url: string) => void;
}

export const ShareLinkButton: React.FC<ShareLinkButtonProps> = ({
  route,
  label = 'Copy Link',
  copiedLabel = 'Link Copied',
  variant = 'light',
  className = '',
  onCopied,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    const url = getShareableStorefrontUrl(route);
    if (!url) return;
    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopied(true);
      onCopied?.(url);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const variantClasses =
    variant === 'glass'
      ? copied
        ? 'bg-emerald-500/90 text-white border border-emerald-400/60'
        : 'bg-white/15 hover:bg-white/25 text-white border border-white/25 backdrop-blur-md'
      : variant === 'subtle'
        ? copied
          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
          : 'bg-[#F4F8FF] hover:bg-blue-100/70 text-[#1D4ED8] ring-1 ring-blue-100'
        : copied
          ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
          : 'bg-white hover:bg-[#F4F8FF] text-slate-700 hover:text-[#1D4ED8] ring-1 ring-blue-100 shadow-xs';

  return (
    <button
      type="button"
      onClick={handleCopy}
      title={copied ? copiedLabel : `Copy shareable link (${label})`}
      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer shrink-0 ${variantClasses} ${className}`}
    >
      {copied ? (
        <>
          <Check className="w-3.5 h-3.5" />
          <span>{copiedLabel}</span>
        </>
      ) : (
        <>
          <Link2 className="w-3.5 h-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};
