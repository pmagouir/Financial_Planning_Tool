// node --test scripts/  (wired as `npm run test:scripts`)
// Class-wide guard for scripts/check-third-party.mjs: every request context that can leak a
// visit to another origin must fail, and the inert/navigation allowlists must not hide one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-third-party.mjs');
const SITE = 'https://example-site.test';

function run(files) {
  const dir = mkdtempSync(join(tmpdir(), 'tp-'));
  const base = {
    'index.html': `<!doctype html><html><head><link rel="canonical" href="${SITE}/"></head><body></body></html>`,
  };
  for (const [p, body] of Object.entries({ ...base, ...files })) {
    mkdirSync(dirname(join(dir, p)), { recursive: true });
    writeFileSync(join(dir, p), body);
  }
  const r = spawnSync(process.execPath, [script, dir], { encoding: 'utf8' });
  rmSync(dir, { recursive: true, force: true });
  return r;
}

const head = (inner) =>
  `<!doctype html><html><head><link rel="canonical" href="${SITE}/">${inner}</head><body></body></html>`;

test('clean build with own-origin assets, namespaces and allowlisted outbound links passes', () => {
  const r = run({
    'index.html': head(
      `<link rel="stylesheet" href="/_astro/a.css"><meta property="og:image" content="${SITE}/og.png">` +
        `<svg xmlns="http://www.w3.org/2000/svg"></svg><a href="https://jlcollinsnh.com">JL</a>` +
        `<script>(()=>{})()</script>`,
    ),
    '_astro/a.css': `@font-face{font-family:'Inter';src:url(/_astro/inter.woff2) format('woff2')}`,
    '_astro/a.js': `throw new Error("https://react.dev/errors/1");fetch("/api")`,
  });
  assert.equal(r.status, 0, r.stderr + r.stdout);
});

// The pre-fix Layout.astro head: Google Fonts preconnect + stylesheet.
test('Google Fonts stylesheet and preconnect fail (the ENG-11 regression)', () => {
  const r = run({
    'index.html': head(
      '<link rel="preconnect" href="https://fonts.googleapis.com" />' +
        '<link href="https://fonts.googleapis.com/css2?family=Inter&display=swap" rel="stylesheet" />',
    ),
  });
  assert.equal(r.status, 1);
  assert.match(r.stderr, /fonts\.googleapis\.com/);
});

const offOrigin = {
  'script src': { 'index.html': head('<script src="https://cdn.example.com/x.js"></script>') },
  'protocol-relative script': { 'index.html': head('<script src="//cdn.example.com/x.js"></script>') },
  'img srcset': { 'index.html': head('<img srcset="/a.png 1x, https://img.example.com/b.png 2x">') },
  iframe: { 'index.html': head('<iframe src="https://embed.example.com"></iframe>') },
  'form action': { 'index.html': head('<form action="https://collect.example.com/post"></form>') },
  'inline style url()': { 'index.html': head('<div style="background:url(https://img.example.com/a.png)"></div>') },
  '<style> @import': { 'index.html': head('<style>@import "https://css.example.com/a.css";</style>') },
  'CSS url()': { '_astro/a.css': '@font-face{src:url(https://fonts.gstatic.com/s/inter.woff2)}' },
  'CSS @import url()': { '_astro/a.css': '@import url(https://css.example.com/a.css);' },
  'JS fetch': { '_astro/a.js': 'fetch("https://api.example.com/track")' },
  'JS sendBeacon': { '_astro/a.js': 'navigator.sendBeacon(`https://api.example.com/b`)' },
  'JS dynamic import': { '_astro/a.js': "import('https://cdn.example.com/m.js')" },
  'inline JS fetch': { 'index.html': head('<script>fetch("https://api.example.com/x")</script>') },
  'unknown <a href> host': { 'index.html': head('<a href="https://unknown.example.com">x</a>') },
  'unreviewed absolute URL string in JS': { '_astro/a.js': 'const u="https://analytics.example.com/"' },
};

for (const [name, files] of Object.entries(offOrigin)) {
  test(`off-origin ${name} fails`, () => {
    const r = run(files);
    assert.equal(r.status, 1, `expected failure for ${name}\n${r.stdout}`);
    assert.match(r.stderr, /FAIL/);
  });
}

test('an allowlisted navigation host still fails when used as a request target', () => {
  const r = run({ 'index.html': head('<script src="https://www.amazon.com/x.js"></script>') });
  assert.equal(r.status, 1);
});

test('missing dist fails loudly', () => {
  const r = spawnSync(process.execPath, [script, join(tmpdir(), 'no-such-dist-xyz')], { encoding: 'utf8' });
  assert.equal(r.status, 2);
});
