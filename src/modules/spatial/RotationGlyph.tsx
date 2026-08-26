import type { OpId } from './geometry';

/* ------------------------------------------------------------------ *
 * Rotation icons.
 *
 * One rule draws all six: the arrowhead shows where the FRONT face goes.
 * That is exactly what the matrix in `geometry.ts` says, so the picture and
 * the outcome sentence can never drift apart:
 *
 *   turnRight        front → right   arc across the front, head pointing right
 *   turnLeft         front → left    same arc mirrored, head pointing left
 *   rollToward       front → bottom  arc beside the cube, head pointing down
 *   rollAway         front → top     same arc mirrored, head pointing up
 *   clockwise        front stays put, the face spins — ring in the screen
 *   counterclockwise plane, drawn the way the top edge sweeps
 *
 * The icon is decoration: the step's name and outcome carry the meaning,
 * so the svg is aria-hidden.
 * ------------------------------------------------------------------ */

/** Isometric cube outline: front square plus the top and right parallelograms. */
const SILHOUETTE = 'M11 17 L17 11 L29 11 L29 23 L23 29 L11 29 Z';
const INNER_EDGES = 'M11 17 L23 17 L23 29 M23 17 L29 11';

interface Glyph {
  /** The arrow's path. */
  d: string;
  /** Arrowhead tip. */
  tip: [number, number];
  /** Tip direction in degrees; 0 points right, 90 points down (svg y grows down). */
  angle: number;
}

const GLYPHS: Record<OpId, Glyph> = {
  // Front sweeps right: a flattened arc bowing toward the viewer, left to right.
  turnRight: { d: 'M6 24 Q20 31 34 23', tip: [34, 23], angle: -30 },
  turnLeft: { d: 'M34 24 Q20 31 6 23', tip: [6, 23], angle: -150 },
  // Seen from the side: the front edge rolls down toward you, or up and away.
  rollToward: { d: 'M30 8 Q37 20 30 33', tip: [30, 33], angle: 118 },
  rollAway: { d: 'M30 33 Q37 20 30 8', tip: [30, 8], angle: -118 },
  // Spins stay in the screen plane, so the whole ring is drawn around the cube.
  clockwise: { d: 'M6.1 12 A16 16 0 1 1 30.3 32.3', tip: [30.3, 32.3], angle: 140 },
  counterclockwise: { d: 'M33.9 12 A16 16 0 1 0 9.7 32.3', tip: [9.7, 32.3], angle: 40 },
};

export function RotationGlyph({ op, className }: { op: OpId; className?: string }) {
  const glyph = GLYPHS[op];
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      className={`shrink-0 ${className ?? 'h-9 w-9'}`}
      fill="none"
    >
      <g className="text-muted" stroke="currentColor" strokeLinejoin="round">
        <path d={SILHOUETTE} strokeWidth={1.3} />
        <path d={INNER_EDGES} strokeWidth={1.1} opacity={0.65} />
      </g>
      <g className="text-cobalt">
        <path
          d={glyph.d}
          stroke="currentColor"
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        <polygon
          points="0,0 -6.4,-3.6 -6.4,3.6"
          fill="currentColor"
          transform={`translate(${glyph.tip[0]} ${glyph.tip[1]}) rotate(${glyph.angle})`}
        />
      </g>
    </svg>
  );
}
