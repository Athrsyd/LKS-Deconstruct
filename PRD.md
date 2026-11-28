# Product Requirements Document (PRD): LKS Deconstruct

| Atribut | Spesifikasi |
| --- | --- |
| **Nama Produk** | LKS Deconstruct *(Working Title)* |
| **Versi Dokumen** | v1.0 (MVP) |
| **Platform** | Web Application (Desktop-First SPA) |
| **Tech Stack Utama** | React (Vite) + Tailwind CSS + Firebase (Auth, Firestore, AI Logic) |
| **Model AI** | Gemini 3.8 Flash (Deconstruction) & Gemini 3.5 Flash-Lite (Hints & Review) |
| **Target Biaya** | Rp0 / Bulan (Firebase Spark Plan + Gemini Developer API Free Tier) |

---

## 1. Product Overview & Objectives

### Latar Belakang Masalah

Soal LKS Web Technologies kategori *Client-Side* (HTML, CSS, Vanilla JS) menuntut penguasaan beberapa konsep fundamental sekaligus dalam satu proyek besar—seperti manipulasi DOM, CSS Layout, State Management manual, Canvas API, hingga `localStorage`. Memulai langsung dari dokumen soal asli sering memicu *cognitive overload*, sedangkan meminta AI membuatkan kode jadi justru merusak tujuan belajar fundamental.

### Solusi

**LKS Deconstruct** adalah aplikasi latihan mandiri yang menerima dokumen soal LKS Client-Side, lalu menggunakan AI sebagai *pedagogical deconstructor* untuk memecah modul besar tersebut menjadi rangkaian pelajaran kecil (*micro-lessons*) yang berurutan. Setiap pelajaran memaksa pengguna menulis kode sendiri di editor lokal berdasarkan konsep inti, tantangan terarah, dan kriteria kelulusan (*acceptance criteria*) tanpa membocorkan kode jawaban penuh.

### Tujuan Utama (Goals)

1. **Memecah kompleksitas:** Mengubah 1 modul LKS panjang menjadi 5–10 *micro-lessons* yang fokus pada satu konsep fundamental per tahap.
2. **Menjaga kemandirian coding:** AI bertindak sebagai mentor metode *Socratic* (memberi petunjuk konsep dan *review* logika, bukan menyuapi kode jadi).
3. **Persistensi progres:** Seluruh modul, daftar pelajaran, catatan belajar, dan status penyelesaian tersimpan permanen per akun di Firestore.
4. **Zero-cost architecture:** Berjalan penuh di *free tier* tanpa membutuhkan kartu kredit atau backend server terpisah.

### Batasan Scope MVP (v1.0)

* **In-Scope:** Login akun, input modul via teks/PDF/gambar, *AI roadmap generator*, halaman belajar per *micro-lesson* dengan *acceptance criteria checklist*, fitur *Socratic Hint* dan *Code Review* (paste kode), serta dashboard progres.
* **Out-of-Scope (Fase Berikutnya):** In-browser code editor dengan live preview (`iframe` sandbox), fitur leaderboard komunitas, dan kolaborasi multipengguna.

---

## 2. Functional Requirements

