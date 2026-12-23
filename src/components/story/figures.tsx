import type { FigureSize } from './Story';
import { EXAMPLE, PLAN_ROWS, SAVINGS_PATH, SPEND_VIEWS } from '../../data/storyExample';
import { Bench, Crown, Tree } from '../scenery';
import { formatCurrency, formatLarge } from '../results/format';

// The story's landscape. One unit per screen pixel, no chart library. Everything that grows here is
// drawn to scale from storyExample.ts and stands on the ground line, which is $0. Only the pale hills
// behind chapters 1 and 4 are scenery. Names and headline figures show from the start and never count
// up; the trees and hills draw as a chapter arrives.

const at = (start: number, length: number) =>
  ({ '--at': start, '--for': length }) as React.CSSProperties;

/** To the nearest thousand: the story speaks in round figures. */
export const about = (n: number) => formatCurrency(Math.round(n / 1000) * 1000);
/** The number itself: "$885,000", or "$1.03 million" from a million up. */
export const total = (n: number) =>
  n < 1_000_000 ? about(n) : `$${(n / 1_000_000).toFixed(2)} million`;
/** Simulations out of 1,000 as "44 in 100". */
export const inHundred = (n: number) => `${Math.round(n / 10)} in 100`;

/** The $0 line every figure stands on, and the ground below it that holds the labels. */
function Ground({ w, h, ground }: FigureSize) {
  return <rect className="scene-near" y={h - ground} width={w} height={ground + 1} />;
}

/** Scenery only: two pale ridges behind the trees. */
function FarHills({ w, h, ground }: FigureSize) {
  const y = h - ground;
  const r = Math.min(90, (h - ground) * 0.2);
  return (
    <g className="scene-haze">
      <path
        className="scene-far"
        d={`M0 ${y - r}C${w * 0.2} ${y - r * 1.8} ${w * 0.35} ${y - r * 0.6} ${w * 0.55} ${y - r}S${w * 0.85} ${y - r * 1.9} ${w} ${y - r * 1.3}V${y}H0Z`}
      />
      <path
        className="scene-mid"
        d={`M0 ${y - r * 0.3}C${w * 0.25} ${y - r * 0.9} ${w * 0.5} ${y - r * 0.1} ${w * 0.7} ${y - r * 0.5}S${w * 0.9} ${y - r * 0.7} ${w} ${y - r * 0.4}V${y}H0Z`}
      />
    </g>
  );
}

/** Chapter 1: twelve months of spending, one tree each. Social Security covers the tan ones. */
export function YearOfTrees(size: FigureSize) {
  const { h, left, right, ground } = size;
  const year = EXAMPLE.spend * 12;
  const need = year - EXAMPLE.socialSecurity;
  const covered = EXAMPLE.socialSecurity / EXAMPLE.spend;
  const base = h - ground;
  const gap = 14;
  const step = (right - left - gap) / 12;
  const tall = Math.min(step * 4.4, (base - 90) * 0.68);
  const x = (k: number) => left + step * (k + 0.5) + (k >= covered ? gap : 0);
  const split = left + step * covered;
  const drop = left > 100 ? 8 : 0; // beside the text, the total is set larger
  const top = Math.max(44, base - tall - 84);
  return (
    <>
      <FarHills {...size} />
      <text className="num big" x={left} y={top}>
        {formatCurrency(year)}
      </text>
      <text className="quiet" x={left} y={top + 24 + drop}>
        a year of spending
      </text>
      {Array.from({ length: 12 }, (_, k) => {
        const kind = k < covered ? 'income' : 'savings';
        return (
          <g key={k}>
            <g className="pale">
              <Tree x={x(k)} y={base + 1} height={tall} width={step * 0.92} kind={kind} />
            </g>
            <g className="draw-in" style={at((k / 12) * 0.85, 0.12)}>
              <Tree x={x(k)} y={base + 1} height={tall} width={step * 0.92} kind={kind} />
            </g>
          </g>
        );
      })}
      <Ground {...size} />
      <path className="land-rule" d={`M${left + 2} ${base + 12}H${split - 2}`} />
      <path className="land-rule" d={`M${split + gap + 2} ${base + 12}H${right - 2}`} />
      <text className="num" x={left} y={base + 36} style={{ fontSize: 17 }}>
        {formatCurrency(EXAMPLE.socialSecurity)}
      </text>
      <text x={left} y={base + 56}>
        Social Security
      </text>
      <text className="num" x={split + gap} y={base + 36} style={{ fontSize: 17 }}>
        {formatCurrency(need)}
      </text>
      <text x={split + gap} y={base + 56}>
        From savings
      </text>
    </>
  );
}

