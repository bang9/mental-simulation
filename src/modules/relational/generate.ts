import { createRng } from '../../lib/rng';
import type { Rng } from '../../lib/rng';

/** The three comparison dimensions. Statements never mix them within a chain. */
export type DimensionId = 'height' | 'speed' | 'age';

export const DIMENSIONS: readonly DimensionId[] = ['height', 'speed', 'age'] as const;

/** Six people, stored as indices so en/ko render the same person. */
export const NAME_COUNT = 6;

export interface Statement {
  /** Name index of the subject. */
  a: number;
  /** Name index of the compared person. */
  b: number;
  dim: DimensionId;
  /** true → "a is taller than b"; false → the flipped "a is shorter than b". */
  more: boolean;
  /** Off-dimension noise that must be ignored. */
  decoy: boolean;
}

export interface RelationalTrial {
  /** 1–3, recorded on the outcome. */
  difficulty: number;
  /** The dimension the question asks about. */
  dim: DimensionId;
  /** Name indices, most → least on `dim`. The ground truth, never shown outright. */
  order: number[];
  /** Shuffled, mixed-direction statements. They stay on screen for the whole trial. */
  statements: Statement[];
  /** 1-based rank being asked about (1 = the most). */
  rank: number;
  /** Name index of the one correct option. */
  answer: number;
  /** Name indices offered as options, already shuffled. */
  options: number[];
}

interface TrialSpec {
  people: number;
  decoy: boolean;
  difficulty: number;
}

/** 3 people → 4 → 5 + an off-dimension decoy the reader has to discard. */
const SPECS: readonly TrialSpec[] = [
  { people: 3, decoy: false, difficulty: 1 },
  { people: 3, decoy: false, difficulty: 1 },
  { people: 4, decoy: false, difficulty: 2 },
  { people: 4, decoy: false, difficulty: 2 },
  { people: 5, decoy: true, difficulty: 3 },
  { people: 5, decoy: true, difficulty: 3 },
];

export const RELATIONAL_TRIAL_COUNT = SPECS.length;

/** Canonical state of an option — two options with the same signature are the same answer. */
function optionSignature(nameIndex: number): string {
  return `name:${nameIndex}`;
}

/** Canonical state of a statement, direction-independent, so no pair is asserted twice. */
function statementSignature(s: Statement): string {
  const lo = Math.min(s.a, s.b);
  const hi = Math.max(s.a, s.b);
  return `${s.dim}:${lo}-${hi}`;
}

/**
 * Ranks worth asking about: 2nd, the middle, and 2nd-from-last (0-based).
 * The extremes are excluded from N ≥ 4 — a chain end is often stated outright.
 */
function questionableRanks(n: number): number[] {
  const raw = [1, Math.floor(n / 2), n - 2];
  const seen = new Set<number>();
  const out: number[] = [];
  for (const r of raw) {
    if (r <= 0 || r >= n - 1) continue;
    if (seen.has(r)) continue;
    seen.add(r);
    out.push(r);
  }
  // N = 3 leaves only the middle; keep it rather than fall through to an extreme.
  return out.length > 0 ? out : [1];
}

/** Directions must be mixed, so the reader has to actually parse "shorter than". */
function mixedFlips(rng: Rng, count: number): boolean[] {
  const flips = Array.from({ length: count }, () => rng.next() < 0.45);
  if (count >= 2) {
    if (flips.every((f) => f)) flips[rng.int(0, count - 1)] = false;
    else if (flips.every((f) => !f)) flips[rng.int(0, count - 1)] = true;
  }
  return flips;
}

/** True when the chain statements happen to land in reading order — too easy, reshuffle. */
function readsInChainOrder(shown: Statement[], chain: Statement[]): boolean {
  if (chain.length < 2) return false;
  const positions = chain.map((s) => shown.indexOf(s));
  const ascending = positions.every((p, i) => i === 0 || p > positions[i - 1]);
  const descending = positions.every((p, i) => i === 0 || p < positions[i - 1]);
  return ascending || descending;
}

