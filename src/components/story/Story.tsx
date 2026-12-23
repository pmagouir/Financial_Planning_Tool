import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';
import '../../styles/story.css';

// Scroll-story engine, React version of BRAIN's scroll-story skill (assets/story.js). The markup
// keeps that skill's attributes (data-story, data-beat, data-figure, data-option, data-choose) so
// its browser check runs against this page. Two differences:
//   - React renders each figure in its chapter or in the pinned stage; nothing moves DOM nodes that
//     React owns, so changing tabs mid-story is safe.
//   - Pinning depends on the story's own width, because the sidebar takes 256px of the window.
// Without JavaScript every chapter shows its complete figure and all of its text.

export interface FigureSize {
  w: number;
  h: number;
  /** Where the drawing may put marks and words. The land itself runs the full width. */
  left: number;
  right: number;
  /** Height of the ground, which holds the labels under the $0 line. */
  ground: number;
}

export interface Choice {
  id: string;
  label: string;
  /** What the figure shows in this view, for screen readers. */
  describe: string;
  /** Text shown with this view. */
  text: ReactNode;
}

export interface Beat {
  id: string;
  title: string;
  body: ReactNode;
  caption: string;
  note?: ReactNode;
  /** Drawing height when the figure sits in its own chapter. */
  height: number;
  /** Room for labels under the $0 line in that drawing. */
  ground: number;
  figure: (size: FigureSize, view: string) => ReactNode;
  describe?: string;
  choices?: { label: string; first: string; views: readonly Choice[] };
}

const PIN_WIDTH = 740;
const PIN_HEIGHT = 521;
// The size drawn on the server: a phone's, so labels stay readable there without JavaScript.
const FIRST_WIDTH = 375;
const MARGIN = 16;
/** Beside the text, the ground also holds the caption. */
const pinnedGround = (w: number) => (w < 900 ? 172 : 148);

const useBrowserLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const clamp = (n: number) => Math.min(1, Math.max(0, n));

function Figure({
  beat,
  view,
  fill,
  sky,
}: {
  beat: Beat;
  view: string;
  fill: boolean;
  sky: number;
}) {
  const box = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<FigureSize>({
    w: FIRST_WIDTH,
    h: beat.height,
    left: MARGIN,
    right: FIRST_WIDTH - MARGIN,
    ground: beat.ground,
  });
  // One drawing unit is one screen pixel, so a 14px label is 14px on every screen.
  useBrowserLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const w = el.clientWidth;
      // A phone on its side is short, and the buttons and their picture should fit it together.
      const h = fill ? el.clientHeight : Math.min(beat.height, Math.max(240, innerHeight * 0.8));
      if (!w || !h) return;
      // Beside its text, the drawing starts where the card ends and keeps the card's own margin.
      const card = fill && el.closest('[data-story]')?.querySelector('.story-card');
      const edge = card ? card.getBoundingClientRect() : null;
      const from = el.getBoundingClientRect().left;
      const left = edge ? edge.right - from + 40 : MARGIN;
      const right = w - (edge ? edge.left - from : MARGIN);
      const ground = fill ? pinnedGround(w) : beat.ground;
      setSize((s) =>
        s.w === w && s.h === h && s.left === left ? s : { w, h, left, right, ground }
      );
    };
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [beat.height, beat.ground, fill]);

  return (
    <figure className="story-figure">
      <div ref={box} className="story-canvas" data-sky={fill ? undefined : sky}>
        <svg
          data-figure
          data-for={beat.id}
          viewBox={`0 0 ${size.w} ${size.h}`}
          role="img"
          aria-label={describe(beat, view)}
        >
          {beat.figure(size, view)}
        </svg>
      </div>
      <figcaption>{beat.caption}</figcaption>
    </figure>
  );
}

const describe = (beat: Beat, view: string) =>
  beat.choices?.views.find((v) => v.id === view)?.describe ?? beat.describe ?? '';

interface StoryProps {
  beats: readonly Beat[];
  label: string;
  /** Every chapter but the last offers a way straight to the tool. */
  onSkip: () => void;
}