| ID | Modul Fitur | Deskripsi Fungsional | Prioritas |
| --- | --- | --- | --- |
| **FR-01** | **Authentication** | Pengguna dapat login menggunakan Google Sign-In atau Email & Password via Firebase Auth. Sesi tetap aktif saat *refresh* halaman. | P0 |
| **FR-02** | **Module Ingestion** | Pengguna dapat memasukkan soal LKS melalui input teks/Markdown atau unggah file PDF/gambar mockup (maksimal batas aman *inline payload* Gemini). | P0 |
| **FR-03** | **AI Deconstructor** | Sistem mengirim dokumen soal ke `gemini-3.8-flash` dengan *Structured Output (JSON Schema)* untuk menghasilkan silabus *micro-lessons* berurutan dari fundamental (HTML/CSS) hingga logika kompleks (JS/API). | P0 |
| **FR-04** | **Module Dashboard** | Menampilkan daftar seluruh modul milik pengguna lengkap dengan bar progres, jumlah pelajaran selesai, level kesulitan, dan tombol lanjut belajar. | P0 |
| **FR-05** | **Lesson Progression** | Setiap modul menampilkan jalur pelajaran bertahap. Pelajaran berikutnya terbuka otomatis saat seluruh *acceptance criteria* di pelajaran saat ini dicentang selesai (opsi *unlock manual* tersedia jika pengguna sudah paham topiknya). | P0 |
| **FR-06** | **Lesson Workspace** | Menampilkan ringkasan materi fundamental, daftar properti/API yang perlu dipelajari (misal: `CSS Grid`, `Event Delegation`, `requestAnimationFrame`), skenario *mini-challenge*, dan daftar *acceptance criteria* interaktif. | P0 |
| **FR-07** | **Socratic Hint & Code Review** | Pengguna dapat meminta *hint* bertingkat (Level 1: Konsep, Level 2: Pseudocode, Level 3: Clue Spesifik) atau menempel potongan kode untuk dievaluasi oleh `gemini-3.5-flash-lite` tanpa diberi jawaban langsung. | P1 |
| **FR-08** | **Personal Notes & Final Mode** | Setiap pelajaran memiliki area catatan pribadi yang tersimpan otomatis (*auto-save*). Setelah semua *micro-lesson* selesai, terbuka tahap **Final Boss** berupa checklist integrasi soal LKS asli. | P1 |

---

## 3. User Flow

### Alur Utama End-to-End

```text
[Landing / Login Page]
        │
        ▼ (Firebase Auth: Google / Email)
[Dashboard Modul] ──► (Klik "Tambah Modul Baru") ──► [Form Input Soal: Teks / PDF / Gambar]
        │                                                            │
        │                                                            ▼ (Trigger Gemini 3.8 Flash)
        │                                             [Loading State: Menganalisis & Memecah Modul]
        │                                                            │
        │                                                            ▼ (Validasi JSON + Simpan ke Firestore)
        ▼ (Pilih Modul Existing)                                     │
[Halaman Roadmap Modul] ◄────────────────────────────────────────────┘
        │
        ▼ (Pilih Micro-Lesson Aktif)
[Lesson Workspace]
  ├── Baca Konsep Fundamental & Referensi API
  ├── Kerjakan Mini-Challenge di Code Editor Lokal (VS Code)
  ├── (Opsional) Minta Socratic Hint / Paste Kode untuk AI Review ──► [Gemini 3.5 Flash-Lite]
  ├── Centang Acceptance Criteria (Auto-sync Firestore)
  └── Klik "Selesaikan Pelajaran" ──► Unlock Lesson Berikutnya
        │
        ▼ (Semua Micro-Lesson = Completed)
[Final Integration Checklist (Modul LKS Asli)] ──► [Status Modul: Mastered]

```

### Detail Skenario Kritis (Edge Cases)

1. **Parsing AI Gagal / Quota Habis:** Jika respons JSON tidak valid atau terkena *rate limit*, sistem menampilkan pesan error yang jelas dengan tombol **Coba Lagi** tanpa menghapus input teks/file yang sudah diunggah pengguna.
2. **File PDF Terlalu Besar:** Validasi ukuran file di sisi klien sebelum dikirim ke AI (batas rekomendasi maksimal 4–5 MB per modul agar respons cepat dan hemat token).
3. **Pemakaian Offline / Koneksi Putus:** Firestore SDK mengaktifkan *local persistence* sehingga pengguna tetap bisa membaca materi pelajaran yang sudah terbuka, dan centangan progres akan tersinkronisasi saat koneksi kembali.

---

## 4. Arsitektur Sistem

