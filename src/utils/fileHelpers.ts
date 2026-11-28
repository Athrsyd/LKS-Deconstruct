import {
  MAX_INGESTION_FILE_BYTES,
  MAX_INGESTION_FILE_MB,
  SUPPORTED_INGESTION_MIME_TYPES,
} from '../config/ai';

export type FileValidationResult =
  | { valid: true; mimeType: string }
  | { valid: false; error: string };

const EXTENSION_MIME_MAP: Record<string, string> = {
  pdf: 'application/pdf',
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

export function validateIngestionFile(
  file: Pick<File, 'name' | 'type' | 'size'>,
): FileValidationResult {
  const mimeType = resolveSupportedMimeType(file);
  if (!mimeType) {
    return {
      valid: false,
      error: 'Format file belum didukung. Gunakan file PDF, PNG, JPG, atau WebP.',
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
      error: `Ukuran file (${formatBytes(file.size)}) melebihi batas aman ${MAX_INGESTION_FILE_MB} MB. Kompres PDF/gambar terlebih dahulu agar pemrosesan AI tetap cepat dan hemat kuota.`,
    };
  }

  return { valid: true, mimeType };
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
): Promise<{ base64: string; mimeType: string; sizeBytes: number; fileName: string }> {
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
