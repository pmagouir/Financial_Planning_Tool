import { useState, useEffect, useRef } from 'react';
import { useReducedMotion } from 'framer-motion';

// Animated number that eases from its previous value to a new target. Purposeful motion: it draws
// the eye to a figure the user just changed.
//
// S8.5 and errors.md row 10 (content must never depend on an animation frame):
// - The first render, on the server and at hydration, shows the final value. Prerendered HTML and
//   a reader who never sees a frame both get the real number, never "0".
// - Only a later change of `value` animates.
// - prefers-reduced-motion never animates.
// - A setTimeout lands the target even if requestAnimationFrame is throttled (background tab).
function useCountUp(target: number, durationMs = 850): number {
  const reduce = useReducedMotion();
  const [display, setDisplay] = useState<number>(target);
  const shownRef = useRef<number>(target); // the value currently on screen

  useEffect(() => {
    const from = shownRef.current;
    if (from === target) return;
    if (reduce) {
      shownRef.current = target;
      setDisplay(target);
      return;
    }

    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      const eased = 1 - Math.pow(1 - t, 3); // easeOutCubic
      const next = from + (target - from) * eased;
      shownRef.current = next;
      setDisplay(next);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const safety = setTimeout(() => {
      shownRef.current = target;
      setDisplay(target);
    }, durationMs + 120);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(safety);
    };
  }, [target, reduce, durationMs]);

  return display;
}

interface CountUpProps {
  value: number;
  format: (n: number) => string;
  durationMs?: number;
}

// Renders `value`, formatted each frame by `format` (currency, percent and compact formats all
// work; the component is format-agnostic).
export function CountUp({ value, format, durationMs }: CountUpProps) {
  const n = useCountUp(value, durationMs);
  return <>{format(n)}</>;
}