### Diagram Arsitektur High-Level

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                    CLIENT LAYER (React + Vite SPA)                      │
│  ┌──────────────┐  ┌───────────────────┐  ┌──────────────────────────┐  │
│  │  UI / Pages  │  │ State & Data Hook │  │   AI Orchestrator Layer  │  │
│  │ Tailwind CSS │◄─┤  React Context /  │◄─┤  Prompt Builder + Schema │  │
│  │  Components  │  │   Custom Hooks    │  │   Validator (Zod)        │  │
│  └──────────────┘  └─────────┬─────────┘  └─────────────┬────────────┘  │
└──────────────────────────────┼──────────────────────────┼───────────────┘
                               │ Firebase Web SDK         │ Firebase AI Logic SDK
                               ▼                          ▼ (+ App Check)
┌─────────────────────────────────────────────┐  ┌────────────────────────┐
│            FIREBASE BACKEND (Spark)         │  │   GEMINI API (Free)    │
│  ┌─────────────────┐  ┌──────────────────┐  │  │ ┌────────────────────┐ │
│  │  Firebase Auth  │  │  Cloud Firestore │  │  │ │ gemini-3.8-flash   │ │
│  │ (UID Identity)  │  │  (NoSQL DB +     │  │  │ │ (Module Breakdown) │ │
│  └─────────────────┘  │  Security Rules) │  │  │ ├────────────────────┤ │
│                       └──────────────────┘  │  │ │ gemini-3.5-flash-  │ │
│  *Hosting: Firebase Hosting / Cloudflare    │  │ │ lite (Hints/Review)│ │
└─────────────────────────────────────────────┘  └────────────────────────┘

```

### Rincian Tech Stack

| Layer | Teknologi | Peran & Alasan Pemilihan |
| --- | --- | --- |
| **Frontend Framework** | React 19 + Vite | Performa build cepat, ekosistem komponen matang, ideal untuk SPA interaktif. |
| **Styling** | Tailwind CSS | Implementasi token Design System cepat, konsisten, dan ukuran bundle kecil. |
| **Routing** | React Router v7 | Navigasi bersih antar Dashboard, Roadmap Modul, dan Lesson Workspace. |
| **Validation** | Zod | Memvalidasi struktur JSON dari AI sebelum ditulis ke Firestore agar database tidak korup. |
| **Authentication** | Firebase Authentication | Setup instan, aman, dan terintegrasi langsung dengan Security Rules Firestore. |
| **Database** | Cloud Firestore | Real-time sync, *offline caching*, dan kuota Spark Plan (50k read / 20k write per hari) sangat lega. |
| **AI Integration** | Firebase AI Logic SDK | Menghubungkan frontend React ke Gemini Free Tier tanpa perlu Cloud Functions (Blaze Plan). |
| **Security Shield** | Firebase App Check (reCAPTCHA v3) | Melindungi kuota Gemini API dan Firestore dari penyalahgunaan bot/request liar. |

### Strategi Struktur Database (Cloud Firestore)

Menggunakan pola **denormalisasi ringan**: metadata ringkas progres disimpan di dokumen induk (`modules`) agar halaman Dashboard hanya memakan 1 *read* per modul, sementara isi lengkap pelajaran dipisah ke *subcollection* (`lessons`) agar update progres tidak perlu menulis ulang seluruh dokumen modul.

```json
// Collection: users/{userId}
{
  "displayName": "Alif Athaullah",
  "email": "user@example.com",
  "createdAt": "Timestamp",
  "stats": {
    "totalModules": 3,
    "completedLessons": 14
  }
}

// Subcollection: users/{userId}/modules/{moduleId}
{
  "title": "LKS 2025 Client-Side: Interactive Canvas Game",
  "sourceType": "pdf", // "text" | "pdf" | "image"
  "rawSummary": "Ringkasan spesifikasi utama dari modul asli...",
  "techFocus": ["HTML5 Canvas", "CSS Grid", "DOM Events", "localStorage"],
  "difficulty": "Intermediate",
  "totalLessons": 7,
  "completedLessons": 2,
  "status": "in_progress", // "not_started" | "in_progress" | "mastered"
  "finalChecklist": [
    { "id": "fc-1", "text": "Semua fitur utama modul asli terintegrasi", "done": false }
  ],
  "createdAt": "Timestamp",
  "updatedAt": "Timestamp"
}

