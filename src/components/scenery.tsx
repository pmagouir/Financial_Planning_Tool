// The trees, bench and people that the Welcome picture and its story share. Every shape is drawn
// once here and sized by the caller; colors come from the --c-scene-* tokens (styles/welcome.css).

interface TreeProps {
  /** Center of the trunk, at the ground. */
  x: number;
  y: number;
  height: number;
  width: number;
}

/** A young tree. "income" trees are the pale ones, paid for by Social Security. */
export function Tree({ x, y, height, width, kind }: TreeProps & { kind: 'savings' | 'income' }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${width / 52} ${height / 101})`} className={kind}>
      <path className="scene-trunk" d="M-3 0-2-60H2L3 0Z" />
      <ellipse className="scene-leaf" cx="0" cy="-66" rx="26" ry="35" />
      <path className="scene-leaf-lit" d="M0-101A26 35 0 0 0-19-42C-4-52 4-78 0-101Z" />
    </g>
  );
}

const LEAVES = [
  [-74, -158, 46],
  [76, -156, 48],
  [-44, -206, 54],
  [46, -208, 56],
  [0, -244, 52],
  [0, -172, 50],
] as const;
const LIT = [
  [-82, -170, 26],
  [-52, -222, 32],
  [-6, -262, 28],
  [40, -196, 22],
] as const;

/** The grown tree. Its crown keeps one size, so only its height says how much was saved. */
export function Crown({ x, y, height, width, rooted = true }: TreeProps & { rooted?: boolean }) {
  const s = width / 244;
  const trunk = height / s;
  const lift = trunk - 296;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path
        className="scene-trunk"
        d={`${rooted ? 'M-24 0C-12-20-12-60' : 'M-17 0L'}-14 ${-104 - lift}L-52 ${-150 - lift}-45 ${-156 - lift}-9 ${-124 - lift}-6 ${-170 - lift}H7L9 ${-116 - lift} 48 ${-152 - lift} 55 ${-145 - lift} 15 ${-96 - lift}${rooted ? 'C13-60 14-20 28 0Z' : 'L18 0Z'}`}
      />
      <g transform={`translate(0 ${-lift})`}>
        <g className="scene-leaf">
          {LEAVES.map(([cx, cy, r]) => (
            <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
        <g className="scene-leaf-lit">
          {LIT.map(([cx, cy, r]) => (
            <circle key={`${cx} ${cy}`} cx={cx} cy={cy} r={r} />
          ))}
        </g>
      </g>
    </g>
  );
}

/** Two people on a bench, seen from behind. x is the middle of the bench, y the ground. */
export function Bench({ x, y, scale = 1 }: { x: number; y: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <g className="scene-people">
        <circle cx="-15" cy="-67" r="8.5" />
        <path d="M-28-30V-45a13 12 0 0 1 26 0V-30Z" />
        <circle cx="15" cy="-63" r="8" />
        <path d="M3-30V-42a12 11 0 0 1 24 0V-30Z" />
      </g>
      <path
        className="scene-bench"
        d="M-45-40H45V-35H-45ZM-45-31H45V-26H-45ZM-47-20H47V-15H-47ZM-39-42H-34V0H-39ZM34-42H39V0H34Z"
      />
    </g>
  );
}