/** Chapter 2: the number as one tree. Its height is the number, so spending makes it grow or shrink. */
export function NumberTree(size: FigureSize, spend: string) {
  const { h, left, right, ground } = size;
  const view = SPEND_VIEWS.find((v) => String(v.spend) === spend) ?? SPEND_VIEWS[1];
  const usual = SPEND_VIEWS[1];
  const most = SPEND_VIEWS[SPEND_VIEWS.length - 1].number;
  const drop = left > 100 ? 26 : 0; // beside the text, the total is set larger
  const base = h - ground;
  const full = Math.min(base - 92 - drop * 1.3, (right - left) * 0.95);
  const tall = (v: number) => (v / most) * full;
  const width = Math.min((right - left) * 0.74, full * 0.82);
  const x = right - width / 2;
  return (
    <>
      <FarHills {...size} />
      {/* Drawn at the tallest, then lowered into the ground, so only its height ever changes. */}
      <g className="story-rise" style={{ transform: `translateY(${full - tall(view.number)}px)` }}>
        <g className="draw-rise">
          <Crown x={x} y={base} height={full} width={width} rooted={false} />
        </g>
      </g>
      {view !== usual && (
        <>
          <path className="number-under" d={`M${left} ${base - tall(usual.number)}H${right}`} />
          <path className="number-line" d={`M${left} ${base - tall(usual.number)}H${right}`} />
          <text className="quiet" x={left} y={base - tall(usual.number) + 20}>
            at {formatCurrency(usual.spend)}
          </text>
        </>
      )}
      <Ground {...size} />
      <text className="num big" x={left} y={40 + drop}>
        {total(view.number)}
      </text>
      <text className="quiet" x={left} y={64 + drop * 1.3}>
        about 25 years of {formatCurrency(view.need)}
      </text>
    </>
  );
}

/** Chapter 3: three hills, one for each market. The sun stands as high as the number. */
export function SavingsHills(size: FigureSize) {
  const { h, left, right, ground } = size;
  const number = SPEND_VIEWS[1].number;
  const end = right - 78;
  const base = h - ground;
  const top = 40;
  const years = SAVINGS_PATH.length - 1;
  const x = (k: number) => left + (k / years) * (end - left);
  const y = (v: number) => base - (v / 1_400_000) * (base - top);
  const line = (pick: 0 | 1 | 2) =>
    SAVINGS_PATH.map((p, k) => `${x(k).toFixed(1)} ${y(p[pick]).toFixed(1)}`).join('L');
  const hill = (pick: 0 | 1 | 2) => `M${left} ${base}L${line(pick)}V${base}Z`;
  const [rough, middle, strong] = SAVINGS_PATH[years];
  const ends = [
    { value: strong, name: 'strong' },
    { value: middle, name: 'middle' },
    { value: rough, name: 'rough' },
  ];
  const short = (Math.round(number / 1000) - Math.round(middle / 1000)) * 1000;
  const mid = (y(number) + y(middle)) / 2;
  const sun = Math.min(34, (base - top) * 0.1);
  return (
    <>
      <circle className="scene-sun" cx={left + sun + 4} cy={y(number)} r={sun} />
      <g className="draw-wipe" style={at(0.05, 0.75)}>
        <path className="hill-strong" d={hill(2)} />
        <path className="hill-middle" d={hill(1)} />
        <path className="hill-rough" d={hill(0)} />
        <path className="ridge" d={`M${line(1)}`} />
      </g>
      <circle
        className="fill-savings draw-in"
        style={at(0, 0.05)}
        cx={left}
        cy={y(EXAMPLE.saved)}
        r={5}
      />
      <path className="number-line" d={`M${left} ${y(number)}H${end}`} />
      <text className="num" x={left + sun * 2 + 14} y={y(number) - 30} style={{ fontSize: 17 }}>
        {about(number)}
      </text>
      <text className="quiet" x={left + sun * 2 + 14} y={y(number) - 11}>
        their number
      </text>
      <g className="draw-in" style={at(0.8, 0.15)}>
        <path className="shortfall" d={`M${end} ${y(middle)}V${y(number)}`} />
        <text className="num warn halo" x={end - 12} y={mid + 5} textAnchor="end">
          {formatLarge(short)} short
        </text>
      </g>
      {ends.map((e, k) => (
        <g key={e.name} className="draw-in" style={at(0.8 + k * 0.05, 0.08)}>
          <text className="num" x={end + 10} y={y(e.value) + 5}>
            {e.value < 1_000_000 ? formatLarge(e.value) : `$${(e.value / 1_000_000).toFixed(1)}M`}
          </text>
          <text className="quiet" x={end + 10} y={y(e.value) + 23}>
            {e.name}
          </text>
        </g>
      ))}
      <Ground {...size} />
      <text x={left} y={base + 24}>
        Age {EXAMPLE.age}
      </text>
      <text x={end} y={base + 24} textAnchor="end">
        Age {EXAMPLE.retireAt}
      </text>
    </>
  );
}

