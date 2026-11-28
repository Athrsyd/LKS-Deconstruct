import { AlertTriangle } from 'lucide-react';
import type { ModuleDoc } from '../../types/domain';

interface DeleteModuleDialogProps {
  module: ModuleDoc | null;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteModuleDialog({
  module,
  deleting,
  onCancel,
  onConfirm,
}: DeleteModuleDialogProps) {
  if (!module) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-zinc-900/40 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-module-title"
    >
      <div className="bg-surface border border-default rounded-xl w-full max-w-[440px] p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-md bg-red-50 border border-red-200 text-state-danger flex items-center justify-center shrink-0">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="space-y-1">
            <h2 id="delete-module-title" className="text-[16px] font-semibold text-primary">
              Hapus Modul Ini?
            </h2>
            <p className="text-[13px] leading-[20px] text-secondary">
              Modul <span className="font-semibold text-primary">{module.title}</span> beserta
              seluruh micro-lessons, checklist, dan catatan pribadinya akan dihapus permanen.
            </p>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={deleting}
            className="px-3.5 py-2 rounded-md border border-default bg-surface text-[13px] font-semibold text-secondary hover:text-primary hover:border-zinc-400 disabled:opacity-50 transition-colors"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="px-3.5 py-2 rounded-md bg-state-danger text-surface text-[13px] font-semibold hover:bg-red-700 disabled:opacity-50 transition-colors"
          >
            {deleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
          </button>
        </div>
      </div>
    </div>
  );
}
