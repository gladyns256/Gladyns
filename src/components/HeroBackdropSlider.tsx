import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { Product } from '../types/marketplace';
import { ResilientImage } from './ResilientImage';

export type PageHeroTransitionStyle =
  | 'curtain-wipe'
  | 'slide-left'
  | 'zoom-blur-in'
  | 'flip-3d'
  | 'diagonal-swoop'
  | 'rise-up'
  | 'iris-circle'
  | 'vertical-blinds'
  | 'split-reveal'
  | 'drop-bounce'
  | 'ken-burns-crossfade'
  | 'rotate-bloom'
  | 'skew-glide'
  | 'diamond-expand';

export interface HeroSlideImage {
  src: string;
  alt: string;
}

/**
 * Builds hero banner slides strictly from the store's live catalog products
 * (prioritizing newly added Admin products & in-stock items) so every page
 * showcases real products you actually sell instead of old/deleted stock images.
 */
export function buildLiveProductHeroSlides(
  liveProducts?: Product[],
  options?: {
    maxSlides?: number;
    preferredFilter?: (product: Product) => boolean;
    fallbackSlides?: HeroSlideImage[];
  }
): HeroSlideImage[] {
  const maxSlides = options?.maxSlides ?? 6;
  const pool = Array.isArray(liveProducts) ? liveProducts : [];
  const inStock = pool.filter((p) => p && p.image && p.inStock && p.stockCount > 0);
  const basePool = inStock.length > 0 ? inStock : pool.filter((p) => p && p.image);

  const ordered: Product[] = [];
  const seenProdIds = new Set<string>();
  const pushUnique = (list: Product[]) => {
    for (const p of list) {
      if (!seenProdIds.has(p.id)) {
        seenProdIds.add(p.id);
        ordered.push(p);
      }
    }
  };

  if (options?.preferredFilter) {
    pushUnique(basePool.filter(options.preferredFilter));
  }
  // Newly added Admin custom products first, then remaining live products
  pushUnique(basePool.filter((p) => p.id.startsWith('custom-')));
  pushUnique(basePool);

  const slides: HeroSlideImage[] = [];
  const seenUrls = new Set<string>();

  for (const p of ordered) {
    if (slides.length >= maxSlides) break;
    const primary = (p.image || '').trim();
    if (primary && !seenUrls.has(primary)) {
      seenUrls.add(primary);
      slides.push({ src: primary, alt: `${p.brand} ${p.name}` });
    }
  }

  // If the store has only a few products, use their extra gallery angles before any fallback
  if (slides.length < Math.min(3, maxSlides)) {
    for (const p of ordered) {
      if (slides.length >= maxSlides) break;
      for (const g of p.gallery || []) {
        if (slides.length >= maxSlides) break;
        const img = (g || '').trim();
        if (img && !seenUrls.has(img)) {
          seenUrls.add(img);
          slides.push({ src: img, alt: `${p.brand} ${p.name}` });
        }
      }
    }
  }

  if (slides.length > 0) return slides;
  return options?.fallbackSlides ?? [];
}

interface HeroBackdropSliderProps {
  images: HeroSlideImage[];
  transitionStyle: PageHeroTransitionStyle;
  intervalMs?: number;
  scrimClassName?: string;
  secondaryScrimClassName?: string;
  imageClassName?: string;
  paused?: boolean;
  showDots?: boolean;
  dotsPositionClassName?: string;
}

