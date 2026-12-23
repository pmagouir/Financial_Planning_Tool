import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

// ── Guard tests for errors.md rows 5, 6, 10 (Pattern 4 — accessibility is measured) ──
// Static guards that lock the accessibility floor: banned-contrast colors never return as
// text, inputs keep their associated labels, the tab nav stays an APG tablist, and motion
// stays reduced-motion-safe. The behavioral pass (keyboard, computed contrast) is the
// jsx-a11y gate + the Claude_Preview observation recorded in the audit.

const SRC = join(process.cwd(), 'src');
const read = (rel: string) => readFileSync(join(SRC, rel), 'utf8');

// Wave 2 deleted all orphan/dead-code, so every .tsx under components/ is now a live
// component and the contrast scan covers the whole tree (no exclusions).
const ORPHAN: string[] = [];

function liveComponentFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) out.push(...liveComponentFiles(full));
    else if (entry.name.endsWith('.tsx')) out.push(full);
  }
  return out.filter((f) => !ORPHAN.some((o) => f.includes(o)));
}

describe('row 5 — contrast (canonical §7)', () => {
  it('no live component carries text in the banned colors #475569 or #64748b', () => {
    const offenders = liveComponentFiles(join(SRC, 'components')).filter((f) =>
      /#475569|#64748b/i.test(readFileSync(f, 'utf8'))
    );
    expect(offenders).toEqual([]);
  });

  it('the input placeholder uses the AA-safe secondary, not #64748b', () => {
    const css = read('styles/global.css');
    expect(css).toMatch(/::placeholder\s*\{\s*color:\s*var\(--c-muted\)/);
  });

  it('MoneyInput and RangeSlider helper text uses text-secondary, not text-muted', () => {
    for (const comp of ['components/ui/MoneyInput.tsx', 'components/ui/RangeSlider.tsx']) {
      expect(read(comp)).not.toContain('text-text-muted');
    }
  });
});

describe('row 6 — labels, ARIA, keyboard, focus', () => {
  it('MoneyInput and RangeSlider programmatically associate their label', () => {
    for (const comp of ['components/ui/MoneyInput.tsx', 'components/ui/RangeSlider.tsx']) {
      const src = read(comp);
      expect(src).toContain('useId');
      expect(src).toMatch(/htmlFor=\{[A-Za-z]+Id\}/);
      expect(src).toMatch(/id=\{[A-Za-z]+Id\}/);
      expect(src).toContain('aria-describedby');
    }
  });

  it('NavigationTabs implements the APG Tabs pattern', () => {
    const nav = read('components/NavigationTabs.tsx');
    expect(nav).toContain('role="tablist"');
    expect(nav).toContain('role="tab"');
    expect(nav).toContain('role="tabpanel"');
    expect(nav).toContain('aria-selected');
    expect(nav).toContain('aria-controls="tabpanel-main"');
    expect(nav).toMatch(/tabIndex=\{isActive \? 0 : -1\}/);
  });

  it('every Step 2 slider carries an accessible name (label or aria-label)', () => {
    // Step 2 renders the category name in a separate span, so each RangeSlider must
    // supply its own accessible name via aria-label (caught by live audit, not the linter).
    const step2 = read('components/Step2_RetirementDesign.tsx');
    const sliderCalls = (step2.match(/<RangeSlider/g) || []).length;
    const ariaLabels = (step2.match(/aria-label=/g) || []).length;
    expect(sliderCalls).toBeGreaterThan(0);
    expect(ariaLabels).toBeGreaterThanOrEqual(sliderCalls);
  });

  it('NavigationTabs handles arrow/Home/End keyboard navigation', () => {
    const nav = read('components/NavigationTabs.tsx');
    expect(nav).toContain('handleTablistKeyDown');
    for (const key of ['ArrowDown', 'ArrowUp', 'ArrowRight', 'ArrowLeft', 'Home', 'End']) {
      expect(nav).toContain(key);
    }
  });
});

describe('row 10 — reduced motion', () => {
  it('global.css honors prefers-reduced-motion', () => {
    expect(read('styles/global.css')).toContain('prefers-reduced-motion: reduce');
  });

  it('NavigationTabs gates Framer Motion on useReducedMotion', () => {
    const nav = read('components/NavigationTabs.tsx');
    expect(nav).toContain('useReducedMotion');
    expect(nav).toMatch(/initial=\{reduceMotion \? false/);
  });
});

// ── Wave 3 contrast hardening (errors.md rows 18, 19 — Pattern 4) ──
// The Wave 0 floor scanned the named hexes #475569/#64748b. The per-screen pass found two
// fresh ways the same defect slipped in: #1d2a44 used as text (Welcome) and sub-AA white-alpha
// (Step 1). These guards lock both. #1d2a44/#475569 stay legal as background/border/stroke.
describe('rows 18–19 — contrast hardening (Wave 3 per-screen pass)', () => {
  it('no live component uses #1d2a44 or #475569 as a TEXT color (§7: 1.72 / 2.36:1)', () => {
    // \bcolor: matches the standalone text property only — not backgroundColor/borderColor,
    // where #1d2a44 is a legitimate background/border token.
    const offenders = liveComponentFiles(join(SRC, 'components')).filter((f) =>
      /\bcolor:\s*['"]#(?:334155|475569)\b/i.test(readFileSync(f, 'utf8'))
    );
    expect(offenders).toEqual([]);
  });

  it('no live component uses sub-AA white-alpha (α < 0.5) as a TEXT color (§7)', () => {
    // rgba(255,255,255,α) with α below ~0.5 computes below AA on the #0a0f1e bg. \bcolor:
    // excludes backgroundColor (striped rows legitimately use rgba white at 0.02–0.06).
    const offenders = liveComponentFiles(join(SRC, 'components')).filter((f) =>
      /\bcolor:\s*['"]rgba\(\s*255\s*,\s*255\s*,\s*255\s*,\s*0?\.[0-4]\d*\s*\)/i.test(
        readFileSync(f, 'utf8')
      )
    );
    expect(offenders).toEqual([]);
  });
});

// ── Gap-closure Stage 2 items 10–12 (targets, structure, focus) ──
describe('Stage 2 — targets, structure and focus', () => {
  it('the tab panel carries no tabIndex (no invisible focus stop)', () => {
    const nav = read('components/NavigationTabs.tsx');
    const panel = nav.match(/role="tabpanel"[\s\S]*?>/)![0];
    expect(panel).not.toMatch(/tabIndex/);
  });

  it('NavigationTabs owns the one h1 (the banner) and moves focus to it', () => {
    const nav = read('components/NavigationTabs.tsx');
    expect((nav.match(/<h1\b/g) || []).length).toBe(1);
    expect(nav).toMatch(/<h1\s+ref=\{headingRef\}\s+tabIndex=\{-1\}/);
    expect(nav).not.toMatch(/<h2[^>]*>\s*Enough Plan/);
  });

  it('no view renders its own h1 under the banner (one h1 per view)', () => {
    const offenders = liveComponentFiles(join(SRC, 'components'))
      .filter((f) => !f.endsWith('NavigationTabs.tsx'))
      .filter((f) => !/\.test\.tsx?$/.test(f))
      .filter((f) => /<h1\b/.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('no code scrolls the page to the top on a step change (HSE-49)', () => {
    const offenders = liveComponentFiles(join(SRC, 'components')).filter((f) =>
      /scrollTo\(\{\s*top:\s*0|scrollTo\(0,\s*0\)/.test(readFileSync(f, 'utf8'))
    );
    expect(offenders).toEqual([]);
  });

  it('every view is wrapped in the error boundary', () => {
    const nav = read('components/NavigationTabs.tsx');
    expect(nav).toMatch(
      /<ErrorBoundary[\s\S]*<Suspense[\s\S]*\{renderContent\(\)\}[\s\S]*<\/Suspense>\s*\)\}\s*<\/ErrorBoundary>/
    );
  });

  it('the slider hit area is at least 24px tall and the visible track stays thin', () => {
    const css = read('styles/global.css');
    const box = css.match(/\.range-slider\s*\{[^}]*\}/)![0];
    expect(Number(box.match(/height:\s*(\d+)px/)![1])).toBeGreaterThanOrEqual(24);
    expect(read('components/ui/RangeSlider.tsx')).toContain('className="range-slider"');
  });

  it('RangeSlider always sets aria-valuetext', () => {
    const src = read('components/ui/RangeSlider.tsx');
    expect(src).toMatch(/aria-valuetext=\{formatDisplay\(/);
    expect(src).not.toMatch(/aria-valuetext=\{formatValue \?/);
  });

  it('violet #8b5cf6 is never a text color (use #a78bfa — errors.md row 20)', () => {
    const offenders = liveComponentFiles(join(SRC, 'components')).filter((f) =>
      /\bcolor:\s*['"]#8b5cf6|text-\[#8b5cf6\]/i.test(readFileSync(f, 'utf8'))
    );
    expect(offenders).toEqual([]);
  });

  it('MoneyInput exposes bounds, aria-invalid and a decimal keypad', () => {
    const src = read('components/ui/MoneyInput.tsx');
    expect(src).toContain('aria-invalid');
    expect(src).toContain('inputMode="decimal"');
    expect(src).toMatch(/min\?: number/);
    expect(src).toMatch(/max\?: number/);
  });
});
