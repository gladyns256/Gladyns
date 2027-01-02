import React, { useEffect, useRef, useState } from 'react';
import { Package } from 'lucide-react';
import {
  applyStorefrontWatermark,
  resolveCloudinaryAsset,
} from '../utils/cloudinaryAssets';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  darkFallback?: boolean;
  priority?: boolean;
  disableWatermark?: boolean;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  darkFallback = false,
  priority = false,
  disableWatermark = false,
}) => {
  const cleanSrc = resolveCloudinaryAsset(src);
  const watermarkedSrc = disableWatermark ? cleanSrc : applyStorefrontWatermark(cleanSrc);
  const [useCleanFallback, setUseCleanFallback] = useState(false);
  const activeSrc = useCleanFallback ? cleanSrc : watermarkedSrc;
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    setUseCleanFallback(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [watermarkedSrc]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 p-4 text-center select-none ${
          darkFallback
            ? 'bg-gradient-to-br from-slate-900 via-slate-800 to-slate-950 text-slate-300'
            : 'bg-gradient-to-br from-slate-100 via-slate-50 to-slate-200 text-slate-500'
        } ${className}`}
        role="img"
        aria-label={alt}
      >
        <Package className="h-8 w-8 opacity-60" />
        <span className="text-xs font-medium tracking-tight opacity-80">
          {fallbackLabel || alt}
        </span>
      </div>
    );
  }

  return (
    <img
      ref={imgRef}
      src={activeSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : 'auto'}
      decoding="async"
      referrerPolicy="no-referrer"
      draggable={false}
      data-protected-image="true"
      onDragStart={(e) => e.preventDefault()}
      onContextMenu={(e) => e.preventDefault()}
      onLoad={() => setLoaded(true)}
      onError={() => {
        if (!useCleanFallback && activeSrc !== cleanSrc) {
          setUseCleanFallback(true);
        } else {
          setFailed(true);
        }
      }}
      className={`gladyns-img-protected ${!loaded ? 'skeleton-shimmer' : ''} ${className}`}
    />
  );
};
