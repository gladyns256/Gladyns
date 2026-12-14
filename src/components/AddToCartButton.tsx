import React from 'react';
import { Check, ShoppingBag } from 'lucide-react';

interface AddToCartButtonProps {
  added?: boolean;
  disabled?: boolean;
  onClick: () => void;
  label?: string;
  addedLabel?: string;
  disabledLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  fullWidth?: boolean;
  /** Optional brand signature hex color (defaults to Gladyns Royal Blue) */
  accentHex?: string;
  className?: string;
}

/**
 * Classic, simple, timeless Add to Cart button with smooth sheen sweep,
 * tactile hover lift, playful icon micro-motion, and spring check confirmation.
 */
export const AddToCartButton: React.FC<AddToCartButtonProps> = ({
  added = false,
  disabled = false,
  onClick,
  label = 'Add to Cart',
  addedLabel = 'Added',
  disabledLabel = 'Out of Stock',
  size = 'md',
  fullWidth = false,
  accentHex,
  className = '',
}) => {
  const sizeClasses =
    size === 'lg'
      ? 'h-12 px-5 text-sm gap-2 rounded-full'
      : size === 'sm'
        ? 'h-9 sm:h-10 px-3.5 sm:px-4 text-[11.5px] sm:text-xs gap-1.5 rounded-full'
        : 'h-10 sm:h-11 px-4 text-xs gap-2 rounded-full';

  const iconClasses =
    size === 'lg'
      ? 'w-4 h-4'
      : size === 'sm'
        ? 'w-3.5 h-3.5'
        : 'w-3.5 h-3.5 sm:w-4 sm:h-4';

  const useCustomAccent = Boolean(accentHex && !disabled && !added);

  const stateClasses = disabled
    ? 'bg-slate-200 text-slate-400 cursor-not-allowed'
    : added
      ? 'bg-emerald-600 text-white shadow-[0_8px_20px_-8px_rgba(5,150,105,0.65)] cursor-pointer'
      : useCustomAccent
        ? 'atc-classic text-white hover:brightness-110 hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] cursor-pointer shadow-md'
        : 'atc-classic bg-[#1D4ED8] hover:bg-[#1E40AF] text-white shadow-[0_8px_20px_-8px_rgba(29,78,216,0.55)] hover:shadow-[0_14px_26px_-8px_rgba(29,78,216,0.7)] hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.97] cursor-pointer';

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      style={useCustomAccent ? { backgroundColor: accentHex } : undefined}
      className={`group/atc relative overflow-hidden inline-flex items-center justify-center font-semibold tracking-tight whitespace-nowrap transition-all duration-300 ${
        fullWidth ? 'w-full' : ''
      } ${sizeClasses} ${stateClasses} ${className}`}
    >
      {disabled ? (
        <span>{disabledLabel}</span>
      ) : added ? (
        <>
          <Check className={`${iconClasses} shrink-0 atc-check-pop stroke-[2.6]`} />
          <span>{addedLabel}</span>
        </>
      ) : (
        <>
          <ShoppingBag
            className={`${iconClasses} shrink-0 transition-transform duration-300 group-hover/atc:-rotate-12 group-hover/atc:scale-110`}
          />
          <span>{label}</span>
        </>
      )}
    </button>
  );
};
