import imageCompression from 'browser-image-compression';

export interface AvatarUploadOptions {
  maxSizeMB?: number;
  maxWidthOrHeight?: number;
  useWebWorker?: boolean;
  quality?: number;
}

/**
 * Compresses an image file to strictly under 200KB (maxSizeMB: 0.2, maxWidthOrHeight: 800)
 */
export async function compressAvatarImage(file: File | Blob): Promise<Blob> {
  const options = {
    maxSizeMB: 0.19, // Strictly under 200KB limit (~194KB max)
    maxWidthOrHeight: 800,
    useWebWorker: typeof window !== 'undefined' && typeof Worker !== 'undefined',
    fileType: 'image/jpeg',
    initialQuality: 0.8,
  };

  try {
    const imageFile = file instanceof File ? file : new File([file], `avatar_${Date.now()}.jpg`, { type: 'image/jpeg' });
    const compressed = await imageCompression(imageFile, options);
    console.log(`[Avatar Compression] Shrink from ${(imageFile.size / 1024).toFixed(1)}KB to ${(compressed.size / 1024).toFixed(1)}KB`);
    return compressed;
  } catch (err) {
    console.warn("browser-image-compression failed, falling back to Canvas API compression:", err);
    return fallbackCanvasCompress(file, 800, 800, 0.8);
  }
}

/**
 * Fallback Canvas compressor in case WebWorkers or image compression library fails in restricted environments
 */
function fallbackCanvasCompress(file: File | Blob, maxWidth: number, maxHeight: number, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height *= maxWidth / width;
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width *= maxHeight / height;
            height = maxHeight;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        ctx?.drawImage(img, 0, 0, width, height);
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob);
            else reject(new Error("Canvas compression failed"));
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = reject;
    };
    reader.onerror = reject;
  });
}

/**
 * Photo uploads are deferred in the pickup pilot. Only preset, device-local
 * avatars are supported. Keep the legacy export fail-closed so no caller can
 * construct a storage path or bypass the authoritative profile API.
 */
export async function uploadClientAvatar(_userId: string, _file: File | Blob): Promise<string> {
  throw new Error("AVATAR_UPLOAD_DISABLED");
}
