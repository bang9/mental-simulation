import { createRng } from '../../lib/rng';
import type { Rng } from '../../lib/rng';
import type { Mat3, Vec3 } from '../../lib/orientation';
import { IDENTITY, multiplyMat } from '../../lib/orientation';
import type { CubeSpec, FaceId, OpId, PolycubeShape } from './geometry';
import {
  composeOps,
  CUBE_COLORS,
  FACE_IDS,
  faceLandingOn,
  isIdentity,
  OPS,
  OP_IDS,
  OP_INVERSE,
  ROTATIONS,
  SHAPES,
  viewSignature,
} from './geometry';

/* ------------------------------------------------------------------ *
 * Six trials, all of them "open book".
 *
 * Nothing about a trial is ever hidden: the object, the colour spec and
 * the whole list of turns stay on screen until the answer is in. The only
 * thing the participant has to hold is the state their simulation is in,
 * so accuracy and response time measure simulation, not recall.
 *
 *   1–4  coloured cube   rotations 1, 1, 2, 2   difficulty 1, 1, 2, 2
 *   5–6  polycube match  rotations 2, 3         difficulty 3, 3
 * ------------------------------------------------------------------ */

const CUBE_PLAN = [1, 1, 2, 2] as const;
const POLYCUBE_PLAN = [2, 3] as const;

export const SPATIAL_TRIAL_COUNT = CUBE_PLAN.length + POLYCUBE_PLAN.length;

/** The four answers offered on every cube trial, in the order they are shown. */
export const CUBE_ANSWERS = ['red', 'blue', 'yellow', 'unknown'] as const;

export type CubeAnswer = (typeof CUBE_ANSWERS)[number];

export interface CubeTrial {
  kind: 'cube';
  /** The three coloured faces as studied, before any turn. */
  spec: CubeSpec;
  /** Turns to apply, in order. */
  ops: OpId[];
  /** The face the question asks about, in the viewer's frame. */
  query: FaceId;
  answer: CubeAnswer;
  /** Index into `CUBE_ANSWERS`. */
  correctIndex: number;
  difficulty: number;
}

export interface PolycubeTrial {
  kind: 'polycube';
  shapeId: string;
  cells: Vec3[];
  markerIndex: number;
  /** Orientation the object is shown in — it stays in this pose all trial. */
  base: Mat3;
  ops: OpId[];
  /** Four orientations to render as options, already shuffled. */
  options: Mat3[];
  correctIndex: number;
  difficulty: number;
}

export type SpatialTrial = CubeTrial | PolycubeTrial;

/* ------------------------------------------------------------------ *
 * Coloured cube
 * ------------------------------------------------------------------ */

type AnswerKind = 'color' | 'unknown';

interface CubeCandidate {
  ops: OpId[];
  query: FaceId;
  /** The specified face that lands on `query`, or null → "can't know". */
  source: FaceId | null;
}

/** Every instruction sequence of the given length that never undoes its own last step. */
function opSequences(length: number): OpId[][] {
  let sequences: OpId[][] = [[]];
  for (let i = 0; i < length; i++) {
    sequences = sequences.flatMap((seq) => {
      const previous = seq[seq.length - 1];
      return OP_IDS.filter((op) => previous === undefined || OP_INVERSE[previous] !== op).map(
        (op) => [...seq, op],
      );
    });
  }
  return sequences;
}

/**
 * Every (turns, queried face) pair worth asking, for a given number of turns.
 *
 * Two rejections keep the trial from being answerable without simulating:
 *   - the composed rotation is the identity — there is nothing to run;
 *   - the queried face sits on the rotation's axis, so it comes back to
 *     itself and the answer is just the spec line read straight off.
 * The second subsumes the first, but both are stated so the intent is plain.
 *
 * The set depends only on the turn count, never on which colour sits where,
 * so it is safe to build once and reuse across trials and seeds.
 */
const CANDIDATE_CACHE = new Map<number, CubeCandidate[]>();

function cubeCandidates(rotations: number): CubeCandidate[] {
  const cached = CANDIDATE_CACHE.get(rotations);
  if (cached) return cached;

  const candidates: CubeCandidate[] = [];
  for (const ops of opSequences(rotations)) {
    const total = composeOps(ops);
    if (isIdentity(total)) continue;
    for (const query of FACE_IDS) {
      if (faceLandingOn(total, query) === query) continue;
      candidates.push({ ops, query, source: faceLandingOn(total, query) });
    }
  }
  CANDIDATE_CACHE.set(rotations, candidates);
  return candidates;
}

function kindOf(candidate: CubeCandidate): AnswerKind {
  return candidate.source === null ? 'unknown' : 'color';
}

