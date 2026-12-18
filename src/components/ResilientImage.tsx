import React, { useEffect, useRef, useState } from 'react';
import { Package } from 'lucide-react';
import { resolveCloudinaryAsset } from '../utils/cloudinaryAssets';

interface ResilientImageProps {
  src: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  darkFallback?: boolean;
  priority?: boolean;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  fallbackLabel,
  darkFallback = false,
  priority = false,
}) => {
  const resolvedSrc = resolveCloudinaryAsset(src);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setFailed(false);
    const el = imgRef.current;
    if (el && el.complete && el.naturalWidth > 0) {
      setLoaded(true);
    } else {
      setLoaded(false);
    }
  }, [resolvedSrc]);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-2 p-4 text-center ${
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
      src={resolvedSrc}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onLoad={() => setLoaded(true)}
      onError={() => setFailed(true)}
      className={`${!loaded ? 'skeleton-shimmer' : ''} ${className}`}
    />
  );
};