const wrap = (label: string, chars: number) =>
  label.split(' ').reduce<string[]>((lines, word) => {
    const last = lines[lines.length - 1];
    if (last !== undefined && last.length + word.length < chars) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else lines.push(word);
    return lines;
  }, []);

/** Chapter 4: savings grow as tall as the tree, against the number, for the plan and two changes. */
export function GapTrees(size: FigureSize) {
  const { h, left, right, ground } = size;
  const base = h - ground;
  const column = (right - left) / PLAN_ROWS.length;
  const tall = (v: number) => (v / 1_000_000) * Math.min(base - 64, column * 2.35);
  const crown = Math.min(column * 0.9, tall(PLAN_ROWS[0].savings) * 0.85);
  return (
    <>
      <FarHills {...size} />
      {PLAN_ROWS.map((r, k) => {
        const x = left + column * (k + 0.5);
        // From the rounded figures on screen, so a reader's own subtraction agrees.
        const gap = (Math.round(r.savings / 1000) - Math.round(r.number / 1000)) * 1000;
        // The middle of 1,000 simulations moves by about $17,000 from one draw to the next, so a
        // smaller gap than that says nothing about being short or ahead.
        const even = Math.abs(gap) < 20_000;
        const tone = even ? 'var(--c-ink)' : gap < 0 ? 'var(--c-warn-text)' : 'var(--c-money-text)';
        const above = base - tall(Math.max(r.savings, r.number));
        return (
          <g key={r.label} className="draw-in" style={at(k * 0.32, 0.16)}>
            <Crown x={x} y={base + 2} height={tall(r.savings) + 2} width={crown} />
            {k === PLAN_ROWS.length - 1 && (
              <Bench x={x + crown * 0.3} y={base + 4} scale={crown / 260} />
            )}
            <path
              className="number-under"
              d={`M${x - column * 0.44} ${base - tall(r.number)}h${column * 0.88}`}
            />
            <path
              className="number-line"
              d={`M${x - column * 0.44} ${base - tall(r.number)}h${column * 0.88}`}
            />
            <text
              x={x}
              y={above - 14}
              textAnchor="middle"
              className={even ? undefined : 'num'}
              style={{ fill: tone, fontWeight: 600 }}
            >
              {even ? 'about even' : `${formatLarge(Math.abs(gap))} ${gap < 0 ? 'short' : 'ahead'}`}
            </text>
            {k === 0 && (
              <text className="quiet" x={x} y={base - tall(r.number) + 19} textAnchor="middle">
                their number
              </text>
            )}
          </g>
        );
      })}
      <Ground {...size} />
      {PLAN_ROWS.map((r, k) => {
        const x = left + column * (k + 0.5);
        return (
          <g key={r.label} textAnchor="middle">
            <text className="num" x={x} y={base + 26} style={{ fontSize: 18 }}>
              {inHundred(r.lasts)}
            </text>
            <text x={x} y={base + 48}>
              last to {EXAMPLE.planTo}
            </text>
            {wrap(r.label, Math.floor(column / 8)).map((words, i) => (
              <text key={words} x={x} y={base + 69 + i * 17} style={{ fontWeight: 600 }}>
                {words}
              </text>
            ))}
          </g>
        );
      })}
    </>
  );
}
