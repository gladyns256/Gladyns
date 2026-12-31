import React, { useEffect, useState } from 'react';
import { BadgeCheck } from 'lucide-react';
import { BrandName } from '../types/marketplace';
import { loadManagedBrands } from '../utils/marketplaceStorage';

interface BrandMarkProps {
  brand: BrandName;
  logo?: string;
  className?: string;
}

/**
 * Official real brand vector icon slugs (served crisply via Simple Icons CDN).
 * Each entry maps lowercase brand name -> { slug, brandHex, iconOnly? }.
 */
const OFFICIAL_BRAND_ICONS: Record<string, { slug: string; hex: string }> = {
  apple: { slug: 'apple', hex: '0F172A' },
  samsung: { slug: 'samsung', hex: '1428A0' },
  hp: { slug: 'hp', hex: '0096D6' },
  jbl: { slug: 'jbl', hex: 'FF3300' },
  sony: { slug: 'sony', hex: '0F172A' },
  lenovo: { slug: 'lenovo', hex: 'E2231A' },
  acer: { slug: 'acer', hex: '83B81A' },
  asus: { slug: 'asus', hex: '00539B' },
  bose: { slug: 'bose', hex: '0F172A' },
  dell: { slug: 'dell', hex: '007DB8' },
  lg: { slug: 'lg', hex: 'A50034' },
  logitech: { slug: 'logitech', hex: '00B8FC' },
  xiaomi: { slug: 'xiaomi', hex: 'FF6900' },
  huawei: { slug: 'huawei', hex: 'CF0A2C' },
  google: { slug: 'google', hex: '4285F4' },
  microsoft: { slug: 'microsoft', hex: '00A4EF' },
  playstation: { slug: 'playstation', hex: '003791' },
  xbox: { slug: 'xbox', hex: '107C10' },
  nintendo: { slug: 'nintendo', hex: 'E60012' },
  canon: { slug: 'canon', hex: 'BC0024' },
  nikon: { slug: 'nikon', hex: 'FFE100' },
  intel: { slug: 'intel', hex: '0071C5' },
  amd: { slug: 'amd', hex: 'ED1C24' },
  nvidia: { slug: 'nvidia', hex: '76B900' },
  oneplus: { slug: 'oneplus', hex: 'F5010C' },
  motorola: { slug: 'motorola', hex: '0F172A' },
  beats: { slug: 'beats', hex: 'E01F3D' },
  garmin: { slug: 'garmin', hex: '007CC3' },
  dyson: { slug: 'dyson', hex: '0F172A' },
  philips: { slug: 'philips', hex: '0B5ED7' },
  anker: { slug: 'anker', hex: '00A7E1' },
  'western digital': { slug: 'westerndigital', hex: '005195' },
  sandisk: { slug: 'sandisk', hex: 'D71920' },
  seagate: { slug: 'seagate', hex: '6EBE49' },
  'tp-link': { slug: 'tplink', hex: '4ACBD6' },
  razer: { slug: 'razer', hex: '44D62C' },
  corsair: { slug: 'corsair', hex: '0F172A' },
  nokia: { slug: 'nokia', hex: '124191' },
  oppo: { slug: 'oppo', hex: '046A38' },
  vivo: { slug: 'vivo', hex: '415FFF' },
  nothing: { slug: 'nothing', hex: '0F172A' },
  hisense: { slug: 'hisense', hex: '00AAA6' },
  tcl: { slug: 'tcl', hex: 'E31D1A' },
  dji: { slug: 'dji', hex: '0F172A' },
};

const BRAND_FALLBACK_COLORS: Record<string, string> = {
  oraimo: '#16A34A',
  infinix: '#00B140',
  tecno: '#0066FF',
  itel: '#E11D48',
  realme: '#EAB308',
  redmi: '#EA580C',
};

function resolveCustomBrandLogo(brand: string, explicitLogo?: string): string {
  if (explicitLogo && explicitLogo.trim()) return explicitLogo.trim();
  const lower = brand.trim().toLowerCase();
  if (!lower) return '';
  try {
    const managed = loadManagedBrands();
    const match = managed.find((b) => b.name.trim().toLowerCase() === lower);
    if (match?.logo && match.logo.trim()) return match.logo.trim();
  } catch {
    // Ignore storage read errors
  }
  return '';
}

