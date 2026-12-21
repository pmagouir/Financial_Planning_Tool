import { successPhrase } from './confidence';

interface SimulationLimitsProps {
  provisional?: boolean;
  earlyLossShare: number;
  earlyLossSuccess: number | null;
  earlyGainSuccess: number | null;
}

// What sits beside every success rate (S2.11, RET-05, RET-25): how much the first five years of
// retirement matter, and what the simulation leaves out. All figures come from the engine.
export function SimulationLimits({
  provisional,
  earlyLossShare,
  earlyLossSuccess,
  earlyGainSuccess,
}: SimulationLimitsProps) {
  const showSplit = earlyLossSuccess !== null && earlyGainSuccess !== null;
  return (
    <div className="mt-3 space-y-2 text-sm text-text-secondary">
      {showSplit && (
        <p>
          {provisional && <strong>Provisional · </strong>}The first five years of retirement matter
          most. In {successPhrase(earlyLossShare).odds} simulations, markets lost money over those
          years; of those plans, {successPhrase(earlyLossSuccess).odds} lasted. Where markets
          gained, {successPhrase(earlyGainSuccess).odds} lasted.
        </p>
      )}
      <p>
        How far to trust this: each simulated year&apos;s return is drawn independently, so the
        model leaves out booms and busts that run for years and the way markets tend to recover.
        Models like this tend to be overconfident between 70% and 97%. It also leaves out taxes and
        long-term care. Treat the rate as a guide and revisit your plan each year.
      </p>
    </div>
  );
}
