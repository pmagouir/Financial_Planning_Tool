import type { FigureSize } from './Story';
import {
  EXAMPLE,
  PLAN_ROWS,
  SAVINGS_PATH,
  SPEND_VIEWS,
  YEARS_OF_NEED,
} from '../../data/storyExample';
import { formatCurrency, formatLarge } from '../results/format';

// Hand-drawn SVG, one unit per screen pixel, no chart library. Names and headline figures show from
// the start and never count up; only the marks draw as a chapter arrives.

const at = (start: number, length: number) =>
  ({ '--at': start, '--for': length }) as React.CSSProperties;

/** To the nearest thousand: the story speaks in round figures. */
export const about = (n: number) => formatCurrency(Math.round(n / 1000) * 1000);
/** The number itself: "$885,000", or "$1.03 million" from a million up. */
export const total = (n: number) =>
  n < 1_000_000 ? about(n) : `$${(n / 1_000_000).toFixed(2)} million`;
/** Simulations out of 1,000 as "44 in 100". */
export const inHundred = (n: number) => `${Math.round(n / 10)} in 100`;

/** Chapter 1: a year of spending, split into what Social Security pays and what savings must. */
export function YearBar({ w, h }: FigureSize) {
  const year = EXAMPLE.spend * 12;
  const need = year - EXAMPLE.socialSecurity;
  const split = (w * EXAMPLE.socialSecurity) / year;
  const height = Math.min(84, h * 0.3);
  const y = (h - height) / 2 + 12;
  return (
    <>
      <text className="num big" y={y - 58}>
        {formatCurrency(year)}
      </text>
      <text className="quiet" y={y - 34}>
        a year of spending
      </text>
      <rect className="fill-income pale" y={y} width={split - 1} height={height} />
      <rect className="fill-need pale" x={split + 1} y={y} width={w - split - 1} height={height} />
      <rect
        className="fill-income draw-bar"
        style={at(0, 0.35)}
        y={y}
        width={split - 1}
        height={height}
      />
      <rect
        className="fill-need draw-bar"
        style={at(0.4, 0.5)}
        x={split + 1}
        y={y}
        width={w - split - 1}
        height={height}
      />
      <text className="num" y={y + height + 26} style={{ fontSize: 17 }}>
        {formatCurrency(EXAMPLE.socialSecurity)}
      </text>
      <text className="quiet" y={y + height + 46}>
        Social Security
      </text>
      <text className="num" x={w} y={y + height + 26} textAnchor="end" style={{ fontSize: 17 }}>
        {formatCurrency(need)}
      </text>
      <text className="quiet" x={w} y={y + height + 46} textAnchor="end">
        From savings
      </text>
    </>
  );
}

/** Chapter 2: about 25 years of need side by side. Spending changes the height of every block. */
export function YearBlocks({ w, h }: FigureSize, spend: string) {
  const view = SPEND_VIEWS.find((v) => String(v.spend) === spend) ?? SPEND_VIEWS[1];
  const most = Math.max(...SPEND_VIEWS.map((v) => v.need));
  const count = Math.ceil(YEARS_OF_NEED);
  const step = w / count;
  const base = h - 26;
  const tall = base - 96;
  const wide = (k: number) => step * 0.7 * Math.min(1, YEARS_OF_NEED - k);
  const scale = { transform: `scaleY(${view.need / most})` };
  return (
    <>
      <text className="num big" y={30}>
        {total(view.number)}
      </text>
      <text className="quiet" y={54}>
        about 25 blocks of {formatCurrency(view.need)}
      </text>
      {Array.from({ length: count }, (_, k) => (
        <g key={k} className="story-column" style={scale}>
          <rect
            className="fill-need pale"
            x={k * step}
            y={base - tall}
            width={wide(k)}
            height={tall}
          />
          <rect
            className="fill-need draw-in"
            style={at((k / count) * 0.85, 0.08)}
            x={k * step}
            y={base - tall}
            width={wide(k)}
            height={tall}
          />
        </g>
      ))}
      <text className="quiet" y={h - 4}>
        1 year
      </text>
      <text className="quiet" x={w} y={h - 4} textAnchor="end">
        about 25
      </text>
    </>
  );
}