const getBackdropMotion = (style: PageHeroTransitionStyle, reduced: boolean) => {
  if (reduced) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: { duration: 0.35 } },
      exit: { opacity: 0, transition: { duration: 0.3 } },
    };
  }

  switch (style) {
    case 'curtain-wipe':
      return {
        initial: { clipPath: 'inset(0 100% 0 0)', scale: 1.07, opacity: 0.85 },
        animate: {
          clipPath: 'inset(0 0% 0 0)',
          scale: 1,
          opacity: 1,
          transition: { duration: 1.05, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0.4, transition: { duration: 0.9 } },
      };

    case 'slide-left':
      return {
        initial: { x: '100%', opacity: 0.7 },
        animate: {
          x: '0%',
          opacity: 1,
          transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] as const },
        },
        exit: {
          x: '-25%',
          opacity: 0,
          transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] as const },
        },
      };

    case 'zoom-blur-in':
      return {
        initial: { scale: 1.03, opacity: 0 },
        animate: {
          scale: 1,
          opacity: 1,
          transition: { duration: 0.75, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: {
          opacity: 0,
          transition: { duration: 0.55 },
        },
      };

    case 'flip-3d':
      return {
        initial: { rotateY: -75, scale: 0.92, opacity: 0 },
        animate: {
          rotateY: 0,
          scale: 1,
          opacity: 1,
          transition: { duration: 0.9, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: {
          rotateY: 45,
          opacity: 0,
          transition: { duration: 0.65 },
        },
      };

    case 'diagonal-swoop':
      return {
        initial: { x: '28%', y: '-28%', scale: 1.16, opacity: 0 },
        animate: {
          x: '0%',
          y: '0%',
          scale: 1,
          opacity: 1,
          transition: { duration: 0.88, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: {
          x: '-16%',
          y: '14%',
          opacity: 0,
          transition: { duration: 0.7 },
        },
      };

    case 'rise-up':
      return {
        initial: { y: '100%', scale: 1.05, opacity: 0.85 },
        animate: {
          y: '0%',
          scale: 1,
          opacity: 1,
          transition: { duration: 0.85, ease: [0.22, 1, 0.36, 1] as const },
        },
        exit: {
          y: '-22%',
          opacity: 0,
          transition: { duration: 0.75 },
        },
      };

    case 'iris-circle':
      return {
        initial: { clipPath: 'circle(0% at 68% 50%)', scale: 1.1, opacity: 0.9 },
        animate: {
          clipPath: 'circle(130% at 68% 50%)',
          scale: 1,
          opacity: 1,
          transition: { duration: 1.1, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0.35, transition: { duration: 0.9 } },
      };

    case 'vertical-blinds':
      return {
        initial: { clipPath: 'inset(0 0 100% 0)', scale: 1.08, opacity: 0.9 },
        animate: {
          clipPath: 'inset(0 0 0% 0)',
          scale: 1,
          opacity: 1,
          transition: { duration: 0.95, ease: [0.22, 1, 0.36, 1] as const },
        },
        exit: { opacity: 0.3, transition: { duration: 0.8 } },
      };

    case 'split-reveal':
      return {
        initial: { clipPath: 'inset(0 50% 0 50%)', scale: 1.08, opacity: 0.85 },
        animate: {
          clipPath: 'inset(0 0% 0 0%)',
          scale: 1,
          opacity: 1,
          transition: { duration: 0.95, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0.35, transition: { duration: 0.85 } },
      };

    case 'drop-bounce':
      return {
        initial: { y: '-40%', scale: 1.08, opacity: 0 },
        animate: {
          y: '0%',
          scale: 1,
          opacity: 1,
          transition: { type: 'spring' as const, stiffness: 150, damping: 20, mass: 0.95 },
        },
        exit: {
          y: '18%',
          opacity: 0,
          transition: { duration: 0.6 },
        },
      };

    case 'ken-burns-crossfade':
      return {
        initial: { opacity: 0, scale: 1.14, x: '-2%' },
        animate: {
          opacity: 1,
          scale: 1.02,
          x: '2%',
          transition: {
            opacity: { duration: 1.0 },
            scale: { duration: 5.0, ease: 'linear' as const },
            x: { duration: 5.0, ease: 'linear' as const },
          },
        },
        exit: { opacity: 0, transition: { duration: 0.9 } },
      };

    case 'rotate-bloom':
      return {
        initial: { rotate: -7, scale: 1.18, opacity: 0 },
        animate: {
          rotate: 0,
          scale: 1,
          opacity: 1,
          transition: { duration: 0.92, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: {
          rotate: 5,
          scale: 0.94,
          opacity: 0,
          transition: { duration: 0.7 },
        },
      };

    case 'skew-glide':
      return {
        initial: { x: '-30%', skewX: 8, scale: 1.12, opacity: 0 },
        animate: {
          x: '0%',
          skewX: 0,
          scale: 1,
          opacity: 1,
          transition: { duration: 0.88, ease: [0.22, 1, 0.36, 1] as const },
        },
        exit: {
          x: '20%',
          skewX: -6,
          opacity: 0,
          transition: { duration: 0.65 },
        },
      };

    case 'diamond-expand':
      return {
        initial: {
          clipPath: 'polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)',
          scale: 1.12,
          opacity: 0.9,
        },
        animate: {
          clipPath: 'polygon(50% -60%, 160% 50%, 50% 160%, -60% 50%)',
          scale: 1,
          opacity: 1,
          transition: { duration: 1.05, ease: [0.16, 1, 0.3, 1] as const },
        },
        exit: { opacity: 0.35, transition: { duration: 0.85 } },
      };
  }
};

export const HeroBackdropSlider: React.FC<HeroBackdropSliderProps> = ({
  images,
  transitionStyle,
  intervalMs = 4800,
  scrimClassName = 'bg-gradient-to-r from-[#0B1F4D]/88 via-[#0B1F4D]/72 to-[#0B1F4D]/45',
  secondaryScrimClassName = 'bg-gradient-to-t from-[#0B1F4D]/70 via-[#0B1F4D]/25 to-transparent',
  imageClassName = 'opacity-100',
  paused = false,
  showDots = true,
  dotsPositionClassName = 'bottom-3.5 right-4 sm:right-6',
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const prefersReducedMotion = useReducedMotion();

  const safeImages = images.length > 0 ? images : [];
  const safeIndex = safeImages.length > 0 ? activeIndex % safeImages.length : 0;

  useEffect(() => {
    setActiveIndex(0);
  }, [safeImages.length]);

  useEffect(() => {
    if (paused || safeImages.length <= 1) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % safeImages.length);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [paused, safeImages.length, intervalMs]);

  if (safeImages.length === 0) return null;

  const current = safeImages[safeIndex];
  const motionSpec = getBackdropMotion(transitionStyle, Boolean(prefersReducedMotion));

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden"
      >
        <AnimatePresence mode="sync" initial={false}>
          <motion.div
            key={`${transitionStyle}-${safeIndex}-${current.src}`}
            initial={motionSpec.initial}
            animate={motionSpec.animate}
            exit={motionSpec.exit}
            className="absolute inset-0 w-full h-full"
          >
            <ResilientImage
              src={current.src}
              alt={current.alt}
              darkFallback
              className={`w-full h-full object-cover object-center ${imageClassName}`}
            />
          </motion.div>
        </AnimatePresence>

        {/* Measured Contrast Scrims */}
        <div className={`absolute inset-0 ${scrimClassName}`} />
        {secondaryScrimClassName && <div className={`absolute inset-0 ${secondaryScrimClassName}`} />}
      </div>

      {/* Subtle Interactive Slide Dots */}
      {showDots && safeImages.length > 1 && (
        <div
          className={`absolute z-20 flex items-center gap-1.5 ${dotsPositionClassName}`}
          aria-label="Hero banner slide indicators"
        >
          {safeImages.map((img, idx) => (
            <button
              key={`${img.src}-${idx}`}
              type="button"
              aria-label={`Show banner image ${idx + 1}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === safeIndex
                  ? 'w-5 bg-white shadow-xs'
                  : 'w-1.5 bg-white/40 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      )}
    </>
  );
};
