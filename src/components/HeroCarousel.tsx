import React, { useState, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Truck,
  RotateCcw,
  ShieldCheck,
  Headphones,
} from 'lucide-react';
import { HERO_SLIDES } from '../data/catalog';
import { CategoryId } from '../types/store';
import { ResilientImage } from './ResilientImage';

interface HeroCarouselProps {
  onShopCategory: (category: CategoryId) => void;
  onExploreProduct: (productId: string) => void;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  onShopCategory,
  onExploreProduct,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
    }, 6500);
    return () => clearInterval(timer);
  }, []);

  const currentSlide = HERO_SLIDES[activeIndex];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + HERO_SLIDES.length) % HERO_SLIDES.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % HERO_SLIDES.length);
  };

  return (
    <section aria-label="Featured Hardware Showcase" className="relative">
      {/* Dark Full-Width Stage */}
      <div className="relative bg-[#070B14] overflow-hidden min-h-[410px] sm:min-h-[450px] lg:min-h-[490px] flex items-center">
        {/* Background Slide Image */}
        {HERO_SLIDES.map((slide, idx) => (
          <div
            key={slide.id}
            className={`absolute inset-0 transition-opacity duration-500 ${
              idx === activeIndex ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
            }`}
          >
            <ResilientImage
              src={slide.image}
              alt={slide.title}
              darkFallback
              className="w-full h-full object-cover object-center lg:object-right"
            />
            {/* Measured gradient scrim for WCAG AA contrast on left text */}
            <div className="absolute inset-0 bg-gradient-to-r from-[#070B14] via-[#070B14]/80 to-[#070B14]/15" />
          </div>
        ))}

        {/* Content Container */}
        <div className="relative z-10 max-w-[1280px] mx-auto w-full px-12 sm:px-16 py-16 pb-20">
          <div className="max-w-lg">
            <span className="block text-xs font-semibold tracking-wider text-[#60A5FA] uppercase mb-3">
              {currentSlide.kicker}
            </span>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] font-bold text-white leading-[1.1] tracking-tight text-balance mb-4">
              {currentSlide.title}
            </h1>
            <p className="text-slate-300 text-sm sm:text-[15px] leading-relaxed mb-7 max-w-md">
              {currentSlide.subtitle}
            </p>
            <div className="flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onShopCategory(currentSlide.targetCategory)}
                className="inline-flex items-center gap-2 bg-[#2563EB] hover:bg-[#1D4ED8] text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{currentSlide.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onExploreProduct(currentSlide.featuredProductId)}
                className="inline-flex items-center gap-2 border border-white/25 hover:border-white/50 hover:bg-white/10 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>{currentSlide.ctaSecondary}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Left / Right Arrows */}
        <button
          type="button"
          onClick={handlePrev}
          aria-label="Previous featured slide"
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={handleNext}
          aria-label="Next featured slide"
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-20 w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Bottom Indicator Bars */}
        <div className="absolute bottom-12 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2">
          {HERO_SLIDES.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              aria-label={`Show slide ${idx + 1}`}
              onClick={() => setActiveIndex(idx)}
              className={`h-1.5 rounded-full transition-all cursor-pointer ${
                idx === activeIndex ? 'w-7 bg-[#2563EB]' : 'w-3 bg-white/35 hover:bg-white/60'
              }`}
            />
          ))}
        </div>
      </div>

      {/* Overlapping 4-Column Trust Strip */}
      <div className="relative z-20 max-w-[1200px] mx-auto px-4 sm:px-6 -mt-8">
        <div className="bg-white rounded-xl border border-slate-200/90 shadow-sm px-6 py-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-700 shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Free Shipping</p>
              <p className="text-xs text-slate-500">On orders over $99</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-700 shrink-0">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">30-Day Returns</p>
              <p className="text-xs text-slate-500">Hassle-free returns</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-700 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">2-Year Warranty</p>
              <p className="text-xs text-slate-500">Quality you can trust</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-700 shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Expert Support</p>
              <p className="text-xs text-slate-500">24/7 specialist help</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