// Subcollection: users/{userId}/modules/{moduleId}/lessons/{lessonId}
{
  "order": 1,
  "title": "Struktur Layout & Responsive Grid Arena",
  "category": "CSS", // "HTML" | "CSS" | "JS" | "Integration"
  "estimatedMinutes": 25,
  "status": "completed", // "locked" | "active" | "completed"
  "conceptOverview": "Penjelasan ringkas mengenai CSS Grid dan aspect-ratio untuk papan permainan...",
  "keyKeywords": ["display: grid", "grid-template-columns", "aspect-ratio"],
  "miniChallenge": "Buat kerangka arena 8x8 yang tetap proporsional di layar desktop tanpa scroll vertikal.",
  "acceptanceCriteria": [
    { "id": "ac-1", "label": "Arena berada tepat di tengah viewport", "checked": true },
    { "id": "ac-2", "label": "Setiap sel memiliki rasio 1:1", "checked": true }
  ],
  "userNotes": "Pakai place-items: center di container utama lebih rapi daripada flex.",
  "savedHints": [
    { "level": 1, "content": "Gunakan properti aspect-ratio: 1 / 1 pada elemen anak grid.", "createdAt": "Timestamp" }
  ]
}

```

### Firestore Security Rules (Wajib di MVP)

Setiap pengguna hanya memiliki akses baca dan tulis ke pohon datanya sendiri:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId}/{document=**} {
      allow read, write: if request.auth != null && request.auth.uid == userId;
    }
  }
}

```

### Strategi Prompting & Hemat Kuota AI

* **Generate Once, Read Forever:** Pemanggilan `gemini-3.8-flash` hanya terjadi 1 kali saat pembuatan modul. Hasil JSON langsung dipecah dan disimpan ke subcollection `lessons` menggunakan `writeBatch()` Firestore.
* **System Prompt Guardrail:** Mengunci perilaku AI agar tidak memberikan solusi kode utuh:
* *Instruksi wajib:* "Pecah spesifikasi soal LKS menjadi 5–10 pelajaran berurutan (HTML → CSS → JS Core → DOM/State → Integrasi). Dilarang menyertakan blok kode jawaban lengkap. Fokus pada konsep fundamental, nama properti/API resmi, skenario mini-challenge terisolasi, dan acceptance criteria yang dapat diuji manual."


* **Structured Output Schema:** Menggunakan parameter `responseMimeType: "application/json"` dan `responseSchema` di Firebase AI Logic agar respons AI 100% sesuai struktur koleksi `modules` dan `lessons`.

---

## 5. Design System

### Filosofi Visual: Technical Minimalist

Antarmuka dirancang sebagai **ruang kerja belajar yang tenang, tajam, dan minim distraksi**. Mengadopsi pendekatan *flat design* tanpa gradient dekoratif, elevasi berbasis garis batas (*border-first*), ruang kosong (*whitespace*) yang lega, serta tipografi yang membedakan secara tegas antara teks instruksi dan istilah teknis/kode.

### Color Palette (Flat Semantic System)

