import React, { useEffect, useRef, useState } from 'react';
import {
  Flame,
  Gift,
  Heart,
  PartyPopper,
  Sparkles,
  Star,
  Zap,
} from 'lucide-react';
import { SeasonalEventDefinition } from '../utils/seasonalEvents';

export type ChristmasIntensity = 'gentle' | 'festive' | 'blizzard';

export const SEASONAL_BURST_EVENT = 'gladyns-seasonal-burst';
export const CHRISTMAS_BURST_EVENT = SEASONAL_BURST_EVENT;

/** Returns true strictly during December (Dec 1 – Dec 31). */
export function isDecemberMonth(date: Date = new Date()): boolean {
  return date.getMonth() === 11;
}

export function triggerSeasonalBurst(origin?: { x?: number; y?: number }) {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(SEASONAL_BURST_EVENT, { detail: origin || {} }));
}

export const triggerChristmasBurst = triggerSeasonalBurst;

interface FallingParticle {
  x: number;
  y: number;
  radius: number;
  speedY: number;
  driftX: number;
  swayPhase: number;
  swaySpeed: number;
  swayAmp: number;
  rotation: number;
  rotSpeed: number;
  opacity: number;
  color: string;
  shape: 'crystal' | 'bokeh' | 'star' | 'confetti' | 'heart' | 'petal' | 'spark';
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  rotation: number;
  rotSpeed: number;
  shape: 'star' | 'flake' | 'dot';
}

