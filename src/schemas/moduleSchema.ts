import { Schema } from 'firebase/ai';
import { z } from 'zod';

export const lessonCategorySchema = z.enum(['HTML', 'CSS', 'JS', 'Integration']);
export const difficultySchema = z.enum(['Beginner', 'Intermediate', 'Advanced']);
export const competencyWeightSchema = z.enum(['fundamental', 'important', 'standard']);

export const aiLessonSchema = z.object({
  title: z.string().trim().min(3, 'Judul lesson terlalu pendek.'),
  category: lessonCategorySchema,
  competencyWeight: competencyWeightSchema.default('standard'),
  estimatedMinutes: z.number().int().min(5).max(120),
  conceptOverview: z.string().trim().min(20, 'Ringkasan konsep terlalu singkat.'),
  keyKeywords: z.array(z.string().trim().min(1)).min(1).max(8),
  miniChallenge: z.string().trim().min(15, 'Deskripsi mini-challenge terlalu singkat.'),
  acceptanceCriteria: z.array(z.string().trim().min(5)).min(2).max(6),
});

export const deconstructedModuleSchema = z.object({
  title: z.string().trim().min(3, 'Judul modul terlalu pendek.'),
  rawSummary: z.string().trim().min(20, 'Ringkasan spesifikasi soal terlalu singkat.'),
  techFocus: z.array(z.string().trim().min(1)).min(1).max(8),
  difficulty: difficultySchema,
  lessons: z
    .array(aiLessonSchema)
    .min(5, 'AI menghasilkan kurang dari 5 micro-lessons.')
    .max(10, 'AI menghasilkan lebih dari 10 micro-lessons.'),
  finalChecklist: z.array(z.string().trim().min(5)).min(3).max(8),
});

export type DeconstructedModulePayload = z.infer<typeof deconstructedModuleSchema>;

export const deconstructorResponseSchema = Schema.object({
  properties: {
    title: Schema.string({
      description: 'Judul ringkas modul LKS dalam Bahasa Indonesia atau teknis standar.',
    }),
    rawSummary: Schema.string({
      description: 'Ringkasan spesifikasi utama dari soal LKS asli dalam 2-4 kalimat.',
    }),
    techFocus: Schema.array({
      description: 'Daftar 2-6 teknologi/API utama yang menjadi fokus soal.',
      items: Schema.string(),
      minItems: 1,
      maxItems: 6,
    }),
    difficulty: Schema.enumString({
      enum: ['Beginner', 'Intermediate', 'Advanced'],
      description: 'Perkiraan tingkat kesulitan soal LKS.',
    }),
    lessons: Schema.array({
      description:
        'Urutan 5 hingga 10 micro-lessons bertahap dari HTML -> CSS -> JS Core -> DOM/State -> Integration.',
      minItems: 5,
      maxItems: 10,
      items: Schema.object({
        properties: {
          title: Schema.string({
            description: 'Judul micro-lesson yang jelas dan berfokus pada satu konsep.',
          }),
          category: Schema.enumString({
            enum: ['HTML', 'CSS', 'JS', 'Integration'],
          }),
          competencyWeight: Schema.enumString({
            enum: ['fundamental', 'important', 'standard'],
            description:
              'Bobot kompetensi tahap: "fundamental" (KKM 85) untuk konsep inti wajib dikuasai, "important" (KKM 80) untuk fitur penting, "standard" (KKM 75) untuk pelengkap/biasa.',
          }),
          estimatedMinutes: Schema.integer({
            description: 'Estimasi waktu pengerjaan dalam menit (10-60).',
            minimum: 5,
            maximum: 120,
          }),
          conceptOverview: Schema.string({
            description:
              'Penjelasan konsep fundamental yang harus dipahami tanpa menyertakan blok kode jawaban lengkap.',
          }),
          keyKeywords: Schema.array({
            description:
              'Daftar 2-6 istilah properti CSS, tag HTML, atau Web/JS API resmi untuk dicari di MDN.',
            items: Schema.string(),
            minItems: 1,
            maxItems: 6,
          }),
          miniChallenge: Schema.string({
            description:
              'Skenario tantangan mandiri yang terisolasi untuk dikerjakan di editor kode lokal.',
          }),
          acceptanceCriteria: Schema.array({
            description: 'Daftar 2-5 kriteria kelulusan yang bisa diuji manual di browser.',
            items: Schema.string(),
            minItems: 2,
            maxItems: 5,
          }),
        },
      }),
    }),
    finalChecklist: Schema.array({
      description: 'Daftar 3-6 checklist integrasi akhir agar proyek memenuhi seluruh soal LKS asli.',
      items: Schema.string(),
      minItems: 3,
      maxItems: 6,
    }),
  },
});

export const aiGeneratedCodeSnippetSchema = z.object({
  label: z.string().trim().min(1),
  language: z.enum(['html', 'css', 'js']),
  code: z.string().trim().min(1),
});

