import { useEffect, useState, type ChangeEvent } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileCode2,
  History,
  Loader2,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  XCircle,
} from 'lucide-react';
import { AI_MODELS } from '../../config/ai';
import { useLessonSubmissions } from '../../hooks/useLessonSubmissions';
import { gradeSubmissionWithAI } from '../../services/aiService';
import { saveLessonSubmission } from '../../services/lessonService';
import type {
  LessonDoc,
  LessonSubmissionDoc,
  ModuleStatus,
  SubmittedCodeFile,
} from '../../types/domain';
import {
  formatLastAccessed,
  getCompetencyWeightMeta,
  getLessonPassingScore,
} from '../../utils/formatters';
import { readSubmissionFiles } from '../../utils/submissionHelpers';

interface SubmissionGraderProps {
  userId: string;
  moduleId: string;
  moduleTitle: string;
  currentModuleStatus: ModuleStatus;
  lesson: LessonDoc;
  importedFiles?: SubmittedCodeFile[] | null;
  onConsumeImportedFiles?: () => void;
}

export function SubmissionGrader({
  userId,
  moduleId,
  moduleTitle,
  currentModuleStatus,
  lesson,
  importedFiles,
  onConsumeImportedFiles,
}: SubmissionGraderProps) {
  const { submissions, loading: loadingHistory } = useLessonSubmissions(
    userId,
    moduleId,
    lesson.id,
  );

  const [stagedFiles, setStagedFiles] = useState<SubmittedCodeFile[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [selectedSubmissionId, setSelectedSubmissionId] = useState<string | null>(null);

  const kkm = getLessonPassingScore(lesson);
  const weightMeta = getCompetencyWeightMeta(lesson.competencyWeight);
  const hasPassed = Boolean(lesson.passedSubmission) || submissions.some((s) => s.passed);

  useEffect(() => {
    setStagedFiles([]);
    setError(null);
    setSelectedSubmissionId(null);
  }, [lesson.id]);

  useEffect(() => {
    if (importedFiles && importedFiles.length > 0) {
      setStagedFiles(importedFiles);
      setError(null);
      onConsumeImportedFiles?.();
    }
  }, [importedFiles, onConsumeImportedFiles]);

  async function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
    setError(null);
    const list = event.target.files ? Array.from(event.target.files) : [];
    event.target.value = '';
    if (list.length === 0) return;

    const result = await readSubmissionFiles(list);
    if (!result.valid) {
      setError(result.error);
      return;
    }

    setStagedFiles((prev) => {
      const map = new Map(prev.map((f) => [f.name, f]));
      result.files.forEach((f) => map.set(f.name, f));
      return Array.from(map.values());
    });
  }

  function handleRemoveFile(fileName: string) {
    setStagedFiles((prev) => prev.filter((f) => f.name !== fileName));
  }

  async function handleSubmitForGrading() {
    setError(null);
    if (stagedFiles.length === 0) {
      setError('Unggah minimal 1 file kode yang relevan (.html, .css, atau .js) terlebih dahulu.');
      return;
    }

    setSubmitting(true);
    try {
      const grade = await gradeSubmissionWithAI({
        moduleTitle,
        lesson,
        kkm,
        files: stagedFiles,
      });

      const saved = await saveLessonSubmission({
        userId,
        moduleId,
        lessonId: lesson.id,
        kkm,
        model: AI_MODELS.MENTOR,
        files: stagedFiles,
        grade,
        alreadyPassed: hasPassed,
        currentModuleStatus,
      });

      setSelectedSubmissionId(saved.submissionId);
    } catch (err) {
      setError((err as Error)?.message || 'Gagal menilai pengumpulan dengan AI.');
    } finally {
      setSubmitting(false);
    }
  }

  const displayedSubmission: LessonSubmissionDoc | undefined =
    submissions.find((s) => s.id === selectedSubmissionId) || submissions[0];

  return (
    <section
      id="submission-grader"
      className="bg-surface border border-default rounded-xl p-5 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[18px] font-semibold text-primary">
              Penilaian Pengumpulan Kode (AI Grader)
            </h2>
            <span
              className={`font-mono text-[11px] font-medium px-2 py-0.5 rounded-md border ${weightMeta.className}`}
            >
              Bobot {weightMeta.label} · KKM {kkm}/100
            </span>
          </div>
          <p className="text-[13px] text-secondary">
            Kirimkan file <code className="font-mono">.html</code>,{' '}
            <code className="font-mono">.css</code>, atau <code className="font-mono">.js</code>{' '}
            yang relevan untuk dinilai oleh Gemini 3.5 Flash-Lite. Tahap berikutnya hanya terbuka
            jika skor mencapai KKM ({kkm}).
          </p>
        </div>

        {hasPassed ? (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-green-50 border border-green-200 dark:bg-green-950/50 dark:border-green-900 text-state-success font-mono text-[12px] font-semibold shrink-0">
            <ShieldCheck className="w-4 h-4" />
            <span>Lulus KKM</span>
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-muted border border-default text-secondary font-mono text-[12px] font-medium shrink-0">
            <span>Belum Lulus</span>
          </span>
        )}
      </div>

      <div className="space-y-3">
        <label htmlFor="submission-code-files" className="block border border-dashed border-zinc-300 dark:border-zinc-700 hover:border-zinc-400 dark:hover:border-zinc-500 rounded-xl p-4 text-center bg-canvas cursor-pointer transition-colors">
          <input
            id="submission-code-files"
            name="submissionFiles"
            type="file"
            multiple
            accept=".html,.htm,.css,.js,.mjs"
            onChange={(e) => void handleFileInput(e)}
            disabled={submitting}
            className="sr-only"
          />
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 text-[13px]">
            <Upload className="w-4 h-4 text-accent-primary shrink-0" />
            <span className="font-medium text-primary">
              Pilih file kode relevan (.html, .css, .js)
            </span>
            <span className="font-mono text-[11px] text-secondary">
              (atau gunakan tombol "Kirim ke Penilaian" di Mini Sandbox)
            </span>
          </div>
        </label>

        {stagedFiles.length > 0 && (
          <div className="space-y-2">
            <div className="flex flex-wrap gap-2">
              {stagedFiles.map((file) => (
                <div
                  key={file.name}
                  className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md border border-default bg-muted text-[12px]"
                >
                  <FileCode2 className="w-3.5 h-3.5 text-accent-primary shrink-0" />
                  <span className="font-mono font-medium text-primary">{file.name}</span>
                  <span className="font-mono text-[11px] text-secondary">
                    ({file.content.length} chars)
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemoveFile(file.name)}
                    className="text-secondary hover:text-state-danger"
                    aria-label={`Hapus ${file.name}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmitForGrading()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-surface text-[13px] font-semibold hover:bg-zinc-800 dark:hover:bg-zinc-200 disabled:opacity-50 transition-colors"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menilai Kode dengan AI...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Kirim &amp; Nilai dengan AI</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3 rounded-md border border-red-200 bg-red-50 dark:bg-red-950/40 dark:border-red-900 text-state-danger text-[13px] flex items-start gap-2"
          >
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="whitespace-pre-line">{error}</span>
          </div>
        )}
      </div>

      {displayedSubmission && (
        <div className="rounded-xl border border-default bg-canvas p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-default">
            <div className="flex items-center gap-2.5">
              {displayedSubmission.passed ? (
                <CheckCircle2 className="w-5 h-5 text-state-success shrink-0" />
              ) : (
                <XCircle className="w-5 h-5 text-state-danger shrink-0" />
              )}
              <div>
                <p className="text-[14px] font-semibold text-primary">
                  {displayedSubmission.passed
                    ? 'Memenuhi KKM — Siap Lanjut!'
                    : 'Belum Memenuhi KKM — Perbaiki & Kirim Ulang'}
                </p>
                <p className="font-mono text-[11px] text-secondary">
                  {formatLastAccessed(displayedSubmission.createdAt)} · File:{' '}
                  {displayedSubmission.files.map((f) => f.name).join(', ')}
                </p>
              </div>
            </div>

            <div
              className={`px-3 py-1.5 rounded-md border font-mono text-[15px] font-bold ${
                displayedSubmission.passed
                  ? 'bg-green-50 border-green-200 text-state-success dark:bg-green-950/50 dark:border-green-900'
                  : 'bg-red-50 border-red-200 text-state-danger dark:bg-red-950/50 dark:border-red-900'
              }`}
            >
              {displayedSubmission.score}/100{' '}
              <span className="text-[11px] font-normal">(KKM {displayedSubmission.kkm})</span>
            </div>
          </div>

          <p className="text-[13px] leading-[21px] text-primary">{displayedSubmission.summary}</p>

          <div className="space-y-1.5">
            <p className="font-mono text-[11px] font-semibold text-secondary uppercase">
              Evaluasi Acceptance Criteria
            </p>
            <ul className="space-y-1.5">
              {displayedSubmission.criteriaEvaluation.map((item, idx) => (
                <li
                  key={`${item.criterion}-${idx}`}
                  className="flex items-start gap-2 text-[13px] leading-[19px]"
                >
                  {item.met ? (
                    <CheckCircle2 className="w-4 h-4 text-state-success shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-4 h-4 text-state-danger shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-medium text-primary">{item.criterion}:</span>{' '}
                    <span className="text-secondary">{item.note}</span>
                  </div>
                </li>
              ))}
            </ul>
          </div>

          {displayedSubmission.strengths.length > 0 && (
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold text-state-success uppercase">
                Sudah Baik
              </p>
              <ul className="list-disc list-inside text-[13px] leading-[20px] text-primary space-y-0.5">
                {displayedSubmission.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </div>
          )}

          {displayedSubmission.improvements.length > 0 && (
            <div className="space-y-1">
              <p className="font-mono text-[11px] font-semibold text-state-warning uppercase">
                Perlu Diperbaiki
              </p>
              <ul className="list-disc list-inside text-[13px] leading-[20px] text-primary space-y-0.5">
                {displayedSubmission.improvements.map((imp) => (
                  <li key={imp}>{imp}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {!loadingHistory && submissions.length > 1 && (
        <div className="border-t border-default pt-3">
          <button
            type="button"
            onClick={() => setShowHistory((prev) => !prev)}
            className="inline-flex items-center gap-1.5 text-[12px] font-semibold text-secondary hover:text-primary transition-colors"
          >
            <History className="w-3.5 h-3.5" />
            <span>Riwayat Feedback AI ({submissions.length} pengumpulan)</span>
            {showHistory ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>

          {showHistory && (
            <ul className="mt-2.5 divide-y divide-default border border-default rounded-md bg-canvas overflow-hidden">
              {submissions.map((sub) => (
                <li key={sub.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedSubmissionId(sub.id)}
                    className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-[12px] hover:bg-muted transition-colors ${
                      displayedSubmission?.id === sub.id ? 'bg-muted font-semibold' : ''
                    }`}
                  >
                    <span className="truncate text-primary">
                      {sub.files.map((f) => f.name).join(', ')} · {formatLastAccessed(sub.createdAt)}
                    </span>
                    <span
                      className={`font-mono shrink-0 ${
                        sub.passed ? 'text-state-success' : 'text-state-danger'
                      }`}
                    >
                      {sub.score}/100 ({sub.passed ? 'Lulus' : 'Belum'})
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
