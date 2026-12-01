/**
 * Utility functions for safe client-side image compression and avatar presets.
 * Avoids any need for external cloud storage buckets like Firebase Storage,
 * generating compact base64 data URLs (< 30 KB) that fit directly in Firestore documents.
 */

export interface AvatarPreset {
  id: string;
  name: string;
  url: string;
}

export const AVATAR_PRESETS: AvatarPreset[] = [
  {
    id: 'streak-fire',
    name: 'Streak Fire',
    url: 'https://api.dicebear.com/7.x/bottts/svg?seed=StreakFire&backgroundColor=f59e0b',
  },
  {
    id: 'zen-lotus',
    name: 'Zen Mind',
    url: 'https://api.dicebear.com/7.x/shapes/svg?seed=ZenMind&backgroundColor=10b981',
  },
  {
    id: 'runner-flow',
    name: 'Peak Energy',
    url: 'https://api.dicebear.com/7.x/personas/svg?seed=PeakEnergy&backgroundColor=3b82f6',
  },
  {
    id: 'cosmic-star',
    name: 'Cosmic Star',
    url: 'https://api.dicebear.com/7.x/bottts/svg?seed=CosmicStar&backgroundColor=8b5cf6',
  },
  {
    id: 'forest-leaf',
    name: 'Forest Leaf',
    url: 'https://api.dicebear.com/7.x/shapes/svg?seed=ForestLeaf&backgroundColor=059669',
  },
  {
    id: 'sunrise-glow',
    name: 'Morning Glow',
    url: 'https://api.dicebear.com/7.x/personas/svg?seed=MorningGlow&backgroundColor=f43f5e',
  },
];

/**
 * Validates and compresses an image file to a square 140x140 JPEG data URL.
 * Output is typically ~12KB - 25KB, well within Firestore's 1MB document limit.
 */
export async function compressImageFile(file: File, maxDimension = 140, quality = 0.82): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please select a valid image file (PNG, JPG, WebP, etc.).');
  }

  // Max input file size: 10MB
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('Image file is too large. Please select an image under 10MB.');
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Failed to load image for processing.'));
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = maxDimension;
          canvas.height = maxDimension;
          const ctx = canvas.getContext('2d');

          if (!ctx) {
            reject(new Error('Canvas context could not be created.'));
            return;
          }

          // Crop to 1:1 aspect ratio from center
          const minSide = Math.min(img.width, img.height);
          const startX = (img.width - minSide) / 2;
          const startY = (img.height - minSide) / 2;

          // Smooth rendering
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';

          ctx.drawImage(
            img,
            startX,
            startY,
            minSide,
            minSide,
            0,
            0,
            maxDimension,
            maxDimension
          );

          // Export as compressed JPEG
          const compressedDataUrl = canvas.toDataURL('image/jpeg', quality);
          resolve(compressedDataUrl);
        } catch (err) {
          reject(err);
        }
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}
