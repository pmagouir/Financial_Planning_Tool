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

  it('the AA-safe secondary (#94a3b8) is the declared text.secondary token', () => {
    const css = readFileSync(join(SRC, 'styles/global.css'), 'utf8');
    expect(css).toMatch(/--color-text-secondary:\s*#94a3b8/i);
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

// ── Gap-closure Stage 2 item 9: contrast is computed, not guessed (audit A1–A5, S7.1) ──
// Recomputes WCAG 2.x contrast for the contrast-corrected tokens straight from the @theme block,
// against the composited surfaces the app actually paints (Paper #101828, Ink #0a0f1e).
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
const token = (css: string, name: string): RGB => {
  const m = css.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i'));
  if (!m) throw new Error(`token --${name} missing from @theme`);
  return hexToRgb(m[1]);
};

describe('Stage 2 item 9 — computed contrast of the corrected tokens', () => {
  const css = readFileSync(join(SRC, 'styles/global.css'), 'utf8');
  const PAPER = hexToRgb('#101828');
  const INK = hexToRgb('#0a0f1e');
  const WHITE: RGB = [255, 255, 255];

  it('filled buttons: white text reaches 4.5:1 at rest and on hover', () => {
    expect(contrast(WHITE, token(css, 'color-accent-primary-strong'))).toBeGreaterThanOrEqual(4.5);
    expect(contrast(WHITE, token(css, 'color-accent-primary-hover'))).toBeGreaterThanOrEqual(4.5);
  });

  it('active sidebar tab: the label reaches 4.5:1 on its blue tint', () => {
    // Sidebar = Paper at 30% over Ink; active tab = accent-primary at 20% over the sidebar.
    const sidebar = over(PAPER, 0.3, INK);
    const tint = over(token(css, 'color-accent-primary'), 0.2, sidebar);
    expect(contrast(token(css, 'color-accent-primary-text'), tint)).toBeGreaterThanOrEqual(4.5);
  });

  it('control boundary (input border, slider unfilled track) reaches 3:1 on Paper and Ink', () => {
    const border = token(css, 'color-border-control');
    expect(contrast(border, PAPER)).toBeGreaterThanOrEqual(3);
    expect(contrast(border, INK)).toBeGreaterThanOrEqual(3);
  });

  it('the .fintech-input border and the slider track use the control-boundary value', () => {
    const value = css.match(/--color-border-control:\s*(#[0-9a-f]{6})/i)![1];
    const input = css.match(/\.fintech-input\s*\{[^}]*\}/)![0];
    expect(input).toContain(`border: 1px solid ${value}`);
    const track = css.match(/\.range-slider::-moz-range-track\s*\{[^}]*\}/)![0];
    expect(track).toContain(value);
  });

  it('slider thumb and fill reach 3:1 on Paper', () => {
    expect(contrast(token(css, 'color-accent-primary'), PAPER)).toBeGreaterThanOrEqual(3);
  });

  it('violet as text (#a78bfa) reaches 4.5:1 on Paper', () => {
    expect(contrast(token(css, 'color-accent-retirement-text'), PAPER)).toBeGreaterThanOrEqual(4.5);
  });

  it('placeholder text reaches 4.5:1 on the composited input fill', () => {
    const fill = over(hexToRgb('#334155'), 0.3, PAPER);
    const placeholder = css.match(/::placeholder\s*\{\s*color:\s*(#[0-9a-f]{6})/i)![1];
    expect(contrast(hexToRgb(placeholder), fill)).toBeGreaterThanOrEqual(4.5);
  });

  it('the shared Button primary variant uses the corrected fill, not #3b82f6 under white text', () => {
    const button = readFileSync(join(SRC, 'components/ui/Button.tsx'), 'utf8');
    expect(button).toContain('bg-accent-primary-strong text-white');
    expect(button).toContain('hover:bg-accent-primary-hover');
  });

  it('no component paints white text on the 3.68:1 blue (#3b82f6 / bg-accent-primary)', () => {
    const offenders = allSourceFiles(join(SRC, 'components')).filter((f) => {
      const src = readFileSync(f, 'utf8');
      return (
        /\bbg-accent-primary text-white\b/.test(src) ||
        /background:\s*'#3b82f6',\s*\n\s*color:\s*'#ffffff'/i.test(src)
      );
    });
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
