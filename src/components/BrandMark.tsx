import React from 'react';
import { BadgeCheck } from 'lucide-react';
import { BrandName } from '../types/marketplace';

interface BrandMarkProps {
  brand: BrandName;
  className?: string;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ brand, className = '' }) => {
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
      const initials = brand
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0]?.toUpperCase() || '')
        .join('');
      return (
        <span
          className={`font-display font-extrabold tracking-tight inline-flex items-center gap-1.5 ${className}`}
        >
          <span className="w-6 h-6 rounded-lg bg-[#1D4ED8] text-white flex items-center justify-center text-[10px] font-black leading-none shrink-0">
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
