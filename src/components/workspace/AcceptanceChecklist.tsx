import { Check } from 'lucide-react';
import type { AcceptanceCriterion } from '../../types/domain';

interface AcceptanceChecklistProps {
  criteria: AcceptanceCriterion[];
  onToggle: (criterionId: string) => void;
  disabled?: boolean;
}

export function AcceptanceChecklist({
  criteria,
  onToggle,
  disabled = false,
}: AcceptanceChecklistProps) {
  return (
    <ul className="divide-y divide-default border border-default rounded-xl bg-surface overflow-hidden">
      {criteria.map((item) => (
        <li key={item.id}>
          <button
            type="button"
            disabled={disabled}
            onClick={() => onToggle(item.id)}
            aria-pressed={item.checked}
            className="w-full min-h-[44px] px-4 py-3 flex items-start gap-3 text-left hover:bg-canvas transition-colors disabled:opacity-60"
          >
            <span
              className={`w-5 h-5 mt-0.5 rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
                item.checked
                  ? 'bg-state-success border-state-success text-surface'
                  : 'bg-surface border-zinc-300 text-transparent'
              }`}
            >
              <Check className="w-3.5 h-3.5" />
            </span>

            <span
              className={`text-[15px] leading-[24px] transition-colors ${
                item.checked ? 'line-through text-secondary' : 'text-primary'
              }`}
            >
              {item.label}
            </span>
          </button>
        </li>
      ))}
    </ul>
  );
}
