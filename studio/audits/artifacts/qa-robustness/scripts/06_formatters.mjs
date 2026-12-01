// E. Formatter inventory: each formatter's SOURCE is cut out of the shipped file at run time,
// transpiled with the repo's TypeScript, and evaluated on a fixed value set.
import fs from 'node:fs'; import { createRequire } from 'node:module';
const require = createRequire('/Users/prestonmagouirk/Desktop/Financial_Planning_Tool/package.json');
const ts = require('typescript'); const R = '/Users/prestonmagouirk/Desktop/Financial_Planning_Tool/src/components/';
const specs = [
  ['results/format.ts', 'formatLarge'], ['results/format.ts', 'formatAxis'], ['results/format.ts', 'formatPercent'], ['results/format.ts', 'formatCurrency'],
  ['Step5_Summary.tsx', 'formatLarge'], ['Step5_Summary.tsx', 'formatYAxis'], ['Step5_Summary.tsx', 'formatPercent'],
  ['calculator/Step3_YourNumber.tsx', 'formatLarge'], ['calculator/Step3_YourNumber.tsx', 'formatPercent'],
  ['Step4_InvestmentPath.tsx', 'formatYAxis'], ['TryItDemo.tsx', 'compact'], ['TryItDemo.tsx', 'full'], ['ui/MoneyInput.tsx', 'formatCurrency'],
];
const vals = [0, 0.4, 79.88498699869515, 999.5, 1234.5, 1499, 999600, 1250000, 2.5e9, 1e15, -0.4, -500, -2500000, NaN, Infinity];
console.log('value'.padEnd(20), vals.map((v) => String(v).padEnd(18)).join(''));
for (const [file, name] of specs) {
  const src = fs.readFileSync(R + file, 'utf8');
  const line = src.split('\n').findIndex((l) => new RegExp(`(const|function) ${name}\\b`).test(l));
  const lines = src.split('\n'); let end = line; let depth = 0, seen = false;
  for (; end < lines.length; end++) { for (const c of lines[end]) { if (c === '{' || c === '(') { depth++; seen = true; } if (c === '}' || c === ')') depth--; } if (seen && depth === 0 && /[;}]\s*$/.test(lines[end])) break; }
  const code = lines.slice(line, end + 1).join('\n').replace(/^export /, '');
  const js = ts.transpile(code + `\n;globalThis.__f = ${name};`, { target: 'ES2022' });
  (0, eval)(js);
  const f = globalThis.__f;
  console.log(`${file}:${line + 1} ${name}`);
  console.log(''.padEnd(20), vals.map((v) => { try { return JSON.stringify(f(v)).padEnd(18); } catch (e) { return ('THROW').padEnd(18); } }).join(''));
}
