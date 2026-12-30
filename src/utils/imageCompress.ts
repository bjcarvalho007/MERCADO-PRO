export interface CompressedImageResult {
  dataUrl: string;
  originalBytes: number;
  compressedBytes: number;
  width: number;
  height: number;
}

function estimateDataUrlBytes(dataUrl: string): number {
  const base64 = dataUrl.split(',')[1] || '';
  return Math.round((base64.length * 3) / 4);
}

/**
 * Resizes and compresses a profile image client-side so it keeps crisp quality
 * for avatars while staying very small (~15–50 KB) for instant local + Firestore sync.
 */
export function compressProfileImage(
  file: File,
  options: { maxDimension?: number; maxBytes?: number; initialQuality?: number } = {}
): Promise<CompressedImageResult> {
  const maxDimension = options.maxDimension ?? 320;
  const maxBytes = options.maxBytes ?? 85 * 1024; // ~85 KB safe budget for profile + shared members
  const initialQuality = options.initialQuality ?? 0.84;

  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Selecione um arquivo de imagem válido (JPG, PNG ou WebP).'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Não foi possível ler a imagem selecionada.'));
    reader.onload = ev => {
      const src = ev.target?.result as string;
      if (!src) {
        reject(new Error('Imagem inválida.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível processar esta imagem.'));
      img.onload = () => {
        // Center-crop to square for sharp, balanced avatar framing
        const srcSize = Math.min(img.width, img.height);
        const sx = Math.floor((img.width - srcSize) / 2);
        const sy = Math.floor((img.height - srcSize) / 2);

        const targetSize = Math.min(maxDimension, srcSize);
        const canvas = document.createElement('canvas');
        canvas.width = targetSize;
        canvas.height = targetSize;

        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Seu navegador não suporta otimização de imagem.'));
          return;
        }

        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, targetSize, targetSize);
        ctx.drawImage(img, sx, sy, srcSize, srcSize, 0, 0, targetSize, targetSize);

        // Prefer WebP for smaller size at high quality, fall back to JPEG
        let mime = 'image/webp';
        let dataUrl = canvas.toDataURL(mime, initialQuality);
        if (!dataUrl.startsWith('data:image/webp')) {
          mime = 'image/jpeg';
          dataUrl = canvas.toDataURL(mime, initialQuality);
        }

        let quality = initialQuality;
        let bytes = estimateDataUrlBytes(dataUrl);

        while (bytes > maxBytes && quality > 0.45) {
          quality = Math.round((quality - 0.1) * 100) / 100;
          dataUrl = canvas.toDataURL(mime, quality);
          bytes = estimateDataUrlBytes(dataUrl);
        }

        // Last-resort shrink if still over budget
        if (bytes > maxBytes && targetSize > 200) {
          const smallCanvas = document.createElement('canvas');
          smallCanvas.width = 200;
          smallCanvas.height = 200;
          const sCtx = smallCanvas.getContext('2d');
          if (sCtx) {
            sCtx.imageSmoothingEnabled = true;
            sCtx.imageSmoothingQuality = 'high';
            sCtx.drawImage(canvas, 0, 0, 200, 200);
            dataUrl = smallCanvas.toDataURL(mime, 0.72);
            bytes = estimateDataUrlBytes(dataUrl);
            resolve({
              dataUrl,
              originalBytes: file.size,
              compressedBytes: bytes,
              width: 200,
              height: 200,
            });
            return;
          }
        }

        resolve({
          dataUrl,
          originalBytes: file.size,
          compressedBytes: bytes,
          width: targetSize,
          height: targetSize,
        });
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
