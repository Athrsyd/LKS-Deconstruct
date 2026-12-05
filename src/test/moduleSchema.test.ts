import { describe, expect, it } from 'vitest';
import {
  codeReviewSchema,
  deconstructedModuleSchema,
  socraticHintSchema,
  submissionGradeSchema,
} from '../schemas/moduleSchema';

function buildLesson(index: number) {
  return {
    title: `Lesson ${index}: Fundamental Concept`,
    category: index === 1 ? 'HTML' : index === 2 ? 'CSS' : index === 5 ? 'Integration' : 'JS',
    competencyWeight: index === 1 ? 'fundamental' : index === 2 ? 'important' : 'standard',
    estimatedMinutes: 25,
    conceptOverview: 'Penjelasan ringkas konsep fundamental untuk latihan mandiri peserta.',
    keyKeywords: ['display: grid', 'addEventListener'],
    miniChallenge: 'Bangun komponen terisolasi di editor lokal sesuai spesifikasi.',
    acceptanceCriteria: ['Struktur semantik valid', 'Tampilan responsif rapi'],
  };
}

describe('deconstructedModuleSchema', () => {
  it('menerima modul valid dengan 5 micro-lessons', () => {
    const validPayload = {
      title: 'LKS 2025 Client-Side: Interactive Canvas Game',
      rawSummary: 'Aplikasi game kanvas interaktif dengan penyimpanan skor lokal.',
      techFocus: ['HTML5 Canvas', 'CSS Grid', 'DOM Events'],
      difficulty: 'Intermediate',
      lessons: [1, 2, 3, 4, 5].map(buildLesson),
      finalChecklist: [
        'Semua komponen HTML/CSS/JS terintegrasi',
        'Skor tersimpan ke localStorage',
        'Tidak ada error di console browser',
      ],
    };

    const result = deconstructedModuleSchema.safeParse(validPayload);
    expect(result.success).toBe(true);
  });

  it('menolak modul dengan kurang dari 5 micro-lessons', () => {
    const invalidPayload = {
      title: 'Modul Terlalu Pendek',
      rawSummary: 'Ringkasan spesifikasi yang cukup panjang untuk validasi.',
      techFocus: ['HTML'],
      difficulty: 'Beginner',
      lessons: [1, 2, 3, 4].map(buildLesson),
      finalChecklist: ['Item 1 selesai', 'Item 2 selesai', 'Item 3 selesai'],
    };

    const result = deconstructedModuleSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('menolak modul dengan lebih dari 10 micro-lessons', () => {
    const invalidPayload = {
      title: 'Modul Terlalu Panjang',
      rawSummary: 'Ringkasan spesifikasi yang cukup panjang untuk validasi.',
      techFocus: ['HTML'],
      difficulty: 'Advanced',
      lessons: Array.from({ length: 11 }, (_, idx) => buildLesson(idx + 1)),
      finalChecklist: ['Item 1 selesai', 'Item 2 selesai', 'Item 3 selesai'],
    };

    const result = deconstructedModuleSchema.safeParse(invalidPayload);
    expect(result.success).toBe(false);
  });

  it('memvalidasi struktur socraticHintSchema dengan source code AI', () => {
    const validHint = socraticHintSchema.safeParse({
      explanation: 'Gunakan event delegation pada elemen induk agar tombol dinamis tetap merespons.',
      generatedCode: [
        {
          label: 'Event Delegation JS',
          language: 'js',
          code: "listEl.addEventListener('click', (e) => { /* ... */ });",
        },
      ],
    });
    expect(validHint.success).toBe(true);

    const missingCode = socraticHintSchema.safeParse({
      explanation: 'Penjelasan tanpa potongan kode apapun.',
      generatedCode: [],
    });
    expect(missingCode.success).toBe(false);
  });

  it('memvalidasi struktur codeReviewSchema', () => {
    const review = codeReviewSchema.safeParse({
      summary: 'Struktur event listener sudah baik namun state belum disinkronkan.',
      strengths: ['Menggunakan event delegation pada container'],
      improvements: ['Periksa kondisi batas saat array kosong'],
      guidingQuestion: 'Apa yang terjadi jika pengguna mengklik area kosong di luar item?',
      generatedCode: [
        {
          label: 'Perbaikan Handler JS',
          language: 'js',
          code: 'if (!items.length) return;',
        },
      ],
    });
    expect(review.success).toBe(true);
  });

  it('memvalidasi struktur submissionGradeSchema', () => {
    const grade = submissionGradeSchema.safeParse({
      score: 88,
      summary: 'Implementasi semantik HTML dan grid sudah rapi dan sesuai target.',
      criteriaEvaluation: [
        { criterion: 'Menggunakan CSS Grid', met: true, note: 'Grid 8x8 terdefinisi rapi.' },
      ],
      strengths: ['Struktur tag semantik tepat'],
      improvements: ['Tambahkan aria-label pada tombol kontrol'],
    });
    expect(grade.success).toBe(true);
  });
});
