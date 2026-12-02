// node --test 'scripts/*.test.mjs'  (wired as `npm run test:scripts`)
// Guards scripts/check-csp.mjs and the shipped vercel.json policy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, 'check-csp.mjs');
const sha = (s) => `'sha256-${createHash('sha256').update(s, 'utf8').digest('base64')}'`;

function run({ html, css = '', policy }) {
  const dir = mkdtempSync(join(tmpdir(), 'csp-'));
  mkdirSync(join(dir, 'dist', '_astro'), { recursive: true });
  writeFileSync(join(dir, 'dist', 'index.html'), html);
  writeFileSync(join(dir, 'dist', '_astro', 'a.css'), css);
  const vj = join(dir, 'vercel.json');
  const headers = policy === null ? [] : [{ key: 'Content-Security-Policy', value: policy }];
  writeFileSync(vj, JSON.stringify({ headers: [{ source: '/(.*)', headers }] }));
  const r = spawnSync(process.execPath, [script, join(dir, 'dist')], {
    encoding: 'utf8',
    env: { ...process.env, CSP_VERCEL_JSON: vj },
  });
  rmSync(dir, { recursive: true, force: true });
  return r;
}

const inline = '(()=>{self.Astro={}})();';
const html = `<!doctype html><html><head><script>${inline}</script><script type="module" src="/_astro/x.js"></script></head></html>`;

test('passes when every inline script hash is in script-src', () => {
  const r = run({ html, policy: `default-src 'self'; script-src 'self' ${sha(inline)}; font-src 'self'` });
  assert.equal(r.status, 0, r.stderr);
});

test('fails when an inline script hash is missing (drift after a dependency bump)', () => {
  const r = run({ html, policy: `default-src 'self'; script-src 'self' ${sha('something else')}` });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /not in script-src/);
});

test('fails when there is no enforced policy at all', () => {
  assert.equal(run({ html, policy: null }).status, 1);
});

test('fails when a report-only policy is still present beside the enforced one', () => {
  const dir = mkdtempSync(join(tmpdir(), 'csp-'));
  mkdirSync(join(dir, 'dist', '_astro'), { recursive: true });
  writeFileSync(join(dir, 'dist', 'index.html'), html);
  writeFileSync(join(dir, 'dist', '_astro', 'a.css'), '');
  const vj = join(dir, 'vercel.json');
  const policy = `script-src 'self' ${sha(inline)}`;
  const headers = [
    { key: 'Content-Security-Policy', value: policy },
    { key: 'Content-Security-Policy-Report-Only', value: policy },
  ];
  writeFileSync(vj, JSON.stringify({ headers: [{ source: '/(.*)', headers }] }));
  const r = spawnSync(process.execPath, [script, join(dir, 'dist')], {
    encoding: 'utf8',
    env: { ...process.env, CSP_VERCEL_JSON: vj },
  });
  rmSync(dir, { recursive: true, force: true });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /Report-Only header is still present/);
});

test("fails on 'unsafe-inline' in script-src", () => {
  const r = run({ html, policy: `script-src 'self' 'unsafe-inline' ${sha(inline)}` });
  assert.equal(r.status, 1);
});

test('fails on inline event handlers and javascript: URLs', () => {
  const p = `script-src 'self' ${sha(inline)}`;
  assert.equal(run({ html: html.replace('<head>', '<head><button onclick="x()"></button>'), policy: p }).status, 1);
  assert.equal(run({ html: html.replace('<head>', '<head><a href="javascript:void 0">x</a>'), policy: p }).status, 1);
});

test("fails on data: fonts when font-src is 'self' only", () => {
  const r = run({
    html,
    css: '@font-face{src:url(data:font/woff2;base64,AAAA)}',
    policy: `script-src 'self' ${sha(inline)}; font-src 'self'`,
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /data: font/);
});

// The shipped config: the headers ENG-16 / ENG-17 / HSE-45 require, on every route.
test('vercel.json ships the required security headers on every route', () => {
  const vercel = JSON.parse(readFileSync(join(here, '..', 'vercel.json'), 'utf8'));
  assert.equal(vercel.installCommand, 'npm ci');
  const all = vercel.headers.find((h) => h.source === '/(.*)');
  assert.ok(all, 'a /(.*) header block exists');
  const h = Object.fromEntries(all.headers.map(({ key, value }) => [key.toLowerCase(), value]));
  assert.match(h['strict-transport-security'], /max-age=63072000; includeSubDomains; preload/);
  assert.equal(h['x-content-type-options'], 'nosniff');
  assert.equal(h['referrer-policy'], 'strict-origin-when-cross-origin');
  for (const f of ['camera', 'microphone', 'geolocation', 'payment', 'usb', 'browsing-topics']) {
    assert.match(h['permissions-policy'], new RegExp(`(^|, )${f}=\\(\\)`), `${f} denied`);
  }
  assert.equal(h['content-security-policy-report-only'], undefined, 'no report-only policy left');
  const ro = h['content-security-policy'];
  for (const d of [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "font-src 'self'",
    "connect-src 'self'",
    "img-src 'self' data:",
    "form-action 'self'",
  ]) {
    assert.ok(ro.includes(d), `enforced CSP has ${d}`);
  }
  assert.doesNotMatch(ro.match(/script-src[^;]*/)[0], /unsafe-inline|unsafe-eval/);
  assert.ok(vercel.headers.some((b) => b.source === '/_astro/(.*)'), 'immutable cache block for /_astro/*');
});
