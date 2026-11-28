import { useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import {
  AlertCircle,
  BookOpenCheck,
  CheckCircle2,
  Code2,
  Layers,
  Terminal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { mapAuthError } from '../services/authService';

type AuthMode = 'login' | 'register';

export function LoginPage() {
  const { user, loading, isConfigured, loginWithGoogle, loginWithEmail, registerAccount } =
    useAuth();

  const [mode, setMode] = useState<AuthMode>('login');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!loading && user) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!email.trim() || !password) {
      setError('Email dan kata sandi wajib diisi.');
      return;
    }
    if (mode === 'register' && password.length < 6) {
      setError('Kata sandi minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
      } else {
        await registerAccount(displayName, email, password);
      }
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleGoogleLogin() {
    setError(null);
    setSubmitting(true);
    try {
      await loginWithGoogle();
    } catch (err) {
      setError(mapAuthError(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="border-b border-default bg-surface">
        <div className="max-w-[1120px] mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-primary text-surface flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <span className="text-[16px] font-bold tracking-tight text-primary">
              LKS Deconstruct
            </span>
            <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-muted border border-default text-secondary">
              v1.0
            </span>
          </div>
          <span className="hidden sm:inline font-mono text-[12px] text-secondary">
            Client-Side Web Technologies Trainer
          </span>
        </div>
      </header>

      <main className="flex-1 max-w-[1120px] w-full mx-auto px-6 py-10 lg:py-16 grid lg:grid-cols-12 gap-10 items-center">
        <section className="lg:col-span-7 space-y-6">
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-surface border border-default font-mono text-[12px] text-secondary">
            <Terminal className="w-3.5 h-3.5 text-accent-primary" />
            <span>Pedagogical AI Deconstructor · Socratic Mentor</span>
          </div>

          <h1 className="text-[28px] sm:text-[34px] leading-[1.2] font-bold tracking-tight text-primary">
            Pecah modul soal LKS besar menjadi micro-lessons yang terukur.
          </h1>

          <p className="text-[15px] leading-[24px] text-secondary max-w-[560px]">
            Unggah naskah atau PDF/mockup soal LKS Client-Side (HTML, CSS, Vanilla JS). AI akan
            menyusun silabus bertahap dari fondasi layout hingga logika state—tanpa menyuapi Anda
            kode jawaban utuh.
          </p>

          <div className="grid sm:grid-cols-3 gap-4 pt-2">
            <div className="bg-surface border border-default rounded-xl p-4 space-y-2">
              <Code2 className="w-4 h-4 text-accent-primary" />
              <h2 className="text-[14px] font-semibold text-primary">5–10 Micro-Lessons</h2>
              <p className="text-[13px] leading-[20px] text-secondary">
                Fokus satu konsep fundamental per tahap agar bebas cognitive overload.
              </p>
            </div>
            <div className="bg-surface border border-default rounded-xl p-4 space-y-2">
              <BookOpenCheck className="w-4 h-4 text-state-success" />
              <h2 className="text-[14px] font-semibold text-primary">Acceptance Checklist</h2>
              <p className="text-[13px] leading-[20px] text-secondary">
                Kriteria uji manual per tahap untuk Anda kerjakan langsung di VS Code lokal.
              </p>
            </div>
            <div className="bg-surface border border-default rounded-xl p-4 space-y-2">
              <CheckCircle2 className="w-4 h-4 text-state-warning" />
              <h2 className="text-[14px] font-semibold text-primary">Socratic AI Review</h2>
              <p className="text-[13px] leading-[20px] text-secondary">
                Clue bertingkat 3 level & review logika kode tanpa membocorkan kunci jawaban.
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-5">
          <div className="bg-surface border border-default rounded-xl p-6 sm:p-8 space-y-6">
            {!isConfigured && (
              <div className="p-3.5 rounded-md border border-red-200 bg-red-50 text-state-danger text-[13px] flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Konfigurasi Firebase belum lengkap</p>
                  <p className="mt-0.5 text-red-700">
                    Pastikan variabel <code className="font-mono">VITE_FIREBASE_*</code> terisi
                    di <code className="font-mono">.env.local</code>.
                  </p>
                </div>
              </div>
            )}

            <div className="flex rounded-md bg-muted p-1 border border-default">
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                className={`flex-1 py-2 text-[13px] font-semibold rounded-[5px] transition-colors ${
                  mode === 'login'
                    ? 'bg-surface text-primary border border-default'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                Masuk
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                className={`flex-1 py-2 text-[13px] font-semibold rounded-[5px] transition-colors ${
                  mode === 'register'
                    ? 'bg-surface text-primary border border-default'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                Daftar Akun
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="p-3 rounded-md border border-red-200 bg-red-50 text-state-danger text-[13px] flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div className="space-y-1.5">
                  <label htmlFor="displayName" className="block text-[13px] font-medium text-primary">
                    Nama Lengkap
                  </label>
                  <input
                    id="displayName"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Contoh: Alif Athaullah"
                    className="w-full px-3 py-2 rounded-md border border-default bg-surface text-[14px] text-primary placeholder:text-zinc-400 focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-blue-100"
                    disabled={submitting}
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="email" className="block text-[13px] font-medium text-primary">
                  Alamat Email
                </label>
                <input
                  id="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@sekolah.sch.id"
                  className="w-full px-3 py-2 rounded-md border border-default bg-surface text-[14px] text-primary placeholder:text-zinc-400 focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-blue-100"
                  disabled={submitting}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="password" className="block text-[13px] font-medium text-primary">
                  Kata Sandi
                </label>
                <input
                  id="password"
                  type="password"
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  className="w-full px-3 py-2 rounded-md border border-default bg-surface text-[14px] text-primary placeholder:text-zinc-400 focus:outline-none focus:border-accent-primary focus:ring-2 focus:ring-blue-100"
                  disabled={submitting}
                  required
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !isConfigured}
                className="w-full py-2.5 px-4 rounded-md bg-primary text-surface text-[14px] font-semibold hover:bg-zinc-800 disabled:opacity-50 transition-colors"
              >
                {submitting
                  ? 'Memproses...'
                  : mode === 'login'
                    ? 'Masuk ke Workspace'
                    : 'Buat Akun Belajar'}
              </button>
            </form>

            <div className="relative flex items-center">
              <div className="flex-1 border-t border-default" />
              <span className="px-3 text-[12px] font-medium text-secondary">atau</span>
              <div className="flex-1 border-t border-default" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={submitting || !isConfigured}
              className="w-full py-2.5 px-4 rounded-md border border-default bg-surface hover:border-zinc-400 text-[14px] font-semibold text-primary flex items-center justify-center gap-2.5 disabled:opacity-50 transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>Lanjutkan dengan Google</span>
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}
