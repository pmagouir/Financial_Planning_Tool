import { describe, it, expect } from 'vitest';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// ── Guard tests for errors.md row 4 (dead-token layer, Pattern 3 — canonical drift) ──
// These lock the token migration: dead `*-shiny-*` classes never return, the @theme
// block stays the single source, and the previously-ignored variant props stay wired.

const SRC = join(process.cwd(), 'src');

function allSourceFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...allSourceFiles(full));
    else if (/\.(tsx?|astro|css)$/.test(entry.name)) out.push(full);
  }
  return out;
}

describe('row 4 — dead-token layer', () => {
  it('no *-shiny-* class survives anywhere in src/', () => {
    const offenders = allSourceFiles(SRC)
      .filter((f) => !f.endsWith('design-system.test.ts')) // this file names the pattern
      .filter((f) => /shiny/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('global.css declares the canonical §6 palette in an @theme block', () => {
    const css = readFileSync(join(SRC, 'styles/global.css'), 'utf8');
    expect(css).toMatch(/@theme\s*\{/);
    // A representative spread of canonical §6 tokens must be present.
    for (const token of [
      '--color-background:',
      '--color-background-paper:',
      '--color-text-primary:',
      '--color-text-secondary:',
      '--color-accent-primary:',
      '--color-accent-success:',
      '--color-accent-danger:',
    ]) {
      expect(css).toContain(token);
    }
  });

  it('the AA-safe secondary is the declared text.secondary token', () => {
    const css = readFileSync(join(SRC, 'styles/global.css'), 'utf8');
    expect(css).toMatch(/--color-text-secondary:\s*var\(--c-muted\)/i);
  });

  it('tailwind.config.mjs is gone — @theme is the single token source', () => {
    expect(existsSync(join(process.cwd(), 'tailwind.config.mjs'))).toBe(false);
  });

  it('FintechCard reads its variant prop (the single card implementation)', () => {
    const src = readFileSync(join(SRC, 'components/ui/FintechCard.tsx'), 'utf8');
    expect(src).toMatch(/variant\s*&&\s*variantBorder\[variant\]/);
    expect(src).toContain('border-t-accent-');
  });

  it('one card, not three: MetricCard aliases FintechCard, and the white Card is gone', () => {
    // Consolidated to a single implementation so the variant treatment can never drift.
    const metric = readFileSync(join(SRC, 'components/ui/MetricCard.tsx'), 'utf8');
    expect(metric).toMatch(/export\s*\{\s*FintechCard as MetricCard\s*\}/);
    expect(existsSync(join(SRC, 'components/ui/Card.tsx'))).toBe(false);
  });
});

// ── Wave 3 token hygiene (errors.md row 20 — Pattern 3, canonical drift) ──
// The per-screen pass found off-canonical status hexes that pass contrast but break §6.
// #22c55e → accent.success #10b981; #f97316 → accent.warning #f59e0b. The violet #8b5cf6 is
// now CANONICAL (§6, ratified Wave 3) as the retirement/data-viz accent, so it is not banned —
// but it is large/chart-only; body-size violet uses #a78bfa.
describe('row 20 — off-canonical status hexes', () => {
  it('#22c55e and #f97316 never return anywhere in src/ (use #10b981 / #f59e0b — canonical §6)', () => {
    const offenders = allSourceFiles(SRC)
      .filter((f) => !f.endsWith('design-system.test.ts')) // this file names the pattern
      .filter((f) => /#22c55e|#f97316/i.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });
});

// ── Aesthetic 3.0 (2026-12-02): contrast is computed for BOTH themes, from the token blocks ──
// Every color is a --c-* token defined once for light (:root) and once for dark
// (:root[data-theme='dark']). These tests recompute WCAG 2.x contrast for every text, control and
// mark pair in each theme, so a token change that breaks either mode fails here (audit A1–A5, S7.1).
type RGB = [number, number, number];
const hexToRgb = (h: string): RGB => {
  const s = h.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)) as RGB;
};
const over = (fg: RGB, alpha: number, bg: RGB): RGB =>
  fg.map((c, i) => Math.round(c * alpha + bg[i] * (1 - alpha))) as RGB;
const luminance = (rgb: RGB) => {
  const [r, g, b] = rgb.map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: RGB, b: RGB) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

const CSS = readFileSync(join(SRC, 'styles/global.css'), 'utf8');
const tokenBlock = (selector: RegExp): Record<string, RGB> => {
  const m = CSS.match(selector);
  if (!m) throw new Error(`token block ${selector} missing from global.css`);
  const out: Record<string, RGB> = {};
  for (const t of m[1].matchAll(/--c-([a-z0-9-]+):\s*(#[0-9a-f]{6})\b/gi))
    out[t[1]] = hexToRgb(t[2]);
  return out;
};
const THEMES = {
  light: tokenBlock(/:root\s*\{([^}]*)\}/),
  dark: tokenBlock(/:root\[data-theme='dark'\]\s*\{([^}]*)\}/),
};
const WHITE: RGB = [255, 255, 255];

describe('Aesthetic 3.0: both themes define the same tokens', () => {
  it('every light token has a dark value and the reverse', () => {
    expect(Object.keys(THEMES.dark).sort()).toEqual(Object.keys(THEMES.light).sort());
    expect(Object.keys(THEMES.light).length).toBeGreaterThanOrEqual(20);
  });
});

describe.each(Object.entries(THEMES))('computed contrast, %s theme', (_mode, c) => {
  const surfaces = { bg: c.bg, paper: c.paper, subtle: c.subtle, field: c.field };
  const text = [
    'ink',
    'ink2',
    'muted',
    'interactive-text',
    'money-text',
    'warn-text',
    'danger-text',
    'violet-text',
  ];

  it.each(text)('text %s reaches 4.5:1 on every surface', (name) => {
    for (const [surface, rgb] of Object.entries(surfaces)) {
      expect(contrast(c[name], rgb), `${name} on ${surface}`).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('the Welcome headline, copy and link reach 4.5:1 on the picture sky', () => {
    for (const name of ['ink', 'money', 'muted', 'interactive-text'])
      expect(contrast(c[name], c['scene-sky']), name).toBeGreaterThanOrEqual(4.5);
  });

  it('the story labels reach 4.5:1 on every sky and on the ground', () => {
    for (const sky of ['sky-1', 'sky-2', 'sky-3', 'sky-4'])
      for (const name of ['ink', 'muted', 'money-text', 'warn-text'])
        expect(contrast(c[name], c[sky]), `${name} on ${sky}`).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c.ink, c['scene-near'])).toBeGreaterThanOrEqual(4.5);
  });

  it('filled buttons: white text reaches 4.5:1 at rest and on hover', () => {
    expect(contrast(WHITE, c['interactive-fill'])).toBeGreaterThanOrEqual(4.5);
    expect(contrast(WHITE, c['interactive-hover'])).toBeGreaterThanOrEqual(4.5);
  });

  it('control boundary (input border, slider track) reaches 3:1 on paper, page and field', () => {
    for (const s of [c.paper, c.bg, c.field])
      expect(contrast(c.control, s)).toBeGreaterThanOrEqual(3);
  });

  it('slider, focus ring and chart marks reach 3:1 on paper and page (WCAG 1.4.11)', () => {
    for (const mark of ['interactive', 'money', 'warn', 'danger', 'violet']) {
      expect(contrast(c[mark], c.paper), mark).toBeGreaterThanOrEqual(3);
      expect(contrast(c[mark], c.bg), mark).toBeGreaterThanOrEqual(3);
    }
  });

  it('active sidebar tab: the label reaches 4.5:1 on its tint', () => {
    // Sidebar = paper at 30% over the page; active tab = interactive at 20% over the sidebar.
    const sidebar = over(c.paper, 0.3, c.bg);
    const tint = over(c.interactive, 0.2, sidebar);
    expect(contrast(c['interactive-text'], tint)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(c['interactive-text'], c['interactive-tint'])).toBeGreaterThanOrEqual(4.5);
  });
});

describe('Aesthetic 3.0: tokens are used, not bypassed', () => {
  it('the input border and the slider track use the control token; placeholder uses muted', () => {
    const input = CSS.match(/\.fintech-input\s*\{[^}]*\}/)![0];
    expect(input).toContain('border: 1px solid var(--c-control)');
    expect(CSS.match(/\.range-slider::-moz-range-track\s*\{[^}]*\}/)![0]).toContain(
      'var(--c-control)'
    );
    expect(CSS).toMatch(/::placeholder\s*\{\s*color:\s*var\(--c-muted\)/);
  });

  it('no component hard-codes a hex color (white on a filled button is the one exception)', () => {
    const offenders = allSourceFiles(join(SRC, 'components'))
      .filter((f) => !/\.test\.tsx?$/.test(f))
      .flatMap((f) =>
        [...readFileSync(f, 'utf8').matchAll(/#[0-9a-fA-F]{6}\b/g)]
          .map((m) => m[0].toLowerCase())
          .filter((hex) => hex !== '#ffffff')
          .map((hex) => `${f}: ${hex}`)
      );
    expect(offenders).toEqual([]);
  });

  it('the shared Button primary variant uses the filled token under white text', () => {
    const button = readFileSync(join(SRC, 'components/ui/Button.tsx'), 'utf8');
    expect(button).toContain('bg-accent-primary-strong text-white');
    expect(button).toContain('hover:bg-accent-primary-hover');
  });

  it('no component paints white text on the mark-weight interactive color', () => {
    const offenders = allSourceFiles(join(SRC, 'components')).filter((f) =>
      /\bbg-accent-primary text-white\b/.test(readFileSync(f, 'utf8'))
    );
    expect(offenders).toEqual([]);
  });
});

// ── Stage 1 item 1: one formatter set (QA-R-01, QA-R-19) ──
describe('Stage 1 item 1 — no component defines its own money formatter', () => {
  it('only results/format.ts formats currency', () => {
    const offenders = allSourceFiles(join(SRC, 'components'))
      .filter((f) => !f.endsWith(join('results', 'format.ts')))
      .filter((f) => !/\.test\.tsx?$/.test(f))
      .filter((f) => {
        const src = readFileSync(f, 'utf8');
        return (
          /(const|function)\s+(formatCurrency|formatLarge|formatMonthly|formatPercent)\b/.test(
            src
          ) || /style:\s*'currency'/.test(src)
        );
      });
    expect(offenders).toEqual([]);
  });
});
