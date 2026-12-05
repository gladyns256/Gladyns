import React from 'react';
import { SocialPlatform } from '../types/marketplace';
import { buildWhatsAppUrl } from '../utils/marketplaceStorage';

export interface SocialPlatformMeta {
  id: SocialPlatform;
  label: string;
  placeholder: string;
  bgClass: string;
  hoverClass: string;
}

export const SOCIAL_PLATFORM_LIST: SocialPlatformMeta[] = [
  {
    id: 'whatsapp',
    label: 'WhatsApp',
    placeholder: '+2250500619923 or https://wa.me/2250500619923',
    bgClass: 'bg-emerald-50 text-[#16A34A] ring-1 ring-emerald-200/70',
    hoverClass: 'hover:bg-[#25D366] hover:text-white hover:ring-[#25D366]',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    placeholder: 'https://facebook.com/gladynsmarketplace',
    bgClass: 'bg-blue-50 text-[#1877F2] ring-1 ring-blue-200/70',
    hoverClass: 'hover:bg-[#1877F2] hover:text-white hover:ring-[#1877F2]',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    placeholder: 'https://instagram.com/gladynsmarketplace',
    bgClass: 'bg-rose-50 text-[#E11D48] ring-1 ring-rose-200/70',
    hoverClass: 'hover:bg-gradient-to-tr hover:from-[#F58529] hover:via-[#DD2A7B] hover:to-[#8134AF] hover:text-white hover:ring-transparent',
  },
  {
    id: 'tiktok',
    label: 'TikTok',
    placeholder: 'https://tiktok.com/@gladynsmarketplace',
    bgClass: 'bg-white text-slate-900 ring-1 ring-slate-200/90',
    hoverClass: 'hover:bg-slate-900 hover:text-white hover:ring-slate-900',
  },
  {
    id: 'x',
    label: 'X (Twitter)',
    placeholder: 'https://x.com/gladynsmarket',
    bgClass: 'bg-white text-slate-800 ring-1 ring-slate-200/90',
    hoverClass: 'hover:bg-slate-900 hover:text-white hover:ring-slate-900',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    placeholder: 'https://youtube.com/@gladynsmarketplace',
    bgClass: 'bg-red-50 text-[#DC2626] ring-1 ring-red-200/70',
    hoverClass: 'hover:bg-[#FF0000] hover:text-white hover:ring-[#FF0000]',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    placeholder: 'https://linkedin.com/company/gladynsmarketplace',
    bgClass: 'bg-blue-50 text-[#0A66C2] ring-1 ring-blue-200/70',
    hoverClass: 'hover:bg-[#0A66C2] hover:text-white hover:ring-[#0A66C2]',
  },
  {
    id: 'snapchat',
    label: 'Snapchat',
    placeholder: 'https://snapchat.com/add/gladynsmarket',
    bgClass: 'bg-amber-50 text-amber-600 ring-1 ring-amber-200/80',
    hoverClass: 'hover:bg-[#FACC15] hover:text-slate-950 hover:ring-[#FACC15]',
  },
  {
    id: 'telegram',
    label: 'Telegram',
    placeholder: 'https://t.me/gladynsmarketplace',
    bgClass: 'bg-blue-50 text-[#1D4ED8] ring-1 ring-blue-200/70',
    hoverClass: 'hover:bg-[#26A5E4] hover:text-white hover:ring-[#26A5E4]',
  },
];

export function getSocialPlatformMeta(platform: SocialPlatform): SocialPlatformMeta {
  return SOCIAL_PLATFORM_LIST.find((p) => p.id === platform) ?? SOCIAL_PLATFORM_LIST[0];
}

