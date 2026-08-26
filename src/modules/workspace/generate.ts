import type { Rng } from '../../lib/rng';

/* ---------------------------------------------------------------- model -- */

export const SHAPES = ['triangle', 'circle', 'square', 'diamond'] as const;
export type Shape = (typeof SHAPES)[number];

export const COLORS = ['red', 'yellow', 'cobalt', 'ink'] as const;
export type Color = (typeof COLORS)[number];

export interface Token {
  shape: Shape;
  color: Color;
}

/** A row of tokens; index 0 is slot A. */
export type Row = Token[];

export type Op =
  | { kind: 'swap'; a: number; b: number }
  | { kind: 'recolor'; target: number; source: number }
  | { kind: 'shift' };

export type OpKind = Op['kind'];

export const SLOT_LETTERS = ['A', 'B', 'C', 'D', 'E'] as const;

export interface WorkspaceTrial {
  difficulty: number;
  initial: Row;
  ops: Op[];
  options: Row[];
  correctIndex: number;
}

/** Canonical string form of a row — the only way states are compared. */
export function signature(row: Row): string {
  return row.map((t) => `${t.shape}.${t.color}`).join('|');
}

function tokenKey(t: Token): string {
  return `${t.shape}.${t.color}`;
}

function opKey(op: Op): string {
  if (op.kind === 'swap') return `swap:${op.a}-${op.b}`;
  if (op.kind === 'recolor') return `recolor:${op.target}<-${op.source}`;
  return 'shift';
}

export function applyOp(row: Row, op: Op): Row {
  const next = row.map((t) => ({ ...t }));
  if (op.kind === 'swap') {
    const held = next[op.a];
    next[op.a] = next[op.b];
    next[op.b] = held;
    return next;
  }
  if (op.kind === 'recolor') {
    next[op.target] = { ...next[op.target], color: next[op.source].color };
    return next;
  }
  // shift: everyone one slot right, last wraps to the front.
  return [next[next.length - 1], ...next.slice(0, -1)];
}

export function applyAll(row: Row, ops: readonly Op[]): Row {
  let state = row;
  for (const op of ops) state = applyOp(state, op);
  return state;
}

/* ------------------------------------------------------------ generation -- */

/**
 * Trial ramp: [slots, ops, difficulty]. Shift-all only enters at difficulty 3.
 *
 * Nothing is hidden any more — the row and the whole op list stay on screen — so the
 * load is depth of simulation, not width of memory. Slots stop at 4 and the op count
 * carries the ramp instead.
 */
const PLAN: ReadonlyArray<{ slots: number; opCount: number; difficulty: number }> = [
  { slots: 3, opCount: 2, difficulty: 1 },
  { slots: 3, opCount: 3, difficulty: 1 },
  { slots: 4, opCount: 3, difficulty: 2 },
  { slots: 4, opCount: 4, difficulty: 2 },
  { slots: 4, opCount: 5, difficulty: 3 },
  { slots: 4, opCount: 5, difficulty: 3 },
];

export const TRIAL_COUNT = PLAN.length;

/** Shapes all distinct where possible; colors varied; no two identical tokens. */
function makeInitial(rng: Rng, slots: number): Row {
  for (let attempt = 0; attempt < 40; attempt++) {
    const shapePool = rng.shuffle(SHAPES);
    const colorPool = rng.shuffle(COLORS);
    const shapes = rng.shuffle(
      slots <= SHAPES.length
        ? shapePool.slice(0, slots)
        : [...shapePool, ...Array.from({ length: slots - SHAPES.length }, () => rng.pick(SHAPES))],
    );
    const colors = rng.shuffle(
      slots <= COLORS.length
        ? colorPool.slice(0, slots)
        : [...colorPool, ...Array.from({ length: slots - COLORS.length }, () => rng.pick(COLORS))],
    );
    const row: Row = shapes.map((shape, i) => ({ shape, color: colors[i] }));
    const keys = new Set(row.map(tokenKey));
    if (keys.size === row.length) return row;
  }
  // Deterministic fallback (unreachable in practice): force distinct pairings.
  return Array.from({ length: slots }, (_, i) => ({
    shape: SHAPES[i % SHAPES.length],
    color: COLORS[(i + Math.floor(i / COLORS.length)) % COLORS.length],
  }));
}

/** Every op that would visibly change `state`. */
function candidates(state: Row, kind: OpKind): Op[] {
  if (kind === 'shift') {
    const shifted = applyOp(state, { kind: 'shift' });
    return signature(shifted) === signature(state) ? [] : [{ kind: 'shift' }];
  }
  const out: Op[] = [];
  for (let i = 0; i < state.length; i++) {
    for (let j = 0; j < state.length; j++) {
      if (i === j) continue;
      if (kind === 'swap') {
        if (i < j && tokenKey(state[i]) !== tokenKey(state[j])) out.push({ kind: 'swap', a: i, b: j });
      } else if (state[i].color !== state[j].color) {
        out.push({ kind: 'recolor', target: i, source: j });
      }
    }
  }
  return out;
}

/** Mix of swaps and recolors, plus one shift when allowed. */
function planKinds(rng: Rng, opCount: number, allowShift: boolean): OpKind[] {
  const rest = allowShift ? opCount - 1 : opCount;
  const swaps = Math.floor(rest / 2) + (rest % 2 === 1 ? rng.int(0, 1) : 0);
  const kinds: OpKind[] = [
    ...Array.from({ length: swaps }, (): OpKind => 'swap'),
    ...Array.from({ length: rest - swaps }, (): OpKind => 'recolor'),
  ];
  const planned = rng.shuffle(kinds);
  if (!allowShift) return planned;
  const at = rng.int(0, planned.length);
  return [...planned.slice(0, at), 'shift', ...planned.slice(at)];
}

