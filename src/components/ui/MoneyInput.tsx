import { useState, useEffect, useId } from 'react';
import type { InputHTMLAttributes } from 'react';
import { clsx } from 'clsx';

interface MoneyInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type' | 'min' | 'max'
> {
  label?: string;
  helperText?: string;
  value: number;
  onChange: (value: number) => void;
  /** Lowest accepted amount. A smaller entry is raised to it on blur, with a message. */
  min?: number;
  /** Highest accepted amount. A larger entry is lowered to it on blur, with a message. */
  max?: number;
  /** Show the "$" prefix (default). Off for plain numbers such as years. */
  currency?: boolean;
  /** Hide the visible label (the input keeps it as its accessible name). */
  hideLabel?: boolean;
  /** An empty field stays 0 ("not entered") instead of being raised to `min` on blur. */
  emptyAllowed?: boolean;
}

// Display text for a stored amount: thousands separators, cents only when the amount has them.
// Zero shows as an empty field so the "0" placeholder reads as a prompt.
function formatAmount(value: number): string {
  if (!Number.isFinite(value) || value === 0) return '';
  return new Intl.NumberFormat('en-US', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(value);
}

function formatMessageAmount(value: number, currency: boolean): string {
  const n = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 }).format(value);
  return currency ? `$${n}` : n;
}

type Parsed = { kind: 'empty' } | { kind: 'ok'; value: number } | { kind: 'bad' };

// Accepts what people type or paste: "$1,234.56", " 2,000 ", full-width digits. Anything that
// would change meaning when stripped ("-50", "1e6", "1.5k", "3000-3500", "1.2.3") is rejected
// with a visible message instead of being silently misread (QA-R-14).
function parseAmount(text: string): Parsed {
  const cleaned = text
    .normalize('NFKC')
    .replace(/[\s$,]/g, '')
    .trim();
  if (cleaned === '') return { kind: 'empty' };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(cleaned)) return { kind: 'bad' };
  const value = Number(cleaned);
  return Number.isFinite(value) ? { kind: 'ok', value } : { kind: 'bad' };
}

export function MoneyInput({
  label,
  helperText,
  value,
  onChange,
  min,
  max,
  currency = true,
  hideLabel = false,
  emptyAllowed = false,
  className,
  onFocus,
  onBlur,
  'aria-describedby': describedByProp,
  ...props
}: MoneyInputProps) {
  const numericValue = typeof value === 'number' && Number.isFinite(value) ? value : 0;

  // Programmatic label + helper + message association (WCAG 1.3.1 / 3.3.1 / 3.3.2).
  const inputId = useId();
  const helperId = useId();
  const messageId = useId();

  const [displayValue, setDisplayValue] = useState(() => formatAmount(numericValue));
  const [isFocused, setIsFocused] = useState(false);
  const [invalid, setInvalid] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  // Sync the text when the value changes from outside (never while the user is typing).
  useEffect(() => {
    if (!isFocused) setDisplayValue(formatAmount(numericValue));
  }, [numericValue, isFocused]);

  const lo = min ?? 0;
  const hi = max ?? Number.POSITIVE_INFINITY;
  const amount = (n: number) => formatMessageAmount(n, currency);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const text = e.target.value;
    setDisplayValue(text);
    const parsed = parseAmount(text);
    if (parsed.kind === 'bad') {
      setInvalid(true);
      setMessage('Use digits only, like 1,250 or 1,250.50.');
      return;
    }
    const next = parsed.kind === 'empty' ? 0 : parsed.value;
    if (next > hi) {
      // Hold the stored value; blur corrects it and says so.
      setInvalid(true);
      setMessage(`Enter ${amount(hi)} or less.`);
      return;
    }
    setInvalid(false);
    setMessage(null);
    // A value below min is passed through while typing (typing "150" starts with "1") and is
    // raised on blur.
    onChange(next);
  };

  const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(false);
    const parsed = parseAmount(displayValue);
    if (parsed.kind === 'bad') {
      // Restore the last good value and say what happened.
      setDisplayValue(formatAmount(numericValue));
      setInvalid(false);
      setMessage(
        /^\s*[-−]/.test(displayValue)
          ? `This can't be negative, so it stays at ${amount(numericValue)}.`
          : `That entry was not a number, so this stays at ${amount(numericValue)}.`
      );
    } else {
      const typed = parsed.kind === 'empty' ? 0 : parsed.value;
      let next = typed;
      if (typed > hi) {
        next = hi;
        setMessage(`Changed to ${amount(hi)}, the most this field accepts.`);
      } else if (typed < lo && !(parsed.kind === 'empty' && (lo === 0 || emptyAllowed))) {
        next = lo;
        setMessage(`Changed to ${amount(lo)}, the least this field accepts.`);
      } else {
        setMessage(null);
      }
      setInvalid(false);
      if (next !== numericValue) onChange(next);
      setDisplayValue(formatAmount(next));
    }
    onBlur?.(e);
  };

  // Focus leaves the text exactly as shown. Rewriting it on focus cleared the browser's
  // select-all, so typing appended digits instead of replacing the amount.
  const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    setIsFocused(true);
    onFocus?.(e);
  };

  const describedBy =
    [helperText ? helperId : null, message ? messageId : null, describedByProp ?? null]
      .filter(Boolean)
      .join(' ') || undefined;

  return (
    <div className="w-full min-w-0">
      {label && (
        <label
          htmlFor={inputId}
          className={clsx(
            hideLabel ? 'sr-only' : 'block text-sm font-medium text-text-secondary mb-1.5'
          )}
        >
          {label}
        </label>
      )}
      <div className="relative">
        {currency && (
          <div
            className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none"
            aria-hidden="true"
          >
            <span className="text-text-secondary text-sm">$</span>
          </div>
        )}
        <input
          id={inputId}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={displayValue}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={clsx(
            'fintech-input w-full min-w-0 pr-3 font-mono',
            currency ? 'pl-7' : 'pl-3',
            className
          )}
          placeholder="0"
          {...props}
        />
      </div>
      {helperText && (
        <p id={helperId} className="mt-1.5 text-sm text-text-secondary">
          {helperText}
        </p>
      )}
      {message && (
        <p id={messageId} data-money-message="" className="mt-1.5 text-sm text-accent-warning">
          {message}
        </p>
      )}
    </div>
  );
}
