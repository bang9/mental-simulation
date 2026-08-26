import { createRng } from '../../lib/rng';
import type { Rng } from '../../lib/rng';

/**
 * Sequential Updating trial generation.
 *
 * A trial is a tiny program: 3–4 variables holding small integers, then a run of
 * assignments evaluated top to bottom. The whole listing stays on screen; the
 * arithmetic is deliberately trivial (single-digit +/-) — the work is carrying the
 * state forward line by line without writing anything down.
 *
 * Everything here is a pure function of the seed: same seed, same six trials.
 */

export type VarName = 'A' | 'B' | 'C' | 'D';

const ALL_VARS: readonly VarName[] = ['A', 'B', 'C', 'D'];

/** Values must never leave this window, at any intermediate step. */
const MIN_VALUE = 0;
const MAX_VALUE = 12;

export type Operand = { kind: 'var'; idx: number } | { kind: 'const'; value: number };

/** `vars[target] = vars[left] <sign> right` */
export interface Op {
  target: number;
  left: number;
  sign: '+' | '−';
  right: Operand;
}

export interface SeqTrial {
  /** Zero-based position in the module. */
  index: number;
  /** Difficulty weight recorded on the outcome, 1–3. */
  difficulty: number;
  vars: VarName[];
  /** states[0] is the printed start; states[k] is the state after ops[k-1]. */
  states: number[][];
  ops: Op[];
  /** Four candidate final states, already shuffled. */
  options: number[][];
  correctIndex: number;
}

interface Spec {
  varCount: number;
  opCount: number;
  difficulty: number;
  /** Minimum number of ops that must read a variable other than their target. */
  crossMin: number;
}

/**
 * The program is fully visible for the whole trial, so nothing here is a memory test —
 * the ramp buys depth (more lines to carry) rather than more values to hold.
 */
const SPECS: readonly Spec[] = [
  { varCount: 3, opCount: 3, difficulty: 1, crossMin: 2 },
  { varCount: 3, opCount: 3, difficulty: 1, crossMin: 2 },
  { varCount: 3, opCount: 4, difficulty: 2, crossMin: 3 },
  { varCount: 4, opCount: 4, difficulty: 2, crossMin: 3 },
  { varCount: 4, opCount: 5, difficulty: 3, crossMin: 4 },
  { varCount: 4, opCount: 6, difficulty: 3, crossMin: 4 },
];

export const TRIAL_COUNT = SPECS.length;

/** Canonical string form of a state row — the identity used for de-duplication. */
export function stateSignature(vars: VarName[], state: number[]): string {
  return vars.map((name, i) => `${name}=${state[i]}`).join('|');
}

export function evalOp(op: Op, state: number[]): number {
  const left = state[op.left];
  const right = op.right.kind === 'var' ? state[op.right.idx] : op.right.value;
  return op.sign === '+' ? left + right : left - right;
}

/** True when the op reads at least one variable that is not its own target. */
function isCross(op: Op): boolean {
  if (op.left !== op.target) return true;
  return op.right.kind === 'var' && op.right.idx !== op.target;
}

function sameOp(a: Op, b: Op): boolean {
  if (a.target !== b.target || a.left !== b.left || a.sign !== b.sign) return false;
  if (a.right.kind !== b.right.kind) return false;
  return a.right.kind === 'var' && b.right.kind === 'var'
    ? a.right.idx === b.right.idx
    : a.right.kind === 'const' && b.right.kind === 'const'
      ? a.right.value === b.right.value
      : false;
}

function pickOther(rng: Rng, count: number, exclude: number[]): number {
  const pool: number[] = [];
  for (let i = 0; i < count; i++) if (!exclude.includes(i)) pool.push(i);
  return rng.pick(pool);
}

/** One random assignment. `wantCross` forces it to read another variable. */
function randomOp(rng: Rng, varCount: number, wantCross: boolean): Op {
  const target = rng.int(0, varCount - 1);
  const sign: '+' | '−' = rng.next() < 0.5 ? '+' : '−';

  if (!wantCross) {
    // A = A + 2
    return { target, left: target, sign, right: { kind: 'const', value: rng.int(1, 3) } };
  }

  const form = rng.int(0, 2);
  if (form === 0) {
    // A = A + C
    return {
      target,
      left: target,
      sign,
      right: { kind: 'var', idx: pickOther(rng, varCount, [target]) },
    };
  }
  if (form === 1) {
    // C = A − B
    const left = pickOther(rng, varCount, [target]);
    return { target, left, sign, right: { kind: 'var', idx: pickOther(rng, varCount, [left]) } };
  }
  // D = C + 2
  return {
    target,
    left: pickOther(rng, varCount, [target]),
    sign,
    right: { kind: 'const', value: rng.int(1, 3) },
  };
}

interface Run {
  ops: Op[];
  states: number[][];
}

/**
 * Build one op sequence by rejection sampling: an op is kept only when the result
 * stays inside 0..12 and actually moves the value. Returns null if the run paints
 * itself into a corner, and the caller retries with fresh start values.
 */
function buildRun(rng: Rng, spec: Spec, initial: number[]): Run | null {
  const states: number[][] = [initial];
  const ops: Op[] = [];
  let crossCount = 0;

  for (let step = 0; step < spec.opCount; step++) {
    const current = states[states.length - 1];
    const remaining = spec.opCount - step;
    const mustCross = spec.crossMin - crossCount >= remaining;
    let placed: Op | null = null;

    for (let attempt = 0; attempt < 80 && !placed; attempt++) {
      const op = randomOp(rng, spec.varCount, mustCross || rng.next() < 0.75);
      if (mustCross && !isCross(op)) continue;
      if (ops.length > 0 && sameOp(ops[ops.length - 1], op)) continue;
      const value = evalOp(op, current);
      if (value < MIN_VALUE || value > MAX_VALUE) continue;
      if (value === current[op.target]) continue; // a no-op step teaches nothing
      placed = op;
    }
    if (!placed) return null;

    const next = [...current];
    next[placed.target] = evalOp(placed, current);
    ops.push(placed);
    states.push(next);
    if (isCross(placed)) crossCount += 1;
  }

  return crossCount >= spec.crossMin ? { ops, states } : null;
}

