import type { CompetencyWeight, TargetFocusOption } from '../types/domain';

export const AI_MODELS = {
  DECONSTRUCTOR: import.meta.env.VITE_AI_DECONSTRUCT_MODEL || 'gemini-3.8-flash',
  MENTOR: import.meta.env.VITE_AI_MENTOR_MODEL || 'gemini-3.5-flash-lite',
} as const;

export const COMPETENCY_KKM_MAP: Record<CompetencyWeight, 85 | 80 | 75> = {
  fundamental: 85,
  important: 80,
  standard: 75,
};

export const MAX_SUBMISSION_FILE_BYTES = 200 * 1024; // 200 KB per file teks
export const MAX_SUBMISSION_TOTAL_CHARS = 120_000;
export const MAX_INGESTION_TEXT_CHARS = 30_000;
export const MAX_REVIEW_CODE_CHARS = 20_000;
export const MAX_SOCRATIC_QUESTION_CHARS = 1_000;
export const MAX_PERSONAL_NOTES_CHARS = 20_000;

export const MAX_INGESTION_FILE_BYTES = 4.5 * 1024 * 1024; // 4.5 MB aman untuk inline payload Gemini
export const MAX_INGESTION_FILE_MB = 4.5;
export const MAX_INGESTION_PHOTO_COUNT = 4;
export const MAX_DOCX_EMBEDDED_IMAGES = 3;
export const IMAGE_MAX_DIMENSION_PX = 1400;
export const IMAGE_COMPRESSION_QUALITY = 0.82;

export const DOCX_MIME_TYPE =
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document' as const;

export const SUPPORTED_IMAGE_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
] as const;

export const SUPPORTED_INGESTION_MIME_TYPES = [
  'application/pdf',
  DOCX_MIME_TYPE,
  ...SUPPORTED_IMAGE_MIME_TYPES,
] as const;

export const TARGET_FOCUS_LABELS: Record<TargetFocusOption, { label: string; description: string }> = {
  fundamental_lengkap: {
    label: 'Fundamental Lengkap (Default)',
    description: 'Urutan seimbang mulai dari struktur HTML, CSS layout, JS Core, hingga integrasi penuh.',
  },
  html_css_layout: {
    label: 'Fokus HTML & CSS Layout',
    description: 'Penekanan ekstra pada semantik HTML, CSS Grid/Flexbox, dan responsivitas desktop.',
  },
  js_dom_state: {
    label: 'Fokus DOM & State Management',
    description: 'Penekanan pada event delegation, manipulasi DOM, dan manajemen state Vanilla JS.',
  },
  canvas_storage_api: {
    label: 'Fokus Canvas & Browser API',
    description: 'Penekanan pada HTML5 Canvas, requestAnimationFrame, dan persistensi localStorage.',
  },
};