| Peran Warna | Nama Token | Hex Code | Tailwind Utility | Penggunaan |
| --- | --- | --- | --- | --- |
| **Canvas Background** | `bg-canvas` | `#FAFAFA` | `bg-neutral-50` | Latar belakang utama halaman |
| **Surface / Card** | `bg-surface` | `#FFFFFF` | `bg-white` | Kartu modul, panel workspace, modal |
| **Subtle Surface** | `bg-muted` | `#F4F4F5` | `bg-zinc-100` | Blok keyword/tag, area kode, hover state |
| **Primary Ink** | `text-primary` | `#18181B` | `text-zinc-900` | Judul utama, teks isi, tombol aksi primer |
| **Secondary Ink** | `text-secondary` | `#52525B` | `text-zinc-600` | Deskripsi, metadata, label sekunder |
| **Border / Divider** | `border-default` | `#E4E4E7` | `border-zinc-200` | Pembatas panel, garis kartu (1px solid) |
| **Brand Accent** | `accent-primary` | `#2563EB` | `blue-600` | Active state, progress bar, focus ring |
| **Success / Done** | `state-success` | `#16A34A` | `green-600` | Pelajaran selesai, checklist tercentang |
| **Warning / Hint** | `state-warning` | `#D97706` | `amber-600` | Badge kategori JS, panel Socratic Hint |
| **Danger / Error** | `state-danger` | `#DC2626` | `red-600` | Validasi error, aksi hapus modul |

*(Opsional Fase 2: Dark Mode dengan pemetaan latar `#09090B`, surface `#18181B`, border `#27272A`, dan teks `#FAFAFA`.)*

### Typography

* **UI & Body Font:** `Plus Jakarta Sans` atau `Inter` (keterbacaan tinggi untuk dokumentasi panjang).
* **Technical / Code Font:** `JetBrains Mono` (digunakan untuk keyword API, tag HTML/CSS, nomor tahap, dan *paste code review*).

| Level | Ukuran / Line-Height | Weight | Font Family | Penggunaan |
| --- | --- | --- | --- | --- |
| **Page Title (H1)** | `28px / 36px` | 700 (Bold) | Sans | Judul Dashboard, Judul Modul |
| **Section Title (H2)** | `20px / 28px` | 600 (SemiBold) | Sans | Judul Pelajaran, Header Panel |
| **Card Title (H3)** | `16px / 24px` | 600 (SemiBold) | Sans | Judul Kartu Modul / Sub-bagian |
| **Body Text** | `15px / 24px` | 400 (Regular) | Sans | Penjelasan konsep & deskripsi tantangan |
| **Metadata / Label** | `12px / 16px` | 500 (Medium) | Sans / Mono | Durasi, kategori badge, status progres |
| **Code / API Chip** | `13px / 20px` | 500 (Medium) | Mono | Tag keyword seperti `addEventListener`, `flex-wrap` |

### Spacing, Border & Elevation Rules

* **Grid System:** Kelipatan `4px` (`8px` gap antar elemen mikro, `16px`–`24px` padding internal kartu, `32px` jarak antar bagian utama).
* **Border Radius:** Konsisten tegas dan rapi—`6px` (`rounded-md`) untuk tombol/input/badge, `10px` (`rounded-xl`) untuk kartu dan modal.
* **Elevation:** Hindari *drop-shadow* tebal. Gunakan `1px solid #E4E4E7` sebagai pemisah utama. Pada state *hover* kartu interaktif, ubah warna border menjadi `#A1A1AA` (`border-zinc-400`).

### Inventaris Komponen Inti

1. **Module Card:** Menampilkan judul modul, badge kategori fokus (`HTML`, `CSS`, `JS`), rasio selesai (`3/7 Pelajaran`), *flat linear progress bar* (tinggi `6px`), dan waktu terakhir diakses.
2. **Lesson Stepper (Vertical Rail):** Daftar pelajaran di sidebar kiri dengan indikator visual 3 state:
* *Completed:* Lingkaran hijau solid dengan ikon centang.
* *Active:* Lingkaran biru dengan border tegas dan latar baris `#F4F4F5`.
* *Locked:* Lingkaran abu-abu dengan ikon gembok dan teks redup.


