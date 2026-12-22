// The one shared formatter set for every screen (QA-R-01, QA-R-19). Components import these and
// define no local money or percent formatters. Rules for every function here:
//   - non-finite input (NaN, ±Infinity) returns an em dash, never "$NaN";
//   - negatives carry a leading minus before the dollar sign ("-$500", "-$1.20M");
//   - amounts round to whole dollars below the compact tiers, with thousands separators;
//   - a value that rounds to zero prints without a sign.

export const NOT_AVAILABLE = '—';

const wholeDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const sign = (value: number): string => (value < 0 ? '-' : '');

/** Whole dollars with separators: 1234.5 → "$1,235", -500 → "-$500". */
export const formatCurrency = (value: number): string => {
  if (!Number.isFinite(value)) return NOT_AVAILABLE;
  const rounded = Math.round(Math.abs(value));
  if (rounded === 0) return '$0';
  return `${sign(value)}${wholeDollars.format(rounded)}`;
};

/** A monthly amount: 1234.4 → "$1,234/mo". */
export const formatMonthly = (value: number): string => {
  if (!Number.isFinite(value)) return NOT_AVAILABLE;
  return `${formatCurrency(value)}/mo`;
};

/**
 * Compact headline figure: "$999", "$9,999", "$840K", "$1.62M", "$2.50B".
 * Under $10,000 the full whole-dollar amount is shown. Tier edges carry on rounding, so 999,600
 * reads "$1.00M" (never "$1000K").
 */
export const formatLarge = (value: number): string => {
  if (!Number.isFinite(value)) return NOT_AVAILABLE;
  const a = Math.abs(value);
  if (Math.round(a) < 10_000) return formatCurrency(value);
  if (a < 999_500) return `${sign(value)}$${Math.round(a / 1_000)}K`;
  if (a < 999_995_000) return `${sign(value)}$${(a / 1_000_000).toFixed(2)}M`;
  return `${sign(value)}$${(a / 1_000_000_000).toFixed(2)}B`;
};

/** A value already in percent: 73.04 → "73.0%". */
export const formatPercent = (value: number, maxDigits = 1): string => {
  if (!Number.isFinite(value)) return NOT_AVAILABLE;
  if (maxDigits > 1) {
    // Fees: "0.2%", "0.05%", "1%"; trailing zeros past one decimal dropped.
    const scale = 10 ** maxDigits;
    const n = Math.round(value * scale) / scale;
    return `${n === 0 ? '0' : n.toFixed(maxDigits).replace(/0+$/, '').replace(/\.$/, '')}%`;
  }
  const tenths = Math.round(value * 10) / 10;
  return `${tenths === 0 ? '0.0' : tenths.toFixed(1)}%`;
};

/** Chart axis ticks: "$200", "$840k", "$1.6M", "$2.5B". */
export const formatAxis = (value: number): string => {
  if (!Number.isFinite(value)) return NOT_AVAILABLE;
  const a = Math.abs(value);
  if (Math.round(a) < 1_000) return formatCurrency(value);
  if (a < 999_500) return `${sign(value)}$${Math.round(a / 1_000)}k`;
  if (a < 999_950_000) return `${sign(value)}$${(a / 1_000_000).toFixed(1)}M`;
  return `${sign(value)}$${(a / 1_000_000_000).toFixed(1)}B`;
};

const monthYear = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric' });

/** The calendar month `months` from `from`: 3 from December 2026 → "March 2027". */
export const formatMonthsFromNow = (months: number, from: Date = new Date()): string => {
  if (!Number.isFinite(months)) return NOT_AVAILABLE;
  return monthYear.format(new Date(from.getFullYear(), from.getMonth() + Math.round(months), 1));
};

// The live budget preserves cents so the displayed subtraction reconciles.
export const cash = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
