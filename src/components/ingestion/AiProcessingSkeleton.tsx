import { useEffect, useState } from 'react';
import { Check, Loader2 } from 'lucide-react';

const PROCESSING_STAGES = [
  'Membaca spesifikasi soal LKS...',
  'Memetakan konsep fundamental HTML, CSS & JS...',
  'Menyusun micro-lessons & acceptance criteria...',
];

export function AiProcessingSkeleton() {
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev < PROCESSING_STAGES.length - 1 ? prev + 1 : prev));
    }, 2800);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div className="py-6 space-y-6">
      <div className="p-4 rounded-xl border border-default bg-muted space-y-3">
        <div className="flex items-center gap-2.5 text-primary font-semibold text-[14px]">
          <Loader2 className="w-4 h-4 text-accent-primary animate-spin shrink-0" />
          <span>{PROCESSING_STAGES[stageIndex]}</span>
        </div>

        <div className="space-y-2 pl-6">
          {PROCESSING_STAGES.map((label, idx) => {
            const isDone = idx < stageIndex;
            const isCurrent = idx === stageIndex;
            return (
              <div
                key={label}
                className={`flex items-center gap-2 text-[12px] font-mono ${
                  isDone
                    ? 'text-state-success'
                    : isCurrent
                      ? 'text-accent-primary font-medium'
                      : 'text-zinc-400'
                }`}
              >
                {isDone ? (
                  <Check className="w-3.5 h-3.5 shrink-0" />
                ) : (
                  <span className="w-3.5 text-center">{isCurrent ? '›' : '·'}</span>
                )}
                <span>{label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="space-y-3 animate-pulse" aria-hidden="true">
        <div className="h-4 bg-muted rounded-md w-2/3" />
        <div className="h-3 bg-muted rounded-md w-full" />
        <div className="h-3 bg-muted rounded-md w-5/6" />
        <div className="grid grid-cols-2 gap-3 pt-2">
          <div className="h-16 bg-muted rounded-xl border border-default" />
          <div className="h-16 bg-muted rounded-xl border border-default" />
        </div>
      </div>

      <p className="text-[12px] text-secondary text-center">
        Estimasi proses AI 5–15 detik. Harap jangan menutup jendela ini.
      </p>
    </div>
  );
}
