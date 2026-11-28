import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Code2,
  HelpCircle,
  Lightbulb,
  Loader2,
  RefreshCw,
  Sparkles,
  X,
} from 'lucide-react';
import { MAX_REVIEW_CODE_CHARS, MAX_SOCRATIC_QUESTION_CHARS } from '../../config/ai';
import { generateSocraticHint, reviewUserCode } from '../../services/aiService';
import { saveLessonHint } from '../../services/lessonService';
import type { CodeReviewResult, HintLevel, LessonDoc } from '../../types/domain';

interface SocraticDrawerProps {
  isOpen: boolean;
  userId: string;
  moduleId: string;
  moduleTitle: string;
  lesson: LessonDoc | null;
  onClose: () => void;
}

type MentorTab = 'hint' | 'review';

const HINT_TIERS: Array<{
  level: HintLevel;
  title: string;
  subtitle: string;
}> = [
  {
    level: 1,
    title: 'Level 1 · Clue Konsep',
    subtitle: 'Arah konsep fundamental & nama API/properti MDN',
  },
  {
    level: 2,
    title: 'Level 2 · Clue Pseudocode',
    subtitle: 'Urutan langkah logika tanpa sintaks kode jadi',
  },
  {
    level: 3,
    title: 'Level 3 · Clue Spesifik',
    subtitle: 'Petunjuk titik rawan & edge case acceptance criteria',
  },
];

