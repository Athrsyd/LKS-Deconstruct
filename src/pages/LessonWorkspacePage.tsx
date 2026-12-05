import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  Code2,
  Lightbulb,
  Lock,
  PanelLeftOpen,
  TerminalSquare,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useModuleDetail } from '../hooks/useModuleDetail';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import {
  completeLessonAndUnlockNext,
  saveLessonNotes,
  updateAcceptanceCriteria,
} from '../services/lessonService';
import { updateFinalChecklist } from '../services/moduleService';
import type { SubmittedCodeFile } from '../types/domain';
import { ThemeToggle } from '../components/layout/ThemeToggle';
import { LessonStepper } from '../components/workspace/LessonStepper';
import { KeywordPills } from '../components/workspace/KeywordPills';
import { AcceptanceChecklist } from '../components/workspace/AcceptanceChecklist';
import { PersonalNotes } from '../components/workspace/PersonalNotes';
import { FinalChecklistView } from '../components/workspace/FinalChecklistView';
import { SocraticDrawer } from '../components/workspace/SocraticDrawer';
import { MiniSandbox } from '../components/workspace/MiniSandbox';
import { SubmissionGrader } from '../components/workspace/SubmissionGrader';
import {
  getCategoryBadgeStyle,
  getCompetencyWeightMeta,
  getLessonPassingScore,
} from '../utils/formatters';
import type { SandboxCode } from '../utils/sandboxBuilder';

interface LessonWorkspacePageProps {
  mode: 'lesson' | 'final';
}

