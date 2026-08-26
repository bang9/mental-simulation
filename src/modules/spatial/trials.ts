import { createRng } from '../../lib/rng';
import type { Rng } from '../../lib/rng';
import type { Mat3, Vec3 } from '../../lib/orientation';
import { IDENTITY, multiplyMat } from '../../lib/orientation';
import type { OpId, PolycubeShape } from './geometry';
import { composeOps, OPS, OP_IDS, OP_INVERSE, ROTATIONS, SHAPES, viewSignature } from './geometry';

/** One rotation for the first two trials, two for the next pair, three at the end. */
const DIFFICULTY_PLAN = [1, 1, 2, 2, 3, 3] as const;

export const SPATIAL_TRIAL_COUNT = DIFFICULTY_PLAN.length;

export interface SpatialTrial {
  shapeId: string;
  cells: Vec3[];
  markerIndex: number;
  /** Orientation the object is studied in, before any instruction. */
  base: Mat3;
  /** Instructions to apply, in order. */
  ops: OpId[];
  /** Equals ops.length, 1–3. */
  difficulty: number;
  /** Four orientations to show, already shuffled. */
  options: Mat3[];
  correctIndex: number;
}

/** Random walk over the six instructions, never undoing the step just taken. */
function pickOps(rng: Rng, count: number): OpId[] {
  const ops: OpId[] = [];
  while (ops.length < count) {
    const op = rng.pick(OP_IDS);
    const previous = ops[ops.length - 1];
    if (previous !== undefined && OP_INVERSE[previous] === op) continue;
    ops.push(op);
  }
  return ops;
}

/**
 * Wrong answers people actually reach for: the last turn taken the wrong way,
 * a step dropped, two steps swapped, or one turn too many. Everything after
 * that is a safety net — any orientation at all, so three distinct distractors
 * are always available (each usable marker guarantees 24 distinct views).
 *
 * Candidates that render as the studied pose are dropped by the caller: the
 * answer can never be `base`, so offering it would be a free elimination.
 */
function candidateOrientations(
  rng: Rng,
  ops: readonly OpId[],
  base: Mat3,
  final: Mat3,
): Mat3[] {
  const candidates: Mat3[] = [];
  /** Run a variant of the sequence from the same starting pose. */
  const run = (variant: readonly OpId[]) => multiplyMat(composeOps(variant), base);

  const lastOp = ops[ops.length - 1];
  const undoneLast = multiplyMat(OPS[OP_INVERSE[lastOp]], composeOps(ops.slice(0, -1)));
  candidates.push(multiplyMat(undoneLast, base));

  if (ops.length > 1) {
    const dropped = rng.int(0, ops.length - 1);
    candidates.push(run(ops.filter((_, i) => i !== dropped)));

    const at = rng.int(0, ops.length - 2);
    const swapped = [...ops];
    const held = swapped[at];
    swapped[at] = swapped[at + 1];
    swapped[at + 1] = held;
    candidates.push(run(swapped));
  }

  for (const extra of rng.shuffle(OP_IDS)) candidates.push(multiplyMat(OPS[extra], final));
  for (const rotation of rng.shuffle(ROTATIONS)) candidates.push(rotation);

  return candidates;
}

function buildTrial(rng: Rng, difficulty: number, avoidShapeId: string): SpatialTrial {
  const varied = SHAPES.filter((s) => s.id !== avoidShapeId);
  for (let attempt = 0; attempt < 64; attempt++) {
    const pool: PolycubeShape[] = attempt < 32 && varied.length > 0 ? varied : SHAPES;
    const shape = rng.pick(pool);
    const markerIndex = rng.pick(shape.markerChoices);
    const base = rng.pick(ROTATIONS);
    const ops = pickOps(rng, difficulty);
    const final = multiplyMat(composeOps(ops), base);

    const signature = (m: Mat3) => viewSignature(shape.cells, markerIndex, m);
    const correctSignature = signature(final);
    // A sequence that lands back where it started would make the trial free.
    if (correctSignature === signature(base)) continue;

    // Seeded with the studied pose as well as the answer: since `final` never
    // equals `base`, any option showing `base` would be a guaranteed-wrong one
    // a participant could learn to discard without simulating anything.
    const taken = new Set([correctSignature, signature(base)]);
    const distractors: Mat3[] = [];
    for (const candidate of candidateOrientations(rng, ops, base, final)) {
      const key = signature(candidate);
      if (taken.has(key)) continue;
      taken.add(key);
      distractors.push(candidate);
      if (distractors.length === 3) break;
    }
    if (distractors.length < 3) continue;

    const options = rng.shuffle([final, ...distractors]);
    return {
      shapeId: shape.id,
      cells: shape.cells,
      markerIndex,
      base,
      ops,
      difficulty,
      options,
      correctIndex: options.indexOf(final),
    };
  }

  // Unreachable in practice; kept so the generator is total rather than throwing.
  const shape = SHAPES[0];
  const markerIndex = shape.markerChoices[0];
  const ops: OpId[] = ['turnRight'];
  const final = composeOps(ops);
  const seen = new Set([viewSignature(shape.cells, markerIndex, final)]);
  const distractors: Mat3[] = [];
  for (const rotation of ROTATIONS) {
    const key = viewSignature(shape.cells, markerIndex, rotation);
    if (seen.has(key)) continue;
    seen.add(key);
    distractors.push(rotation);
    if (distractors.length === 3) break;
  }
  const options = [final, ...distractors];
  return {
    shapeId: shape.id,
    cells: shape.cells,
    markerIndex,
    base: IDENTITY,
    ops,
    difficulty,
    options,
    correctIndex: 0,
  };
}

/** Pure in the seed: same seed, same six trials, every time. */
export function generateSpatialTrials(seed: number): SpatialTrial[] {
  const rng = createRng(seed);
  const trials: SpatialTrial[] = [];
  let previousShapeId = '';
  for (const difficulty of DIFFICULTY_PLAN) {
    const trial = buildTrial(rng, difficulty, previousShapeId);
    previousShapeId = trial.shapeId;
    trials.push(trial);
  }
  return trials;
}
