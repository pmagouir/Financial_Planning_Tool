// run_engine.mts — drives the REAL engine (src/stores/financialPlan.ts) over a JSON list of cases.
//
// Usage (from the repo root):
//   export PATH="/opt/homebrew/bin:$PATH"
//   node --no-warnings studio/audits/artifacts/engine-verification/run_engine.mts <cases.json> > <out.jsonl>
//
// Case format (one object per case):
//   { "id": "...",
//     "fakeYear": 2027,            // optional: what `new Date().getFullYear()` returns for this case
//     "inputs": { key: value },    // applied in ONE inputs.set({...DEFAULTS, ...inputs})
//     "raw": false,                // optional: when true the two hasModified* guards are NOT forced on,
//                                  //   so the smart-default subscriber runs (used for the seeding checks)
//     "steps": [[key, value], ...],// optional: ordered inputs.setKey calls applied after `inputs`
//     "lite": false }              // optional: drop the per-year arrays from the output
//
// Output: one JSON object per line: { id, engineYear, inputs: <final input state>, results: <results.get()> }.
// Nothing in src/ is modified. The engine is imported as-is (Node >= 23 strips the TypeScript types).

import { readFileSync } from 'node:fs';

const ENGINE = 'file://~/Desktop/Financial_Planning_Tool/src/stores/financialPlan.ts';

const casesPath = process.argv[2];
if (!casesPath) {
  console.error('usage: node --no-warnings run_engine.mts <cases.json>');
  process.exit(2);
}
const cases: Array<Record<string, unknown>> = JSON.parse(readFileSync(casesPath, 'utf8'));

// ── Clock control: the engine reads `new Date().getFullYear()` inside the computed. ──
const RealDate = Date;
function setClock(year: number | null): void {
  if (year === null) {
    globalThis.Date = RealDate;
    return;
  }
  class FakeDate extends RealDate {
    constructor(...args: unknown[]) {
      if (args.length === 0) {
        super(year as number, 6, 1, 12, 0, 0); // mid-year, so no timezone edge
      } else {
        // @ts-expect-error pass-through
        super(...args);
      }
    }
  }
  // @ts-expect-error replace the global constructor for the engine's `new Date()`
  globalThis.Date = FakeDate;
}

const { inputs, results } = await import(ENGINE);
const unsub = results.listen(() => {}); // keep the computed store mounted
const DEFAULTS: Record<string, unknown> = { ...inputs.get() };

let sentinel = 0;
for (const c of cases) {
  const fakeYear = (c.fakeYear as number | undefined) ?? null;
  setClock(fakeYear);

  // Sentinel state first, so every case recomputes even when its inputs equal the previous case.
  sentinel += 1;
  inputs.set({
    ...DEFAULTS,
    hasModifiedRetirement: true,
    hasModifiedContrib: true,
    takeHomePay: 1e6 + sentinel,
  });

  const guard = c.raw ? {} : { hasModifiedRetirement: true, hasModifiedContrib: true };
  inputs.set({ ...DEFAULTS, ...guard, ...((c.inputs as Record<string, unknown>) ?? {}) });
  for (const [k, v] of (c.steps as Array<[string, unknown]>) ?? []) inputs.setKey(k, v);

  const res = results.get();
  const out: Record<string, unknown> = { ...res };
  if (c.lite) {
    delete out.netWorthData;
    delete out.mcCone;
    delete out.mcNetWorthCone;
  }
  console.log(
    JSON.stringify({
      id: c.id,
      engineYear: new Date().getFullYear(),
      inputs: inputs.get(),
      results: out,
    })
  );
}
setClock(null);
unsub();
