#!/usr/bin/env node
// Zero-third-party proof for the built site (ENG-31, ENG-11, TRU-31).
//
// Scans every .html, .css, .js, .mjs, .svg, .xml, .txt and .webmanifest file under dist/
// and fails when:
//   1. A request context points off-origin: <link href>, <script src>, <img src/srcset>,
//      <iframe>, <source>, <video>/<audio>, <embed>, <object data>, <form action>,
//      meta refresh, CSS url() and @import (in .css files and inline <style>/style=""),
//      and JS fetch(), import(), sendBeacon, WebSocket, EventSource, Worker, importScripts
//      or XMLHttpRequest.open() with a literal absolute URL.
//   2. An <a href> leaves the site for a host not on the NAVIGATION allowlist.
//   3. Any other absolute URL string names a host not on the INERT allowlist (strings that
//      never become a request: XML namespaces, library error-doc links, license banners).
//      Unknown hosts fail so every new third-party string gets a human look.
//
// The site's own origin is read from <link rel="canonical"> in dist/index.html. Because
// robots.txt and sitemap.xml are scanned too, a canonical origin change that leaves them
// pointing at the old host fails here (rule 3) instead of shipping a stale sitemap.
// This is a static check. The runtime proof (every request over a full session) belongs
// to the browser e2e test; this script keeps the build honest between those runs.
//
// Usage: node scripts/check-third-party.mjs [distDir]

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, extname } from 'node:path';

const distDir = process.argv[2] ?? 'dist';

// Outbound navigation: a user clicks these; nothing is fetched on page load.
const NAVIGATION_HOSTS = new Set([
  'www.iwillteachyoutoberich.com', // Ramit Sethi
  'jlcollinsnh.com', // JL Collins
  'www.morganhousel.com', // Morgan Housel
  'www.amazon.com', // Resources page book links
  'www.bogleheads.org', // Safety Net: order-of-operations source (canonical §12)
  'www.consumerfinance.gov', // Safety Net: CFPB emergency-fund guide (canonical §12)
  'github.com',
  // Insurance and estate checklist source links (Stage 4.5, canonical §15)
  'www.ssa.gov', // SSA Actuarial Note 2025.6 (disability risk)
  'www.iii.org', // Insurance Information Institute (life insurance need, umbrella liability)
  'www.pewresearch.org', // Pew 2025 estate-planning survey (will prevalence)
  'www.irs.gov', // IRS estate tax page (2026 filing threshold)
]);

// Strings that appear in bundles but are never requested.
const INERT_HOSTS = new Map([
  ['www.w3.org', 'SVG/XLink/MathML/XHTML/XML namespace identifiers'],
  ['react.dev', 'React minified-error doc link inside thrown Error messages'],
  ['redux.js.org', 'Redux minified-error doc link (Recharts dependency)'],
  ['redux-toolkit.js.org', 'Redux Toolkit minified-error doc link (Recharts dependency)'],
  ['bit.ly', 'Immer minified-error doc link (Recharts dependency)'],
  ['tailwindcss.com', 'Tailwind license banner comment'],
  ['www.sitemaps.org', 'sitemap.xml XML namespace identifier'],
]);

const SCANNED_EXT = new Set(['.html', '.css', '.js', '.mjs', '.svg', '.xml', '.txt', '.webmanifest']);

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) out.push(...walk(p));
    else if (SCANNED_EXT.has(extname(name))) out.push(p);
  }
  return out;
}