const aiGeneratedCodeSnippetResponseSchema = Schema.object({
  properties: {
    label: Schema.string({
      description:
        'Label singkat file atau bagian kode, misal "index.html", "styles.css", atau "Event Listener JS".',
    }),
    language: Schema.enumString({
      enum: ['html', 'css', 'js'],
      description: 'Bahasa kode: html, css, atau js.',
    }),
    code: Schema.string({
      description:
        'Source code HTML/CSS/Vanilla JS modern yang praktis dan umum dipakai (gunakan <div> + class CSS untuk modal/grup form tanpa <dialog>/<fieldset>/<legend>, Flexbox/Grid, serta const/let ES6+ tanpa var atau inline onclick).',
    }),
  },
});

export const socraticHintSchema = z.object({
  explanation: z.string().trim().min(10),
  generatedCode: z.array(aiGeneratedCodeSnippetSchema).min(1).max(3),
});

export type SocraticHintPayload = z.infer<typeof socraticHintSchema>;

export const socraticHintResponseSchema = Schema.object({
  properties: {
    explanation: Schema.string({
      description:
        'Penjelasan clue sesuai level yang diminta dalam Bahasa Indonesia yang jelas dan ringkas (maksimal 120 kata).',
    }),
    generatedCode: Schema.array({
      description:
        '1-3 blok source code versi AI (HTML/CSS/JS) sebagai referensi belajar sesuai konsep lesson dan pertanyaan peserta.',
      minItems: 1,
      maxItems: 3,
      items: aiGeneratedCodeSnippetResponseSchema,
    }),
  },
});

export const codeReviewSchema = z.object({
  summary: z.string().trim().min(10),
  strengths: z.array(z.string().trim().min(3)).min(1).max(4),
  improvements: z.array(z.string().trim().min(3)).min(1).max(5),
  guidingQuestion: z.string().trim().min(5),
  generatedCode: z.array(aiGeneratedCodeSnippetSchema).min(1).max(3),
});

export const codeReviewResponseSchema = Schema.object({
  properties: {
    summary: Schema.string({
      description: 'Ringkasan singkat evaluasi kode peserta dalam 1-2 kalimat.',
    }),
    strengths: Schema.array({
      description: '1-3 hal yang sudah tepat pada kode peserta.',
      items: Schema.string(),
      minItems: 1,
      maxItems: 4,
    }),
    improvements: Schema.array({
      description:
        '1-4 poin perbaikan logika/struktur atau konsep yang perlu diperbaiki pada kode peserta.',
      items: Schema.string(),
      minItems: 1,
      maxItems: 5,
    }),
    guidingQuestion: Schema.string({
      description: 'Satu pertanyaan pemantik untuk memperdalam pemahaman peserta.',
    }),
    generatedCode: Schema.array({
      description:
        '1-3 blok source code versi AI (HTML/CSS/JS) yang menunjukkan versi perbaikan atau referensi implementasi yang tepat.',
      minItems: 1,
      maxItems: 3,
      items: aiGeneratedCodeSnippetResponseSchema,
    }),
  },
});

export const submissionGradeSchema = z.object({
  score: z.number().int().min(0).max(100),
  summary: z.string().trim().min(10),
  criteriaEvaluation: z
    .array(
      z.object({
        criterion: z.string().trim().min(3),
        met: z.boolean(),
        note: z.string().trim().min(3),
      }),
    )
    .min(1)
    .max(8),
  strengths: z.array(z.string().trim().min(3)).min(1).max(5),
  improvements: z.array(z.string().trim().min(3)).max(6),
});

export const submissionGradeResponseSchema = Schema.object({
  properties: {
    score: Schema.integer({
      description: 'Nilai numerik 0 hingga 100 berdasarkan pemenuhan acceptance criteria dan kualitas kode.',
      minimum: 0,
      maximum: 100,
    }),
    summary: Schema.string({
      description: 'Ringkasan penilaian menyeluruh dalam 2-3 kalimat Bahasa Indonesia.',
    }),
    criteriaEvaluation: Schema.array({
      description: 'Evaluasi satu per satu terhadap acceptance criteria lesson.',
      minItems: 1,
      maxItems: 6,
      items: Schema.object({
        properties: {
          criterion: Schema.string({ description: 'Teks acceptance criterion yang dinilai.' }),
          met: Schema.boolean({ description: 'Apakah kode peserta memenuhi kriteria ini.' }),
          note: Schema.string({ description: 'Catatan singkat alasan terpenuhi atau belum.' }),
        },
      }),
    }),
    strengths: Schema.array({
      description: '1-4 poin kelebihan kode peserta.',
      items: Schema.string(),
      minItems: 1,
      maxItems: 4,
    }),
    improvements: Schema.array({
      description:
        'Poin perbaikan yang harus dilakukan peserta tanpa memberikan blok kode jawaban penuh.',
      items: Schema.string(),
      maxItems: 5,
    }),
  },
});