function pickOp(rng: Rng, state: Row, want: OpKind, prevKey: string): Op {
  const order: OpKind[] =
    want === 'shift'
      ? ['shift', 'swap', 'recolor']
      : want === 'swap'
        ? ['swap', 'recolor']
        : ['recolor', 'swap'];
  // Prefer the planned kind, and never repeat the previous op verbatim.
  for (const kind of order) {
    const fresh = candidates(state, kind).filter((op) => opKey(op) !== prevKey);
    if (fresh.length) return rng.pick(fresh);
  }
  for (const kind of order) {
    const any = candidates(state, kind);
    if (any.length) return rng.pick(any);
  }
  return { kind: 'shift' };
}

function buildOps(rng: Rng, initial: Row, kinds: OpKind[]): Op[] {
  const ops: Op[] = [];
  let state = initial;
  let prevKey = '';
  for (const want of kinds) {
    const op = pickOp(rng, state, want, prevKey);
    ops.push(op);
    state = applyOp(state, op);
    prevKey = opKey(op);
  }
  return ops;
}

/* ------------------------------------------------------------- distractors */

function rotateLeft(row: Row): Row {
  return [...row.slice(1), row[0]];
}

function swapWrongPair(rng: Rng, row: Row): Row {
  const pairs = candidates(row, 'swap');
  if (!pairs.length) return row.map((t) => ({ ...t }));
  return applyOp(row, rng.pick(pairs));
}

/** Near-miss mutations of the correct row. All preserve the shape multiset. */
function mutate(rng: Rng, correct: Row): Row {
  const roll = rng.int(0, 2);
  if (roll === 0) return swapWrongPair(rng, correct);
  if (roll === 1) {
    const i = rng.int(0, correct.length - 1);
    const others = COLORS.filter((c) => c !== correct[i].color);
    const next = correct.map((t) => ({ ...t }));
    next[i] = { ...next[i], color: rng.pick(others) };
    return next;
  }
  return rng.int(0, 1) === 0 ? applyOp(correct, { kind: 'shift' }) : rotateLeft(correct);
}

/**
 * Return `candidate` if its signature is unused; otherwise replace it with a
 * near-miss of the correct row. Guaranteed to terminate: single-slot recolours
 * alone give at least slots × 3 distinct signatures, far more than the four we need.
 */
function ensureUnique(candidate: Row, correct: Row, taken: Set<string>, rng: Rng): Row {
  if (!taken.has(signature(candidate))) {
    taken.add(signature(candidate));
    return candidate;
  }
  for (let k = 0; k < 60; k++) {
    const m = mutate(rng, correct);
    if (!taken.has(signature(m))) {
      taken.add(signature(m));
      return m;
    }
  }
  for (let i = 0; i < correct.length; i++) {
    for (const color of COLORS) {
      if (color === correct[i].color) continue;
      const m = correct.map((t) => ({ ...t }));
      m[i] = { ...m[i], color };
      if (!taken.has(signature(m))) {
        taken.add(signature(m));
        return m;
      }
    }
  }
  return candidate;
}

/**
 * Four options, exactly one correct. Distractors are the three classic
 * near-misses: forgot the last op, ran the ops in the wrong order, and swapped
 * the wrong pair — each deduped by canonical signature.
 */
function buildOptions(rng: Rng, initial: Row, ops: Op[]): { options: Row[]; correctIndex: number } {
  const correct = applyAll(initial, ops);
  const correctSig = signature(correct);
  const taken = new Set([correctSig]);
  const seeds: Row[] = [
    applyAll(initial, ops.slice(0, -1)),
    applyAll(initial, [...ops].reverse()),
    swapWrongPair(rng, correct),
  ];
  const distractors = seeds.map((seed) => ensureUnique(seed, correct, taken, rng));
  const options = rng.shuffle([correct, ...distractors]);
  return { options, correctIndex: options.findIndex((row) => signature(row) === correctSig) };
}

function makeTrial(rng: Rng, slots: number, opCount: number, difficulty: number): WorkspaceTrial {
  const initial = makeInitial(rng, slots);
  const ops = buildOps(rng, initial, planKinds(rng, opCount, difficulty === 3));
  const { options, correctIndex } = buildOptions(rng, initial, ops);
  return { difficulty, initial, ops, options, correctIndex };
}

/**
 * The ungraded warm-up: the smallest instance the mechanic still shows up in —
 * three slots, two ops, no shift. Its difficulty is never recorded.
 */
export function generatePractice(rng: Rng): WorkspaceTrial {
  return makeTrial(rng, 3, 2, 1);
}

/** Pure in the seed: same seed always yields the same six trials. */
export function generateTrials(rng: Rng): WorkspaceTrial[] {
  return PLAN.map(({ slots, opCount, difficulty }) => makeTrial(rng, slots, opCount, difficulty));
}

/** Every state the row passes through: [initial, after op 1, …, final]. */
export function traceStates(initial: Row, ops: readonly Op[]): Row[] {
  const states: Row[] = [initial];
  for (const op of ops) states.push(applyOp(states[states.length - 1], op));
  return states;
}
