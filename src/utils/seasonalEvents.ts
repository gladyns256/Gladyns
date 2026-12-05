import { SeasonalEventId, SeasonalEventMode, SiteSettings } from '../types/marketplace';

export type SeasonalParticleStyle =
  | 'snow'
  | 'black_friday_gold'
  | 'confetti_gold'
  | 'hearts'
  | 'spring_petals'
  | 'ci_tricolor'
  | 'stars'
  | 'halloween_embers';

export interface SeasonalEventDefinition {
  id: SeasonalEventId;
  name: string;
  shortLabel: string;
  periodLabel: string;
  description: string;
  defaultBannerText: string;
  ctaLabel: string;
  ribbonClass: string;
  accentBadgeClass: string;
  particleStyle: SeasonalParticleStyle;
  swatchColors: [string, string, string];
  /** Returns true when `date` falls within this event's automatic calendar window. */
  matchesDate: (date: Date) => boolean;
}

export const SEASONAL_EVENTS: SeasonalEventDefinition[] = [
  {
    id: 'christmas',
    name: 'Christmas Holiday',
    shortLabel: 'Christmas',
    periodLabel: 'Dec 1 – Dec 31',
    description:
      'Snowfall, twinkling fairy lights, Santa sleigh glide, festive ribbon, and Santa Cap on your store logo.',
    defaultBannerText: 'Merry Christmas — Festive Deals & Express Delivery Across Abidjan',
    ctaLabel: 'Holiday Deals',
    ribbonClass: 'bg-gradient-to-r from-[#0B1F4D] via-[#1E3A8A] to-[#0B1F4D] text-white border-b border-amber-300/35',
    accentBadgeClass: 'bg-amber-400/20 text-amber-300',
    particleStyle: 'snow',
    swatchColors: ['#1E3A8A', '#DC2626', '#FBBF24'],
    matchesDate: (d) => d.getMonth() === 11, // All of December (Dec 1 – Dec 31)
  },
  {
    id: 'black_friday',
    name: 'Black Friday Super Sale',
    shortLabel: 'Black Friday',
    periodLabel: 'Nov 15 – Nov 30',
    description:
      'Full-website Obsidian & Metallic Gold takeover across the Hero Banner, Hot Deals, Header, Product Cards, and Footer.',
    defaultBannerText: 'BLACK FRIDAY SUPER SALE — Massive Markdowns & Flash Drops Across Abidjan',
    ctaLabel: 'Shop Black Friday',
    ribbonClass: 'bg-gradient-to-r from-[#050507] via-[#14141A] to-[#050507] text-[#FACC15] border-b border-[#FACC15]/35',
    accentBadgeClass: 'bg-[#FACC15] text-black',
    particleStyle: 'black_friday_gold',
    swatchColors: ['#09090B', '#FACC15', '#EF4444'],
    matchesDate: (d) => d.getMonth() === 10 && d.getDate() >= 15, // Nov 15 – Nov 30
  },
  {
    id: 'new_year',
    name: 'New Year Celebration',
    shortLabel: 'New Year',
    periodLabel: 'Jan 1 – Jan 14',
    description:
      'Champagne gold & royal blue celebratory confetti shimmer and Happy New Year storefront ribbon.',
    defaultBannerText: 'Happy New Year — Start the Year Fresh with Exclusive Tech & Home Offers',
    ctaLabel: 'New Year Deals',
    ribbonClass: 'bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#0F172A] text-amber-100 border-b border-amber-300/35',
    accentBadgeClass: 'bg-amber-400/20 text-amber-300',
    particleStyle: 'confetti_gold',
    swatchColors: ['#0F172A', '#F59E0B', '#60A5FA'],
    matchesDate: (d) => d.getMonth() === 0 && d.getDate() <= 14, // Jan 1 – Jan 14
  },
  {
    id: 'valentines',
    name: "Valentine's Day",
    shortLabel: "Valentine's",
    periodLabel: 'Feb 7 – Feb 16',
    description:
      'Floating rose petals & hearts with a romantic crimson gift-guide storefront ribbon.',
    defaultBannerText: "Valentine's Gift Guide — Luxury Tech, Audio & Watches for Someone Special",
    ctaLabel: 'Gift Deals',
    ribbonClass: 'bg-gradient-to-r from-[#881337] via-[#BE123C] to-[#881337] text-rose-50 border-b border-rose-300/35',
    accentBadgeClass: 'bg-white/20 text-rose-100',
    particleStyle: 'hearts',
    swatchColors: ['#BE123C', '#FB7185', '#FFF1F2'],
    matchesDate: (d) => d.getMonth() === 1 && d.getDate() >= 7 && d.getDate() <= 16, // Feb 7 – Feb 16
  },
  {
    id: 'easter',
    name: 'Easter & Spring Festival',
    shortLabel: 'Easter',
    periodLabel: 'Apr 1 – Apr 25',
    description:
      'Soft floating spring blossom petals & pastel shimmer with seasonal family savings ribbon.',
    defaultBannerText: 'Spring & Easter Offers — Fresh Arrivals & Express Abidjan Delivery',
    ctaLabel: 'Spring Deals',
    ribbonClass: 'bg-gradient-to-r from-[#065F46] via-[#047857] to-[#065F46] text-emerald-50 border-b border-emerald-300/35',
    accentBadgeClass: 'bg-amber-300/25 text-amber-200',
    particleStyle: 'spring_petals',
    swatchColors: ['#047857', '#34D399', '#FDE68A'],
    matchesDate: (d) => d.getMonth() === 3 && d.getDate() >= 1 && d.getDate() <= 25, // Apr 1 – Apr 25
  },
  {
    id: 'independence_ci',
    name: "Côte d'Ivoire Independence (7 Août)",
    shortLabel: '7 Août CI',
    periodLabel: 'Aug 1 – Aug 10',
    description:
      "Celebrates Côte d'Ivoire Independence with subtle orange, white & emerald confetti and national promo ribbon.",
    defaultBannerText: "Bonne Fête de l'Indépendance (7 Août) — Special Côte d'Ivoire Celebration Deals",
    ctaLabel: 'National Deals',
    ribbonClass: 'bg-gradient-to-r from-[#C2410C] via-[#15803D] to-[#166534] text-white border-b border-orange-200/40',
    accentBadgeClass: 'bg-white/20 text-white',
    particleStyle: 'ci_tricolor',
    swatchColors: ['#F97316', '#FFFFFF', '#16A34A'],
    matchesDate: (d) => d.getMonth() === 7 && d.getDate() >= 1 && d.getDate() <= 10, // Aug 1 – Aug 10
  },
  {
    id: 'back_to_school',
    name: 'Back to School / Rentrée',
    shortLabel: 'Rentrée',
    periodLabel: 'Sep 1 – Sep 20',
    description:
      'Crisp floating academic stars and Rentrée laptop & workspace savings ribbon.',
    defaultBannerText: 'Back to School / Rentrée — Laptops, Tablets & Audio Bundles at Student Prices',
    ctaLabel: 'Rentrée Deals',
    ribbonClass: 'bg-gradient-to-r from-[#1E3A8A] via-[#1D4ED8] to-[#0F172A] text-blue-50 border-b border-sky-300/35',
    accentBadgeClass: 'bg-amber-400/25 text-amber-200',
    particleStyle: 'stars',
    swatchColors: ['#1D4ED8', '#38BDF8', '#FBBF24'],
    matchesDate: (d) => d.getMonth() === 8 && d.getDate() >= 1 && d.getDate() <= 20, // Sep 1 – Sep 20
  },
  {
    id: 'halloween',
    name: 'Halloween Night Deals',
    shortLabel: 'Halloween',
    periodLabel: 'Oct 24 – Nov 1',
    description:
      'Warm nocturnal amber & violet floating embers with limited-time Halloween flash ribbon.',
    defaultBannerText: 'Halloween Night Deals — Spooky-Good Savings on Flagship Tech & Audio',
    ctaLabel: 'Night Deals',
    ribbonClass: 'bg-gradient-to-r from-[#1E1B4B] via-[#311042] to-[#1C1917] text-amber-100 border-b border-orange-400/35',
    accentBadgeClass: 'bg-orange-500/25 text-orange-300',
    particleStyle: 'halloween_embers',
    swatchColors: ['#311042', '#F97316', '#A855F7'],
    matchesDate: (d) =>
      (d.getMonth() === 9 && d.getDate() >= 24) || (d.getMonth() === 10 && d.getDate() === 1), // Oct 24 – Nov 1
  },
];

