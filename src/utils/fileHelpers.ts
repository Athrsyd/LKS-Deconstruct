import {
  DOCX_MIME_TYPE,
  IMAGE_COMPRESSION_QUALITY,
  IMAGE_MAX_DIMENSION_PX,
  MAX_INGESTION_FILE_BYTES,
  MAX_INGESTION_FILE_MB,
  MAX_INGESTION_PHOTO_COUNT,
  SUPPORTED_IMAGE_MIME_TYPES,
  SUPPORTED_INGESTION_MIME_TYPES,
} from '../config/ai';

export interface EncodedFilePayload {
  base64: string;
  mimeType: string;
  sizeBytes: number;
  fileName: string;
}

export type FileValidationResult =
  | { valid: true; mimeType: string }
  | { valid: false; error: string };

export type ImageAttachmentValidationResult =
  | { valid: true; files: Array<{ file: File; mimeType: string }> }
  | { valid: false; error: string };

const EXTENSION_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
  docx: DOCX_MIME_TYPE,
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

const IMAGE_EXTENSION_MIME_MAP: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
};

export function resolveSupportedMimeType(file: Pick<File, 'name' | 'type'>): string | null {
  if (
    file.type &&
    (SUPPORTED_INGESTION_MIME_TYPES as readonly string[]).includes(file.type)
  ) {
    return file.type;
  }

  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext && ext in EXTENSION_MIME_MAP) {
    return EXTENSION_MIME_MAP[ext];
  }

  return null;
}

export function resolveSupportedImageMimeType(file: Pick<File, 'name' | 'type'>): string | null {
  if (
    file.type &&
    (SUPPORTED_IMAGE_MIME_TYPES as readonly string[]).includes(file.type)
  ) {
    return file.type;
  }

  const ext = file.name.split('.').pop()?.toLowerCase();
  if (ext && ext in IMAGE_EXTENSION_MIME_MAP) {
    return IMAGE_EXTENSION_MIME_MAP[ext];
  }

  return null;
}

export function validateIngestionFile(
  file: Pick<File, 'name' | 'type' | 'size'>,
): FileValidationResult {
  const mimeType = resolveSupportedMimeType(file);
  if (!mimeType) {
    return {
      valid: false,
      error: 'Format file belum didukung. Gunakan file PDF, DOCX, PNG, JPG, atau WebP.',
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: 'File yang dipilih kosong (0 byte). Pilih file soal yang valid.',
    };
  }

  if (file.size > MAX_INGESTION_FILE_BYTES) {
    return {
      valid: false,
      error: `Ukuran file (${formatBytes(file.size)}) melebihi batas aman ${MAX_INGESTION_FILE_MB} MB. Kompres file terlebih dahulu agar pemrosesan AI tetap cepat dan hemat kuota.`,
    };
  }

  return { valid: true, mimeType };
}

export function validateAttachmentImages(
  files: Array<Pick<File, 'name' | 'type' | 'size'>>,
  existingCount = 0,
): ImageAttachmentValidationResult {
  if (files.length === 0) {
    return { valid: true, files: [] };
  }

  if (existingCount + files.length > MAX_INGESTION_PHOTO_COUNT) {
    return {
      valid: false,
      error: `Maksimal ${MAX_INGESTION_PHOTO_COUNT} foto lampiran per modul agar pemrosesan AI cepat dan hemat kuota.`,
    };
  }

  const validated: Array<{ file: File; mimeType: string }> = [];
  for (const item of files) {
    const mimeType = resolveSupportedImageMimeType(item);
    if (!mimeType) {
      return {
        valid: false,
        error: `Lampiran "${item.name}" harus berupa foto PNG, JPG, atau WebP.`,
      };
    }

    if (item.size === 0) {
      return {
        valid: false,
        error: `Foto "${item.name}" kosong (0 byte).`,
      };
    }

    if (item.size > MAX_INGESTION_FILE_BYTES) {
      return {
        valid: false,
        error: `Foto "${item.name}" (${formatBytes(item.size)}) melebihi batas ${MAX_INGESTION_FILE_MB} MB.`,
      };
    }

    validated.push({ file: item as File, mimeType });
  }

  return { valid: true, files: validated };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}

export async function readFileAsBase64(
  file: File,
  mimeType: string,
): Promise<EncodedFilePayload> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIndex = result.indexOf(',');
      const base64 = commaIndex >= 0 ? result.slice(commaIndex + 1) : result;
      if (!base64) {
        reject(new Error('Gagal membaca isi file menjadi payload base64.'));
        return;
      }
      resolve({
        base64,
        mimeType,
        sizeBytes: file.size,
        fileName: file.name,
      });
    };
    reader.onerror = () => {
      reject(new Error('Terjadi kesalahan saat membaca file dari perangkat Anda.'));
    };
    reader.readAsDataURL(file);
  });
}

function loadImageElement(dataUrl: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Gagal memuat pratinjau gambar.'));
    img.src = dataUrl;
  });
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export async function prepareImagePayload(
  file: File,
  mimeType: string,
): Promise<EncodedFilePayload> {
  const original = await readFileAsBase64(file, mimeType);

  if (typeof document === 'undefined' || original.sizeBytes <= 350 * 1024) {
    return original;
  }

  try {
    const dataUrl = await readAsDataUrl(file);
    const img = await loadImageElement(dataUrl);
    const width = img.naturalWidth || img.width;
    const height = img.naturalHeight || img.height;

    if (!width || !height) {
      return original;
    }

    const scale = Math.min(1, IMAGE_MAX_DIMENSION_PX / Math.max(width, height));
    const targetWidth = Math.max(1, Math.round(width * scale));
    const targetHeight = Math.max(1, Math.round(height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return original;
    }

    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
    const outputMime = mimeType === 'image/png' && scale === 1 ? 'image/png' : 'image/jpeg';
    const compressedUrl = canvas.toDataURL(outputMime, IMAGE_COMPRESSION_QUALITY);
    const commaIndex = compressedUrl.indexOf(',');
    const compressedBase64 = commaIndex >= 0 ? compressedUrl.slice(commaIndex + 1) : '';
    const approxBytes = Math.round((compressedBase64.length * 3) / 4);

    if (compressedBase64 && approxBytes > 0 && approxBytes < original.sizeBytes) {
      return {
        base64: compressedBase64,
        mimeType: outputMime,
        sizeBytes: approxBytes,
        fileName: file.name,
      };
    }
  } catch {
    // Fallback ke ukuran asli jika browser tidak mendukung canvas kompresi
  }

  return original;
}
