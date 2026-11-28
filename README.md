# LKS Deconstruct

Aplikasi web latihan mandiri untuk peserta lomba **LKS Web Technologies** kategori *Client-Side* (HTML, CSS, Vanilla JavaScript). Aplikasi ini memecah spesifikasi soal LKS yang panjang menjadi rangkaian *micro-lessons* bertahap (5–10 pelajaran) menggunakan **Firebase AI Logic (Gemini)** agar peserta belajar konsep fundamental secara terstruktur tanpa langsung disuapi kode jawaban jadi.

---

## Fitur Utama

1. **Autentikasi & Persistensi Progres**
   - Login menggunakan **Google Sign-In** atau **Email & Password** via Firebase Authentication.
   - Seluruh modul, status pelajaran, catatan pribadi, checklist, dan riwayat pengumpulan tersimpan per akun di **Cloud Firestore** (dengan dukungan *persistent local cache* multi-tab).

2. **Ingesti Soal & AI Deconstructor**
   - Input soal LKS melalui **teks/Markdown**, unggah **PDF**, atau **gambar** mockup (maksimal `4.5 MB`).
   - Pilihan **Target Fokus Kurikulum**:
     - *Fundamental Lengkap (Default)*
     - *Fokus HTML & CSS Layout*
     - *Fokus DOM & State Management*
     - *Fokus Canvas & Browser API*
   - Memecah soal menjadi **5–10 micro-lessons** berurutan (`HTML` → `CSS` → `JS` → `Integration`) dengan skema JSON tervalidasi Zod.

3. **Lesson Workspace Terintegrasi**
   - **Materi & Kata Kunci Referensi:** Ringkasan konsep fundamental dan istilah API/properti resmi untuk dirujuk ke dokumentasi (misalnya MDN).
   - **Mini-Sandbox:** Editor HTML, CSS, dan JS langsung di browser lengkap dengan *live preview* terisolasi dan panel konsol (`log`, `warn`, `error`).
   - **Pengumpulan & Penilaian KKM:** Unggah file kode proyek lokal (maks. `200 KB`/file, total `120.000` karakter) untuk dievaluasi AI sesuai bobot kompetensi:
     - `fundamental` — KKM **85**
     - `important` — KKM **80**
     - `standard` — KKM **75**
   - **Socratic Mentor Drawer:** Memberikan petunjuk bertingkat (Level 1–3) dan *code review* tanpa membocorkan solusi siap salin.
   - **Acceptance Criteria & Catatan Pribadi:** Checklist terverifikasi dan catatan belajar *auto-save*.
   - **Final Integration Checklist:** Tahap akhir setelah seluruh pelajaran selesai untuk menyelesaikan integrasi penuh soal LKS asli.

4. **Tema Terang & Gelap (Light / Dark Mode)**
   - Dukungan peralihan tema antarmuka di seluruh halaman dan workspace.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, React Router v7
- **Validasi & Ikon:** Zod v4, Lucide React, Fontsource (`Plus Jakarta Sans` & `JetBrains Mono`)
- **Backend / BaaS:** Firebase Authentication, Cloud Firestore, Firebase AI Logic (`GoogleAIBackend`), Firebase App Check (opsional), Firebase Hosting
- **Model AI Default:**
  - AI Deconstructor: `gemini-3.8-flash` (`VITE_AI_DECONSTRUCT_MODEL`, dengan fallback otomatis ke model mentor jika server sibuk/timeout/kuota)
  - Socratic Mentor, Code Review & Submission Grader: `gemini-3.5-flash-lite` (`VITE_AI_MENTOR_MODEL`)
- **Testing:** Vitest, Testing Library, jsdom

---

## Struktur Proyek