/**
 * Safety net that cannot fail: alternating ±1 on rotating targets. Only reached if
 * rejection sampling somehow exhausts its retries, which it does not in practice.
 */
function fallbackRun(spec: Spec, initial: number[]): Run {
  const states: number[][] = [initial];
  const ops: Op[] = [];
  for (let step = 0; step < spec.opCount; step++) {
    const current = states[states.length - 1];
    const target = step % spec.varCount;
    const sign: '+' | '−' = current[target] <= 6 ? '+' : '−';
    const op: Op = { target, left: target, sign, right: { kind: 'const', value: 1 } };
    const next = [...current];
    next[target] = evalOp(op, current);
    ops.push(op);
    states.push(next);
  }
  return { ops, states };
}

interface OptionSet {
  options: number[][];
  correctIndex: number;
}

/**
 * Three distractors, one of each family: the second-to-last (stale) state, two
 * values swapped, and an off-by-one. Every row is compared by canonical signature,
 * so no distractor can collide with the answer or with another distractor.
 */
function buildOptions(rng: Rng, vars: VarName[], states: number[][]): OptionSet {
  const correct = states[states.length - 1];
  const stale = states[states.length - 2];
  const chosen: number[][] = [];
  const seen = new Set<string>([stateSignature(vars, correct)]);

  const add = (row: number[]): boolean => {
    if (row.some((v) => v < MIN_VALUE || v > MAX_VALUE)) return false;
    const sig = stateSignature(vars, row);
    if (seen.has(sig)) return false;
    seen.add(sig);
    chosen.push(row);
    return true;
  };

  // 1. Stale — the state one op short of the end.
  add(stale);

  // 2. Two values swapped.
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < vars.length; i++) {
    for (let j = i + 1; j < vars.length; j++) {
      if (correct[i] !== correct[j]) pairs.push([i, j]);
    }
  }
  for (const [i, j] of rng.shuffle(pairs)) {
    const row = [...correct];
    row[i] = correct[j];
    row[j] = correct[i];
    if (add(row)) break;
  }

  // 3. Off-by-one on a single variable.
  const nudges: number[][] = [];
  for (const i of rng.shuffle(correct.map((_, k) => k))) {
    for (const delta of rng.shuffle([1, -1])) {
      const row = [...correct];
      row[i] = correct[i] + delta;
      nudges.push(row);
    }
  }
  for (const row of nudges) if (add(row)) break;

  // Top up if any family came up empty (e.g. all values equal, so no swap exists).
  for (const row of nudges) {
    if (chosen.length >= 3) break;
    add(row);
  }
  for (let guard = 0; chosen.length < 3 && guard < 200; guard++) {
    const row = [...correct];
    row[rng.int(0, vars.length - 1)] = rng.int(MIN_VALUE, MAX_VALUE);
    row[rng.int(0, vars.length - 1)] = rng.int(MIN_VALUE, MAX_VALUE);
    add(row);
  }

  const options = rng.shuffle([correct, ...chosen.slice(0, 3)]);
  const correctSig = stateSignature(vars, correct);
  return {
    options,
    correctIndex: options.findIndex((row) => stateSignature(vars, row) === correctSig),
  };
}

function generateTrial(rng: Rng, spec: Spec, index: number): SeqTrial {
  const vars = ALL_VARS.slice(0, spec.varCount);
  let run: Run | null = null;
  let initial: number[] = [];

  for (let attempt = 0; attempt < 400 && !run; attempt++) {
    initial = Array.from({ length: spec.varCount }, () => rng.int(1, 5));
    run = buildRun(rng, spec, initial);
  }
  if (!run) run = fallbackRun(spec, initial);

  const { options, correctIndex } = buildOptions(rng, vars, run.states);
  return {
    index,
    difficulty: spec.difficulty,
    vars,
    states: run.states,
    ops: run.ops,
    options,
    correctIndex,
  };
}

/**
 * The ungraded warm-up. Hand-written rather than sampled: two variables and two
 * lines, one of which reads the other variable, which is the smallest program that
 * still shows what "evaluate against the current values" means. Its options still go
 * through the shared de-duplicated builder.
 */
function generatePractice(rng: Rng): SeqTrial {
  const vars = ALL_VARS.slice(0, 2);
  const ops: Op[] = [
    { target: 0, left: 0, sign: '+', right: { kind: 'const', value: 1 } },
    { target: 1, left: 1, sign: '+', right: { kind: 'var', idx: 0 } },
  ];
  const states: number[][] = [[2, 5]];
  for (const op of ops) {
    const current = states[states.length - 1];
    const next = [...current];
    next[op.target] = evalOp(op, current);
    states.push(next);
  }
  const { options, correctIndex } = buildOptions(rng, vars, states);
  return { index: 0, difficulty: 1, vars, states, ops, options, correctIndex };
}

export interface SeqSet {
  /** Warm-up trial, never scored. */
  practice: SeqTrial;
  /** The six scored trials. */
  trials: SeqTrial[];
}

export function generateTrials(seed: number): SeqSet {
  const rng = createRng(seed);
  const practice = generatePractice(rng);
  return { practice, trials: SPECS.map((spec, i) => generateTrial(rng, spec, i)) };
}