export function SocraticDrawer({
  isOpen,
  userId,
  moduleId,
  moduleTitle,
  lesson,
  onClose,
}: SocraticDrawerProps) {
  const [activeTab, setActiveTab] = useState<MentorTab>('hint');
  const [userQuestion, setUserQuestion] = useState('');
  const [loadingLevel, setLoadingLevel] = useState<HintLevel | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);

  const [codeSnippet, setCodeSnippet] = useState('');
  const [reviewing, setReviewing] = useState(false);
  const [reviewResult, setReviewResult] = useState<CodeReviewResult | null>(null);
  const [reviewError, setReviewError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleRequestHint(level: HintLevel) {
    if (!lesson) return;
    setHintError(null);
    setLoadingLevel(level);
    try {
      const content = await generateSocraticHint({
        moduleTitle,
        lesson,
        level,
        userQuestion,
      });
      await saveLessonHint({
        userId,
        moduleId,
        lessonId: lesson.id,
        existingHints: lesson.savedHints || [],
        level,
        content,
      });
    } catch (err) {
      setHintError((err as Error)?.message || 'Gagal meminta clue dari Mentor AI.');
    } finally {
      setLoadingLevel(null);
    }
  }

  async function handleReviewSubmit(event: FormEvent) {
    event.preventDefault();
    if (!lesson) return;
    setReviewError(null);

    if (codeSnippet.trim().length < 10) {
      setReviewError('Tempel potongan kode minimal 10 karakter agar dapat dievaluasi.');
      return;
    }

    setReviewing(true);
    try {
      const result = await reviewUserCode({
        moduleTitle,
        lesson,
        code: codeSnippet,
      });
      setReviewResult(result);
    } catch (err) {
      setReviewError((err as Error)?.message || 'Gagal melakukan review kode.');
    } finally {
      setReviewing(false);
    }
  }

  return (
    <aside
      className="w-full sm:w-[360px] shrink-0 bg-surface border-l border-default flex flex-col h-full"
      aria-label="Socratic Mentor Assistant"
    >
      <div className="px-4 py-3.5 border-b border-default flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-md bg-amber-50 border border-amber-200 text-state-warning flex items-center justify-center">
            <Lightbulb className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[14px] font-semibold text-primary">Socratic Mentor</h2>
            <p className="font-mono text-[11px] text-secondary">Tanpa bocoran kode jadi</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="p-1.5 rounded-md border border-default text-secondary hover:text-primary hover:border-zinc-400 transition-colors"
          aria-label="Tutup panel mentor"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {!lesson ? (
        <div className="p-5 text-[13px] text-secondary">
          Pilih salah satu micro-lesson terlebih dahulu untuk meminta clue atau review kode.
        </div>
      ) : (
        <>
          <div className="px-4 pt-3">
            <div className="flex rounded-md bg-muted p-1 border border-default">
              <button
                type="button"
                onClick={() => setActiveTab('hint')}
                className={`flex-1 py-1.5 px-2.5 rounded-[5px] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  activeTab === 'hint'
                    ? 'bg-surface text-primary border border-default'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <HelpCircle className="w-3.5 h-3.5" />
                <span>Minta Clue</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('review')}
                className={`flex-1 py-1.5 px-2.5 rounded-[5px] text-[12px] font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                  activeTab === 'review'
                    ? 'bg-surface text-primary border border-default'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                <Code2 className="w-3.5 h-3.5" />
                <span>Review Kodeku</span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {activeTab === 'hint' ? (
              <>
                <div className="space-y-1.5">
                  <label
                    htmlFor="socratic-question"
                    className="block text-[12px] font-medium text-primary"
                  >
                    Bagian mana yang membuat Anda bingung? (Opsional)
                  </label>
                  <textarea
                    id="socratic-question"
                    rows={2}
                    maxLength={MAX_SOCRATIC_QUESTION_CHARS}
                    value={userQuestion}
                    onChange={(e) => setUserQuestion(e.target.value)}
                    placeholder="Contoh: Kenapa event klik tombol di dalam list dinamis tidak jalan?"
                    className="w-full px-3 py-2 rounded-md border border-default bg-canvas text-[13px] text-primary placeholder:text-zinc-400 focus:outline-none focus:bg-surface focus:border-accent-primary focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                {hintError && (
                  <div
                    role="alert"
                    className="p-3 rounded-md border border-red-200 bg-red-50 text-state-danger text-[12px] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="whitespace-pre-line">{hintError}</span>
                  </div>
                )}

                <div className="space-y-2.5">
                  {HINT_TIERS.map((tier) => {
                    const saved = (lesson.savedHints || []).find((h) => h.level === tier.level);
                    const isLoading = loadingLevel === tier.level;

                    return (
                      <div
                        key={tier.level}
                        className="rounded-xl border border-default bg-surface p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-[13px] font-semibold text-primary">{tier.title}</p>
                            <p className="text-[12px] text-secondary">{tier.subtitle}</p>
                          </div>
                          <button
                            type="button"
                            disabled={loadingLevel !== null}
                            onClick={() => void handleRequestHint(tier.level)}
                            className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-default bg-muted hover:border-zinc-400 text-[12px] font-semibold text-primary disabled:opacity-50 transition-colors"
                          >
                            {isLoading ? (
                              <>
                                <Loader2 className="w-3 h-3 animate-spin" />
                                <span>Memuat</span>
                              </>
                            ) : saved ? (
                              <>
                                <RefreshCw className="w-3 h-3" />
                                <span>Perbarui</span>
                              </>
                            ) : (
                              <>
                                <Sparkles className="w-3 h-3 text-state-warning" />
                                <span>Buka Clue</span>
                              </>
                            )}
                          </button>
                        </div>

                        {saved && (
                          <div className="p-3 rounded-md bg-amber-50/70 border border-amber-200 text-[13px] leading-[20px] text-primary whitespace-pre-line">
                            {saved.content}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label
                    htmlFor="code-review-input"
                    className="block text-[12px] font-medium text-primary"
                  >
                    Tempel potongan HTML / CSS / JS Anda
                  </label>
                  <textarea
                    id="code-review-input"
                    rows={9}
                    maxLength={MAX_REVIEW_CODE_CHARS}
                    value={codeSnippet}
                    onChange={(e) => setCodeSnippet(e.target.value)}
                    placeholder="// Tempel kode dari VS Code Anda di sini untuk dicek logikanya..."
                    spellCheck={false}
                    className="w-full px-3 py-2.5 rounded-md border border-default bg-canvas font-mono text-[12px] leading-[18px] text-primary placeholder:text-zinc-400 focus:outline-none focus:bg-surface focus:border-accent-primary focus:ring-2 focus:ring-blue-100"
                  />
                </div>

                <button
                  type="submit"
                  disabled={reviewing}
                  className="w-full py-2 px-3.5 rounded-md bg-primary text-surface text-[13px] font-semibold hover:bg-zinc-800 disabled:opacity-50 inline-flex items-center justify-center gap-2 transition-colors"
                >
                  {reviewing ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mengevaluasi Logika...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      <span>Evaluasi Kodeku</span>
                    </>
                  )}
                </button>

                {reviewError && (
                  <div
                    role="alert"
                    className="p-3 rounded-md border border-red-200 bg-red-50 text-state-danger text-[12px] flex items-start gap-2"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span className="whitespace-pre-line">{reviewError}</span>
                  </div>
                )}

                {reviewResult && (
                  <div className="rounded-xl border border-default bg-canvas p-4 space-y-3">
                    <div className="space-y-1">
                      <p className="font-mono text-[11px] font-semibold text-secondary uppercase">
                        Ringkasan Evaluasi
                      </p>
                      <p className="text-[13px] leading-[20px] text-primary">
                        {reviewResult.summary}
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-mono text-[11px] font-semibold text-state-success uppercase">
                        Sudah Tepat
                      </p>
                      <ul className="space-y-1">
                        {reviewResult.strengths.map((item) => (
                          <li
                            key={item}
                            className="flex items-start gap-2 text-[13px] leading-[20px] text-primary"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-state-success shrink-0 mt-1" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-1.5">
                      <p className="font-mono text-[11px] font-semibold text-state-warning uppercase">
                        Perlu Dicek Ulang
                      </p>
                      <ul className="space-y-1 list-disc list-inside text-[13px] leading-[20px] text-primary">
                        {reviewResult.improvements.map((item) => (
                          <li key={item}>{item}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 rounded-md bg-amber-50 border border-amber-200 space-y-1">
                      <p className="font-mono text-[11px] font-semibold text-state-warning uppercase">
                        Pertanyaan Pemantik
                      </p>
                      <p className="text-[13px] leading-[20px] text-primary">
                        {reviewResult.guidingQuestion}
                      </p>
                    </div>
                  </div>
                )}
              </form>
            )}
          </div>
        </>
      )}
    </aside>
  );
}