export function normalizeSocialUrl(platform: SocialPlatform, rawValue: string): string {
  const value = (rawValue || '').trim();
  if (!value) return '#';
  if (/^https?:\/\//i.test(value)) return value;
  if (platform === 'whatsapp') {
    return buildWhatsAppUrl(value);
  }
  const cleanHandle = value.replace(/^@/, '');
  if (value.includes('.') && !value.startsWith('@')) {
    return `https://${value}`;
  }
  switch (platform) {
    case 'facebook':
      return `https://facebook.com/${cleanHandle}`;
    case 'instagram':
      return `https://instagram.com/${cleanHandle}`;
    case 'tiktok':
      return `https://tiktok.com/@${cleanHandle}`;
    case 'x':
      return `https://x.com/${cleanHandle}`;
    case 'youtube':
      return `https://youtube.com/@${cleanHandle}`;
    case 'linkedin':
      return `https://linkedin.com/company/${cleanHandle}`;
    case 'snapchat':
      return `https://snapchat.com/add/${cleanHandle}`;
    case 'telegram':
      return `https://t.me/${cleanHandle}`;
    default:
      return `https://${cleanHandle}`;
  }
}

export const SocialBrandLogo: React.FC<{ platform: SocialPlatform; className?: string }> = ({
  platform,
  className = 'w-4 h-4',
}) => {
  switch (platform) {
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M13.5 21v-8.2h2.76l.41-3.2H13.5V7.55c0-.93.26-1.56 1.59-1.56h1.7V3.13c-.3-.04-1.31-.13-2.49-.13-2.47 0-4.16 1.5-4.16 4.27v2.33H7.33v3.2h2.81V21h3.36Z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M7.75 2h8.5A5.75 5.75 0 0 1 22 7.75v8.5A5.75 5.75 0 0 1 16.25 22h-8.5A5.75 5.75 0 0 1 2 16.25v-8.5A5.75 5.75 0 0 1 7.75 2Zm0 2A3.75 3.75 0 0 0 4 7.75v8.5A3.75 3.75 0 0 0 7.75 20h8.5A3.75 3.75 0 0 0 20 16.25v-8.5A3.75 3.75 0 0 0 16.25 4h-8.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Zm5.35-2.6a1.15 1.15 0 1 1 0 2.3 1.15 1.15 0 0 1 0-2.3Z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M16.6 5.82A4.28 4.28 0 0 1 15.54 3h-3.09v12.4a2.59 2.59 0 0 1-2.59 2.5c-1.42 0-2.6-1.16-2.6-2.6 0-1.72 1.66-3.01 3.37-2.48V9.66c-3.45-.46-6.47 2.22-6.47 5.64 0 3.33 2.76 5.7 5.69 5.7 3.14 0 5.69-2.55 5.69-5.7V9.01a7.35 7.35 0 0 0 4.3 1.38V7.3s-1.88.09-3.24-1.48Z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M20.52 3.48A11.86 11.86 0 0 0 12.06 0C5.49 0 .14 5.35.14 11.92c0 2.1.55 4.15 1.59 5.96L0 24l6.29-1.65a11.88 11.88 0 0 0 5.77 1.47h.01c6.57 0 11.92-5.35 11.92-11.92 0-3.18-1.24-6.18-3.47-8.42Zm-8.46 18.32h-.01a9.87 9.87 0 0 1-5.04-1.38l-.36-.21-3.73.98 1-3.64-.24-.37a9.87 9.87 0 0 1-1.52-5.26c0-5.46 4.44-9.9 9.91-9.9 2.64 0 5.13 1.03 7 2.9a9.83 9.83 0 0 1 2.9 7.01c0 5.46-4.45 9.87-9.91 9.87Zm5.43-7.42c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.17-.17.2-.35.22-.64.08-.3-.15-1.26-.46-2.4-1.48-.89-.79-1.49-1.77-1.66-2.07-.17-.3-.02-.46.13-.61.13-.13.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.02-.52-.08-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.08-.79.37-.27.3-1.04 1.02-1.04 2.48 0 1.46 1.07 2.88 1.22 3.08.15.2 2.1 3.2 5.08 4.49.71.31 1.26.49 1.69.63.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35Z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M23.5 6.19a3.02 3.02 0 0 0-2.12-2.14C19.5 3.55 12 3.55 12 3.55s-7.5 0-9.38.5A3.02 3.02 0 0 0 .5 6.19 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.81 3.02 3.02 0 0 0 2.12 2.14c1.88.5 9.38.5 9.38.5s7.5 0 9.38-.5a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.81ZM9.55 15.57V8.43L15.82 12l-6.27 3.57Z" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002ZM7 8.48H3V21h4V8.48Zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68Z" />
        </svg>
      );
    case 'snapchat':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M12.2 2c-3.15 0-5.46 2.16-5.46 5.42 0 .74.08 1.56.14 2.17-.22.1-.45.14-.71.14-.32 0-.67-.09-.98-.2-.15-.05-.31-.08-.46-.08-.45 0-.82.28-.85.68-.03.42.3.78.93 1.03.11.04.26.1.41.15.48.16 1.02.35 1.13.7.09.29-.03.65-.37 1.11-.97 1.33-2.29 2.38-3.57 2.84-.29.11-.46.36-.43.65.05.44.57.76 1.54.96.26.05.41.14.48.35.09.26.16.64.26.91.1.27.32.42.63.42.19 0 .42-.04.69-.1.4-.09.9-.2 1.53-.2.43 0 .88.07 1.37.23.72.23 1.48.87 2.69.87h.28c1.21 0 1.97-.64 2.69-.87.49-.16.94-.23 1.37-.23.63 0 1.13.11 1.53.2.27.06.5.1.69.1.31 0 .53-.15.63-.42.1-.27.17-.65.26-.91.07-.21.22-.3.48-.35.97-.2 1.49-.52 1.54-.96.03-.29-.14-.54-.43-.65-1.28-.46-2.6-1.51-3.57-2.84-.34-.46-.46-.82-.37-1.11.11-.35.65-.54 1.13-.7.15-.05.3-.11.41-.15.63-.25.96-.61.93-1.03-.03-.4-.4-.68-.85-.68-.15 0-.31.03-.46.08-.31.11-.66.2-.98.2-.26 0-.49-.04-.71-.14.06-.61.14-1.43.14-2.17C17.66 4.16 15.35 2 12.2 2Z" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className={className}>
          <path d="M21.93 3.24a1.25 1.25 0 0 0-1.33-.17L2.64 10.61a1.2 1.2 0 0 0 .06 2.24l4.46 1.52 1.72 5.38a1.1 1.1 0 0 0 1.82.45l2.58-2.5 4.46 3.28a1.26 1.26 0 0 0 1.98-.75l2.8-15.67a1.25 1.25 0 0 0-.59-1.32ZM18.4 6.72l-8.17 7.36-.34 3.3-1.27-3.98 9.78-6.68Z" />
        </svg>
      );
  }
};
