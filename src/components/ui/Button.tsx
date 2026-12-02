import { clsx } from 'clsx';
import type { ComponentPropsWithRef, ReactNode } from 'react';

// React 19: `ref` is an ordinary prop, so ComponentPropsWithRef lets callers focus the button.
interface ButtonProps extends ComponentPropsWithRef<'button'> {
  variant?: 'primary' | 'ghost';
  children: ReactNode;
}

// The one button treatment ("designed by one hand"): consistent radius, hover, and press.
// The keyboard focus ring is the unified :focus-visible outline in global.css — deliberately
// NOT baked here — so every button, link, and tab share one indicator (WCAG 2.4.11), with no
// double-ring. Variants: primary = solid accent CTA; ghost = quiet bordered secondary action.
const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-medium ' +
  'transition duration-200 active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none';

const variants: Record<'primary' | 'ghost', string> = {
  // var(--c-interactive-fill) fill: white text 5.17:1; hover var(--c-interactive-hover): 6.70:1 (global.css @theme, audit A1).
  primary:
    'bg-accent-primary-strong text-white px-5 py-2.5 shadow-card hover:bg-accent-primary-hover',
  ghost:
    'border border-overlay/10 bg-overlay/5 text-text-secondary px-4 py-2.5 ' +
    'hover:bg-overlay/10 hover:text-text-primary',
};

export function Button({ variant = 'primary', className, children, ...props }: ButtonProps) {
  return (
    <button type="button" className={clsx(base, variants[variant], className)} {...props}>
      {children}
    </button>
  );
}
