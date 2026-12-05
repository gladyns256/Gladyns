import React from 'react';

interface SantaCapProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<SantaCapProps['size']>, string> = {
  xs: 'w-4 h-4 -top-2.5 -right-1.5',
  sm: 'w-5 h-5 -top-3 -right-1.5',
  md: 'w-6 h-6 -top-3.5 -right-2',
  lg: 'w-8 h-8 -top-4.5 -right-2.5',
};

/**
 * Designer SVG Christmas Santa Cap perched jauntily on the store logo icon
 * whenever Christmas mode is active (automatically in December or manually via Admin).
 */
export const SantaCap: React.FC<SantaCapProps> = ({ size = 'md', className = '' }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 40 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={`pointer-events-none select-none absolute z-20 drop-shadow-[0_2px_4px_rgba(15,23,42,0.3)] rotate-[14deg] ${SIZE_CLASSES[size]} ${className}`}
  >
    {/* Red velvet hat body curving gently to the right */}
    <path
      d="M5 24 C7 11, 16 3, 27 5 C32 6, 35 10, 35 15 C31 12, 27 12, 24 15 C24 18, 25 21, 26 24 Z"
      fill="url(#santaCapRedGrad)"
    />
    {/* Subtle velvet highlight */}
    <path
      d="M10 19 C12 12, 18 7, 25 8"
      stroke="rgba(255,255,255,0.35)"
      strokeWidth="2"
      strokeLinecap="round"
    />
    {/* Hanging white pom-pom */}
    <circle cx="35.2" cy="15.2" r="3.9" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="0.7" />
    {/* Fluffy scalloped white fur trim */}
    <rect
      x="3.2"
      y="22.5"
      width="24.5"
      height="6.2"
      rx="3.1"
      fill="#FFFFFF"
      stroke="#E2E8F0"
      strokeWidth="0.7"
    />
    <defs>
      <linearGradient id="santaCapRedGrad" x1="6" y1="5" x2="34" y2="24" gradientUnits="userSpaceOnUse">
        <stop stopColor="#EF4444" />
        <stop offset="0.55" stopColor="#DC2626" />
        <stop offset="1" stopColor="#991B1B" />
      </linearGradient>
    </defs>
  </svg>
);

/**
 * Dynamically updates the browser tab favicon so the app icon wears a Santa Cap
 * during Christmas (or switches to Obsidian & Gold during Black Friday).
 */
export function syncSeasonalFavicon(options: {
  brandInitial: string;
  showSantaCap: boolean;
  isBlackFriday: boolean;
}): void {
  if (typeof document === 'undefined') return;
  const letter = (options.brandInitial || 'G').trim().charAt(0).toUpperCase() || 'G';
  const bgColor = options.isBlackFriday ? '#09090B' : '#1D4ED8';
  const textColor = options.isBlackFriday ? '#FACC15' : '#FFFFFF';

  const santaMarkup = options.showSantaCap
    ? `<g transform="translate(22,-2) rotate(14)">
        <path d="M4 22 C6 10, 14 3, 24 5 C29 6, 32 10, 32 14 C28 12, 24 12, 22 14 C22 17, 23 20, 24 22 Z" fill="#DC2626"/>
        <circle cx="32" cy="14" r="3.6" fill="#FFFFFF"/>
        <rect x="2.5" y="20" width="23" height="5.5" rx="2.75" fill="#FFFFFF"/>
      </g>`
    : '';

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect x="6" y="12" width="48" height="48" rx="14" fill="${bgColor}"/>
    <text x="30" y="45" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="900" font-size="28" fill="${textColor}">${letter}</text>
    ${santaMarkup}
  </svg>`;

  const href = `data:image/svg+xml,${encodeURIComponent(svg)}`;
  let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!link) {
    link = document.createElement('link');
    link.rel = 'icon';
    document.head.appendChild(link);
  }
  link.type = 'image/svg+xml';
  link.href = href;
}
