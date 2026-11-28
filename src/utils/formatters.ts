import type {
  CompetencyWeight,
  DifficultyLevel,
  LessonCategory,
  LessonDoc,
  ModuleStatus,
  TimestampLike,
} from '../types/domain';

export function toDate(value: TimestampLike): Date | null {
  if (!value) return null;
  if (value instanceof Date) return value;
  if (typeof value === 'string') {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  if (typeof value === 'object' && 'toDate' in value && typeof value.toDate === 'function') {
    return value.toDate();
  }
  return null;
}

export function formatLastAccessed(value: TimestampLike): string {
  const date = toDate(value);
  if (!date) return 'Baru saja';

  const diffMs = Date.now() - date.getTime();
  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 1) return 'Baru saja';
  if (diffMinutes < 60) return `${diffMinutes} menit lalu`;

  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours} jam lalu`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays} hari lalu`;

  return date.toLocaleDateString('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

export function getCategoryBadgeStyle(category: LessonCategory): string {
  switch (category) {
    case 'HTML':
      return 'bg-muted text-primary border-default';
    case 'CSS':
      return 'bg-blue-50 text-accent-primary border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900';
    case 'JS':
      return 'bg-amber-50 text-state-warning border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-900';
    case 'Integration':
      return 'bg-green-50 text-state-success border-green-200 dark:bg-green-950/50 dark:text-green-400 dark:border-green-900';
  }
}

export function getDifficultyBadgeStyle(difficulty: DifficultyLevel): string {
  switch (difficulty) {
    case 'Beginner':
      return 'bg-green-50 text-state-success border-green-200 dark:bg-green-950/50 dark:text-green-400 dark:border-green-900';
    case 'Intermediate':
      return 'bg-blue-50 text-accent-primary border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900';
    case 'Advanced':
      return 'bg-amber-50 text-state-warning border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-900';
  }
}

export function getModuleStatusMeta(status: ModuleStatus): { label: string; className: string } {
  switch (status) {
    case 'not_started':
      return {
        label: 'Belum Dimulai',
        className: 'bg-muted text-secondary border-default',
      };
    case 'in_progress':
      return {
        label: 'Sedang Dipelajari',
        className:
          'bg-blue-50 text-accent-primary border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900',
      };
    case 'mastered':
      return {
        label: 'Mastered',
        className:
          'bg-green-50 text-state-success border-green-200 dark:bg-green-950/50 dark:text-green-400 dark:border-green-900',
      };
  }
}

export function getCompetencyWeightMeta(weight?: CompetencyWeight): {
  label: string;
  kkm: 85 | 80 | 75;
  className: string;
} {
  switch (weight) {
    case 'fundamental':
      return {
        label: 'Fundamental',
        kkm: 85,
        className:
          'bg-amber-50 text-state-warning border-amber-200 dark:bg-amber-950/50 dark:text-amber-400 dark:border-amber-900',
      };
    case 'important':
      return {
        label: 'Penting',
        kkm: 80,
        className:
          'bg-blue-50 text-accent-primary border-blue-200 dark:bg-blue-950/50 dark:text-blue-400 dark:border-blue-900',
      };
    case 'standard':
    default:
      return {
        label: 'Standar',
        kkm: 75,
        className: 'bg-muted text-secondary border-default',
      };
  }
}

export function getLessonPassingScore(lesson: Pick<LessonDoc, 'passingScore' | 'competencyWeight'>): number {
  if (typeof lesson.passingScore === 'number' && lesson.passingScore >= 50) {
    return lesson.passingScore;
  }
  return getCompetencyWeightMeta(lesson.competencyWeight).kkm;
}
