import { useId } from 'react';
import type { InputHTMLAttributes, CSSProperties } from 'react';
import { MoneyInput } from './MoneyInput';

interface RangeSliderProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type' | 'min' | 'max' | 'step'
> {
  label?: string;
  helperText?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Formats the value for the visible badge and for aria-valuetext (include the unit). */
  formatValue?: (value: number) => string;
  /**
   * Pair the slider with a small typed-entry field bound to the same value and bounds (S6.2).
   * A typed value is kept exactly; it is not snapped to the slider's step.
   */
  typedEntry?: boolean;
  /** The typed field shows a "$" prefix (default true). */
  typedEntryCurrency?: boolean;
}

// The slider's pointer target is the 24px-tall input box (WCAG 2.5.8); the visible track is a
// thin bar drawn inside it by `.range-slider` in global.css. Unfilled track and thumb meet 3:1
// against the card surface (WCAG 1.4.11; ratios recorded beside the tokens in global.css).
export function RangeSlider({
  label,
  helperText,
  value,
  onChange,
  min = 0,
  max = 100,
  step = 1,
  formatValue,
  typedEntry = false,
  typedEntryCurrency = true,
  className,
  style,
  ...props
}: RangeSliderProps) {
  // Programmatic label + helper association (WCAG 1.3.1).
  const sliderId = useId();
  const helperId = useId();

  const safeValue = Number.isFinite(value) ? value : min;
  const formatDisplay = formatValue ?? ((val: number) => String(val));
  const span = max - min;
  const percentage = span > 0 ? Math.min(100, Math.max(0, ((safeValue - min) / span) * 100)) : 0;
  const name = props['aria-label'] ?? label ?? 'Value';

  const slider = (
    <input
      id={sliderId}
      type="range"
      min={min}
      max={max}
      step={step}
      value={safeValue}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      aria-describedby={helperText ? helperId : undefined}
      // Always present, with the unit, so a screen reader never hears a bare number (S7.2).
      aria-valuetext={formatDisplay(safeValue)}
      className="range-slider"
      style={{ ...style, '--fill': `${percentage}%` } as CSSProperties}
      {...props}
    />
  );

  return (
    <div className={`w-full min-w-0 ${className || ''}`}>
      {label && (
        <div className="flex items-center justify-between gap-3 mb-2">
          <label htmlFor={sliderId} className="block text-sm font-medium text-text-primary">
            {label}
          </label>
          {!typedEntry && (
            <span
              aria-hidden="true"
              className="text-sm font-semibold text-text-primary bg-background-subtle/50 px-2.5 py-1 rounded-md font-mono"
            >
              {formatDisplay(safeValue)}
            </span>
          )}
        </div>
      )}
      {typedEntry ? (
        <div className="flex items-start gap-3">
          <div className="flex-1 min-w-0 pt-2">{slider}</div>
          <div className="w-32 shrink-0">
            <MoneyInput
              aria-label={`${name} (type an amount)`}
              value={safeValue}
              onChange={onChange}
              min={min}
              max={max}
              currency={typedEntryCurrency}
              className="py-1.5 text-sm"
            />
          </div>
        </div>
      ) : (
        slider
      )}
      {helperText && (
        <p id={helperId} className="mt-1.5 text-sm text-text-secondary">
          {helperText}
        </p>
      )}
    </div>
  );
}
