import React from 'react';
import { uploadToCloudinary } from '../utils/cloudinaryMedia';

interface ProfileAvatarProps {
  avatar?: string;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  shape?: 'circle' | 'rounded';
  dark?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProfileAvatarProps['size']>, string> = {
  xs: 'w-7 h-7',
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-16 h-16 sm:w-[72px] sm:h-[72px]',
  xl: 'w-20 h-20',
};

/**
 * Renders the customer's uploaded profile photo or a clean illustrated user portrait
 * avatar (instead of plain text initials).
 */
export const ProfileAvatar: React.FC<ProfileAvatarProps> = ({
  avatar,
  name = 'Customer profile',
  size = 'sm',
  shape = 'circle',
  dark = false,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = React.useState(false);

  React.useEffect(() => {
    setImgFailed(false);
  }, [avatar]);

  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-2xl';
  const sizeClass = SIZE_CLASSES[size];

  if (avatar && avatar.trim().length > 0 && !imgFailed) {
    return (
      <span
        className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 ${sizeClass} ${shapeClass} ${
          dark ? 'ring-1 ring-[#FACC15]/45 bg-zinc-800' : 'ring-1 ring-[#1D4ED8]/20 bg-blue-50'
        } ${className}`}
      >
        <img
          src={avatar}
          alt={name}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={() => setImgFailed(true)}
        />
      </span>
    );
  }

  return (
    <span
      aria-label={name}
      className={`relative inline-flex items-center justify-center overflow-hidden shrink-0 ${sizeClass} ${shapeClass} ${
        dark
          ? 'bg-gradient-to-br from-[#FACC15] to-[#EAB308] text-black ring-1 ring-[#FACC15]/40'
          : 'bg-gradient-to-br from-[#2563EB] via-[#1D4ED8] to-[#1E3A8A] text-white ring-1 ring-white/30'
      } ${className}`}
    >
      <svg
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
        aria-hidden="true"
      >
        <circle cx="32" cy="24" r="11" fill="currentColor" fillOpacity="0.92" />
        <path
          d="M12 58C12 46.9543 20.9543 38 32 38C43.0457 38 52 46.9543 52 58V64H12V58Z"
          fill="currentColor"
          fillOpacity="0.88"
        />
      </svg>
    </span>
  );
};

/**
 * Validates, center-crops to a square, resizes to 256x256, and compresses a user-selected
 * image file into a lightweight data URL suitable for localStorage persistence.
 */
export function compressAvatarFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose a valid image file (JPG, PNG, or WebP).'));
      return;
    }
    if (file.size > 8 * 1024 * 1024) {
      reject(new Error('Image is too large. Please choose a photo under 8 MB.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Invalid image data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      img.onload = () => {
        const size = 256;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(src);
          return;
        }

        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);

        let compressed = '';
        try {
          compressed = canvas.toDataURL('image/webp', 0.84);
        } catch {
          compressed = '';
        }
        if (!compressed || !compressed.startsWith('data:image/webp')) {
          compressed = canvas.toDataURL('image/jpeg', 0.85);
        }
        uploadToCloudinary(compressed, 'avatars')
          .then((cloudUrl) => resolve(cloudUrl))
          .catch(() => {
            // Fallback to the lightweight 256x256 compressed data URL so the profile photo
            // still saves reliably even if Cloudinary is temporarily unreachable.
            resolve(compressed);
          });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}
