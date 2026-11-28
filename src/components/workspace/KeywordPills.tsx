import { useState } from 'react';
import { Check, Copy, ExternalLink } from 'lucide-react';

interface KeywordPillsProps {
  keywords: string[];
}

export function KeywordPills({ keywords }: KeywordPillsProps) {
  const [copiedKeyword, setCopiedKeyword] = useState<string | null>(null);

  async function handleCopy(keyword: string) {
    try {
      await navigator.clipboard.writeText(keyword);
      setCopiedKeyword(keyword);
      window.setTimeout(() => {
        setCopiedKeyword((prev) => (prev === keyword ? null : prev));
      }, 1500);
    } catch {
      // Clipboard API tidak tersedia di beberapa konteks non-HTTPS
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {keywords.map((keyword) => {
        const isCopied = copiedKeyword === keyword;
        const mdnUrl = `https://developer.mozilla.org/en-US/search?q=${encodeURIComponent(keyword)}`;
        return (
          <div
            key={keyword}
            className="inline-flex items-center rounded-md border border-default bg-muted overflow-hidden"
          >
            <button
              type="button"
              onClick={() => void handleCopy(keyword)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 font-mono text-[13px] leading-[20px] font-medium text-primary hover:bg-zinc-200/70 dark:hover:bg-zinc-700/70 transition-colors"
              title="Klik untuk menyalin istilah"
            >
              <span>{keyword}</span>
              {isCopied ? (
                <Check className="w-3 h-3 text-state-success shrink-0" />
              ) : (
                <Copy className="w-3 h-3 text-secondary shrink-0" />
              )}
            </button>
            <a
              href={mdnUrl}
              target="_blank"
              rel="noreferrer"
              className="px-2 py-1 border-l border-default text-secondary hover:text-accent-primary hover:bg-surface transition-colors"
              title={`Cari "${keyword}" di MDN Web Docs`}
              aria-label={`Cari ${keyword} di MDN`}
            >
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        );
      })}
    </div>
  );
}
