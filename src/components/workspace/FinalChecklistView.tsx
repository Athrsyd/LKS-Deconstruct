import { Check, Trophy } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { ModuleDoc } from '../../types/domain';

interface FinalChecklistViewProps {
  moduleData: ModuleDoc;
  allLessonsCompleted: boolean;
  onToggleItem: (itemId: string) => void;
}

export function FinalChecklistView({
  moduleData,
  allLessonsCompleted,
  onToggleItem,
}: FinalChecklistViewProps) {
  const checklist = moduleData.finalChecklist || [];
  const doneCount = checklist.filter((item) => item.done).length;
  const isMastered = moduleData.status === 'mastered';

  return (
    <div className="space-y-6">
      <div className="bg-surface border border-default rounded-xl p-6 space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-amber-200 bg-amber-50 dark:bg-amber-950/50 dark:border-amber-900 text-state-warning font-mono text-[12px] font-medium">
            <Trophy className="w-3.5 h-3.5" />
            <span>FINAL BOSS · INTEGRASI LKS ASLI</span>
          </span>
          {isMastered && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-green-200 bg-green-50 dark:bg-green-950/50 dark:border-green-900 text-state-success font-mono text-[12px] font-semibold">
              <Check className="w-3.5 h-3.5" />
              <span>MODUL MASTERED</span>
            </span>
          )}
        </div>

        <h1 className="text-[28px] leading-[36px] font-bold text-primary">
          Checklist Integrasi Akhir
        </h1>
        <p className="text-[15px] leading-[24px] text-secondary">
          Seluruh micro-lesson fundamental telah selesai. Sekarang gabungkan semua potongan fitur di
          editor lokal Anda (VS Code) untuk memastikan aplikasi memenuhi seluruh spesifikasi soal{' '}
          <span className="font-semibold text-primary">{moduleData.title}</span>.
        </p>

        <div className="pt-2">
          <div className="flex items-center justify-between text-[12px] font-mono mb-1.5">
            <span className="text-secondary">
              {doneCount}/{checklist.length} syarat integrasi terpenuhi
            </span>
            <span className="text-primary font-semibold">
              {checklist.length > 0 ? Math.round((doneCount / checklist.length) * 100) : 0}%
            </span>
          </div>
          <div className="h-[6px] w-full rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isMastered ? 'bg-state-success' : 'bg-accent-primary'
              }`}
              style={{
                width: `${checklist.length > 0 ? (doneCount / checklist.length) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      </div>

      {!allLessonsCompleted && (
        <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-state-warning text-[14px]">
          Masih ada micro-lesson yang belum diselesaikan. Selesaikan seluruh lesson terlebih dahulu
          agar status modul dapat berubah menjadi <strong>Mastered</strong>.
        </div>
      )}

      <div className="space-y-3">
        <h2 className="text-[20px] leading-[28px] font-semibold text-primary">
          Verifikasi Proyek Utuh
        </h2>
        <ul className="divide-y divide-default border border-default rounded-xl bg-surface overflow-hidden">
          {checklist.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => onToggleItem(item.id)}
                aria-pressed={item.done}
                className="w-full min-h-[48px] px-4 py-3.5 flex items-start gap-3 text-left hover:bg-canvas transition-colors"
              >
                <span
                  className={`w-5 h-5 mt-0.5 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                    item.done
                      ? 'bg-state-success border-state-success text-surface'
                      : 'bg-surface border-zinc-300 text-transparent'
                  }`}
                >
                  <Check className="w-3.5 h-3.5" />
                </span>
                <span
                  className={`text-[15px] leading-[24px] ${
                    item.done ? 'line-through text-secondary' : 'text-primary'
                  }`}
                >
                  {item.text}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      {isMastered && (
        <div className="p-5 rounded-xl border border-green-200 bg-green-50 dark:bg-green-950/40 dark:border-green-900 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h3 className="text-[16px] font-semibold text-state-success">
              Selamat! Modul ini berstatus Mastered
            </h3>
            <p className="text-[14px] text-primary">
              Anda telah memecah dan menyelesaikan seluruh tahapan modul LKS ini secara mandiri.
            </p>
          </div>
          <Link
            to="/"
            className="inline-flex items-center justify-center px-4 py-2 rounded-md bg-primary text-surface text-[13px] font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 shrink-0 transition-colors"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      )}
    </div>
  );
}