3. **Keyword Pill (`Mono`):** Chip klik-untuk-salin berisi istilah fundamental (contoh: `CSS Grid`, `dataset`, `JSON.parse`) yang mengarahkan pengguna tahu apa yang harus dicari di dokumentasi MDN.
4. **Acceptance Criteria Checklist:** Daftar kotak centang interaktif berukuran klik nyaman (`min-height: 44px`) yang mencoret teks halus saat dicentang dan langsung memicu update progres.
5. **Socratic AI Drawer / Panel:** Panel geser atau tab di sisi kanan dengan 2 mode:
* *Bertanya / Minta Clue* (tombol bertingkat: Clue Konsep → Clue Alur Logika).
* *Review Kodeku* (textarea monospace untuk menempel kode dan menerima *feedback* poin perbaikan).


6. **AI Processing Skeleton:** Status loading informatif bertahap saat memecah modul ("Membaca spesifikasi soal..." → "Memetakan konsep fundamental..." → "Menyusun micro-lessons...") agar pengguna tidak merasa aplikasi macet selama 5–15 detik pemrosesan AI.

### Struktur Layout 3 Halaman Utama

* **Dashboard View:** Top Navbar sederhana (Logo, Tombol `+ Modul Baru`, Avatar/Logout) + Max-width container `1120px` berisi Grid 3 kolom kartu modul.
* **Module Ingestion Modal / Page:** Form terpusat (`max-width: 680px`) dengan tab **Paste Teks Soal** dan **Upload PDF / Gambar Mockup**, ditambah opsi target fokus (Default: Fundamental Lengkap).
* **Lesson Workspace (Split-Pane Layout):**
* **Sidebar Kiri (`280px`, collapsible):** Daftar urutan *micro-lessons* + tombol kembali ke Dashboard + link ke Final Integration Checklist.
* **Konten Utama (Fluid, max-width `760px`):** Materi konsep, Keyword Pills, kotak Mini-Challenge, Acceptance Criteria Checklist, dan textarea Catatan Pribadi.
* **Panel Kanan (`360px`, toggleable):** Socratic Hint & Code Review Assistant (tertutup secara default agar pengguna fokus coding dulu sebelum minta bantuan).



---

## 6. Non-Functional Requirements & Roadmap Eksekusi

### Non-Functional Requirements

* **Keamanan Data:** API key Gemini tidak disimpan manual di kode React sebagai *raw fetch* terbuka; pemanggilan melewati Firebase AI Logic yang dilindungi Firebase App Check.
* **Efisiensi Read/Write:** Fitur *auto-save* catatan pribadi wajib menggunakan **debounce 1500ms** agar setiap ketikan huruf tidak memicu puluhan *write* ke Firestore.
* **Responsivitas:** Layout dioptimalkan untuk layar desktop (`1280px` ke atas) agar nyaman berdampingan dengan VS Code (*split-screen*), namun tetap rapi di tablet/mobile untuk membaca materi atau meninjau catatan.

### Fase Implementasi (4 Tahap)

| Fase | Target Deliverable | Estimasi Fokus |
| --- | --- | --- |
| **Fase 1: Foundation** | Setup React + Vite + Tailwind, konfigurasi Firebase Project (Spark Plan), implementasi Auth (Login/Logout/Protected Route), dan setup token Design System. | Fondasi & Auth |
| **Fase 2: AI Engine & DB** | Integrasi Firebase AI Logic (`gemini-3.8-flash`), perancangan System Prompt + JSON Schema + validasi Zod, halaman Input Modul (Teks/PDF), dan batch write ke Firestore. | Core AI Pipeline |
| **Fase 3: Learning Workspace** | Pembangunan halaman Dashboard, Roadmap Modul, Lesson Workspace (Stepper, Criteria Checklist, Auto-save Notes), serta sinkronisasi progres real-time. | Pengalaman Belajar |
| **Fase 4: Socratic Mentor & Polish** | Integrasi `gemini-3.5-flash-lite` untuk Hint bertingkat & Code Review, Final Integration Checklist, Firebase App Check, error handling, dan deploy ke Cloudflare Pages / Firebase Hosting. | Refinement & Launch |