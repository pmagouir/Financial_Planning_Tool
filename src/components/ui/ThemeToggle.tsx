import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

// Light ("Paper and forest") is the default; dark keeps the earlier ink palette. The choice is a
// display preference, not part of the plan, so it lives under its own key outside the `finplan:`
// prefix: export, import and "delete all my data" never touch it. An inline script in
// Layout.astro applies a saved "dark" before first paint, so there is no flash of the wrong theme.
export const THEME_KEY = 'enoughplan-theme';

type Theme = 'light' | 'dark';

function readTheme(): Theme {
  if (typeof document === 'undefined') return 'light';
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function applyTheme(theme: Theme): void {
  const root = document.documentElement;
  if (theme === 'dark') root.dataset.theme = 'dark';
  else delete root.dataset.theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage blocked: the theme still applies for this visit.
  }
}

interface ThemeToggleProps {
  /** Render as a menu item inside the mobile "More" menu. */
  asMenuItem?: boolean;
  onDone?: () => void;
  className?: string;
}

export function ThemeToggle({ asMenuItem = false, onDone, className }: ThemeToggleProps) {
  const [theme, setTheme] = useState<Theme>('light');
  useEffect(() => setTheme(readTheme()), []);

  const next: Theme = theme === 'dark' ? 'light' : 'dark';
  const Icon = theme === 'dark' ? Sun : Moon;
  const label = theme === 'dark' ? 'Light mode' : 'Dark mode';

  return (
    <button
      type="button"
      role={asMenuItem ? 'menuitem' : undefined}
      aria-pressed={asMenuItem ? undefined : theme === 'dark'}
      onClick={() => {
        applyTheme(next);
        setTheme(next);
        onDone?.();
      }}
      className={
        className ??
        'inline-flex min-h-6 items-center gap-2 rounded-md px-3 py-2 text-sm text-text-secondary transition-colors hover:bg-overlay/5 hover:text-text-primary'
      }
    >
      <Icon size={16} strokeWidth={1.75} aria-hidden="true" />
      {asMenuItem ? label : 'Dark mode'}
    </button>
  );
}
