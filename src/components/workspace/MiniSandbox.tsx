import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Play, RotateCcw, Send, Terminal, Trash2 } from 'lucide-react';
import {
  buildSandboxSrcDoc,
  DEFAULT_SANDBOX_CODE,
  type SandboxCode,
  type SandboxConsoleEntry,
} from '../../utils/sandboxBuilder';

interface MiniSandboxProps {
  storageKey: string;
  onSendToSubmission?: (code: SandboxCode) => void;
}

type CodeTab = 'html' | 'css' | 'js';

function loadSandboxDraft(storageKey: string): SandboxCode {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return DEFAULT_SANDBOX_CODE;
    const parsed = JSON.parse(raw) as Partial<SandboxCode>;
    return {
      html: typeof parsed.html === 'string' ? parsed.html : DEFAULT_SANDBOX_CODE.html,
      css: typeof parsed.css === 'string' ? parsed.css : DEFAULT_SANDBOX_CODE.css,
      js: typeof parsed.js === 'string' ? parsed.js : DEFAULT_SANDBOX_CODE.js,
    };
  } catch {
    return DEFAULT_SANDBOX_CODE;
  }
}

export function MiniSandbox({ storageKey, onSendToSubmission }: MiniSandboxProps) {
  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const [activeTab, setActiveTab] = useState<CodeTab>('html');
  const [code, setCode] = useState<SandboxCode>(() => loadSandboxDraft(storageKey));
  const [autoRun, setAutoRun] = useState(true);
  const [srcDoc, setSrcDoc] = useState(() => buildSandboxSrcDoc(loadSandboxDraft(storageKey)));
  const [runNonce, setRunNonce] = useState(0);
  const [logs, setLogs] = useState<SandboxConsoleEntry[]>([]);

  useEffect(() => {
    const loaded = loadSandboxDraft(storageKey);
    setCode(loaded);
    setSrcDoc(buildSandboxSrcDoc(loaded));
    setLogs([]);
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(code));
    } catch {
      // Abaikan jika storage penuh
    }
  }, [storageKey, code]);

  useEffect(() => {
    if (!autoRun) return;
    const timer = window.setTimeout(() => {
      setLogs([]);
      setSrcDoc(buildSandboxSrcDoc(code));
      setRunNonce((n) => n + 1);
    }, 450);
    return () => window.clearTimeout(timer);
  }, [code, autoRun]);

  useEffect(() => {
    function handleMessage(event: MessageEvent) {
      if (!iframeRef.current || event.source !== iframeRef.current.contentWindow) {
        return;
      }
      const data = event.data as { source?: string; level?: string; message?: string } | null;
      if (!data || data.source !== 'lks-sandbox' || typeof data.message !== 'string') {
        return;
      }
      const level =
        data.level === 'warn' || data.level === 'error' ? data.level : ('log' as const);
      setLogs((prev) => [
        ...prev.slice(-49),
        { id: `${Date.now()}-${Math.random()}`, level, message: data.message! },
      ]);
    }
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  function handleRunNow() {
    setLogs([]);
    setSrcDoc(buildSandboxSrcDoc(code));
    setRunNonce((n) => n + 1);
  }

  function handleReset() {
    setCode(DEFAULT_SANDBOX_CODE);
    setLogs([]);
    setSrcDoc(buildSandboxSrcDoc(DEFAULT_SANDBOX_CODE));
    setRunNonce((n) => n + 1);
  }

  function handleEditorKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Tab') {
      event.preventDefault();
      const target = event.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const current = code[activeTab];
      const nextValue = `${current.slice(0, start)}  ${current.slice(end)}`;
      setCode((prev) => ({ ...prev, [activeTab]: nextValue }));
      window.requestAnimationFrame(() => {
        target.selectionStart = target.selectionEnd = start + 2;
      });
    }
  }

  return (
    <section className="bg-surface border border-default rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-default flex flex-wrap items-center justify-between gap-2 bg-canvas">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-accent-primary" />
          <h3 className="text-[14px] font-semibold text-primary">Mini Live Preview (Sandbox)</h3>
          <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-md bg-muted border border-default text-secondary">
            Draft lokal
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label htmlFor="sandbox-autorun" className="inline-flex items-center gap-1.5 text-[12px] text-secondary cursor-pointer">
            <input
              id="sandbox-autorun"
              name="sandboxAutoRun"
              type="checkbox"
              checked={autoRun}
              onChange={(e) => setAutoRun(e.target.checked)}
              className="rounded border-default accent-accent-primary"
            />
            <span>Auto-run</span>
          </label>

          <button
            type="button"
            onClick={handleRunNow}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-default bg-surface hover:border-zinc-400 text-[12px] font-semibold text-primary transition-colors"
          >
            <Play className="w-3 h-3" />
            <span>Jalankan</span>
          </button>

          <button
            type="button"
            onClick={handleReset}
            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-default bg-surface hover:border-zinc-400 text-[12px] font-medium text-secondary hover:text-primary transition-colors"
            title="Reset ke template awal"
          >
            <RotateCcw className="w-3 h-3" />
            <span>Reset</span>
          </button>

          {onSendToSubmission && (
            <button
              type="button"
              onClick={() => onSendToSubmission(code)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-accent-primary text-white text-[12px] font-semibold hover:bg-blue-700 transition-colors"
            >
              <Send className="w-3 h-3" />
              <span>Kirim ke Penilaian</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-default">
        <div className="flex flex-col">
          <div className="px-3 pt-2.5 pb-2 border-b border-default flex gap-1 bg-surface">
            {(['html', 'css', 'js'] as CodeTab[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setActiveTab(tab)}
                className={`px-3 py-1 rounded-md font-mono text-[12px] font-semibold uppercase transition-colors ${
                  activeTab === tab
                    ? 'bg-muted text-primary border border-default'
                    : 'text-secondary hover:text-primary'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <textarea
            id="sandbox-code-editor"
            name="sandboxCode"
            aria-label={`Editor ${activeTab.toUpperCase()}`}
            rows={12}
            spellCheck={false}
            value={code[activeTab]}
            onKeyDown={handleEditorKeyDown}
            onChange={(e) =>
              setCode((prev) => ({
                ...prev,
                [activeTab]: e.target.value,
              }))
            }
            className="w-full flex-1 p-3.5 bg-surface font-mono text-[12px] leading-[19px] text-primary focus:outline-none resize-y"
          />
        </div>

        <div className="flex flex-col bg-canvas">
          <div className="px-3 py-2 border-b border-default flex items-center justify-between text-[11px] font-mono text-secondary">
            <span>Preview (Sandboxed)</span>
            <span>allow-scripts only</span>
          </div>

          <div className="p-2.5 flex-1">
            <iframe
              ref={iframeRef}
              key={runNonce}
              title="Mini Live Preview"
              sandbox="allow-scripts"
              srcDoc={srcDoc}
              className="w-full h-[220px] bg-white rounded-md border border-default"
            />
          </div>

          <div className="border-t border-default bg-surface">
            <div className="px-3 py-1.5 border-b border-default flex items-center justify-between">
              <span className="font-mono text-[11px] font-semibold text-secondary uppercase">
                Console ({logs.length})
              </span>
              <button
                type="button"
                onClick={() => setLogs([])}
                className="inline-flex items-center gap-1 text-[11px] text-secondary hover:text-primary"
              >
                <Trash2 className="w-3 h-3" />
                <span>Clear</span>
              </button>
            </div>
            <div className="h-[76px] overflow-y-auto px-3 py-2 font-mono text-[11px] space-y-1">
              {logs.length === 0 ? (
                <p className="text-secondary">Belum ada output console.</p>
              ) : (
                logs.map((entry) => (
                  <p
                    key={entry.id}
                    className={
                      entry.level === 'error'
                        ? 'text-state-danger'
                        : entry.level === 'warn'
                          ? 'text-state-warning'
                          : 'text-primary'
                    }
                  >
                    [{entry.level}] {entry.message}
                  </p>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
