export interface BrandSignaturePalette {
  /** Primary brand accent hex (buttons, badges, price highlight) */
  primaryHex: string;
  /** Darker gradient stop for hero & dark backdrops */
  darkHex: string;
  /** Secondary vibrant stop / highlight */
  accentHex: string;
  /** Soft tint for light icon frames and pills */
  tintHex: string;
  /** Design label shown in Admin (e.g. "Oraimo Pulse Green") */
  designLabel: string;
  /** Whether text on dark gradient needs white or dark contrast */
  heroStyle: 'vibrant-dark' | 'carbon-accent' | 'clean-tint';
}

const KNOWN_BRAND_PALETTES: Record<string, BrandSignaturePalette> = {
  oraimo: {
    primaryHex: '#16A34A',
    darkHex: '#052E16',
    accentHex: '#65E617',
    tintHex: '#ECFDF5',
    designLabel: 'Oraimo Pulse Green',
    heroStyle: 'carbon-accent',
  },
  infinix: {
    primaryHex: '#00B140',
    darkHex: '#062814',
    accentHex: '#4ADE80',
    tintHex: '#ECFDF5',
    designLabel: 'Infinix Neon Green',
    heroStyle: 'carbon-accent',
  },
  razer: {
    primaryHex: '#16A34A',
    darkHex: '#09090B',
    accentHex: '#44D62C',
    tintHex: '#F0FDF4',
    designLabel: 'Razer Acid Green',
    heroStyle: 'carbon-accent',
  },
  xbox: {
    primaryHex: '#107C10',
    darkHex: '#052E16',
    accentHex: '#22C55E',
    tintHex: '#ECFDF5',
    designLabel: 'Xbox Emerald',
    heroStyle: 'vibrant-dark',
  },
  acer: {
    primaryHex: '#65A30D',
    darkHex: '#1A2E05',
    accentHex: '#84CC16',
    tintHex: '#F7FEE7',
    designLabel: 'Acer Lime Green',
    heroStyle: 'vibrant-dark',
  },
  jbl: {
    primaryHex: '#EA580C',
    darkHex: '#431407',
    accentHex: '#FF3300',
    tintHex: '#FFF7ED',
    designLabel: 'JBL Pulse Orange',
    heroStyle: 'vibrant-dark',
  },
  xiaomi: {
    primaryHex: '#EA580C',
    darkHex: '#431407',
    accentHex: '#FF6900',
    tintHex: '#FFF7ED',
    designLabel: 'Xiaomi Vivid Orange',
    heroStyle: 'vibrant-dark',
  },
  redmi: {
    primaryHex: '#EA580C',
    darkHex: '#3B0D0C',
    accentHex: '#FF6900',
    tintHex: '#FFF7ED',
    designLabel: 'Redmi Flame Orange',
    heroStyle: 'vibrant-dark',
  },
  apple: {
    primaryHex: '#18181B',
    darkHex: '#09090B',
    accentHex: '#3F3F46',
    tintHex: '#F4F4F5',
    designLabel: 'Apple Titanium Minimal',
    heroStyle: 'carbon-accent',
  },
  sony: {
    primaryHex: '#0F172A',
    darkHex: '#020617',
    accentHex: '#334155',
    tintHex: '#F1F5F9',
    designLabel: 'Sony Obsidian Studio',
    heroStyle: 'carbon-accent',
  },
  bose: {
    primaryHex: '#1E293B',
    darkHex: '#09090B',
    accentHex: '#475569',
    tintHex: '#F8FAFC',
    designLabel: 'Bose Acoustic Matte',
    heroStyle: 'carbon-accent',
  },
  samsung: {
    primaryHex: '#1428A0',
    darkHex: '#070E3A',
    accentHex: '#2563EB',
    tintHex: '#EFF6FF',
    designLabel: 'Samsung Galaxy Cobalt',
    heroStyle: 'vibrant-dark',
  },
  tecno: {
    primaryHex: '#0066FF',
    darkHex: '#0A1E4D',
    accentHex: '#38BDF8',
    tintHex: '#EFF6FF',
    designLabel: 'Tecno Electric Blue',
    heroStyle: 'vibrant-dark',
  },
  hp: {
    primaryHex: '#0284C7',
    darkHex: '#082F49',
    accentHex: '#0096D6',
    tintHex: '#F0F9FF',
    designLabel: 'HP Cyan Studio',
    heroStyle: 'vibrant-dark',
  },
  dell: {
    primaryHex: '#007DB8',
    darkHex: '#082F49',
    accentHex: '#38BDF8',
    tintHex: '#F0F9FF',
    designLabel: 'Dell Precision Blue',
    heroStyle: 'vibrant-dark',
  },
  logitech: {
    primaryHex: '#0284C7',
    darkHex: '#0B132B',
    accentHex: '#00B8FC',
    tintHex: '#ECFEFF',
    designLabel: 'Logitech Cyan',
    heroStyle: 'carbon-accent',
  },
  anker: {
    primaryHex: '#0093D0',
    darkHex: '#082F49',
    accentHex: '#00A7E1',
    tintHex: '#ECFEFF',
    designLabel: 'Anker Power Cyan',
    heroStyle: 'vibrant-dark',
  },
  playstation: {
    primaryHex: '#003791',
    darkHex: '#020B2D',
    accentHex: '#2563EB',
    tintHex: '#EFF6FF',
    designLabel: 'PlayStation Deep Blue',
    heroStyle: 'vibrant-dark',
  },
  lenovo: {
    primaryHex: '#E11D48',
    darkHex: '#4C0519',
    accentHex: '#EF4444',
    tintHex: '#FFF1F2',
    designLabel: 'Lenovo Crimson',
    heroStyle: 'vibrant-dark',
  },
  lg: {
    primaryHex: '#BE123C',
    darkHex: '#4C0519',
    accentHex: '#E11D48',
    tintHex: '#FFF1F2',
    designLabel: 'LG Carmine Red',
    heroStyle: 'vibrant-dark',
  },
  beats: {
    primaryHex: '#DC2626',
    darkHex: '#2B0909',
    accentHex: '#EF4444',
    tintHex: '#FEF2F2',
    designLabel: 'Beats Studio Red',
    heroStyle: 'carbon-accent',
  },
  huawei: {
    primaryHex: '#CF0A2C',
    darkHex: '#450A0A',
    accentHex: '#F43F5E',
    tintHex: '#FFF1F2',
    designLabel: 'Huawei Scarlet',
    heroStyle: 'vibrant-dark',
  },
  nintendo: {
    primaryHex: '#E60012',
    darkHex: '#450A0A',
    accentHex: '#EF4444',
    tintHex: '#FEF2F2',
    designLabel: 'Nintendo Red',
    heroStyle: 'vibrant-dark',
  },
  itel: {
    primaryHex: '#E11D48',
    darkHex: '#4C0519',
    accentHex: '#FB7185',
    tintHex: '#FFF1F2',
    designLabel: 'itel Ruby Red',
    heroStyle: 'vibrant-dark',
  },
  asus: {
    primaryHex: '#1E40AF',
    darkHex: '#0B1120',
    accentHex: '#3B82F6',
    tintHex: '#EFF6FF',
    designLabel: 'ASUS Pro Cobalt',
    heroStyle: 'carbon-accent',
  },
};