/** Absolute (http/https) or protocol-relative URL → its origin, else null (relative/data:). */
function originOf(raw) {
  const v = raw.trim().replace(/^['"]|['"]$/g, '');
  if (!/^(https?:)?\/\//i.test(v)) return null;
  try {
    return new URL(v.startsWith('//') ? `https:${v}` : v).origin;
  } catch {
    return 'unparseable:' + v;
  }
}

if (!existsSync(join(distDir, 'index.html'))) {
  console.error(`check-third-party: ${distDir}/index.html not found. Run "npm run build" first.`);
  process.exit(2);
}

const indexHtml = readFileSync(join(distDir, 'index.html'), 'utf8');
const canonical = indexHtml.match(/<link[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
  ?? indexHtml.match(/<link[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);
if (!canonical) {
  console.error('check-third-party: no <link rel="canonical"> in dist/index.html; cannot tell the site origin.');
  process.exit(2);
}
const siteOrigin = new URL(canonical[1]).origin;

const failures = [];
const inertSeen = new Map();
const navSeen = new Set();

function fail(file, context, url) {
  failures.push(`${relative(distDir, file)}: ${context} → ${url}`);
}

function checkRequest(file, context, url) {
  const origin = originOf(url);
  if (origin && origin !== siteOrigin) fail(file, context, url);
}

function checkCss(file, css, label) {
  for (const m of css.matchAll(/url\(\s*([^)]+?)\s*\)/gi)) checkRequest(file, `${label} url()`, m[1]);
  for (const m of css.matchAll(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/gi)) checkRequest(file, `${label} @import`, m[1]);
}

const REQUEST_ATTRS = [
  // [tag, attribute]
  ['link', 'href'],
  ['script', 'src'],
  ['img', 'src'],
  ['img', 'srcset'],
  ['iframe', 'src'],
  ['source', 'src'],
  ['source', 'srcset'],
  ['video', 'src'],
  ['video', 'poster'],
  ['audio', 'src'],
  ['track', 'src'],
  ['embed', 'src'],
  ['object', 'data'],
  ['form', 'action'],
  ['input', 'src'],
  ['image', 'href'],
  ['use', 'href'],
];

function checkHtml(file, html) {
  for (const tag of html.matchAll(/<([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
    const name = tag[1].toLowerCase();
    const attrs = tag[2];
    for (const [t, a] of REQUEST_ATTRS) {
      if (t !== name) continue;
      const m = attrs.match(new RegExp(`\\s${a}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
      if (!m) continue;
      const value = m[2] ?? m[3] ?? '';
      const parts = a === 'srcset' ? value.split(',').map((s) => s.trim().split(/\s+/)[0]) : [value];
      for (const v of parts) checkRequest(file, `<${name} ${a}>`, v);
    }
    if (name === 'a') {
      const m = attrs.match(/\shref\s*=\s*("([^"]*)"|'([^']*)')/i);
      const href = m ? (m[2] ?? m[3] ?? '') : '';
      const origin = originOf(href);
      if (origin && origin !== siteOrigin) {
        const host = new URL(origin).host;
        if (NAVIGATION_HOSTS.has(host)) navSeen.add(host);
        else fail(file, '<a href> to a host not on the navigation allowlist', href);
      }
    }
    if (name === 'meta' && /http-equiv\s*=\s*["']?refresh/i.test(attrs)) {
      const m = attrs.match(/url\s*=\s*([^"'>\s;]+)/i);
      if (m) checkRequest(file, '<meta refresh>', m[1]);
    }
    const style = attrs.match(/\sstyle\s*=\s*("([^"]*)"|'([^']*)')/i);
    if (style) checkCss(file, style[2] ?? style[3] ?? '', 'style=""');
  }
  for (const m of html.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)) checkCss(file, m[1], '<style>');
}

function checkJs(file, js) {
  const lit = String.raw`\s*(["'\x60])((?:https?:)?\/\/[^"'\x60]+)\1`;
  const patterns = [
    ['fetch()', new RegExp(String.raw`\bfetch\(` + lit, 'g')],
    ['import()', new RegExp(String.raw`\bimport\(` + lit, 'g')],
    ['static import', new RegExp(String.raw`\bfrom` + lit, 'g')],
    ['sendBeacon()', new RegExp(String.raw`\.sendBeacon\(` + lit, 'g')],
    ['WebSocket', new RegExp(String.raw`\bnew\s+WebSocket\(` + lit, 'g')],
    ['EventSource', new RegExp(String.raw`\bnew\s+EventSource\(` + lit, 'g')],
    ['Worker', new RegExp(String.raw`\bnew\s+(?:Shared)?Worker\(` + lit, 'g')],
    ['importScripts()', new RegExp(String.raw`\bimportScripts\(` + lit, 'g')],
    ['XMLHttpRequest.open()', new RegExp(String.raw`\.open\(\s*["'][A-Z]+["']\s*,` + lit, 'g')],
    ['.src assignment', new RegExp(String.raw`\.src\s*=` + lit, 'g')],
  ];
  for (const [label, re] of patterns) for (const m of js.matchAll(re)) checkRequest(file, `JS ${label}`, m[2]);
}

function inventory(file, text) {
  for (const m of text.matchAll(/https?:\/\/[a-zA-Z0-9.-]+(?::\d+)?/g)) {
    const origin = originOf(m[0]);
    if (!origin || origin === siteOrigin || origin.startsWith('unparseable:')) continue;
    const host = new URL(origin).host;
    if (NAVIGATION_HOSTS.has(host)) navSeen.add(host);
    else if (INERT_HOSTS.has(host)) inertSeen.set(host, (inertSeen.get(host) ?? 0) + 1);
    else fail(file, 'absolute URL to an unreviewed host (add it to an allowlist with a reason, or remove it)', m[0]);
  }
}

const files = walk(distDir);
for (const file of files) {
  const text = readFileSync(file, 'utf8');
  const ext = extname(file);
  if (ext === '.html' || ext === '.svg') checkHtml(file, text);
  if (ext === '.css') checkCss(file, text, 'CSS');
  if (ext === '.js' || ext === '.mjs') checkJs(file, text);
  if (ext === '.html') for (const m of text.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) checkJs(file, m[1]);
  inventory(file, text);
}

console.log(`check-third-party: scanned ${files.length} files in ${distDir}/ against site origin ${siteOrigin}`);
if (navSeen.size) console.log(`  outbound navigation links (not requests): ${[...navSeen].sort().join(', ')}`);
for (const [host, n] of inertSeen) console.log(`  inert string ${host} ×${n}: ${INERT_HOSTS.get(host)}`);

if (failures.length) {
  console.error(`\ncheck-third-party: FAIL — ${failures.length} off-origin reference(s):`);
  for (const f of failures) console.error(`  ${f}`);
  process.exit(1);
}
console.log('check-third-party: PASS — no off-origin request targets in the build.');
