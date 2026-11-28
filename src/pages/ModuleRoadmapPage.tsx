import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Clock, Lock, Trophy } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useModuleDetail } from '../hooks/useModuleDetail';
import { Navbar } from '../components/layout/Navbar';
import {
  getCategoryBadgeStyle,
  getCompetencyWeightMeta,
  getDifficultyBadgeStyle,
  getLessonPassingScore,
  getModuleStatusMeta,
} from '../utils/formatters';

export function ModuleRoadmapPage() {
  const { moduleId } = useParams();
  const { user } = useAuth();
  const { moduleData, lessons, loading, error } = useModuleDetail(user?.uid, moduleId);

  const activeLesson =
    lessons.find((lesson) => lesson.status === 'active') ||
    lessons.find((lesson) => lesson.status !== 'completed') ||
    lessons[0];

  const allLessonsCompleted =
    lessons.length > 0 && lessons.every((lesson) => lesson.status === 'completed');

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-[920px] w-full mx-auto px-4 sm:px-6 py-8 space-y-6">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-secondary hover:text-primary transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Kembali ke Dashboard</span>
        </Link>

        {loading ? (
          <div className="bg-surface border border-default rounded-xl p-6 space-y-4 animate-pulse">
            <div className="h-6 w-2/3 bg-muted rounded-md" />
            <div className="h-16 w-full bg-muted rounded-md" />
            <div className="h-32 w-full bg-muted rounded-md" />
          </div>
        ) : error || !moduleData ? (
          <div className="bg-surface border border-default rounded-xl p-8 text-center space-y-3">
            <h1 className="text-[20px] font-semibold text-primary">Modul tidak ditemukan</h1>
            <p className="text-[14px] text-secondary">
              {error || 'Modul ini mungkin telah dihapus atau Anda tidak memiliki akses.'}
            </p>
            <Link
              to="/"
              className="inline-flex items-center px-4 py-2 rounded-md bg-primary text-surface text-[13px] font-semibold"
            >
              Ke Dashboard
            </Link>
          </div>
        ) : (
          <>
            <section className="bg-surface border border-default rounded-xl p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] uppercase px-2 py-0.5 rounded-md bg-muted border border-default text-secondary">
                    {moduleData.sourceType}
                  </span>
                  <span
                    className={`text-[12px] font-medium px-2.5 py-0.5 rounded-md border ${getDifficultyBadgeStyle(
                      moduleData.difficulty,
                    )}`}
                  >
                    {moduleData.difficulty}
                  </span>
                  <span
                    className={`text-[12px] font-medium px-2.5 py-0.5 rounded-md border ${
                      getModuleStatusMeta(moduleData.status).className
                    }`}
                  >
                    {getModuleStatusMeta(moduleData.status).label}
                  </span>
                </div>

                {allLessonsCompleted ? (
                  <Link
                    to={`/modules/${moduleData.id}/final`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-state-success text-white text-[13px] font-semibold hover:bg-green-700 transition-colors"
                  >
                    <Trophy className="w-4 h-4" />
                    <span>Buka Final Integration</span>
                  </Link>
                ) : activeLesson ? (
                  <Link
                    to={`/modules/${moduleData.id}/lessons/${activeLesson.id}`}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-surface text-[13px] font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 transition-colors"
                  >
                    <span>Lanjut ke Tahap {activeLesson.order}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                ) : null}
              </div>

              <div className="space-y-2">
                <h1 className="text-[28px] leading-[36px] font-bold tracking-tight text-primary">
                  {moduleData.title}
                </h1>
                <p className="text-[15px] leading-[24px] text-secondary">
                  {moduleData.rawSummary}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {moduleData.techFocus.map((tech) => (
                  <span
                    key={tech}
                    className="font-mono text-[12px] px-2.5 py-1 rounded-md bg-muted border border-default text-primary"
                  >
                    {tech}
                  </span>
                ))}
              </div>

              <div className="pt-2 space-y-1.5">
                <div className="flex items-center justify-between text-[12px] font-mono">
                  <span className="text-secondary">
                    Progres Kurikulum: {moduleData.completedLessons}/{moduleData.totalLessons} Micro-Lessons
                  </span>
                  <span className="text-primary font-semibold">
                    {moduleData.totalLessons > 0
                      ? Math.round((moduleData.completedLessons / moduleData.totalLessons) * 100)
                      : 0}
                    %
                  </span>
                </div>
                <div className="h-[6px] w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      moduleData.status === 'mastered' ? 'bg-state-success' : 'bg-accent-primary'
                    }`}
                    style={{
                      width: `${
                        moduleData.totalLessons > 0
                          ? (moduleData.completedLessons / moduleData.totalLessons) * 100
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </div>
            </section>

            <section className="space-y-3">
              <h2 className="text-[20px] leading-[28px] font-semibold text-primary">
                Peta Urutan Micro-Lessons
              </h2>

              <div className="space-y-3">
                {lessons.map((lesson) => {
                  const isCompleted = lesson.status === 'completed';
                  const isLocked = lesson.status === 'locked';
                  const doneCriteria = lesson.acceptanceCriteria.filter((c) => c.checked).length;
                  const kkm = getLessonPassingScore(lesson);
                  const weightMeta = getCompetencyWeightMeta(lesson.competencyWeight);

                  return (
                    <div
                      key={lesson.id}
                      className={`bg-surface border rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-colors ${
                        isLocked
                          ? 'border-default opacity-80'
                          : 'border-default hover:border-zinc-400'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        {isCompleted ? (
                          <div className="w-8 h-8 rounded-full bg-state-success text-white flex items-center justify-center shrink-0 mt-0.5">
                            <Check className="w-4 h-4" />
                          </div>
                        ) : isLocked ? (
                          <div className="w-8 h-8 rounded-full bg-muted border border-default text-zinc-400 flex items-center justify-center shrink-0 mt-0.5">
                            <Lock className="w-4 h-4" />
                          </div>
                        ) : (
                          <div className="w-8 h-8 rounded-full border-2 border-accent-primary text-accent-primary font-mono text-[13px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                            {lesson.order}
                          </div>
                        )}

                        <div className="space-y-1.5 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-mono text-[12px] text-secondary">
                              Tahap {lesson.order}
                            </span>
                            <span
                              className={`font-mono text-[11px] font-medium px-2 py-0.5 rounded-md border ${getCategoryBadgeStyle(
                                lesson.category,
                              )}`}
                            >
                              {lesson.category}
                            </span>
                            <span
                              className={`font-mono text-[11px] font-medium px-2 py-0.5 rounded-md border ${weightMeta.className}`}
                            >
                              KKM {kkm}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[12px] text-secondary">
                              <Clock className="w-3.5 h-3.5" />
                              <span>{lesson.estimatedMinutes} menit</span>
                            </span>
                          </div>

                          <h3 className="text-[16px] leading-[24px] font-semibold text-primary">
                            {lesson.title}
                          </h3>

                          <p className="text-[13px] leading-[20px] text-secondary line-clamp-2">
                            {lesson.miniChallenge}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0 sm:pl-4">
                        {isLocked ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-default bg-muted text-[12px] font-mono text-secondary">
                            <Lock className="w-3.5 h-3.5" />
                            <span>Lulus Tahap Sebelumnya</span>
                          </span>
                        ) : (
                          <>
                            <span className="font-mono text-[12px] text-secondary">
                              {typeof lesson.latestScore === 'number'
                                ? `Skor ${lesson.latestScore}/100 · `
                                : ''}
                              {doneCriteria}/{lesson.acceptanceCriteria.length} kriteria
                            </span>
                            <Link
                              to={`/modules/${moduleData.id}/lessons/${lesson.id}`}
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-[13px] font-semibold transition-colors ${
                                isCompleted
                                  ? 'border border-default bg-surface text-primary hover:border-zinc-400'
                                  : 'bg-accent-primary text-white hover:bg-blue-700'
                              }`}
                            >
                              <span>{isCompleted ? 'Tinjau Ulang' : 'Buka Workspace'}</span>
                              <ArrowRight className="w-3.5 h-3.5" />
                            </Link>
                          </>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            <section className="bg-surface border border-default rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  className={`w-9 h-9 rounded-md border flex items-center justify-center shrink-0 ${
                    allLessonsCompleted
                      ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900 text-state-warning'
                      : 'bg-muted border-default text-zinc-400'
                  }`}
                >
                  <Trophy className="w-4 h-4" />
                </div>
                <div className="space-y-0.5">
                  <p className="font-mono text-[11px] font-semibold text-secondary uppercase">
                    Final Boss
                  </p>
                  <h3 className="text-[16px] font-semibold text-primary">
                    Final Integration Checklist (Modul LKS Asli)
                  </h3>
                  <p className="text-[13px] text-secondary">
                    {allLessonsCompleted
                      ? 'Semua micro-lessons selesai! Lakukan integrasi akhir proyek Anda.'
                      : 'Terbuka otomatis setelah semua micro-lessons berstatus selesai.'}
                  </p>
                </div>
              </div>

              {allLessonsCompleted ? (
                <Link
                  to={`/modules/${moduleData.id}/final`}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-md bg-primary text-surface text-[13px] font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 shrink-0 transition-colors"
                >
                  <span>Buka Checklist Akhir</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              ) : (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-muted border border-default text-[12px] font-mono text-secondary shrink-0">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Terkunci</span>
                </span>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
