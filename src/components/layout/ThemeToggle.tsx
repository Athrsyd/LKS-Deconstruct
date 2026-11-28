import { Gamepad2, Moon, Sun } from 'lucide-react';
import { useTheme, type ThemeMode } from '../../context/ThemeContext';

const THEME_OPTIONS: Array<{
  mode: ThemeMode;
  label: string;
  Icon: typeof Sun;
}> = [
  { mode: 'light', label: 'Light Mode', Icon: Sun },
  { mode: 'dark', label: 'Dark Mode', Icon: Moon },
  { mode: 'gameful', label: 'Gameful Mode', Icon: Gamepad2 },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div
      role="group"
      aria-label="Pilih tema tampilan"
      className="inline-flex items-center p-0.5 rounded-md border border-default bg-muted"
    >
      {THEME_OPTIONS.map(({ mode, label, Icon }) => {
        const active = theme === mode;
        return (
          <button
            key={mode}
            type="button"
            onClick={() => setTheme(mode)}
            aria-pressed={active}
            title={label}
            aria-label={label}
            className={`p-1.5 rounded-[5px] transition-colors ${
              active
                ? mode === 'gameful'
                  ? 'bg-accent-primary text-white'
                  : 'bg-surface text-primary border border-default'
                : 'text-secondary hover:text-primary'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
          </button>
        );
      })}
    </div>
  );
}