/** Correct answer plus distinct distractors; collisions are dropped, never shown twice. */
function buildOptions(rng: Rng, people: number[], answer: number, count: number): number[] {
  const seen = new Set<string>();
  const out: number[] = [];
  const push = (nameIndex: number) => {
    const sig = optionSignature(nameIndex);
    if (seen.has(sig)) return;
    seen.add(sig);
    out.push(nameIndex);
  };

  push(answer);
  for (const p of rng.shuffle(people)) {
    if (out.length >= count) break;
    push(p);
  }
  // Only reachable if a trial ever has fewer people than options; keeps the count honest.
  if (out.length < count) {
    const spare = rng.shuffle(
      Array.from({ length: NAME_COUNT }, (_, i) => i).filter((i) => !people.includes(i)),
    );
    for (const p of spare) {
      if (out.length >= count) break;
      push(p);
    }
  }
  return rng.shuffle(out);
}

function buildTrial(rng: Rng, spec: TrialSpec, dim: DimensionId): RelationalTrial {
  const everyone = Array.from({ length: NAME_COUNT }, (_, i) => i);
  // A random total order: index 0 is the tallest / fastest / oldest.
  const order = rng.shuffle(everyone).slice(0, spec.people);

  const flips = mixedFlips(rng, spec.people - 1);
  const chain: Statement[] = order.slice(0, -1).map((_, i) => {
    const hi = order[i];
    const lo = order[i + 1];
    return flips[i]
      ? { a: lo, b: hi, dim, more: false, decoy: false }
      : { a: hi, b: lo, dim, more: true, decoy: false };
  });

  const all: Statement[] = [...chain];
  const used = new Set(chain.map(statementSignature));

  if (spec.decoy) {
    // A different dimension by construction, so it can never bear on the question.
    const offDims = DIMENSIONS.filter((d) => d !== dim);
    for (let attempt = 0; attempt < 12 && all.length === chain.length; attempt++) {
      const pair = rng.shuffle(order).slice(0, 2);
      const decoy: Statement = {
        a: pair[0],
        b: pair[1],
        dim: rng.pick(offDims),
        more: rng.next() < 0.5,
        decoy: true,
      };
      const sig = statementSignature(decoy);
      if (used.has(sig)) continue;
      used.add(sig);
      all.push(decoy);
    }
  }

  let statements = rng.shuffle(all);
  for (let attempt = 0; attempt < 8 && readsInChainOrder(statements, chain); attempt++) {
    statements = rng.shuffle(all);
  }

  const rankIndex = rng.pick(questionableRanks(spec.people));
  const answer = order[rankIndex];
  const options = buildOptions(rng, order, answer, Math.min(4, spec.people));

  return {
    difficulty: spec.difficulty,
    dim,
    order,
    statements,
    rank: rankIndex + 1,
    answer,
    options,
  };
}

/**
 * The ungraded warm-up: three people, two statements, no decoy — the smallest
 * instance where the statements still have to be chained rather than read off.
 * Seeded off the module seed with its own offset, so it is deterministic but not
 * a copy of trial 1.
 */
export function generatePracticeTrial(seed: number): RelationalTrial {
  const rng = createRng((seed ^ 0x9e3779b9) >>> 0);
  return buildTrial(rng, { people: 3, decoy: false, difficulty: 1 }, rng.pick(DIMENSIONS));
}

/**
 * Pure in `seed`. Each dimension shows up exactly twice, and consecutive trials
 * rarely repeat one, so nobody settles into a single frame of reference.
 */
export function generateTrials(seed: number): RelationalTrial[] {
  const rng = createRng(seed);
  const bag: DimensionId[] = [...rng.shuffle(DIMENSIONS), ...rng.shuffle(DIMENSIONS)];
  // The two halves can meet on the same dimension; nudge them apart.
  if (bag[3] === bag[2]) [bag[3], bag[4]] = [bag[4], bag[3]];
  return SPECS.map((spec, i) => buildTrial(rng, spec, bag[i]));
}
