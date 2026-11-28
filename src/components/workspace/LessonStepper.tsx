import { Link } from 'react-router-dom';
import { ArrowLeft, Check, Lock, PanelLeftClose, Trophy } from 'lucide-react';
import type { LessonDoc, ModuleDoc } from '../../types/domain';
import { getLessonPassingScore } from '../../utils/formatters';

interface LessonStepperProps {
  moduleData: ModuleDoc;
  lessons: LessonDoc[];
  activeLessonId?: string;
  isFinalView?: boolean;
  onCollapse?: () => void;
  onNavigate?: () => void;
}

export function LessonStepper({
  moduleData,
  lessons,
  activeLessonId,
  isFinalView = false,
  onCollapse,
  onNavigate,
}: LessonStepperProps) {
  const allLessonsCompleted =
    lessons.length > 0 && lessons.every((lesson) => lesson.status === 'completed');

  return (
    <div className="flex flex-col h-full bg-surface">
      <div className="p-4 border-b border-default space-y-3">
        <div className="flex items-center justify-between gap-2">
          <Link
            to={`/modules/${moduleData.id}`}
            onClick={onNavigate}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-secondary hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Roadmap Modul</span>
          </Link>

          {onCollapse && (
            <button
              type="button"
              onClick={onCollapse}
              className="p-1.5 rounded-md border border-default text-secondary hover:text-primary hover:border-zinc-400 transition-colors"
              title="Sembunyikan sidebar"
              aria-label="Sembunyikan sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="space-y-1">
          <h2 className="text-[14px] font-semibold text-primary leading-snug line-clamp-2">
            {moduleData.title}
          </h2>
          <p className="font-mono text-[11px] text-secondary">
            {moduleData.completedLessons}/{moduleData.totalLessons} selesai
          </p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1" aria-label="Daftar Micro-Lessons">
        {lessons.map((lesson) => {
          const isCurrent = !isFinalView && lesson.id === activeLessonId;
          const isCompleted = lesson.status === 'completed';
          const isLocked = lesson.status === 'locked';
          const kkm = getLessonPassingScore(lesson);

          return (
            <div
              key={lesson.id}
              className={`rounded-md border transition-colors ${
                isCurrent
                  ? 'bg-muted border-default'
                  : 'bg-surface border-transparent hover:bg-canvas'
              }`}
            >
              {isLocked ? (
                <div className="px-2.5 py-2.5 flex items-start gap-2.5 opacity-60">
                  <span className="w-6 h-6 rounded-full bg-muted border border-default text-zinc-400 flex items-center justify-center shrink-0 mt-0.5">
                    <Lock className="w-3 h-3" />
                  </span>
                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-secondary">
                      Tahap {lesson.order} · {lesson.category} · KKM {kkm}
                    </p>
                    <p className="text-[13px] font-medium text-secondary leading-snug line-clamp-2">
                      {lesson.title}
                    </p>
                  </div>
                </div>
              ) : (
                <Link
                  to={`/modules/${moduleData.id}/lessons/${lesson.id}`}
                  onClick={onNavigate}
                  className="px-2.5 py-2.5 flex items-start gap-2.5"
                >
                  {isCompleted ? (
                    <span className="w-6 h-6 rounded-full bg-state-success text-surface flex items-center justify-center shrink-0 mt-0.5">
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  ) : (
                    <span
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center font-mono text-[11px] font-semibold shrink-0 mt-0.5 ${
                        isCurrent
                          ? 'border-accent-primary text-accent-primary bg-surface'
                          : 'border-accent-primary/60 text-accent-primary bg-surface'
                      }`}
                    >
                      {lesson.order}
                    </span>
                  )}

                  <div className="min-w-0">
                    <p className="font-mono text-[11px] text-secondary">
                      Tahap {lesson.order} · {lesson.category} · KKM {kkm}
                      {typeof lesson.latestScore === 'number'
                        ? ` · ${lesson.latestScore}/100`
                        : ''}
                    </p>
                    <p
                      className={`text-[13px] leading-snug line-clamp-2 ${
                        isCurrent ? 'font-semibold text-primary' : 'font-medium text-primary'
                      }`}
                    >
                      {lesson.title}
                    </p>
                  </div>
                </Link>
              )}
            </div>
          );
        })}

        <div className="pt-3 mt-3 border-t border-default">
          {allLessonsCompleted ? (
            <Link
              to={`/modules/${moduleData.id}/final`}
              onClick={onNavigate}
              className={`px-2.5 py-2.5 rounded-md border flex items-center gap-2.5 transition-colors ${
                isFinalView
                  ? 'bg-muted border-default'
                  : 'bg-surface border-default hover:border-zinc-400'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                  moduleData.status === 'mastered'
                    ? 'bg-state-success text-surface'
                    : 'bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-900 text-state-warning'
                }`}
              >
                <Trophy className="w-3.5 h-3.5" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-secondary">FINAL BOSS</p>
                <p className="text-[13px] font-semibold text-primary truncate">
                  Final Integration Checklist
                </p>
              </div>
            </Link>
          ) : (
            <div className="px-2.5 py-2.5 rounded-md border border-default bg-canvas opacity-65 flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-muted border border-default text-zinc-400 flex items-center justify-center shrink-0">
                <Lock className="w-3 h-3" />
              </span>
              <div className="min-w-0">
                <p className="font-mono text-[11px] text-secondary">FINAL BOSS</p>
                <p className="text-[12px] text-secondary leading-tight">
                  Selesaikan semua lesson untuk membuka integrasi akhir
                </p>
              </div>
            </div>
          )}
        </div>
      </nav>

      <div className="p-3 border-t border-default">
        <Link
          to="/"
          onClick={onNavigate}
          className="block w-full text-center py-2 px-3 rounded-md border border-default bg-surface hover:border-zinc-400 text-[12px] font-semibold text-secondary hover:text-primary transition-colors"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