export function LessonWorkspacePage({ mode }: LessonWorkspacePageProps) {
  const { moduleId, lessonId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isOnline = useOnlineStatus();
  const { moduleData, lessons, loading, error } = useModuleDetail(user?.uid, moduleId);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileStepperOpen, setMobileStepperOpen] = useState(false);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [importedSubmissionFiles, setImportedSubmissionFiles] =
    useState<SubmittedCodeFile[] | null>(null);
  const [completing, setCompleting] = useState(false);

  const currentLesson =
    mode === 'lesson' ? lessons.find((item) => item.id === lessonId) || null : null;

  const allLessonsCompleted =
    lessons.length > 0 && lessons.every((lesson) => lesson.status === 'completed');

  const allCriteriaChecked =
    Boolean(currentLesson) &&
    currentLesson!.acceptanceCriteria.length > 0 &&
    currentLesson!.acceptanceCriteria.every((item) => item.checked);

  const hasPassedSubmission = Boolean(currentLesson?.passedSubmission);
  const canCompleteLesson = allCriteriaChecked && hasPassedSubmission;

  const handleSaveNotes = useCallback(
    async (notes: string) => {
      if (!user || !moduleData || !currentLesson) return;
      await saveLessonNotes({
        userId: user.uid,
        moduleId: moduleData.id,
        lessonId: currentLesson.id,
        userNotes: notes,
      });
    },
    [user, moduleData, currentLesson],
  );

  async function handleToggleCriterion(criterionId: string) {
    if (!user || !moduleData || !currentLesson) return;
    const nextCriteria = currentLesson.acceptanceCriteria.map((item) =>
      item.id === criterionId ? { ...item, checked: !item.checked } : item,
    );

    await updateAcceptanceCriteria({
      userId: user.uid,
      moduleId: moduleData.id,
      lessonId: currentLesson.id,
      acceptanceCriteria: nextCriteria,
      currentModuleStatus: moduleData.status,
    });
  }

  async function handleCompleteLesson() {
    if (!user || !moduleData || !currentLesson || !canCompleteLesson) return;
    setCompleting(true);
    try {
      const { unlockedLessonId } = await completeLessonAndUnlockNext({
        userId: user.uid,
        moduleId: moduleData.id,
        lessons,
        currentLessonId: currentLesson.id,
        currentModuleStatus: moduleData.status,
      });

      if (unlockedLessonId) {
        navigate(`/modules/${moduleData.id}/lessons/${unlockedLessonId}`);
      } else {
        const remainingIncomplete = lessons.find(
          (l) => l.id !== currentLesson.id && l.status !== 'completed',
        );
        if (remainingIncomplete) {
          navigate(`/modules/${moduleData.id}/lessons/${remainingIncomplete.id}`);
        } else {
          navigate(`/modules/${moduleData.id}/final`);
        }
      }
    } finally {
      setCompleting(false);
    }
  }

  function handleSendSandboxToSubmission(sandboxCode: SandboxCode) {
    const files: SubmittedCodeFile[] = [];
    if (sandboxCode.html.trim()) {
      files.push({ name: 'index.html', language: 'html', content: sandboxCode.html });
    }
    if (sandboxCode.css.trim()) {
      files.push({ name: 'styles.css', language: 'css', content: sandboxCode.css });
    }
    if (sandboxCode.js.trim()) {
      files.push({ name: 'script.js', language: 'js', content: sandboxCode.js });
    }
    setImportedSubmissionFiles(files);
    document.getElementById('submission-grader')?.scrollIntoView({ behavior: 'smooth' });
  }

  async function handleToggleFinalItem(itemId: string) {
    if (!user || !moduleData) return;
    const nextChecklist = (moduleData.finalChecklist || []).map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item,
    );
    await updateFinalChecklist({
      userId: user.uid,
      moduleId: moduleData.id,
      finalChecklist: nextChecklist,
      allLessonsCompleted,
    });
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="bg-surface border border-default rounded-xl px-6 py-4 text-[14px] text-secondary">
          Memuat ruang kerja belajar...
        </div>
      </div>
    );
  }

  if (error || !moduleData) {
    return (
      <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
        <div className="bg-surface border border-default rounded-xl p-8 max-w-[440px] text-center space-y-3">
          <h1 className="text-[20px] font-semibold text-primary">Workspace Tidak Ditemukan</h1>
          <p className="text-[14px] text-secondary">{error || 'Data modul tidak tersedia.'}</p>
          <Link
            to="/"
            className="inline-flex items-center px-4 py-2 rounded-md bg-primary text-surface text-[13px] font-semibold"
          >
            Kembali ke Dashboard
          </Link>
        </div>
      </div>
    );
  }

  const lessonKkm = currentLesson ? getLessonPassingScore(currentLesson) : 75;
  const lessonWeightMeta = currentLesson
    ? getCompetencyWeightMeta(currentLesson.competencyWeight)
    : null;

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="sticky top-0 z-30 h-14 shrink-0 bg-surface border-b border-default px-4 flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => setMobileStepperOpen(true)}
            className="lg:hidden p-1.5 rounded-md border border-default text-secondary hover:text-primary"
            aria-label="Buka daftar lesson"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>

          {!sidebarOpen && (
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="hidden lg:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-default text-[12px] font-medium text-secondary hover:text-primary hover:border-zinc-400 transition-colors"
            >
              <PanelLeftOpen className="w-4 h-4" />
              <span>Lessons</span>
            </button>
          )}

          <Link
            to={`/modules/${moduleData.id}`}
            className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-primary hover:text-accent-primary truncate transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">{moduleData.title}</span>
          </Link>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`hidden md:inline-flex items-center gap-1 px-2 py-1 rounded-md border text-[11px] font-mono ${
              isOnline
                ? 'bg-muted border-default text-secondary'
                : 'bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-900 text-state-warning'
            }`}
          >
            {isOnline ? <Wifi className="w-3 h-3" /> : <WifiOff className="w-3 h-3" />}
            <span>{isOnline ? 'Synced' : 'Offline'}</span>
          </span>

          <ThemeToggle />

          {mode === 'lesson' && currentLesson && currentLesson.status !== 'locked' && (
            <>
              <button
                type="button"
                onClick={() => setSandboxOpen((prev) => !prev)}
                aria-expanded={sandboxOpen}
                aria-label={sandboxOpen ? 'Tutup Mini Sandbox' : 'Buka Mini Sandbox'}
                title={sandboxOpen ? 'Tutup Mini Sandbox' : 'Buka Mini Sandbox'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[13px] font-semibold transition-colors ${
                  sandboxOpen
                    ? 'bg-blue-50 dark:bg-blue-950/50 border-blue-300 dark:border-blue-800 text-accent-primary'
                    : 'bg-surface border-default text-primary hover:border-zinc-400'
                }`}
              >
                <Code2 className="w-4 h-4 text-accent-primary" />
                <span className="hidden sm:inline">Mini Sandbox</span>
              </button>

              <button
                type="button"
                onClick={() => setMentorOpen((prev) => !prev)}
                aria-expanded={mentorOpen}
                aria-label={mentorOpen ? 'Tutup Socratic Mentor' : 'Buka Socratic Mentor'}
                title={mentorOpen ? 'Tutup Socratic Mentor' : 'Buka Socratic Mentor'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-[13px] font-semibold transition-colors ${
                  mentorOpen
                    ? 'bg-amber-50 dark:bg-amber-950/50 border-amber-300 dark:border-amber-900 text-state-warning'
                    : 'bg-surface border-default text-primary hover:border-zinc-400'
                }`}
              >
                <Lightbulb className="w-4 h-4 text-state-warning" />
                <span className="hidden sm:inline">
                  {mentorOpen ? 'Tutup Mentor' : 'Socratic Mentor'}
                </span>
              </button>
            </>
          )}
        </div>
      </header>

      <div className="flex-1 flex min-h-0 relative">
        {sidebarOpen && (
          <aside className="hidden lg:block w-[280px] shrink-0 border-r border-default lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)]">
            <LessonStepper
              moduleData={moduleData}
              lessons={lessons}
              activeLessonId={currentLesson?.id}
              isFinalView={mode === 'final'}
              onCollapse={() => setSidebarOpen(false)}
            />
          </aside>
        )}

        {mobileStepperOpen && (
          <div className="fixed inset-0 z-40 lg:hidden flex">
            <div className="w-[280px] max-w-[85vw] h-full border-r border-default bg-surface z-10">
              <LessonStepper
                moduleData={moduleData}
                lessons={lessons}
                activeLessonId={currentLesson?.id}
                isFinalView={mode === 'final'}
                onCollapse={() => setMobileStepperOpen(false)}
                onNavigate={() => setMobileStepperOpen(false)}
              />
            </div>
            <button
              type="button"
              className="flex-1 bg-zinc-900/40"
              onClick={() => setMobileStepperOpen(false)}
              aria-label="Tutup navigasi lesson"
            />
          </div>
        )}

        <main className="flex-1 min-w-0 px-4 sm:px-8 py-8">
          <div className="max-w-[760px] mx-auto space-y-8">
            {mode === 'final' ? (
              <FinalChecklistView
                moduleData={moduleData}
                allLessonsCompleted={allLessonsCompleted}
                onToggleItem={(itemId) => void handleToggleFinalItem(itemId)}
              />
            ) : !currentLesson ? (
              <div className="bg-surface border border-default rounded-xl p-8 text-center space-y-3">
                <h1 className="text-[20px] font-semibold text-primary">Lesson tidak ditemukan</h1>
                <Link
                  to={`/modules/${moduleData.id}`}
                  className="inline-flex items-center px-4 py-2 rounded-md bg-primary text-surface text-[13px] font-semibold"
                >
                  Kembali ke Roadmap
                </Link>
              </div>
            ) : currentLesson.status === 'locked' ? (
              <div className="bg-surface border border-default rounded-xl p-8 text-center space-y-4">
                <div className="w-11 h-11 rounded-full bg-muted border border-default text-secondary flex items-center justify-center mx-auto">
                  <Lock className="w-5 h-5" />
                </div>
                <div className="space-y-1.5">
                  <h1 className="text-[20px] font-semibold text-primary">
                    Tahap {currentLesson.order}: {currentLesson.title} Masih Terkunci
                  </h1>
                  <p className="text-[14px] text-secondary max-w-[460px] mx-auto">
                    Kumpulkan file HTML/CSS/JS Anda dan raih nilai minimal KKM pada tahap
                    sebelumnya untuk membuka pelajaran ini.
                  </p>
                </div>
                <div className="pt-1">
                  <Link
                    to={`/modules/${moduleData.id}`}
                    className="inline-flex items-center px-4 py-2 rounded-md bg-primary text-surface text-[13px] font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200"
                  >
                    Kembali ke Roadmap
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <header className="space-y-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`font-mono text-[12px] font-medium px-2.5 py-0.5 rounded-md border ${getCategoryBadgeStyle(
                        currentLesson.category,
                      )}`}
                    >
                      {currentLesson.category}
                    </span>
                    {lessonWeightMeta && (
                      <span
                        className={`font-mono text-[12px] font-medium px-2.5 py-0.5 rounded-md border ${lessonWeightMeta.className}`}
                      >
                        {lessonWeightMeta.label} · KKM {lessonKkm}
                      </span>
                    )}
                    <span className="font-mono text-[12px] text-secondary">
                      Tahap {currentLesson.order} dari {lessons.length}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[12px] font-mono text-secondary">
                      <Clock className="w-3.5 h-3.5" />
                      <span>~{currentLesson.estimatedMinutes} menit</span>
                    </span>
                    {currentLesson.status === 'completed' && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-green-50 dark:bg-green-950/50 border border-green-200 dark:border-green-900 text-state-success font-mono text-[11px] font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Selesai</span>
                      </span>
                    )}
                  </div>

                  <h1 className="text-[28px] leading-[36px] font-bold tracking-tight text-primary">
                    {currentLesson.title}
                  </h1>
                </header>

                <section className="space-y-3">
                  <h2 className="text-[20px] leading-[28px] font-semibold text-primary">
                    Konsep Fundamental
                  </h2>
                  <p className="text-[15px] leading-[24px] text-primary whitespace-pre-line">
                    {currentLesson.conceptOverview}
                  </p>
                </section>

                <section className="space-y-2.5">
                  <h2 className="text-[16px] leading-[24px] font-semibold text-primary">
                    Properti &amp; API Kunci (Klik untuk Salin / Cari di MDN)
                  </h2>
                  <KeywordPills keywords={currentLesson.keyKeywords || []} />
                </section>

                <section className="bg-surface border border-default rounded-xl p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-accent-primary">
                      <TerminalSquare className="w-4 h-4" />
                      <h2 className="text-[16px] font-semibold text-primary">
                        Mini-Challenge (Kerjakan di VS Code Lokal atau Mini Sandbox)
                      </h2>
                    </div>
                  </div>
                  <p className="text-[15px] leading-[24px] text-primary whitespace-pre-line">
                    {currentLesson.miniChallenge}
                  </p>
                </section>

                {sandboxOpen && user && (
                  <MiniSandbox
                    storageKey={`lks-sandbox:${user.uid}:${moduleData.id}:${currentLesson.id}`}
                    onSendToSubmission={handleSendSandboxToSubmission}
                  />
                )}

                <section className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <h2 className="text-[20px] leading-[28px] font-semibold text-primary">
                      Acceptance Criteria Checklist
                    </h2>
                    <span className="font-mono text-[12px] text-secondary">
                      {currentLesson.acceptanceCriteria.filter((c) => c.checked).length}/
                      {currentLesson.acceptanceCriteria.length} terpenuhi
                    </span>
                  </div>

                  <AcceptanceChecklist
                    criteria={currentLesson.acceptanceCriteria}
                    onToggle={(criterionId) => void handleToggleCriterion(criterionId)}
                  />
                </section>

                {user && (
                  <SubmissionGrader
                    userId={user.uid}
                    moduleId={moduleData.id}
                    moduleTitle={moduleData.title}
                    currentModuleStatus={moduleData.status}
                    lesson={currentLesson}
                    importedFiles={importedSubmissionFiles}
                    onConsumeImportedFiles={() => setImportedSubmissionFiles(null)}
                  />
                )}

                <div className="p-4 rounded-xl border border-default bg-surface flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-[13px] text-secondary">
                    {canCompleteLesson
                      ? 'Acceptance criteria & nilai KKM terpenuhi. Lanjutkan untuk membuka tahap berikutnya.'
                      : !hasPassedSubmission
                        ? `Wajib lulus penilaian AI (minimal ${lessonKkm}/100) untuk membuka tahap berikutnya.`
                        : 'Centang semua acceptance criteria untuk melanjutkan.'}
                  </p>

                  <button
                    type="button"
                    disabled={!canCompleteLesson || completing}
                    onClick={() => void handleCompleteLesson()}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-md bg-state-success text-white text-[13px] font-semibold hover:bg-green-700 disabled:bg-zinc-200 dark:disabled:bg-zinc-800 disabled:text-zinc-500 transition-colors shrink-0"
                  >
                    <span>
                      {completing
                        ? 'Menyimpan...'
                        : currentLesson.status === 'completed'
                          ? 'Lanjut ke Tahap Berikutnya'
                          : 'Selesaikan Pelajaran'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

                <PersonalNotes
                  lessonId={currentLesson.id}
                  initialNotes={currentLesson.userNotes || ''}
                  onSave={handleSaveNotes}
                />
              </>
            )}
          </div>
        </main>

        {mentorOpen && user && (
          <div className="fixed inset-y-14 right-0 left-0 sm:left-auto z-30 lg:sticky lg:top-14 lg:inset-auto h-[calc(100vh-3.5rem)]">
            <SocraticDrawer
              isOpen={mentorOpen}
              userId={user.uid}
              moduleId={moduleData.id}
              moduleTitle={moduleData.title}
              lesson={currentLesson}
              onClose={() => setMentorOpen(false)}
            />
          </div>
        )}
      </div>
    </div>
  );
}