export function getSeasonalEventById(id: SeasonalEventId | null | undefined): SeasonalEventDefinition | null {
  if (!id) return null;
  return SEASONAL_EVENTS.find((ev) => ev.id === id) || null;
}

/** Returns the natural calendar event for the provided date, regardless of admin overrides. */
export function getCalendarSeasonalEvent(date: Date = new Date()): SeasonalEventDefinition | null {
  return SEASONAL_EVENTS.find((ev) => ev.matchesDate(date)) || null;
}

/**
 * Resolves the currently active seasonal event taking Admin settings into account:
 * - `off`: Everything disabled immediately.
 * - `manual`: Forces `seasonalManualEvent` ON anytime regardless of month.
 * - `auto` (default): Automatically activates whichever event matches today's calendar period,
 *   skipping any event the Admin explicitly disabled in `seasonalDisabledAutoEvents`
 *   (and respecting legacy `christmasEffectsEnabled === false`).
 */
export function resolveActiveSeasonalEvent(
  settings?: SiteSettings,
  date: Date = new Date()
): SeasonalEventDefinition | null {
  const mode: SeasonalEventMode = settings?.seasonalMode ?? 'auto';

  if (mode === 'off') {
    return null;
  }

  if (mode === 'manual') {
    return getSeasonalEventById(settings?.seasonalManualEvent);
  }

  // Auto mode — match current calendar period
  const disabledSet = new Set<SeasonalEventId>(settings?.seasonalDisabledAutoEvents ?? []);
  if (settings?.christmasEffectsEnabled === false) {
    disabledSet.add('christmas');
  }

  const matched = getCalendarSeasonalEvent(date);
  if (!matched) return null;
  if (disabledSet.has(matched.id)) return null;
  return matched;
}

export function getSeasonalBannerText(
  event: SeasonalEventDefinition,
  settings?: SiteSettings
): string {
  const override = settings?.seasonalBannerOverrides?.[event.id]?.trim();
  if (override) return override;
  if (event.id === 'christmas' && settings?.christmasBannerText?.trim()) {
    return settings.christmasBannerText.trim();
  }
  return event.defaultBannerText;
}
