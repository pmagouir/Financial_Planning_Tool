// Fresh process: import the real store against the pre-seeded storage and report what happens.
const out: any = {};
try {
  const { inputs, results } = await import('file://~/Desktop/Financial_Planning_Tool/src/stores/financialPlan.ts');
  out.importOk = true;
  const i = inputs.get();
  const watch = JSON.parse(process.argv[2] ?? '[]');
  out.loaded = Object.fromEntries(watch.map((k: string) => [k, typeof i[k] === 'number' || typeof i[k] === 'boolean' ? i[k] : `${typeof i[k]}:${JSON.stringify(i[k])}`]));
  out.keyCount = Object.keys(i).length;
  try {
    const r = results.get();
    const bad: string[] = [];
    for (const [k, v] of Object.entries(r)) if (typeof v === 'number' && !Number.isFinite(v)) bad.push(`${k}=${v}`); else if (typeof v === 'string') bad.push(`${k}=string`);
    out.engine = bad.length ? 'NON-FINITE: ' + bad.slice(0, 5).join(', ') : 'finite';
    out.annualRetSpend = r.annualRetSpend; out.requiredPortfolio = r.requiredPortfolio; out.currentFixed = r.currentFixed;
  } catch (e) { out.engine = 'THROWS: ' + String(e).slice(0, 140); }
} catch (e) { out.importOk = false; out.importError = String(e).slice(0, 160); }
console.log(JSON.stringify(out));
