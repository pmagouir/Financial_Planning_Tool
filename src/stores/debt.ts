// Debt payoff (canonical §13, Stage 4.3, FAM-10). A pure month-by-month amortization of one fixed
// monthly budget (every minimum plus the extra amount) under two orders. Internal to src/stores:
// screens read the results through `results.debt` in financialPlan.ts.

export interface Debt {
  id: string;
  name: string;
  balance: number;
  apr: number; // percent
  minPayment: number; // monthly
}

export type PayoffOrder = 'avalanche' | 'snowball';

export interface PayoffResult {
  order: PayoffOrder;
  /** Month every balance closes (1 = next month); 0 with no debt; null if it never pays off. */
  months: number | null;
  /** Total interest to that month; null when the debts never pay off at these payments. */
  totalInterest: number | null;
  /** Payoff month per debt, in list order; null for a debt still open at the cap. */
  payoffMonths: (number | null)[];
  /** Debt indexes in the order they are targeted. */
  priority: number[];
}

/** The simulation stops here (50 years): a debt still open is reported as never paying off. */
export const PAYOFF_CAP_MONTHS = 600;
const CLOSED = 0.000001;

/** Highest APR first (ties: smaller balance, then list order) or smallest balance first. */
export function payoffPriority(debts: readonly Debt[], order: PayoffOrder): number[] {
  const idx = debts.map((_, k) => k);
  return idx.sort((a, b) => {
    const da = debts[a];
    const db = debts[b];
    if (order === 'avalanche') {
      return db.apr - da.apr || da.balance - db.balance || a - b;
    }
    return da.balance - db.balance || db.apr - da.apr || a - b;
  });
}

/** True when a debt's minimum does not cover its first month of interest. */
export function minBelowInterest(d: Debt): boolean {
  return d.balance > 0 && d.minPayment <= (d.balance * d.apr) / 1200;
}

export function simulatePayoff(
  debts: readonly Debt[],
  extra: number,
  order: PayoffOrder
): PayoffResult {
  const bal = debts.map((d) => Math.max(0, d.balance));
  const payoffMonths: (number | null)[] = bal.map((b) => (b > 0 ? null : 0));
  const priority = payoffPriority(debts, order);
  const open = () => bal.some((b) => b > 0);
  if (!open()) return { order, months: 0, totalInterest: 0, payoffMonths, priority };

  const budget =
    debts.reduce((acc, d, k) => acc + (bal[k] > 0 ? d.minPayment : 0), 0) + Math.max(0, extra);
  let interest = 0;
  for (let t = 1; t <= PAYOFF_CAP_MONTHS; t++) {
    for (let k = 0; k < bal.length; k++) {
      if (bal[k] <= 0) continue;
      const i = (bal[k] * debts[k].apr) / 1200;
      bal[k] += i;
      interest += i;
    }
    let left = budget;
    for (let k = 0; k < bal.length; k++) {
      if (bal[k] <= 0) continue;
      const pay = Math.min(debts[k].minPayment, bal[k]);
      bal[k] -= pay;
      left -= pay;
    }
    for (const k of priority) {
      if (left <= 0) break;
      if (bal[k] <= 0) continue;
      const pay = Math.min(left, bal[k]);
      bal[k] -= pay;
      left -= pay;
    }
    for (let k = 0; k < bal.length; k++) {
      if (payoffMonths[k] === null && bal[k] <= CLOSED) {
        bal[k] = 0;
        payoffMonths[k] = t;
      }
    }
    if (!open()) return { order, months: t, totalInterest: interest, payoffMonths, priority };
  }
  return { order, months: null, totalInterest: null, payoffMonths, priority };
}
