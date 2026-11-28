import {
  MAX_SUBMISSION_FILE_BYTES,
  MAX_SUBMISSION_TOTAL_CHARS,
} from '../config/ai';
import type { SubmittedCodeFile } from '../types/domain';

export function resolveCodeLanguage(fileName: string): 'html' | 'css' | 'js' | null {
  const ext = fileName.split('.').pop()?.toLowerCase();
  if (ext === 'html' || ext === 'htm') return 'html';
  if (ext === 'css') return 'css';
  if (ext === 'js' || ext === 'mjs') return 'js';
  return null;
}

export function isSubmissionPassed(score: number, kkm: number): boolean {
  return score >= kkm;
}

export async function readSubmissionFiles(
  files: File[],
): Promise<{ valid: true; files: SubmittedCodeFile[] } | { valid: false; error: string }> {
  if (files.length === 0) {
    return {
      valid: false,
      error: 'Pilih minimal 1 file kode (.html, .css, atau .js) untuk dinilai.',
    };
  }

  const parsed: SubmittedCodeFile[] = [];
  let totalChars = 0;

  for (const file of files) {
    const language = resolveCodeLanguage(file.name);
    if (!language) {
      return {
        valid: false,
        error: `File "${file.name}" tidak didukung. Hanya file .html, .css, dan .js yang dapat dikumpulkan.`,
      };
    }

    if (file.size === 0) {
      return {
        valid: false,
        error: `File "${file.name}" kosong (0 byte).`,
      };
    }

    if (file.size > MAX_SUBMISSION_FILE_BYTES) {
      return {
        valid: false,
        error: `Ukuran file "${file.name}" melebihi batas ${Math.round(MAX_SUBMISSION_FILE_BYTES / 1024)} KB.`,
      };
    }

    const content = await file.text();
    if (!content.trim()) {
      return {
        valid: false,
        error: `Isi file "${file.name}" kosong.`,
      };
    }

    totalChars += content.length;
    if (totalChars > MAX_SUBMISSION_TOTAL_CHARS) {
      return {
        valid: false,
        error: 'Total karakter dari seluruh file melebihi batas aman penilaian AI.',
      };
    }

    parsed.push({
      name: file.name,
      language,
      content,
    });
  }

  return { valid: true, files: parsed };
}
