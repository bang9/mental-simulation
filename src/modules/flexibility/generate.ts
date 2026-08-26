import type { Rng } from '../../lib/rng';

/** Stimuli are one shape × one colour; the active rule maps them onto a side. */
export type Shape = 'triangle' | 'circle';
export type GlyphColor = 'red' | 'cobalt';
export type Side = 'left' | 'right';

export interface Stimulus {
  shape: Shape;
  color: GlyphColor;
}

export interface FlexTrial {
  /** 1 = colour rule, 2 = shape rule. */
  block: 1 | 2;
  stim: Stimulus;
  /** The single side that counts as correct under the block's rule. */
  answer: Side;
  /** True when the colour rule and the shape rule point the same way. */
  congruent: boolean;
  difficulty: number;
}

export const BLOCK_LEN = 14;
export const TOTAL_TRIALS = BLOCK_LEN * 2;
export const STIMULUS_TIMEOUT_MS = 2500;
export const GAP_MS = 350;
export const INTERSTITIAL_MS = 1800;
export const COUNTDOWN_STEP_MS = 700;
/**
 * Nobody reads a symbol and answers this fast. Anything quicker is key
 * auto-repeat or a stray double tap, not a response.
 */
export const MIN_RESPONSE_MS = 150;
/** Post-switch window: the hardest trials, right after the rule changes. */
export const SWITCH_WINDOW = 6;

/** Block 1 rule: red goes left, cobalt goes right. */
export const colorRule = (s: Stimulus): Side => (s.color === 'red' ? 'left' : 'right');
/** Block 2 rule: triangle goes left, circle goes right. */
export const shapeRule = (s: Stimulus): Side => (s.shape === 'triangle' ? 'left' : 'right');
/** True when the retired colour rule would answer the other way. */
export const isIncongruent = (s: Stimulus): boolean => colorRule(s) !== shapeRule(s);

/**
 * Canonical signature of a stimulus state. Two stimuli are the same stimulus
 * iff their signatures match — used for the repeat constraint and for the
 * one-answer check below.
 */
export const signature = (s: Stimulus): string => `${s.color}:${s.shape}`;

const rep = (s: Stimulus, n: number): Stimulus[] => Array.from({ length: n }, () => ({ ...s }));

/** No identical stimulus three times in a row. */
function noTripleRepeat(seq: readonly Stimulus[]): boolean {
  for (let i = 2; i < seq.length; i++) {
    const sig = signature(seq[i]);
    if (sig === signature(seq[i - 1]) && sig === signature(seq[i - 2])) return false;
  }
  return true;
}

/** Keep the correct side from streaking so the answer stays unpredictable. */
function noSideRun(seq: readonly Stimulus[], rule: (s: Stimulus) => Side, max: number): boolean {
  let run = 1;
  for (let i = 1; i < seq.length; i++) {
    if (rule(seq[i]) === rule(seq[i - 1])) {
      run += 1;
      if (run > max) return false;
    } else {
      run = 1;
    }
  }
  return true;
}

/**
 * Shuffle the pool until it satisfies `ok`, falling back to the looser `floor`
 * predicate and finally to a greedy spread. Pure in `rng`.
 */
function arrange(
  rng: Rng,
  pool: readonly Stimulus[],
  ok: (seq: readonly Stimulus[]) => boolean,
  floor: (seq: readonly Stimulus[]) => boolean,
): Stimulus[] {
  for (let i = 0; i < 400; i++) {
    const seq = rng.shuffle(pool);
    if (ok(seq)) return seq;
  }
  for (let i = 0; i < 400; i++) {
    const seq = rng.shuffle(pool);
    if (floor(seq)) return seq;
  }
  // Greedy spread: always take the most plentiful stimulus that would not
  // create a third repeat. Deterministic given rng.
  const remaining = new Map<string, Stimulus[]>();
  for (const s of pool) {
    const bucket = remaining.get(signature(s));
    if (bucket) bucket.push(s);
    else remaining.set(signature(s), [s]);
  }
  const out: Stimulus[] = [];
  while (out.length < pool.length) {
    const keys = rng.shuffle([...remaining.keys()]);
    keys.sort((a, b) => (remaining.get(b)?.length ?? 0) - (remaining.get(a)?.length ?? 0));
    const last = out.length > 0 ? signature(out[out.length - 1]) : '';
    const prev = out.length > 1 ? signature(out[out.length - 2]) : '';
    const blocked = last !== '' && last === prev ? last : '';
    const key = keys.find((k) => k !== blocked) ?? keys[0];
    const bucket = remaining.get(key);
    if (!bucket || bucket.length === 0) {
      remaining.delete(key);
      continue;
    }
    out.push(bucket.pop() as Stimulus);
    if (bucket.length === 0) remaining.delete(key);
  }
  return out;
}

function toTrials(seq: readonly Stimulus[], block: 1 | 2): FlexTrial[] {
  return seq.map((stim, i) => ({
    block,
    stim,
    // Exactly one side satisfies the active rule; the other never can.
    answer: block === 1 ? colorRule(stim) : shapeRule(stim),
    congruent: !isIncongruent(stim),
    difficulty: block === 1 ? 1 : i < SWITCH_WINDOW ? 3 : 2,
  }));
}

/**
 * 28 stimuli in two blocks. Every block is exactly 7 left / 7 right, block 2
 * carries at least 8 stimuli whose old colour rule points the wrong way, and no
 * stimulus appears more than twice in a row. Fully determined by `rng`.
 */
export function buildTrials(rng: Rng): FlexTrial[] {
  // Block 1 — answer comes from colour, so shape must not predict anything:
  // 7 red / 7 cobalt and 7 triangle / 7 circle at the same time.
  const redTri = rng.int(3, 4);
  const pool1: Stimulus[] = [
    ...rep({ color: 'red', shape: 'triangle' }, redTri),
    ...rep({ color: 'red', shape: 'circle' }, 7 - redTri),
    ...rep({ color: 'cobalt', shape: 'triangle' }, 7 - redTri),
    ...rep({ color: 'cobalt', shape: 'circle' }, redTri),
  ];
  const seq1 = arrange(
    rng,
    pool1,
    (s) => noTripleRepeat(s) && noSideRun(s, colorRule, 3),
    noTripleRepeat,
  );

  // Block 2 — answer comes from shape. Incongruent = the retired colour rule
  // would answer the other way (red circle, cobalt triangle).
  const incongruent = rng.int(9, 10);
  const redCircle = rng.int(4, 5);
  const cobaltTriangle = incongruent - redCircle;
  const pool2: Stimulus[] = [
    ...rep({ color: 'red', shape: 'circle' }, redCircle),
    ...rep({ color: 'cobalt', shape: 'triangle' }, cobaltTriangle),
    ...rep({ color: 'red', shape: 'triangle' }, 7 - cobaltTriangle),
    ...rep({ color: 'cobalt', shape: 'circle' }, 7 - redCircle),
  ];
  const seq2 = arrange(
    rng,
    pool2,
    (s) =>
      noTripleRepeat(s) &&
      noSideRun(s, shapeRule, 3) &&
      isIncongruent(s[0]) &&
      s.slice(0, SWITCH_WINDOW).filter(isIncongruent).length >= 4,
    noTripleRepeat,
  );

  return [...toTrials(seq1, 1), ...toTrials(seq2, 2)];
}
