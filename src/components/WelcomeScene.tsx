import { Bench, Crown, Tree } from './scenery';

// The picture that greets a visitor: saplings along a path that grow into the tree two people are
// resting under. Decoration only, so it is hidden from screen readers and carries no figures.
// Colors are the --c-scene-* tokens: morning in the light theme, moonrise in the dark one.

/** Trees behind the near hill, left to right: center, base, height. They come up in this order. */
const TREES = [
  [128, 416, 40],
  [286, 412, 58],
  [440, 412, 82],
  [606, 406, 112],
  [784, 388, 146],
] as const;

export function WelcomeScene() {
  return (
    <svg
      className="welcome-scene"
      viewBox="0 0 1440 480"
      preserveAspectRatio="xMaxYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <circle className="scene-sun" cx="978" cy="252" r="82" />
      <path
        className="scene-far"
        d="M0 338C170 284 310 304 470 322S770 276 950 304 1270 334 1440 282V480H0Z"
      />
      <path
        className="scene-mid"
        d="M0 376C200 334 380 352 560 364S860 320 1060 332 1320 352 1440 338V480H0Z"
      />

      {TREES.map(([x, y, h], i) => (
        <g key={x} className="scene-grow" style={{ animationDelay: `${0.15 + i * 0.16}s` }}>
          <Tree x={x} y={y} height={h} width={h * 0.52} kind="savings" />
        </g>
      ))}

      <g className="scene-oak">
        <g className="scene-grow" style={{ animationDelay: '0.95s' }}>
          <Crown x={0} y={0} height={296} width={244} />
        </g>
      </g>

      <path
        className="scene-near"
        d="M0 414C240 398 420 404 640 394S980 362 1180 366 1380 380 1440 384V480H0Z"
      />
      <path
        className="scene-path"
        d="M196 480C380 440 560 450 706 428 826 410 880 392 968 373L980 373C912 396 862 418 750 440 620 466 480 458 372 480Z"
      />

      <Bench x={981} y={376} />

      <path className="scene-page" d="M0 468C300 446 620 476 900 463S1300 452 1440 466V481H0Z" />
    </svg>
  );
}