/** Chapter 3: savings by age against the number, with the range of simulated markets. */
export function SavingsRange({ w, h }: FigureSize) {
  const number = SPEND_VIEWS[1].number;
  const right = w - 84;
  const base = h - 26;
  const top = 14;
  const years = SAVINGS_PATH.length - 1;
  const x = (k: number) => (k / years) * right;
  const y = (v: number) => base - (v / 1_400_000) * (base - top);
  const line = (pick: 0 | 1 | 2) => SAVINGS_PATH.map((p, k) => `${x(k)},${y(p[pick])}`);
  const [rough, middle, strong] = SAVINGS_PATH[years];
  const ends = [
    { value: strong, name: 'strong' },
    { value: middle, name: 'middle' },
    { value: rough, name: 'rough' },
  ];
  return (
    <>
      <line x1={0} x2={w} y1={base} y2={base} stroke="var(--c-line)" />
      <g className="draw-wipe" style={at(0.05, 0.75)}>
        <polygon
          points={[...line(2), ...line(0).reverse()].join(' ')}
          fill="var(--c-money)"
          fillOpacity={0.18}
        />
        <polyline
          points={line(1).join(' ')}
          fill="none"
          stroke="var(--c-money)"
          strokeWidth={3}
          strokeLinejoin="round"
        />
      </g>
      <circle
        className="fill-savings draw-in"
        style={at(0, 0.05)}
        cx={0}
        cy={y(EXAMPLE.saved)}
        r={5}
      />
      <line
        x1={0}
        x2={right}
        y1={y(number)}
        y2={y(number)}
        stroke="var(--c-ink)"
        strokeWidth={2}
        strokeDasharray="6 5"
      />
      <text className="num halo" y={y(number) - 30} style={{ fontSize: 17 }}>
        {about(number)}
      </text>
      <text className="quiet halo" y={y(number) - 11}>
        their number
      </text>
      {ends.map((e, k) => (
        <g key={e.name} className="draw-in" style={at(0.8 + k * 0.05, 0.08)}>
          <text className="num" x={right + 10} y={y(e.value) + 1}>
            {e.value < 1_000_000 ? formatLarge(e.value) : `$${(e.value / 1_000_000).toFixed(1)}M`}
          </text>
          <text className="quiet" x={right + 10} y={y(e.value) + 18}>
            {e.name}
          </text>
        </g>
      ))}
      <text className="quiet" y={h - 4}>
        Age {EXAMPLE.age}
      </text>
      <text className="quiet" x={right} y={h - 4} textAnchor="end">
        Age {EXAMPLE.retireAt}
      </text>
    </>
  );
}

/** Chapter 4: the gap between savings and the number, for the plan and two changes to it. */
export function GapRows({ w, h }: FigureSize) {
  // From zero, so the distance still to go is drawn at its true share of the number.
  const x = (v: number) => (v / 1_000_000) * w;
  const top = 34;
  const row = (h - top) / PLAN_ROWS.length;
  return (
    <>
      <circle className="fill-savings" cx={7} cy={9} r={6} />
      <text x={19} y={14}>
        Savings
      </text>
      <rect className="fill-number" x={86} y={1} width={4} height={16} />
      <text x={97} y={14}>
        Number
      </text>
      <text className="quiet" x={w} y={14} textAnchor="end">
        Lasts to {EXAMPLE.planTo}
      </text>
      {PLAN_ROWS.map((r, k) => {
        const y = top + k * row;
        const mark = y + 46;
        // From the rounded figures on screen, so a reader's own subtraction agrees.
        const gap = (Math.round(r.savings / 1000) - Math.round(r.number / 1000)) * 1000;
        // The middle of 1,000 simulations moves by about $17,000 from one draw to the next, so a
        // smaller gap than that says nothing about being short or ahead.
        const even = Math.abs(gap) < 20_000;
        const tone = even ? 'var(--c-ink)' : gap < 0 ? 'var(--c-warn)' : 'var(--c-money)';
        return (
          <g key={r.label} className="draw-in" style={at(k * 0.32, 0.16)}>
            <line x1={0} x2={w} y1={y} y2={y} stroke="var(--c-line)" />
            <text y={y + 23} style={{ fontWeight: 600 }}>
              {r.label}
            </text>
            <text className="num" x={w} y={y + 23} textAnchor="end">
              {inHundred(r.lasts)}
            </text>
            <line x1={0} x2={w} y1={mark} y2={mark} stroke="var(--c-line)" strokeWidth={2} />
            <line
              x1={0}
              x2={x(r.savings)}
              y1={mark}
              y2={mark}
              stroke="var(--c-money)"
              strokeWidth={5}
            />
            {gap < 0 && !even && (
              <line
                x1={x(r.savings)}
                x2={x(r.number)}
                y1={mark}
                y2={mark}
                stroke={tone}
                strokeWidth={5}
              />
            )}
            <rect className="fill-number" x={x(r.number) - 2} y={mark - 10} width={4} height={20} />
            <circle className="fill-savings" cx={x(r.savings)} cy={mark} r={6} />
            <text className="num quiet" y={mark + 27} style={{ fontWeight: 400 }}>
              {formatLarge(r.savings)} of {formatLarge(r.number)}
            </text>
            <text
              x={w}
              y={mark + 27}
              textAnchor="end"
              className={even ? undefined : 'num'}
              style={{ fill: even ? tone : `${tone.slice(0, -1)}-text)` }}
            >
              {even ? 'about even' : `${about(Math.abs(gap))} ${gap < 0 ? 'short' : 'ahead'}`}
            </text>
          </g>
        );
      })}
    </>
  );
}
