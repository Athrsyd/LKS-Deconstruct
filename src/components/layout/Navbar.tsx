import { Link } from 'react-router-dom';
import { Layers, LogOut, Plus, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { isAppCheckConfigured } from '../../config/firebase';
import { ThemeToggle } from './ThemeToggle';

interface NavbarProps {
  onOpenNewModule?: () => void;
}

export function Navbar({ onOpenNewModule }: NavbarProps) {
  const { user, profile, logout } = useAuth();
  const isOnline = useOnlineStatus();

  const displayName =
    profile?.displayName || user?.displayName || user?.email?.split('@')[0] || 'Peserta LKS';
  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-30 bg-surface border-b border-default">
      <div className="max-w-[1120px] mx-auto px-3 sm:px-6 h-16 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Link
            to="/"
            className="flex items-center gap-2 sm:gap-2.5 text-primary hover:opacity-85 transition-opacity min-w-0"
          >
            <div className="w-8 h-8 rounded-md bg-primary text-surface flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
            <div className="flex items-baseline gap-2 min-w-0">
              <span className="text-[14px] sm:text-[16px] font-bold tracking-tight whitespace-nowrap">
                LKS Deconstruct
              </span>
              <span className="hidden md:inline-block font-mono text-[11px] font-medium px-1.5 py-0.5 rounded-md bg-muted text-secondary border border-default shrink-0">
                MVP v1.0
              </span>
            </div>
          </Link>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div
            className={`hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[12px] font-medium ${
              isOnline
                ? 'bg-muted text-secondary border-default'
                : 'bg-amber-50 text-state-warning border-amber-200'
            }`}
            title={
              isOnline
                ? 'Terhubung ke Firestore (sinkronisasi aktif)'
                : 'Mode Offline: materi terbuka tetap terbaca & progres akan tersinkronisasi saat online'
            }
          >
            {isOnline ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
            <span>{isOnline ? 'Online' : 'Offline Cache'}</span>
          </div>

          {isAppCheckConfigured && (
            <div
              className="hidden lg:flex items-center gap-1 px-2 py-1 rounded-md border border-default bg-surface text-[12px] text-secondary"
              title="Dilindungi Firebase App Check (reCAPTCHA v3)"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-state-success" />
              <span>Protected</span>
            </div>
          )}

          {onOpenNewModule && (
            <button
              type="button"
              onClick={onOpenNewModule}
              aria-label="Tambah Modul Baru"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 sm:py-2 rounded-md bg-primary text-surface text-[12px] sm:text-[13px] font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 whitespace-nowrap shrink-0 transition-colors"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">Modul Baru</span>
              <span className="sm:hidden">Baru</span>
            </button>
          )}

          <ThemeToggle />

          <div className="h-6 w-px bg-default hidden sm:block" />

          <div className="flex items-center gap-2 sm:gap-2.5">
            {user?.photoURL ? (
              <img
                src={user.photoURL}
                alt={displayName}
                className="hidden sm:block w-8 h-8 rounded-md border border-default object-cover"
              />
            ) : (
              <div className="hidden sm:flex w-8 h-8 rounded-md bg-muted border border-default items-center justify-center font-mono text-[12px] font-semibold text-primary">
                {initials || 'LK'}
              </div>
            )}
            <div className="hidden sm:block text-left leading-tight">
              <p className="text-[13px] font-semibold text-primary max-w-[140px] truncate">
                {displayName}
              </p>
              <p className="text-[11px] text-secondary font-mono">
                {profile?.stats?.completedLessons ?? 0} lessons done
              </p>
            </div>

            <button
              type="button"
              onClick={() => void logout()}
              className="p-2 rounded-md border border-default text-secondary hover:text-primary hover:border-zinc-400 bg-surface transition-colors shrink-0"
              title="Keluar dari akun"
              aria-label="Keluar"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
