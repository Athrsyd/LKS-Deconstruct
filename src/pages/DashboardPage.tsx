import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BookOpen, Layers, Plus, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useModules } from '../hooks/useModules';
import { deleteModuleWithLessons } from '../services/moduleService';
import type { ModuleDoc } from '../types/domain';
import { Navbar } from '../components/layout/Navbar';
import { ModuleCard } from '../components/dashboard/ModuleCard';
import { DeleteModuleDialog } from '../components/dashboard/DeleteModuleDialog';
import { ModuleIngestionModal } from '../components/ingestion/ModuleIngestionModal';

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { modules, loading, error } = useModules(user?.uid);

  const [isIngestionOpen, setIsIngestionOpen] = useState(false);
  const [moduleToDelete, setModuleToDelete] = useState<ModuleDoc | null>(null);
  const [deleting, setDeleting] = useState(false);

  const totalLessonsCompleted = modules.reduce(
    (sum, mod) => sum + (mod.completedLessons || 0),
    0,
  );
  const masteredCount = modules.filter((mod) => mod.status === 'mastered').length;

  async function handleConfirmDelete() {
    if (!user || !moduleToDelete) return;
    setDeleting(true);
    try {
      await deleteModuleWithLessons({
        userId: user.uid,
        moduleId: moduleToDelete.id,
        completedLessonsCount: moduleToDelete.completedLessons || 0,
      });
      setModuleToDelete(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <Navbar onOpenNewModule={() => setIsIngestionOpen(true)} />

      <main className="flex-1 max-w-[1120px] w-full mx-auto px-4 sm:px-6 py-8 space-y-8">
        <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-[28px] leading-[36px] font-bold tracking-tight text-primary">
              Dashboard Modul Belajar
            </h1>
            <p className="text-[15px] leading-[24px] text-secondary">
              Pilih modul untuk melanjutkan latihan mandiri, atau pecah soal LKS baru.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="px-3.5 py-2 rounded-xl bg-surface border border-default flex items-center gap-2.5">
              <Layers className="w-4 h-4 text-accent-primary" />
              <div>
                <p className="font-mono text-[14px] font-bold text-primary leading-none">
                  {modules.length}
                </p>
                <p className="text-[11px] text-secondary mt-0.5">Total Modul</p>
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-surface border border-default flex items-center gap-2.5">
              <BookOpen className="w-4 h-4 text-state-success" />
              <div>
                <p className="font-mono text-[14px] font-bold text-primary leading-none">
                  {totalLessonsCompleted}
                </p>
                <p className="text-[11px] text-secondary mt-0.5">Lessons Selesai</p>
              </div>
            </div>
            <div className="px-3.5 py-2 rounded-xl bg-surface border border-default flex items-center gap-2.5">
              <Trophy className="w-4 h-4 text-state-warning" />
              <div>
                <p className="font-mono text-[14px] font-bold text-primary leading-none">
                  {masteredCount}
                </p>
                <p className="text-[11px] text-secondary mt-0.5">Mastered</p>
              </div>
            </div>
          </div>
        </section>

        {error && (
          <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-state-danger text-[14px]">
            {error}
          </div>
        )}

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-[220px] rounded-xl border border-default bg-surface p-5 animate-pulse space-y-4"
              >
                <div className="h-4 w-24 bg-muted rounded-md" />
                <div className="h-5 w-3/4 bg-muted rounded-md" />
                <div className="h-12 w-full bg-muted rounded-md" />
                <div className="h-2 w-full bg-muted rounded-full mt-auto" />
              </div>
            ))}
          </div>
        ) : modules.length === 0 ? (
          <div className="bg-surface border border-default rounded-xl p-10 text-center max-w-[560px] mx-auto space-y-4">
            <div className="w-12 h-12 rounded-xl bg-muted border border-default flex items-center justify-center mx-auto text-primary">
              <Layers className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-[20px] leading-[28px] font-semibold text-primary">
                Belum Ada Modul Latihan
              </h2>
              <p className="text-[14px] leading-[22px] text-secondary">
                Tempel teks soal LKS Client-Side atau unggah file PDF/DOCX/gambar mockup. AI akan
                memecahnya menjadi rangkaian micro-lessons berurutan.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsIngestionOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-primary text-surface text-[14px] font-semibold hover:bg-zinc-800 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Modul Pertama</span>
            </button>
          </div>
        ) : (
          <section
            aria-label="Daftar Modul"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
          >
            {modules.map((mod) => (
              <ModuleCard
                key={mod.id}
                module={mod}
                onRequestDelete={(selected) => setModuleToDelete(selected)}
              />
            ))}
          </section>
        )}
      </main>

      {user && (
        <ModuleIngestionModal
          isOpen={isIngestionOpen}
          userId={user.uid}
          onClose={() => setIsIngestionOpen(false)}
          onCreated={(newModuleId) => {
            setIsIngestionOpen(false);
            navigate(`/modules/${newModuleId}`);
          }}
        />
      )}

      <DeleteModuleDialog
        module={moduleToDelete}
        deleting={deleting}
        onCancel={() => setModuleToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}