export function Story({ beats, label, onSkip }: StoryProps) {
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const land = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [views, setViews] = useState<Record<string, string>>(() =>
    Object.fromEntries(beats.map((b) => [b.id, b.choices?.first ?? '']))
  );
  const prefix = useId();

  // The scene depends only on scroll position, so scrolling back always reverses it.
  const update = useCallback(() => {
    const el = root.current;
    if (!el) return;
    const sections = [...el.querySelectorAll<HTMLElement>('[data-beat]')];
    const tops = sections.map((s) => s.getBoundingClientRect().top);
    const line = innerHeight * 0.54;
    let active = 0;
    tops.forEach((top, k) => {
      if (top <= line) active = k;
    });
    el.dataset.active = sections[active].id;
    // The sky behind every chapter changes on its own, slower than the figures.
    if (land.current) land.current.dataset.sky = String(active + 1);
    const st = stage.current;
    if (st) {
      // The figure stays whole while its text is read, then fades out and the next one in within a
      // few pixels of the change. Scroll position is the only thing that sets it: a second, timed
      // fade on the figures would print two charts over each other.
      const before = active ? line - tops[active] : Infinity;
      const after = (tops[active + 1] ?? Infinity) - line;
      st.style.opacity = String(clamp(Math.min(before, after) / (innerHeight * 0.05)));
    }
    const stuck = st ? parseFloat(getComputedStyle(st).top) || 0 : 0;
    const from = innerHeight * (st ? 0.64 : 0.85);
    const to = st ? Math.max(stuck + innerHeight * 0.08, innerHeight * 0.35) : innerHeight * 0.5;
    el.querySelectorAll<SVGSVGElement>('[data-figure]').forEach((svg, k) => {
      if (st) {
        svg.toggleAttribute('data-active', k === active);
        svg.closest('.story-figure')?.classList.toggle('is-active', k === active);
      }
      const top = st ? tops[k] : svg.getBoundingClientRect().top;
      svg.style.setProperty('--draw', clamp((from - top) / (from - to)).toFixed(3));
    });
  }, []);

  useBrowserLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    setReady(true);
    let printing = false;
    const fit = () =>
      setPinned(!printing && el.clientWidth >= PIN_WIDTH && innerHeight >= PIN_HEIGHT);
    // Paper has no scroll position, so each figure prints inside its own chapter.
    const print = (on: boolean) => () => {
      printing = on;
      flushSync(fit);
    };
    const beforePrint = print(true);
    const afterPrint = print(false);
    fit();
    let frame = 0;
    const queue = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    const resized = () => {
      fit();
      queue();
    };
    const watch = new ResizeObserver(resized);
    watch.observe(el);
    addEventListener('resize', resized);
    addEventListener('beforeprint', beforePrint);
    addEventListener('afterprint', afterPrint);
    addEventListener('scroll', queue, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      watch.disconnect();
      removeEventListener('resize', resized);
      removeEventListener('beforeprint', beforePrint);
      removeEventListener('afterprint', afterPrint);
      removeEventListener('scroll', queue);
    };
  }, [update]);

  // Set the scene before paint when the layout changes.
  useBrowserLayoutEffect(update, [pinned, update]);

  // Pinning changes the page height, so honor a #link again once it is done.
  useEffect(() => {
    const id = location.hash.slice(1);
    if (id && beats.some((b) => b.id === id)) document.getElementById(id)?.scrollIntoView();
  }, [beats, pinned]);

  const figure = (beat: Beat, fill: boolean) => (
    <Figure
      key={beat.id}
      beat={beat}
      view={views[beat.id]}
      fill={fill}
      sky={beats.indexOf(beat) + 1}
    />
  );

  return (
    <div
      ref={root}
      data-story
      role="region"
      aria-label={label}
      className={`story${ready ? ' is-ready' : ''}${pinned ? ' pinned' : ''}`}
    >
      {pinned && (
        <div ref={land} className="story-land" data-sky="1" aria-hidden="true">
          <div />
        </div>
      )}
      <div className="story-beats">
        {beats.map((beat) => (
          <section key={beat.id} id={beat.id} data-beat aria-labelledby={`${prefix}-${beat.id}`}>
            <div className="story-card">
              <h2 id={`${prefix}-${beat.id}`} tabIndex={-1}>
                {beat.title}
              </h2>
              {beat.body}
              {beat.choices && (
                <div className="story-choice" role="group" aria-label={beat.choices.label}>
                  {beat.choices.views.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      data-choose={v.id}
                      aria-pressed={views[beat.id] === v.id}
                      onClick={() => setViews((all) => ({ ...all, [beat.id]: v.id }))}
                    >
                      {v.label}
                    </button>
                  ))}
                </div>
              )}
              {pinned ? (
                // The pinned picture is hidden from screen readers; its description stays here.
                <p className="sr-only">
                  {describe(beat, views[beat.id])} {beat.caption}
                </p>
              ) : (
                figure(beat, false)
              )}
              {beat.choices && (
                <div aria-live="polite" className="story-views">
                  {beat.choices.views.map((v) => (
                    <div
                      key={v.id}
                      data-option={v.id}
                      data-on={views[beat.id] === v.id ? '' : undefined}
                    >
                      {v.text}
                    </div>
                  ))}
                </div>
              )}
              {beat.note && (
                <details className="story-note">
                  <summary>What this assumes</summary>
                  <p>{beat.note}</p>
                </details>
              )}
              {beat !== beats[beats.length - 1] && (
                <button type="button" className="story-skip" onClick={onSkip}>
                  Skip to your estimate
                </button>
              )}
            </div>
          </section>
        ))}
      </div>
      {pinned && (
        <div ref={stage} className="story-stage" aria-hidden="true">
          {beats.map((beat) => figure(beat, true))}
        </div>
      )}
      {pinned && (
        <svg
          className="story-edge"
          viewBox="0 0 1440 28"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path d="M0 14C300 -6 620 26 900 11S1300 0 1440 14V29H0Z" />
        </svg>
      )}
    </div>
  );
}
