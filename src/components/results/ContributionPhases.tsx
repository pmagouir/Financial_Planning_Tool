import { useStore } from '@nanostores/react';
import { inputs, results } from '../../stores/financialPlan';
import {
  MAX_PHASES,
  addContribPhase,
  removeContribPhase,
  updateContribPhase,
} from '../../stores/planData';
import { Button } from '../ui/Button';
import { MoneyInput } from '../ui/MoneyInput';
import { formatMonthly, formatPercent } from './format';

const CURRENT_YEAR = new Date().getFullYear();

/** The saving path the projection uses, one line per stretch of years. */
export function ContributionTimeline() {
  const i = useStore(inputs);
  const { contribSegments: segments } = useStore(results);
  if (segments.length === 0) return <p>No contributions before retirement.</p>;
  return (
    <ul className="space-y-1" data-contrib-timeline>
      {segments.map((s) => (
        <li key={s.from}>
          <strong>{s.from === s.to ? s.from : `${s.from}–${s.to}`}:</strong>{' '}
          <span className="font-mono">{formatMonthly(s.monthly)}</span>
          {s.monthly > 0 &&
            (s.phaseId === null
              ? `, rising ${formatPercent(i.contribIncrease)} a year`
              : ', in today’s dollars')}
        </li>
      ))}
    </ul>
  );
}

/** Plan up to three changes in monthly saving, up or down (canonical §3). */
export function ContributionPhases() {
  const i = useStore(inputs);
  const stop = i.contribStopYear > 0 ? Math.min(i.contribStopYear, i.retYear) : i.retYear;
  const lastYear = stop - 1;
  const phases = i.contribPhases;
  const years = Array.from({ length: Math.max(0, lastYear - CURRENT_YEAR) }, (_, k) =>
    String(CURRENT_YEAR + 1 + k)
  );
  return (
    <div className="mt-6 pt-6 border-t border-overlay/10 space-y-4">
      <div>
        <h3 className="font-semibold text-text-primary">Will your saving change?</h3>
        <p className="text-sm text-text-secondary">
          Life has seasons: daycare years, a sabbatical, part-time work, a move, a raise. Plan up to{' '}
          {MAX_PHASES} changes, up or down. Use $0 for a break. Enter amounts in today’s dollars,
          including paycheck and employer money.
        </p>
      </div>
      {phases.map((p, idx) => {
        const n = idx + 1;
        const listed = years.includes(String(p.year));
        const note =
          p.year <= CURRENT_YEAR
            ? 'This change has started. Update your current contribution, then remove this one.'
            : p.year > lastYear
              ? `This has no effect, because contributions end in ${stop}.`
              : phases.some((q, j) => j > idx && q.year === p.year)
                ? 'Another change starts the same year and replaces this one.'
                : null;
        return (
          <div
            key={p.id}
            role="group"
            aria-label={`Change ${n}`}
            className="rounded-xl border border-overlay/20 p-4 space-y-3"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <label htmlFor={`phase-year-${p.id}`} className="block text-sm font-medium">
                  Change {n} starts in
                </label>
                <select
                  id={`phase-year-${p.id}`}
                  className="fintech-input w-full"
                  value={String(p.year)}
                  onChange={(e) => updateContribPhase(p.id, { year: Number(e.target.value) })}
                >
                  {!listed && <option value={String(p.year)}>{p.year}</option>}
                  {years.map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <MoneyInput
                label={`Change ${n}: save each month`}
                max={10_000_000}
                value={p.monthly}
                onChange={(monthly) => updateContribPhase(p.id, { monthly })}
              />
            </div>
            {note && <p className="text-sm">{note}</p>}
            <Button variant="ghost" onClick={() => removeContribPhase(p.id)}>
              Remove change {n}
            </Button>
          </div>
        );
      })}
      {phases.length < MAX_PHASES && years.length > 0 && (
        <Button variant="ghost" onClick={addContribPhase}>
          {phases.length === 0 ? 'Plan a change in saving' : 'Add another change'}
        </Button>
      )}
      {phases.length > 0 && (
        <div className="text-sm" aria-live="polite">
          <p className="font-semibold">Your projection uses:</p>
          <ContributionTimeline />
        </div>
      )}
    </div>
  );
}
