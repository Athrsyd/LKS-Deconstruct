import { useState } from 'react';
import { Check, Code2, Copy } from 'lucide-react';
import type { AiGeneratedCodeSnippet } from '../../types/domain';
import { tokenizeCode } from '../../utils/codeHighlight';

interface AiCodeSnippetsProps {
  snippets: AiGeneratedCodeSnippet[];
  title?: string;
}

const LANGUAGE_BADGE_CLASS: Record<AiGeneratedCodeSnippet['language'], string> = {
  html: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  css: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  js: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
};

export function AiCodeSnippets({
  snippets,
  title = 'Source Code Versi AI',
}: AiCodeSnippetsProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  if (snippets.length === 0) return null;

  async function handleCopy(code: string, index: number) {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedIndex(index);
      window.setTimeout(() => {
        setCopiedIndex((prev) => (prev === index ? null : prev));
      }, 1800);
    } catch {
      // Abaikan jika izin clipboard tidak tersedia
    }
  }

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-1.5">
        <Code2 className="w-3.5 h-3.5 text-accent-primary shrink-0" />
        <p className="font-mono text-[11px] font-semibold text-accent-primary uppercase">
          {title}
        </p>
      </div>

      <div className="space-y-2.5">
        {snippets.map((snippet, idx) => {
          const isCopied = copiedIndex === idx;
          const tokens = tokenizeCode(snippet.code, snippet.language);

          return (
            <div
              key={`${snippet.label}-${snippet.language}-${idx}`}
              className="rounded-lg border border-zinc-800 bg-zinc-950 overflow-hidden"
            >
              <div className="px-3 py-1.5 border-b border-zinc-800 bg-zinc-900 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className={`font-mono text-[10px] font-semibold uppercase px-1.5 py-0.5 rounded border shrink-0 ${LANGUAGE_BADGE_CLASS[snippet.language]}`}
                  >
                    {snippet.language}
                  </span>
                  <span className="font-mono text-[11px] font-medium text-zinc-200 truncate">
                    {snippet.label}
                  </span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopy(snippet.code, idx)}
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 hover:border-zinc-600 text-[11px] font-medium text-zinc-200 shrink-0 transition-colors"
                  aria-label={`Salin kode ${snippet.label}`}
                >
                  {isCopied ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Salin</span>
                    </>
                  )}
                </button>
              </div>

              <pre
                data-code-theme="always-dark"
                className="p-3.5 overflow-x-auto font-mono text-[12px] leading-[19px] bg-zinc-950 text-zinc-100"
              >
                <code>
                  {tokens.map((token, tIdx) => (
                    <span key={tIdx} className={token.className}>
                      {token.text}
                    </span>
                  ))}
                </code>
              </pre>
            </div>
          );
        })}
      </div>
    </div>
  );
}