function drawCrystalFlake(ctx: CanvasRenderingContext2D, r: number, opacity: number) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.strokeStyle = 'rgba(147, 197, 253, 0.95)';
  ctx.lineWidth = Math.max(0.85, r * 0.16);
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(29, 78, 216, 0.28)';
  ctx.shadowBlur = 4;

  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, -r);
    ctx.stroke();

    const branchStart = -r * 0.55;
    const branchLen = r * 0.34;
    ctx.beginPath();
    ctx.moveTo(0, branchStart);
    ctx.lineTo(branchLen * 0.65, branchStart - branchLen * 0.65);
    ctx.moveTo(0, branchStart);
    ctx.lineTo(-branchLen * 0.65, branchStart - branchLen * 0.65);
    ctx.stroke();
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(1, r * 0.22), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  r: number,
  color: string,
  opacity: number
) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = 6;
  ctx.beginPath();
  const inner = r * 0.28;
  for (let i = 0; i < 8; i++) {
    const rad = i % 2 === 0 ? r : inner;
    const angle = (i * Math.PI) / 4;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawHeart(ctx: CanvasRenderingContext2D, r: number, color: string, opacity: number) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.beginPath();
  const topCurveHeight = r * 0.3;
  ctx.moveTo(0, topCurveHeight);
  ctx.bezierCurveTo(0, 0, -r, 0, -r, topCurveHeight);
  ctx.bezierCurveTo(-r, r * 0.85, 0, r * 1.15, 0, r * 1.45);
  ctx.bezierCurveTo(0, r * 1.15, r, r * 0.85, r, topCurveHeight);
  ctx.bezierCurveTo(r, 0, 0, 0, 0, topCurveHeight);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawPetal(ctx: CanvasRenderingContext2D, r: number, color: string, opacity: number) {
  ctx.save();
  ctx.globalAlpha = opacity;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(0, 0, r * 0.55, r * 1.1, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

const BULB_PALETTE = [
  { fill: '#FBBF24', glow: 'rgba(251, 191, 36, 0.72)' },
  { fill: '#EF4444', glow: 'rgba(239, 68, 68, 0.7)' },
  { fill: '#10B981', glow: 'rgba(16, 185, 129, 0.68)' },
  { fill: '#60A5FA', glow: 'rgba(96, 165, 250, 0.75)' },
];

export interface SeasonalEffectsProps {
  activeEvent: SeasonalEventDefinition | null;
  intensity?: ChristmasIntensity;
  showLights?: boolean;
  bannerText?: string;
  hideMobileBanner?: boolean;
  onExploreDeals: () => void;
}

export const SeasonalEffects: React.FC<SeasonalEffectsProps> = ({
  activeEvent,
  intensity = 'festive',
  showLights = true,
  bannerText,
  hideMobileBanner = false,
  onExploreDeals,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [sleighKey, setSleighKey] = useState<number>(0);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  const isChristmas = activeEvent?.id === 'christmas';

  // Periodic subtle golden sleigh glide (Christmas only)
  useEffect(() => {
    if (!isChristmas || reducedMotion) {
      setSleighKey(0);
      return;
    }
    const firstTimer = window.setTimeout(() => {
      setSleighKey((k) => k + 1);
    }, 4500);
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        setSleighKey((k) => k + 1);
      }
    }, 46000);
    return () => {
      window.clearTimeout(firstTimer);
      window.clearInterval(interval);
    };
  }, [isChristmas, reducedMotion]);

  // 60fps HTML5 Canvas Seasonal Particles & Celebratory Bursts (Admin-Controlled Only)
  useEffect(() => {
    if (!activeEvent || reducedMotion) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const style = activeEvent.particleStyle;
    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const isMobile = width < 768;
    const baseMobile = style === 'snow' ? 42 : 24;
    const baseDesktop = style === 'snow' ? 74 : 42;
    const targetCount =
      intensity === 'gentle'
        ? Math.round((isMobile ? baseMobile : baseDesktop) * 0.62)
        : intensity === 'blizzard'
          ? Math.round((isMobile ? baseMobile : baseDesktop) * 1.48)
          : isMobile
            ? baseMobile
            : baseDesktop;

    const speedBoost = intensity === 'blizzard' ? 1.32 : intensity === 'gentle' ? 0.78 : 1.0;

    const createParticle = (randomY: boolean): FallingParticle => {
      const roll = Math.random();
      let shape: FallingParticle['shape'] = 'bokeh';
      let color = '#FFFFFF';
      let radius = 3.5;
      let opacity = 0.55;

      if (style === 'snow') {
        shape = roll < 0.14 ? 'star' : roll < 0.44 ? 'crystal' : 'bokeh';
        color = shape === 'star' ? '#F59E0B' : '#FFFFFF';
        radius =
          shape === 'crystal'
            ? 4.2 + Math.random() * 4.2
            : shape === 'star'
              ? 3.2 + Math.random() * 3.2
              : 2.2 + Math.random() * 3.4;
        opacity = 0.4 + Math.random() * 0.45;
      } else if (style === 'black_friday_gold') {
        shape = roll < 0.48 ? 'star' : 'spark';
        color = roll < 0.74 ? '#FACC15' : roll < 0.9 ? '#F59E0B' : '#EF4444';
        radius = shape === 'star' ? 3.2 + Math.random() * 3.6 : 2.2 + Math.random() * 2.4;
        opacity = 0.42 + Math.random() * 0.42;
      } else if (style === 'confetti_gold') {
        shape = roll < 0.3 ? 'star' : 'confetti';
        const palette = ['#F59E0B', '#FBBF24', '#3B82F6', '#E2E8F0'];
        color = palette[Math.floor(Math.random() * palette.length)];
        radius = 3.5 + Math.random() * 3.5;
        opacity = 0.52 + Math.random() * 0.36;
      } else if (style === 'hearts') {
        shape = roll < 0.6 ? 'heart' : 'petal';
        const palette = ['#E11D48', '#FB7185', '#FDA4AF', '#F43F5E'];
        color = palette[Math.floor(Math.random() * palette.length)];
        radius = 4 + Math.random() * 3.8;
        opacity = 0.42 + Math.random() * 0.38;
      } else if (style === 'spring_petals') {
        shape = roll < 0.72 ? 'petal' : 'star';
        const palette = ['#34D399', '#FDE68A', '#F9A8D4', '#A7F3D0'];
        color = palette[Math.floor(Math.random() * palette.length)];
        radius = 4 + Math.random() * 3.6;
        opacity = 0.45 + Math.random() * 0.36;
      } else if (style === 'ci_tricolor') {
        shape = 'confetti';
        const palette = ['#F97316', '#FFFFFF', '#16A34A'];
        color = palette[Math.floor(Math.random() * palette.length)];
        radius = 3.6 + Math.random() * 3.2;
        opacity = 0.55 + Math.random() * 0.32;
      } else if (style === 'stars') {
        shape = 'star';
        const palette = ['#2563EB', '#38BDF8', '#FBBF24'];
        color = palette[Math.floor(Math.random() * palette.length)];
        radius = 3.4 + Math.random() * 3.4;
        opacity = 0.42 + Math.random() * 0.36;
      } else {
        // halloween_embers
        shape = roll < 0.45 ? 'star' : 'spark';
        const palette = ['#F97316', '#A855F7', '#FBBF24'];
        color = palette[Math.floor(Math.random() * palette.length)];
        radius = 3 + Math.random() * 3.2;
        opacity = 0.42 + Math.random() * 0.36;
      }

      return {
        x: Math.random() * width,
        y: randomY ? Math.random() * height : -18 - Math.random() * 40,
        radius,
        speedY: (0.45 + Math.random() * 1.1) * speedBoost,
        driftX: (Math.random() - 0.5) * 0.42,
        swayPhase: Math.random() * Math.PI * 2,
        swaySpeed: 0.008 + Math.random() * 0.016,
        swayAmp: 0.35 + Math.random() * 0.85,
        rotation: Math.random() * Math.PI * 2,
        rotSpeed: (Math.random() - 0.5) * 0.025,
        opacity,
        color,
        shape,
      };
    };

    const particles: FallingParticle[] = Array.from({ length: targetCount }, () =>
      createParticle(true)
    );
    const bursts: BurstParticle[] = [];

    const spawnBurst = (originX: number, originY: number) => {
      const colors = [...activeEvent.swatchColors, '#FFFFFF'];
      for (let i = 0; i < 16; i++) {
        const angle = (Math.PI * 2 * i) / 16 + (Math.random() - 0.5) * 0.35;
        const speed = 1.6 + Math.random() * 3.4;
        bursts.push({
          x: originX,
          y: originY,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - 1.3,
          size: 3 + Math.random() * 4,
          life: 0,
          maxLife: 40 + Math.random() * 24,
          color: colors[i % colors.length],
          rotation: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 0.12,
          shape: isChristmas && i % 3 === 1 ? 'flake' : i % 2 === 0 ? 'star' : 'dot',
        });
      }
    };

    const handleBurstEvent = (evt: Event) => {
      const detail = (evt as CustomEvent<{ x?: number; y?: number }>).detail || {};
      const bx = typeof detail.x === 'number' ? detail.x : width * 0.5;
      const by = typeof detail.y === 'number' ? detail.y : Math.min(height * 0.32, 220);
      spawnBurst(bx, by);
    };

    window.addEventListener('resize', resize);
    window.addEventListener(SEASONAL_BURST_EVENT, handleBurstEvent);

    let animId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      animId = window.requestAnimationFrame(tick);
      if (document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 16.67, 2.2);
      lastTime = now;
      ctx.clearRect(0, 0, width, height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.swayPhase += p.swaySpeed * dt;
        p.x += (p.driftX + Math.sin(p.swayPhase) * p.swayAmp) * dt;
        p.y += p.speedY * dt;
        p.rotation += p.rotSpeed * dt;

        if (p.y > height + 22) {
          particles[i] = createParticle(false);
          continue;
        }
        if (p.x < -22) p.x = width + 22;
        if (p.x > width + 22) p.x = -22;

        if (p.shape === 'crystal') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          drawCrystalFlake(ctx, p.radius, p.opacity);
          ctx.restore();
        } else if (p.shape === 'star') {
          const twinkle = 0.62 + 0.38 * Math.sin(p.swayPhase * 2.4);
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          drawFourPointStar(ctx, p.radius, p.color, p.opacity * twinkle);
          ctx.restore();
        } else if (p.shape === 'heart') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(Math.sin(p.swayPhase) * 0.25);
          drawHeart(ctx, p.radius, p.color, p.opacity);
          ctx.restore();
        } else if (p.shape === 'petal') {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          drawPetal(ctx, p.radius, p.color, p.opacity);
          ctx.restore();
        } else if (p.shape === 'confetti') {
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rotation);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.radius * 0.7, -p.radius * 0.35, p.radius * 1.4, p.radius * 0.7);
          ctx.restore();
        } else if (p.shape === 'spark') {
          ctx.save();
          ctx.globalAlpha = p.opacity;
          ctx.fillStyle = p.color;
          ctx.shadowColor = p.color;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 0.7, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.save();
          ctx.globalAlpha = p.opacity;
          const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.radius * 1.45);
          grad.addColorStop(0, 'rgba(255, 255, 255, 0.98)');
          grad.addColorStop(0.55, 'rgba(191, 219, 254, 0.85)');
          grad.addColorStop(1, 'rgba(96, 165, 250, 0)');
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.radius * 1.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      for (let i = bursts.length - 1; i >= 0; i--) {
        const b = bursts[i];
        b.life += dt;
        if (b.life >= b.maxLife) {
          bursts.splice(i, 1);
          continue;
        }
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        b.vy += 0.08 * dt;
        b.vx *= 0.985;
        b.rotation += b.rotSpeed * dt;

        const alpha = Math.max(0, 1 - b.life / b.maxLife);
        ctx.save();
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rotation);
        if (b.shape === 'star') {
          drawFourPointStar(ctx, b.size, b.color, alpha);
        } else if (b.shape === 'flake') {
          drawCrystalFlake(ctx, b.size * 1.05, alpha);
        } else {
          ctx.globalAlpha = alpha;
          ctx.fillStyle = b.color;
          ctx.beginPath();
          ctx.arc(0, 0, b.size * 0.45, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }
    };

    animId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(animId);
      window.removeEventListener('resize', resize);
      window.removeEventListener(SEASONAL_BURST_EVENT, handleBurstEvent);
    };
  }, [activeEvent, intensity, reducedMotion, isChristmas]);

  if (!activeEvent) return null;

  const displayBannerText = (bannerText || '').trim() || activeEvent.defaultBannerText;

  const renderRibbonIcon = () => {
    switch (activeEvent.id) {
      case 'black_friday':
        return <Zap className="w-3.5 h-3.5 fill-current" />;
      case 'christmas':
        return <Gift className="w-3.5 h-3.5" />;
      case 'valentines':
        return <Heart className="w-3.5 h-3.5 fill-current" />;
      case 'new_year':
      case 'independence_ci':
        return <PartyPopper className="w-3.5 h-3.5" />;
      case 'halloween':
        return <Flame className="w-3.5 h-3.5" />;
      default:
        return <Star className="w-3.5 h-3.5" />;
    }
  };

  const bulbs = Array.from({ length: 24 }, (_, idx) => {
    const xPct = (idx + 0.5) * (100 / 24);
    const wave = Math.sin((idx / 23) * Math.PI * 6) * 4.5 + 10;
    const palette = BULB_PALETTE[idx % BULB_PALETTE.length];
    return {
      idx,
      xPct,
      y: wave,
      fill: palette.fill,
      glow: palette.glow,
      delay: `${(idx % 6) * 0.42}s`,
    };
  });

  return (
    <>
      {/* 1. Admin-Controlled Seasonal Top Ribbon (Zero Customer On/Off Controls) */}
      <div
        className={`no-print relative z-40 ${activeEvent.ribbonClass} ${
          hideMobileBanner ? 'hidden md:block' : ''
        }`}
      >
        <div className="w-full px-3 sm:px-4 lg:px-6 xl:px-8 min-h-[36px] py-1.5 flex items-center justify-between gap-2 text-[11px] sm:text-xs">
          <div className="flex items-center gap-2 min-w-0">
            <span
              className={`inline-flex items-center justify-center w-5 h-5 rounded-md shrink-0 ${activeEvent.accentBadgeClass}`}
            >
              {renderRibbonIcon()}
            </span>
            <p className="font-bold tracking-tight truncate">{displayBannerText}</p>
          </div>

          <button
            type="button"
            onClick={onExploreDeals}
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-extrabold whitespace-nowrap transition-colors shrink-0 cursor-pointer ${
              activeEvent.id === 'black_friday'
                ? 'bg-[#FACC15] hover:bg-[#FDE047] text-black'
                : 'bg-white/15 hover:bg-white/25 text-white'
            }`}
          >
            <span>{activeEvent.ctaLabel}</span>
          </button>
        </div>
      </div>

      {/* 2. Festive Fairy-Light Garland (Christmas Only, Admin-Controlled) */}
      {isChristmas && showLights && (
        <div
          aria-hidden="true"
          className="no-print pointer-events-none fixed top-0 left-0 right-0 h-7 z-[46] overflow-hidden select-none"
        >
          <svg
            viewBox="0 0 1200 28"
            preserveAspectRatio="none"
            className="w-full h-full opacity-75"
          >
            <path
              d="M0,4 Q100,18 200,5 T400,5 T600,5 T800,5 T1000,5 T1200,5"
              fill="none"
              stroke="rgba(30, 58, 138, 0.32)"
              strokeWidth="1.4"
            />
          </svg>
          {bulbs.map((b) => (
            <span
              key={b.idx}
              style={{
                left: `${b.xPct}%`,
                top: `${b.y}px`,
                animationDelay: b.delay,
                backgroundColor: b.fill,
                boxShadow: `0 0 10px 2px ${b.glow}`,
              }}
              className="christmas-bulb-twinkle absolute -translate-x-1/2 w-2 h-2.5 rounded-full"
            />
          ))}
        </div>
      )}

      {/* 3. 60fps Full-Viewport Seasonal Particle Canvas */}
      {!reducedMotion && (
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="no-print pointer-events-none fixed inset-0 z-[45]"
        />
      )}

      {/* 4. Occasional Golden Santa Sleigh Silhouette Glide (Christmas Only) */}
      {isChristmas && !reducedMotion && sleighKey > 0 && (
        <div
          key={sleighKey}
          aria-hidden="true"
          className="no-print pointer-events-none fixed top-16 sm:top-20 left-0 z-[44] christmas-sleigh-run select-none"
        >
          <div className="flex items-center gap-1.5 drop-shadow-[0_4px_12px_rgba(245,158,11,0.45)]">
            <Sparkles className="w-3.5 h-3.5 text-amber-400 opacity-80" />
            <svg
              width="124"
              height="34"
              viewBox="0 0 140 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              className="text-amber-500/85"
            >
              <path
                d="M44 20 C62 22, 74 18, 92 17"
                stroke="#F59E0B"
                strokeWidth="1.2"
                strokeDasharray="2 2"
                opacity="0.85"
              />
              <path
                d="M12 31 C20 33, 36 33, 46 30 C49 29, 51 26, 48 24"
                stroke="#D97706"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
              <path
                d="M16 26 L42 26 L46 18 C43 18, 39 20, 35 20 L25 20 C21 20, 17 16, 14 14 L12 18 C13 21, 14 24, 16 26 Z"
                fill="url(#sleighGold)"
              />
              <circle cx="24" cy="15" r="4.5" fill="#DC2626" opacity="0.9" />
              <circle cx="33" cy="14" r="3.4" fill="#B91C1C" />
              <path d="M31 11 L35 8 L37 11 Z" fill="#EF4444" />
              <circle cx="35.5" cy="7.8" r="1.2" fill="#FFFFFF" />
              <path
                d="M84 23 C87 19, 93 18, 99 19 L103 15 L106 16 L104 20 L107 26 L104 27 L101 23 L92 23 L88 28 L85 27 L88 23 Z"
                fill="#D97706"
              />
              <path
                d="M103 15 L105 11 M104 13 L107 12"
                stroke="#F59E0B"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <path
                d="M108 21 C111 17, 117 16, 123 17 L127 13 L130 14 L128 18 L131 24 L128 25 L125 21 L116 21 L112 26 L109 25 L112 21 Z"
                fill="#F59E0B"
              />
              <path
                d="M127 13 L129 9 M128 11 L131 10"
                stroke="#FBBF24"
                strokeWidth="1.2"
                strokeLinecap="round"
              />
              <circle cx="131" cy="14.5" r="1.4" fill="#EF4444" />
              <defs>
                <linearGradient id="sleighGold" x1="12" y1="14" x2="46" y2="28" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#F59E0B" />
                  <stop offset="1" stopColor="#B45309" />
                </linearGradient>
              </defs>
            </svg>
          </div>
        </div>
      )}
    </>
  );
};

export const ChristmasEffects = SeasonalEffects;