```text
├── public/                 # File statis (_headers, _redirects)
├── src/
│   ├── components/
│   │   ├── dashboard/      # Kartu modul & dialog hapus
│   │   ├── ingestion/      # Modal input soal LKS & skeleton loading AI
│   │   ├── layout/         # Navbar, ProtectedRoute, ThemeToggle
│   │   └── workspace/      # Stepper, MiniSandbox, SubmissionGrader, SocraticDrawer, Notes, Checklist
│   ├── config/             # Konfigurasi Firebase & AI (model, limit karakter/ukuran file)
│   ├── context/            # AuthContext & ThemeContext
│   ├── hooks/              # Custom hooks (useModules, useModuleDetail, useDebouncedSave, dll.)
│   ├── pages/              # LoginPage, DashboardPage, ModuleRoadmapPage, LessonWorkspacePage
│   ├── schemas/            # Validasi Zod untuk respons AI
│   ├── services/           # Integrasi Firebase Auth, Firestore, dan Gemini AI Logic
│   ├── test/               # Unit tests (Vitest)
│   ├── types/              # Definisi TypeScript domain aplikasi
│   └── utils/              # Helper file, formatter, sandboxBuilder, submissionHelpers
├── firebase.json           # Konfigurasi Firestore & Firebase Hosting
├── firestore.rules         # Aturan keamanan Firestore per pemilik akun
├── firestore.indexes.json  # Definisi indeks Firestore
└── package.json
```

---

## Prasyarat

- **Node.js** (disarankan v20+ atau versi LTS terbaru) & **npm**
- Proyek **Firebase** dengan layanan berikut aktif:
  - **Authentication** (Provider *Google* dan/atau *Email/Password*)
  - **Cloud Firestore**
  - **Firebase AI Logic** (Gemini Developer API)
- **Firebase CLI** (`npm install -g firebase-tools`) jika ingin melakukan deploy ke Firebase Hosting atau deploy Firestore rules.

---

## Instalasi & Menjalankan Secara Lokal

1. **Clone / buka direktori proyek dan install dependencies:**
   ```bash
   npm install
   ```

2. **Siapkan environment variables:**
   Salin file `.env.example` menjadi `.env.local`:
   ```bash
   cp .env.example .env.local
   ```
   Lalu isi konfigurasi Firebase proyek Anda pada `.env.local`:
   ```env
   VITE_FIREBASE_API_KEY=
   VITE_FIREBASE_AUTH_DOMAIN=
   VITE_FIREBASE_PROJECT_ID=
   VITE_FIREBASE_STORAGE_BUCKET=
   VITE_FIREBASE_MESSAGING_SENDER_ID=
   VITE_FIREBASE_APP_ID=
   VITE_FIREBASE_MEASUREMENT_ID=

   # Opsional: Firebase App Check (reCAPTCHA v3 atau Enterprise)
   VITE_RECAPTCHA_SITE_KEY=
   VITE_RECAPTCHA_PROVIDER=v3
   VITE_APPCHECK_DEBUG_TOKEN=

   # Opsional: Override model Gemini
   VITE_AI_DECONSTRUCT_MODEL=gemini-3.8-flash
   VITE_AI_MENTOR_MODEL=gemini-3.5-flash-lite
   ```

3. **Jalankan server development:**
   ```bash
   npm run dev
   ```
   Buka URL lokal yang ditampilkan Vite di browser (umumnya `http://localhost:5173`).

---

## Skrip Tersedia

| Perintah | Fungsi |
| --- | --- |
| `npm run dev` | Menjalankan server development Vite |
| `npm run typecheck` | Mengecek tipe TypeScript (`tsc --noEmit`) |
| `npm test` | Menjalankan unit test dengan Vitest (`vitest run`) |
| `npm run build` | Type-check dan build produksi ke folder `dist/` |
| `npm run preview` | Menjalankan pratinjau hasil build `dist/` secara lokal |

---

## Deploy ke Firebase

1. Pastikan sudah login di Firebase CLI dan memilih proyek yang sesuai di `.firebaserc`:
   ```bash
   firebase login
   ```
2. Build aplikasi:
   ```bash
   npm run build
   ```
3. Deploy Firestore rules/indexes (jika ada perubahan) dan Hosting:
   ```bash
   firebase deploy --only firestore
   firebase deploy --only hosting
   ```
