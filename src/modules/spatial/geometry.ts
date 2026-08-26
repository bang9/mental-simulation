import type { Mat3, Vec3 } from '../../lib/orientation';
import { IDENTITY, multiplyMat, orientCells } from '../../lib/orientation';

/* ------------------------------------------------------------------ *
 * The six instructions.
 *
 * World axes, camera roughly on +Z: +X is the viewer's right, +Y is up,
 * +Z points at the viewer ("front"). Each matrix below was checked by
 * asking which unit axis it maps onto +Z — that face is the one the copy
 * promises will end up facing you:
 *
 *   turnRight        rotY(+90)  front comes from LEFT    (front sweeps right)
 *   turnLeft         rotY(-90)  front comes from RIGHT
 *   rollToward       rotX(+90)  front comes from TOP
 *   rollAway         rotX(-90)  front comes from BOTTOM
 *   clockwise        rotZ(-90)  top edge sweeps RIGHT
 *   counterclockwise rotZ(+90)  top edge sweeps LEFT
 *
 * Instructions are stated from the viewer's frame, so a step composes on
 * the left: R_new = R_step · R_old.
 * ------------------------------------------------------------------ */

export const OP_IDS = [
  'turnRight',
  'turnLeft',
  'rollToward',
  'rollAway',
  'clockwise',
  'counterclockwise',
] as const;

export type OpId = (typeof OP_IDS)[number];

export const OPS: Record<OpId, Mat3> = {
  turnRight: [
    [0, 0, 1],
    [0, 1, 0],
    [-1, 0, 0],
  ],
  turnLeft: [
    [0, 0, -1],
    [0, 1, 0],
    [1, 0, 0],
  ],
  rollToward: [
    [1, 0, 0],
    [0, 0, -1],
    [0, 1, 0],
  ],
  rollAway: [
    [1, 0, 0],
    [0, 0, 1],
    [0, -1, 0],
  ],
  clockwise: [
    [0, 1, 0],
    [-1, 0, 0],
    [0, 0, 1],
  ],
  counterclockwise: [
    [0, -1, 0],
    [1, 0, 0],
    [0, 0, 1],
  ],
};

export const OP_INVERSE: Record<OpId, OpId> = {
  turnRight: 'turnLeft',
  turnLeft: 'turnRight',
  rollToward: 'rollAway',
  rollAway: 'rollToward',
  clockwise: 'counterclockwise',
  counterclockwise: 'clockwise',
};

/** Fold a sequence of instructions into a single orientation. */
export function composeOps(ops: readonly OpId[]): Mat3 {
  let m = IDENTITY;
  for (const op of ops) m = multiplyMat(OPS[op], m);
  return m;
}

/**
 * Canonical string for "what the object looks like" under an orientation.
 * Shape symmetries make different matrices produce identical views, so this
 * — not matrix equality — is the truth used to pick and dedupe options.
 */
export function viewSignature(cells: readonly Vec3[], markerIndex: number, m: Mat3): string {
  const keys = orientCells(cells, m).map((c) => c.join(','));
  return `${[...keys].sort().join(' ')}|${keys[markerIndex]}`;
}

/** The 24 proper rotations of the cube, reached from identity by the six ops. */
export const ROTATIONS: Mat3[] = (() => {
  const matKey = (m: Mat3) => m.flat().join(',');
  const found = new Map<string, Mat3>([[matKey(IDENTITY), IDENTITY]]);
  const queue: Mat3[] = [IDENTITY];
  for (let i = 0; i < queue.length; i++) {
    const current = queue[i];
    for (const op of OP_IDS) {
      const next = multiplyMat(OPS[op], current);
      const key = matKey(next);
      if (found.has(key)) continue;
      found.set(key, next);
      queue.push(next);
    }
  }
  return [...found.values()];
})();

/* ------------------------------------------------------------------ *
 * Shapes
 * ------------------------------------------------------------------ */

export interface PolycubeShape {
  id: string;
  cells: Vec3[];
  /** Indices of end cells that may carry the marker (see filter below). */
  markerChoices: number[];
}

interface RawShape {
  id: string;
  cells: Vec3[];
}

/** Four asymmetric tetracubes — three flat, one that branches out of plane. */
const RAW_SHAPES: RawShape[] = [
  { id: 'ell', cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [2, 1, 0]] },
  { id: 'ess', cells: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [2, 1, 0]] },
  { id: 'tee', cells: [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 1, 0]] },
  { id: 'branch', cells: [[0, 0, 0], [1, 0, 0], [1, 1, 0], [1, 0, 1]] },
];

function isAdjacent(a: Vec3, b: Vec3): boolean {
  return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) + Math.abs(a[2] - b[2]) === 1;
}

/**
 * A marker only works if it pins the object down completely: with it in
 * place, all 24 rotations must produce 24 distinct views. Otherwise two
 * different rotation sequences would render the same picture and the trial
 * would have no single answer. (This is what rules out the T's stem cell.)
 */
function usableMarkers(cells: Vec3[]): number[] {
  const ends = cells
    .map((c, i) => (cells.filter((o) => isAdjacent(c, o)).length === 1 ? i : -1))
    .filter((i) => i >= 0);
  return ends.filter((markerIndex) => {
    const views = new Set(ROTATIONS.map((m) => viewSignature(cells, markerIndex, m)));
    return views.size === ROTATIONS.length;
  });
}

export const SHAPES: PolycubeShape[] = RAW_SHAPES.map((shape) => ({
  id: shape.id,
  cells: shape.cells,
  markerChoices: usableMarkers(shape.cells),
})).filter((shape) => shape.markerChoices.length > 0);
