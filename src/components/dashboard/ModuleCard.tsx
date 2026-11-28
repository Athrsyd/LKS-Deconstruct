import { Link } from 'react-router-dom';
import { ArrowRight, Clock, Trash2 } from 'lucide-react';
import type { ModuleDoc } from '../../types/domain';
import {
  formatLastAccessed,
  getDifficultyBadgeStyle,
  getModuleStatusMeta,
} from '../../utils/formatters';

interface ModuleCardProps {
  module: ModuleDoc;
  onRequestDelete: (module: ModuleDoc) => void;
}

export function ModuleCard({ module, onRequestDelete }: ModuleCardProps) {
  const total = Math.max(module.totalLessons || 0, 1);
  const completed = Math.min(module.completedLessons || 0, total);
  const percent = Math.round((completed / total) * 100);
  const statusMeta = getModuleStatusMeta(module.status);
  const isMastered = module.status === 'mastered';

  return (
    <article className="group bg-surface border border-default hover:border-zinc-400 rounded-xl p-5 flex flex-col justify-between gap-4 transition-colors">
      <div className="space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-mono text-[11px] font-medium uppercase px-2 py-0.5 rounded-md bg-muted border border-default text-secondary">
              {module.sourceType}
            </span>
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${getDifficultyBadgeStyle(
                module.difficulty,
              )}`}
            >
              {module.difficulty}
            </span>
            <span
              className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${statusMeta.className}`}
            >
              {statusMeta.label}
            </span>
          </div>

          <button
            type="button"
            onClick={() => onRequestDelete(module)}
            className="p-1.5 rounded-md text-zinc-400 hover:text-state-danger hover:bg-red-50 dark:hover:bg-red-950/50 transition-colors shrink-0"
            title="Hapus modul"
            aria-label={`Hapus modul ${module.title}`}
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>

        <Link to={`/modules/${module.id}`} className="block space-y-1.5">
          <h3 className="text-[16px] leading-[24px] font-semibold text-primary group-hover:text-accent-primary transition-colors line-clamp-2">
            {module.title}
          </h3>
          <p className="text-[13px] leading-[20px] text-secondary line-clamp-2">
            {module.rawSummary}
          </p>
        </Link>

        <div className="flex flex-wrap gap-1.5">
          {(module.techFocus || []).slice(0, 4).map((tech) => (
            <span
              key={tech}
              className="font-mono text-[12px] px-2 py-0.5 rounded-md bg-muted text-primary border border-default"
            >
              {tech}
            </span>
          ))}
        </div>
      </div>

      <div className="space-y-3 pt-2 border-t border-default">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[12px] font-medium">
            <span className="text-secondary font-mono">
              {completed}/{module.totalLessons} Pelajaran
            </span>
            <span className="text-primary font-mono">{percent}%</span>
          </div>
          <div className="h-[6px] w-full rounded-full bg-muted overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                isMastered ? 'bg-state-success' : 'bg-accent-primary'
              }`}
              style={{ width: `${percent}%` }}
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 text-[12px] text-secondary">
            <Clock className="w-3.5 h-3.5" />
            <span>{formatLastAccessed(module.updatedAt || module.createdAt)}</span>
          </span>

          <Link
            to={`/modules/${module.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary text-surface text-[12px] font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
          >
            <span>{completed === 0 ? 'Mulai Belajar' : 'Lanjut Belajar'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  );
}