export const BrandMark: React.FC<BrandMarkProps> = ({ brand, logo, className = '' }) => {
  const customLogoUrl = resolveCustomBrandLogo(brand, logo);
  const officialEntry = OFFICIAL_BRAND_ICONS[brand.trim().toLowerCase()];
  const isLightOnDark = /\btext-white\b|\btext-\[#FACC15\]\b/.test(className);

  const officialIconUrl = officialEntry
    ? `https://cdn.simpleicons.org/${officialEntry.slug}/${isLightOnDark ? 'FFFFFF' : officialEntry.hex}`
    : '';

  const activeImgUrl = customLogoUrl || officialIconUrl;
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [activeImgUrl]);

  // 1. Admin-uploaded custom brand logo image
  if (customLogoUrl && !imgFailed) {
    return (
      <span className={`inline-flex items-center gap-2 ${className}`}>
        <img
          src={customLogoUrl}
          alt={`${brand} logo`}
          onError={() => setImgFailed(true)}
          className="h-6 sm:h-7 max-w-[116px] w-auto object-contain rounded-md shrink-0"
          loading="lazy"
        />
        <span className="font-display font-extrabold tracking-tight truncate">{brand}</span>
      </span>
    );
  }

  // 2. Real official vector brand logo from Simple Icons CDN
  if (officialIconUrl && !imgFailed) {
    return (
      <span className={`inline-flex items-center gap-2 font-display font-extrabold tracking-tight ${className}`}>
        <img
          src={officialIconUrl}
          alt={`${brand} official logo`}
          onError={() => setImgFailed(true)}
          className="w-5 h-5 sm:w-6 sm:h-6 object-contain shrink-0"
          loading="lazy"
        />
        <span className="truncate">{brand}</span>
      </span>
    );
  }

  // 3. Fallback styled brand mark if offline or unknown custom brand without uploaded logo
  switch (brand) {
    case 'Apple':
      return (
        <span className={`font-display font-bold tracking-tight inline-flex items-center gap-1.5 ${className}`}>
          <svg viewBox="0 0 24 24" className="w-5 h-5 fill-current" aria-hidden="true">
            <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.79-.96 2.84 1.04.08 2.08-.52 2.72-1.3z" />
          </svg>
          <span>Apple</span>
        </span>
      );
    case 'Samsung':
      return (
        <span className={`font-display font-extrabold tracking-[0.14em] uppercase ${className}`}>
          SAMSUNG
        </span>
      );
    case 'HP':
      return (
        <span className={`font-display font-extrabold inline-flex items-center gap-1.5 ${className}`}>
          <span className="w-6 h-6 rounded-full border-2 border-current flex items-center justify-center text-[11px] font-black italic leading-none">
            hp
          </span>
          <span>HP</span>
        </span>
      );
    case 'JBL':
      return (
        <span className={`font-display font-black tracking-tight inline-flex items-center gap-1 ${className}`}>
          <span className="px-1.5 py-0.5 bg-[#E11D48] text-white rounded text-xs tracking-wider">
            JBL
          </span>
        </span>
      );
    case 'Sony':
      return (
        <span className={`font-display font-bold tracking-[0.2em] uppercase ${className}`}>
          SONY
        </span>
      );
    case 'Lenovo':
      return (
        <span className={`font-display font-extrabold tracking-tight ${className}`}>
          Lenovo
        </span>
      );
    case 'Acer':
      return (
        <span className={`font-display font-bold lowercase tracking-[-0.04em] ${className}`}>
          acer
        </span>
      );
    case 'Asus':
      return (
        <span className={`font-display font-black uppercase tracking-[0.18em] ${className}`}>
          ASUS
        </span>
      );
    case 'Bose':
      return (
        <span className={`font-display font-black uppercase italic tracking-[0.16em] ${className}`}>
          BOSE
        </span>
      );
    case 'Dell':
      return (
        <span className={`font-display font-black uppercase tracking-[0.06em] inline-flex items-center ${className}`}>
          <span>D</span>
          <span className="inline-block -rotate-12 mx-[0.5px]">E</span>
          <span>LL</span>
        </span>
      );
    case 'LG':
      return (
        <span className={`font-display font-extrabold inline-flex items-center gap-1.5 ${className}`}>
          <span className="w-6 h-6 rounded-full bg-[#E11D48] text-white flex items-center justify-center text-[10px] font-black leading-none">
            LG
          </span>
          <span className="tracking-tight">LG</span>
        </span>
      );
    case 'Logitech':
      return (
        <span className={`font-display font-bold lowercase tracking-tight ${className}`}>
          logitech
        </span>
      );
    default: {
      const lower = brand.trim().toLowerCase();
      const initials = brand
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('');
      const badgeColor = BRAND_FALLBACK_COLORS[lower] || '#1D4ED8';
      return (
        <span
          data-no-translate="true"
          className={`font-display font-extrabold tracking-tight inline-flex items-center gap-1.5 max-w-full min-w-0 ${className}`}
        >
          <span
            style={{ backgroundColor: badgeColor }}
            className="w-5 h-5 rounded-md text-white flex items-center justify-center text-[9px] font-black leading-none shrink-0"
          >
            {initials || 'BR'}
          </span>
          <span className="truncate">{brand}</span>
        </span>
      );
    }
  }
};

export const VerifiedBadge: React.FC<{ label?: string }> = ({ label = 'Official Store' }) => (
  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1D4ED8]">
    <BadgeCheck className="w-3.5 h-3.5 fill-[#1D4ED8] text-white shrink-0" />
    <span>{label}</span>
  </span>
);