function parseHex(hex: string): [number, number, number] | null {
  const clean = hex.trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return null;
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function mixHex(hex: string, targetRgb: [number, number, number], ratio: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;
  const r = Math.round(rgb[0] * (1 - ratio) + targetRgb[0] * ratio);
  const g = Math.round(rgb[1] * (1 - ratio) + targetRgb[1] * ratio);
  const b = Math.round(rgb[2] * (1 - ratio) + targetRgb[2] * ratio);
  return `#${[r, g, b].map((c) => Math.max(0, Math.min(255, c)).toString(16).padStart(2, '0')).join('')}`;
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const rgb = parseHex(hex);
  if (!rgb) return `rgba(29, 78, 216, ${alpha})`;
  return `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`;
}

/**
 * Resolves a real brand signature color palette from:
 * 1) Explicit section override color
 * 2) Known official brand identity (e.g., Oraimo Green, JBL Orange, Samsung Cobalt, Apple Carbon)
 * 3) Custom accentColor set on the brand in Admin -> Brands
 */
export function resolveBrandSignaturePalette(
  brandName: string,
  options?: {
    customSectionColor?: string;
    brandAccentColor?: string;
  }
): BrandSignaturePalette {
  const overrideHex = options?.customSectionColor?.trim();
  if (overrideHex && parseHex(overrideHex)) {
    return {
      primaryHex: overrideHex,
      darkHex: mixHex(overrideHex, [9, 13, 22], 0.72),
      accentHex: mixHex(overrideHex, [255, 255, 255], 0.18),
      tintHex: mixHex(overrideHex, [255, 255, 255], 0.9),
      designLabel: `${brandName} Custom Theme`,
      heroStyle: 'vibrant-dark',
    };
  }

  const key = (brandName || '').trim().toLowerCase();
  if (KNOWN_BRAND_PALETTES[key]) {
    return KNOWN_BRAND_PALETTES[key];
  }

  // Fuzzy match (e.g. "Oraimo Official" -> "oraimo")
  for (const [knownKey, palette] of Object.entries(KNOWN_BRAND_PALETTES)) {
    if (key.includes(knownKey)) return palette;
  }

  const brandAccent = options?.brandAccentColor?.trim();
  if (brandAccent && parseHex(brandAccent)) {
    return {
      primaryHex: brandAccent,
      darkHex: mixHex(brandAccent, [9, 13, 22], 0.74),
      accentHex: mixHex(brandAccent, [255, 255, 255], 0.18),
      tintHex: mixHex(brandAccent, [255, 255, 255], 0.9),
      designLabel: `${brandName} Brand Color`,
      heroStyle: 'vibrant-dark',
    };
  }

  return {
    primaryHex: '#1D4ED8',
    darkHex: '#0B1F4D',
    accentHex: '#3B82F6',
    tintHex: '#EFF6FF',
    designLabel: `${brandName} Signature Blue`,
    heroStyle: 'vibrant-dark',
  };
}
