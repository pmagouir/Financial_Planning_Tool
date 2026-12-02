#!/usr/bin/env node
// CSP drift guard (ENG-17, HSE-45).
//
// vercel.json ships a hash-based script-src. Astro and React emit a few inline <script>
// blocks (island loader, hydration runtime, React streaming helpers). If a dependency bump
// or component change alters one, its sha256 changes and the CSP would block it. This
// script recomputes the hash of every inline script in dist/**/*.html and fails when:
//   - an inline script's hash is missing from script-src, or
//   - the HTML uses something no hash can allow: inline event handlers (onclick=...) or
//     javascript: URLs, or
//   - CSS embeds a data: font while font-src does not allow data:.
// Stale hashes (in the policy but no longer in the build) are reported as a warning.
//
// Known allowance: style-src keeps 'unsafe-inline' because React renders style="" attributes
// and Astro inlines small <style> blocks; neither can be hashed per element. Scripts stay
// hash-only. vercel.json is JSON (no comments), so the note lives here.
//
// Usage: node scripts/check-csp.mjs [distDir] [--print]
//   --print   print the script-src hash list for pasting into vercel.json

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, relative, extname } from 'node:path';

const args = process.argv.slice(2);
const print = args.includes('--print');
const distDir = args.find((a) => !a.startsWith('--')) ?? 'dist';
const vercelPath = process.env.CSP_VERCEL_JSON ?? 'vercel.json';

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else out.push(p);
  }
  return out;
}

if (!existsSync(join(distDir, 'index.html'))) {
  console.error(`check-csp: ${distDir}/index.html not found. Run "npm run build" first.`);
  process.exit(2);
}

const files = walk(distDir);
const htmlFiles = files.filter((f) => extname(f) === '.html');
const cssFiles = files.filter((f) => extname(f) === '.css');

const needed = new Map(); // hash -> first file
const problems = [];

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const rel = relative(distDir, file);
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1];
    if (/\ssrc\s*=/i.test(attrs)) continue;
    if (/type\s*=\s*["']?application\/(ld\+)?json/i.test(attrs)) continue; // data, not executed
    const hash = `'sha256-${createHash('sha256').update(m[2], 'utf8').digest('base64')}'`;
    if (!needed.has(hash)) needed.set(hash, rel);
  }
  for (const m of html.matchAll(/<[a-zA-Z][^>]*\s(on[a-z]+)\s*=/g)) {
    problems.push(`${rel}: inline event handler ${m[1]}= (a hash-based CSP blocks it)`);
  }
  if (/\shref\s*=\s*["']\s*javascript:/i.test(html)) problems.push(`${rel}: javascript: URL (blocked by CSP)`);
}

if (print) {
  console.log([...needed.keys()].join(' '));
  process.exit(0);
}

const vercel = JSON.parse(readFileSync(vercelPath, 'utf8'));
const headers = (vercel.headers ?? []).flatMap((h) => h.headers ?? []);
// The policy is enforced (2026-12-02): a missed inline-script hash now breaks the page, so this
// check is a release gate. A leftover report-only header would hide a second, weaker policy.
const policy = headers.find((h) => h.key.toLowerCase() === 'content-security-policy')?.value;
if (!policy) {
  console.error(`check-csp: no Content-Security-Policy header in ${vercelPath}.`);
  process.exit(1);
}
if (headers.some((h) => h.key.toLowerCase() === 'content-security-policy-report-only')) {
  console.error('check-csp: a Content-Security-Policy-Report-Only header is still present; remove it.');
  process.exit(1);
}
const directives = Object.fromEntries(
  policy
    .split(';')
    .map((d) => d.trim())
    .filter(Boolean)
    .map((d) => {
      const [name, ...values] = d.split(/\s+/);
      return [name.toLowerCase(), values];
    }),
);
const scriptSrc = directives['script-src'] ?? directives['default-src'] ?? [];
if (scriptSrc.includes("'unsafe-inline'") || scriptSrc.includes("'unsafe-eval'")) {
  problems.push("script-src contains 'unsafe-inline' or 'unsafe-eval' (ENG-17 requires a hash-based policy)");
}
for (const [hash, file] of needed) {
  if (!scriptSrc.includes(hash)) problems.push(`${file}: inline script ${hash} is not in script-src`);
}

const fontSrc = directives['font-src'] ?? directives['default-src'] ?? [];
if (!fontSrc.includes('data:')) {
  for (const file of cssFiles) {
    if (/url\(\s*["']?data:(font|application\/font|application\/x-font)/i.test(readFileSync(file, 'utf8'))) {
      problems.push(`${relative(distDir, file)}: data: font URL, but font-src does not allow data:`);
    }
  }
}

const stale = scriptSrc.filter((v) => v.startsWith("'sha256-") && !needed.has(v));

console.log(`check-csp: ${needed.size} inline script(s) in ${htmlFiles.length} HTML file(s); script-src lists ${scriptSrc.filter((v) => v.startsWith("'sha")).length} hash(es).`);
if (stale.length) console.warn(`check-csp: warning — ${stale.length} hash(es) in script-src match no inline script: ${stale.join(' ')}`);
if (problems.length) {
  console.error(`\ncheck-csp: FAIL — ${problems.length} problem(s):`);
  for (const p of problems) console.error(`  ${p}`);
  console.error('\nRun `node scripts/check-csp.mjs --print` and update script-src in vercel.json.');
  process.exit(1);
}
console.log('check-csp: PASS: the enforced policy allows every inline script in the build.');
