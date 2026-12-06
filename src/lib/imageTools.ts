import type { AttachmentPayload } from '../types/novyx';

const MAX_OTHER_FILE_BYTES = 5 * 1024 * 1024;
const MAX_IMAGE_INPUT_BYTES = 20 * 1024 * 1024;

const BINARY_DOC_MIMES = new Set(['application/pdf']);
const IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/gif']);

function readBlobAsDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read file.'));
    reader.readAsDataURL(blob);
  });
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode selected image.'));
    img.src = src;
  });
}

function renderResizedDataUrl(
  img: HTMLImageElement,
  maxEdge: number,
  mimeType: 'image/jpeg' | 'image/png',
  quality: number
): string {
  const scale = Math.min(1, maxEdge / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const width = Math.max(1, Math.round((img.naturalWidth || 1) * scale));
  const height = Math.max(1, Math.round((img.naturalHeight || 1) * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  if (mimeType === 'image/jpeg') {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, width, height);
  }
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL(mimeType, quality);
}

export function buildThumbnailFromCanvas(sourceCanvas: HTMLCanvasElement): string | undefined {
  const maxEdge = 240;
  const scale = Math.min(1, maxEdge / Math.max(sourceCanvas.width || 1, sourceCanvas.height || 1));
  const width = Math.max(1, Math.round((sourceCanvas.width || 1) * scale));
  const height = Math.max(1, Math.round((sourceCanvas.height || 1) * scale));
  const thumbCanvas = document.createElement('canvas');
  thumbCanvas.width = width;
  thumbCanvas.height = height;
  const ctx = thumbCanvas.getContext('2d');
  if (!ctx) return undefined;
  ctx.drawImage(sourceCanvas, 0, 0, width, height);
  const url = thumbCanvas.toDataURL('image/jpeg', 0.68);
  return url.length <= 42_000 ? url : undefined;
}

export async function processCanvasCapture(
  canvas: HTMLCanvasElement,
  fileName = `camera_${new Date().toISOString().replace(/[:.]/g, '-')}.jpg`
): Promise<AttachmentPayload> {
  const maxEdge = 1600;
  const scale = Math.min(1, maxEdge / Math.max(canvas.width || 1, canvas.height || 1));
  let targetCanvas = canvas;
  if (scale < 1) {
    const resized = document.createElement('canvas');
    resized.width = Math.max(1, Math.round(canvas.width * scale));
    resized.height = Math.max(1, Math.round(canvas.height * scale));
    const ctx = resized.getContext('2d');
    if (ctx) {
      ctx.drawImage(canvas, 0, 0, resized.width, resized.height);
      targetCanvas = resized;
    }
  }

  const dataUrl = targetCanvas.toDataURL('image/jpeg', 0.88);
  const base64 = dataUrl.split(',')[1] || '';
  const approxBytes = Math.round((base64.length * 3) / 4);
  const thumbnailDataUrl = buildThumbnailFromCanvas(targetCanvas);

  return {
    id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: fileName,
    mimeType: 'image/jpeg',
    sizeBytes: approxBytes,
    dataBase64: base64,
    previewUrl: dataUrl,
    thumbnailDataUrl,
  };
}

export async function processImageFile(file: File | Blob, customName?: string): Promise<AttachmentPayload> {
  if (file.size > MAX_IMAGE_INPUT_BYTES) {
    throw new Error('Image exceeds the 20MB limit.');
  }

  const name = customName || (file instanceof File ? file.name : 'photo.jpg');
  const rawMime = (file.type || 'image/jpeg').toLowerCase();
  const normalizedMime = IMAGE_MIMES.has(rawMime) ? rawMime : 'image/jpeg';
  const rawDataUrl = await readBlobAsDataUrl(file);
  const img = await loadImageElement(rawDataUrl);

  const thumbUrl = renderResizedDataUrl(img, 240, 'image/jpeg', 0.68);
  const thumbnailDataUrl = thumbUrl && thumbUrl.length <= 42_000 ? thumbUrl : undefined;

  const needsCompression =
    file.size > 1_200_000 ||
    Math.max(img.naturalWidth, img.naturalHeight) > 1600 ||
    !IMAGE_MIMES.has(rawMime);

  if (!needsCompression || (normalizedMime === 'image/gif' && file.size <= MAX_OTHER_FILE_BYTES)) {
    const base64 = rawDataUrl.split(',')[1] || '';
    return {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      name,
      mimeType: normalizedMime,
      sizeBytes: file.size,
      dataBase64: base64,
      previewUrl: rawDataUrl,
      thumbnailDataUrl,
    };
  }

  const outputMime: 'image/jpeg' = 'image/jpeg';
  const optimizedUrl = renderResizedDataUrl(img, 1600, outputMime, 0.86) || rawDataUrl;
  const base64 = optimizedUrl.split(',')[1] || '';
  const approxBytes = Math.round((base64.length * 3) / 4);

  return {
    id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    name: name.replace(/\.[a-z0-9]+$/i, '') + '.jpg',
    mimeType: outputMime,
    sizeBytes: approxBytes,
    dataBase64: base64,
    previewUrl: optimizedUrl,
    thumbnailDataUrl,
  };
}

export async function parseFileToAttachment(file: File): Promise<AttachmentPayload> {
  const mime = (file.type || '').toLowerCase();
  const isImageByExt = /\.(png|jpe?g|webp|gif|heic|heif|bmp)$/i.test(file.name);

  if (mime.startsWith('image/') || isImageByExt) {
    return processImageFile(file);
  }

  if (file.size > MAX_OTHER_FILE_BYTES) {
    throw new Error(`"${file.name}" exceeds the 5MB file limit.`);
  }

  const id = `att_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  if (BINARY_DOC_MIMES.has(mime)) {
    const dataUrl = await readBlobAsDataUrl(file);
    const base64 = dataUrl.split(',')[1] || '';
    return {
      id,
      name: file.name,
      mimeType: mime,
      sizeBytes: file.size,
      dataBase64: base64,
    };
  }

  const textContent = await file.text();
  return {
    id,
    name: file.name,
    mimeType: 'text/plain',
    sizeBytes: file.size,
    textContent: textContent.slice(0, 100_000),
  };
}
