import { useEffect, useState } from 'react';
import { Check, Loader2, NotebookPen } from 'lucide-react';
import { MAX_PERSONAL_NOTES_CHARS } from '../../config/ai';
import { useDebouncedSave } from '../../hooks/useDebouncedSave';

interface PersonalNotesProps {
  lessonId: string;
  initialNotes: string;
  onSave: (notes: string) => Promise<void>;
}

export function PersonalNotes({ lessonId, initialNotes, onSave }: PersonalNotesProps) {
  const [notes, setNotes] = useState(initialNotes);
  const { status, scheduleSave, flushNow, resetStatus } = useDebouncedSave(onSave, 1500);

  useEffect(() => {
    setNotes(initialNotes);
    resetStatus();
  }, [lessonId, initialNotes, resetStatus]);

  function handleChange(value: string) {
    setNotes(value);
    scheduleSave(value);
  }

  return (
    <section className="bg-surface border border-default rounded-xl p-5 space-y-3">
      <div className="flex items-center justify-between gap-3">
        <label htmlFor="personal-notes-textarea" className="flex items-center gap-2">
          <NotebookPen className="w-4 h-4 text-secondary" />
          <span className="text-[16px] font-semibold text-primary">Catatan Pribadi</span>
        </label>

        <div className="font-mono text-[12px]" aria-live="polite">
          {status === 'saving' && (
            <span className="inline-flex items-center gap-1.5 text-secondary">
              <Loader2 className="w-3 h-3 animate-spin" />
              <span>Menyimpan...</span>
            </span>
          )}
          {status === 'saved' && (
            <span className="inline-flex items-center gap-1 text-state-success">
              <Check className="w-3.5 h-3.5" />
              <span>Tersimpan</span>
            </span>
          )}
          {status === 'error' && (
            <span className="text-state-danger">Gagal sinkronisasi</span>
          )}
          {status === 'idle' && (
            <span className="text-secondary">Auto-save (1.5s)</span>
          )}
        </div>
      </div>

      <textarea
        id="personal-notes-textarea"
        name="personalNotes"
        rows={4}
        maxLength={MAX_PERSONAL_NOTES_CHARS}
        value={notes}
        onChange={(e) => handleChange(e.target.value)}
        onBlur={() => void flushNow()}
        placeholder="Catat insight penting, bug yang ditemukan, atau pendekatan CSS/JS pilihan Anda di sini..."
        className="w-full px-3.5 py-2.5 rounded-md border border-default bg-canvas text-[14px] leading-[22px] text-primary placeholder:text-zinc-400 focus:outline-none focus:bg-surface focus:border-accent-primary focus:ring-2 focus:ring-blue-100"
      />
    </section>
  );
}