function buildCubeTrial(
  rng: Rng,
  rotations: number,
  required: AnswerKind | null,
  previousQuery: FaceId | null,
): CubeTrial {
  const colors = rng.shuffle(CUBE_COLORS);
  const spec: CubeSpec = { top: colors[0], front: colors[1], right: colors[2] };

  const all = cubeCandidates(rotations);
  const matching = required === null ? all : all.filter((c) => kindOf(c) === required);
  // `all` is non-empty for any rotation count ≥ 1, so this never picks from nothing.
  const pool = matching.length > 0 ? matching : all;
  // Vary which face gets asked about from one trial to the next where possible.
  const fresh = pool.filter((c) => c.query !== previousQuery);
  const chosen = rng.pick(fresh.length > 0 ? fresh : pool);

  const answer: CubeAnswer = chosen.source === null ? 'unknown' : spec[chosen.source];
  return {
    kind: 'cube',
    spec,
    ops: chosen.ops,
    query: chosen.query,
    answer,
    correctIndex: CUBE_ANSWERS.indexOf(answer),
    difficulty: rotations,
  };
}

/**
 * The warm-up, fixed rather than generated so its explanation can be written
 * by hand: turn right once, and ask about the face the blue front swings onto.
 * Red stays on top, yellow goes round to the back, and the new front is a face
 * nobody ever gave a colour — which is the "can't know" idea in one picture.
 */
export const PRACTICE_TRIAL: CubeTrial = {
  kind: 'cube',
  spec: { top: 'red', front: 'blue', right: 'yellow' },
  ops: ['turnRight'],
  query: 'right',
  answer: 'blue',
  correctIndex: CUBE_ANSWERS.indexOf('blue'),
  difficulty: 1,
};

/* ------------------------------------------------------------------ *
 * Polycube match
 * ------------------------------------------------------------------ */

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
 */
function candidateOrientations(rng: Rng, ops: readonly OpId[], base: Mat3, final: Mat3): Mat3[] {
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

function buildPolycubeTrial(rng: Rng, rotations: number, avoidShapeId: string): PolycubeTrial {
  const varied = SHAPES.filter((s) => s.id !== avoidShapeId);
  for (let attempt = 0; attempt < 64; attempt++) {
    const pool: PolycubeShape[] = attempt < 32 && varied.length > 0 ? varied : SHAPES;
    const shape = rng.pick(pool);
    const markerIndex = rng.pick(shape.markerChoices);
    const base = rng.pick(ROTATIONS);
    const ops = pickOps(rng, rotations);
    const final = multiplyMat(composeOps(ops), base);

    const signature = (m: Mat3) => viewSignature(shape.cells, markerIndex, m);
    const correctSignature = signature(final);
    // The studied pose is on screen the whole time. A sequence that lands back
    // on it would make the answer readable straight off the panel.
    if (correctSignature === signature(base)) continue;

    // Seeded with the studied pose as well as the answer: since `final` never
    // equals `base`, any option showing `base` would be a guaranteed-wrong one
    // a participant could discard on sight without simulating anything.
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
      kind: 'polycube',
      shapeId: shape.id,
      cells: shape.cells,
      markerIndex,
      base,
      ops,
      options,
      correctIndex: options.indexOf(final),
      difficulty: 3,
    };
  }

  // Unreachable in practice; kept so the generator is total rather than throwing.
  const shape = SHAPES[0];
  const markerIndex = shape.markerChoices[0];
  const ops: OpId[] = ['turnRight', 'rollToward'];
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
  return {
    kind: 'polycube',
    shapeId: shape.id,
    cells: shape.cells,
    markerIndex,
    base: IDENTITY,
    ops,
    options: [final, ...distractors],
    correctIndex: 0,
    difficulty: 3,
  };
}

/* ------------------------------------------------------------------ *
 * Assembly
 * ------------------------------------------------------------------ */

/**
 * How many of the remaining cube trials are already spoken for by the mix
 * quota — at least one "can't know" and at least two colours across the four.
 * Returns null while there is slack, and the kind to force once there is not.
 */
function requiredKind(
  slotsLeft: number,
  unknowns: number,
  colors: number,
): AnswerKind | null {
  const needUnknown = unknowns >= 1 ? 0 : 1;
  const needColor = Math.max(0, 2 - colors);
  if (needUnknown + needColor < slotsLeft) return null;
  return needUnknown > 0 ? 'unknown' : 'color';
}

/** Pure in the seed: same seed, same six trials, every time. */
export function generateSpatialTrials(seed: number): SpatialTrial[] {
  const rng = createRng(seed);
  const trials: SpatialTrial[] = [];

  let unknowns = 0;
  let colors = 0;
  let previousQuery: FaceId | null = null;
  for (let i = 0; i < CUBE_PLAN.length; i++) {
    const required = requiredKind(CUBE_PLAN.length - i, unknowns, colors);
    const trial = buildCubeTrial(rng, CUBE_PLAN[i], required, previousQuery);
    if (trial.answer === 'unknown') unknowns += 1;
    else colors += 1;
    previousQuery = trial.query;
    trials.push(trial);
  }

  let previousShapeId = '';
  for (const rotations of POLYCUBE_PLAN) {
    const trial = buildPolycubeTrial(rng, rotations, previousShapeId);
    previousShapeId = trial.shapeId;
    trials.push(trial);
  }

  return trials;
}
