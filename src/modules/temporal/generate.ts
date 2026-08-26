import type { Rng } from '../../lib/rng';
import { createRng } from '../../lib/rng';

/**
 * Temporal simulation trials.
 *
 * A trial is a tiny schedule: tasks with either a fixed start time or a
 * "starts when X (and Y) have finished" dependency. The generator *simulates*
 * the schedule on integer time steps to get ground truth, then asks either
 * "what is running at t=K" or "when does the last task finish".
 *
 * The spec stays on screen for the whole trial. Nothing here is a memory test —
 * the work is replaying the dependencies, and the clock is the only pressure.
 *
 * Convention: a task occupies the half-open interval [start, start + dur).
 * It is no longer running at the instant it finishes — which is exactly the
 * moment a dependent task starts.
 */

export const TASK_NAMES = ['A', 'B', 'C', 'D'] as const;

export type StartRule =
  | { kind: 'at'; t: number }
  | { kind: 'after'; deps: string[] };

export interface TaskSpec {
  name: string;
  dur: number;
  start: StartRule;
}

export interface ScheduledTask {
  name: string;
  start: number;
  end: number;
  /** Definition order — drives the colour assignment. */
  index: number;
}

export type TemporalOption =
  | { kind: 'set'; names: string[] }
  | { kind: 'time'; t: number };

export type QuestionKind = 'running' | 'finish';

export interface TemporalTrial {
  tasks: TaskSpec[];
  schedule: ScheduledTask[];
  makespan: number;
  kind: QuestionKind;
  /** The time the question points at; also where the reveal draws its marker. */
  markTime: number;
  options: TemporalOption[];
  correctIndex: number;
  difficulty: number;
}

/** Difficulty ramp across the six trials. */
const RAMP: number[] = [1, 1, 2, 2, 3, 3];

export const TEMPORAL_TRIAL_COUNT = RAMP.length;

/** Canonical signature — options are compared by state, never by reference. */
export function optionSignature(option: TemporalOption): string {
  return option.kind === 'time' ? `t:${option.t}` : `s:${option.names.join(',')}`;
}

function range(from: number, to: number): number[] {
  const out: number[] = [];
  for (let i = from; i <= to; i++) out.push(i);
  return out;
}

/** Run the schedule forward. Dependencies only ever point at earlier tasks. */
function simulate(tasks: TaskSpec[]): ScheduledTask[] {
  const ends = new Map<string, number>();
  return tasks.map((task, index) => {
    const start =
      task.start.kind === 'at'
        ? task.start.t
        : task.start.deps.reduce((max, dep) => Math.max(max, ends.get(dep) ?? 0), 0);
    const end = start + task.dur;
    ends.set(task.name, end);
    return { name: task.name, start, end, index };
  });
}

export function runningAt(schedule: ScheduledTask[], t: number): string[] {
  return schedule.filter((s) => s.start <= t && t < s.end).map((s) => s.name);
}

function buildTasks(rng: Rng, difficulty: number): TaskSpec[] {
  const [a, b, c, d] = TASK_NAMES;

  if (difficulty === 1) {
    const aStart = rng.int(0, 1);
    const aDur = rng.int(2, 4);
    // Offset inside A's run (or exactly at its end) so the pair is never trivial.
    const bStart = aStart + rng.int(1, aDur);
    return [
      { name: a, dur: aDur, start: { kind: 'at', t: aStart } },
      { name: b, dur: rng.int(2, 4), start: { kind: 'at', t: bStart } },
    ];
  }

  if (difficulty === 2) {
    const aStart = rng.int(0, 1);
    const aDur = rng.int(2, 3);
    const anchor = rng.pick([a, b]);
    return [
      { name: a, dur: aDur, start: { kind: 'at', t: aStart } },
      { name: b, dur: rng.int(2, 4), start: { kind: 'at', t: aStart + rng.int(1, 3) } },
      { name: c, dur: rng.int(2, 3), start: { kind: 'after', deps: [anchor] } },
    ];
  }

  // Difficulty 3: a chain (A → C) plus a join that waits on two predecessors.
  // B is the join's other predecessor, and its window is deliberately wider than
  // the chain's so B's end genuinely competes with C's — otherwise "wait for both"
  // would collapse into "wait for C" every time and the join would be decoration.
  // With these ranges B wins ~37%, C wins ~37%, they tie ~25%, so which one gates D
  // is never guessable: both branches have to be replayed.
  return [
    { name: a, dur: rng.int(2, 3), start: { kind: 'at', t: 0 } },
    { name: b, dur: rng.int(2, 5), start: { kind: 'at', t: rng.int(1, 2) } },
    { name: c, dur: rng.int(2, 3), start: { kind: 'after', deps: [a] } },
    { name: d, dur: rng.int(2, 3), start: { kind: 'after', deps: [b, c] } },
  ];
}

/** Every subset of the task names, in definition order inside each subset. */
function allSubsets(names: string[]): string[][] {
  const out: string[][] = [];
  for (let mask = 0; mask < 1 << names.length; mask++) {
    out.push(names.filter((_, i) => (mask >> i) & 1));
  }
  return out;
}

/**
 * Pick a moment worth asking about. Best case: two things running and at least one
 * of them a dependent task, so the chain has to be replayed rather than read off.
 * Falls back through weaker conditions until something is running.
 */
function pickInterestingTime(
  rng: Rng,
  tasks: TaskSpec[],
  schedule: ScheduledTask[],
  makespan: number,
): number {
  const dependent = new Set(tasks.filter((t) => t.start.kind === 'after').map((t) => t.name));
  const times = range(0, makespan - 1);
  const sets = new Map(times.map((t) => [t, runningAt(schedule, t)]));
  const at = (t: number) => sets.get(t) ?? [];

  const tiers = [
    times.filter((t) => at(t).length >= 2 && at(t).some((n) => dependent.has(n))),
    times.filter((t) => at(t).length >= 1 && at(t).some((n) => dependent.has(n))),
    times.filter((t) => at(t).length >= 2),
    times.filter((t) => at(t).length >= 1),
  ];
  const pool = tiers.find((tier) => tier.length > 0) ?? [0];
  return rng.pick(pool);
}

function assemble(
  rng: Rng,
  correct: TemporalOption,
  candidates: TemporalOption[],
): { options: TemporalOption[]; correctIndex: number } {
  const options: TemporalOption[] = [correct];
  const seen = new Set<string>([optionSignature(correct)]);
  for (const candidate of candidates) {
    if (options.length >= 4) break;
    const key = optionSignature(candidate);
    if (seen.has(key)) continue;
    seen.add(key);
    options.push(candidate);
  }
  const shuffled = rng.shuffle(options);
  const target = optionSignature(correct);
  return {
    options: shuffled,
    correctIndex: shuffled.findIndex((o) => optionSignature(o) === target),
  };
}

function runningOptions(rng: Rng, schedule: ScheduledTask[], makespan: number, k: number) {
  const all = schedule.map((s) => s.name);
  const correctNames = runningAt(schedule, k);
  const correct: TemporalOption = { kind: 'set', names: correctNames };
  const asSet = (names: string[]): TemporalOption => ({
    kind: 'set',
    names: all.filter((n) => names.includes(n)),
  });

  const candidates: TemporalOption[] = [
    // Off-by-one in time: the single most seductive mistake here.
    asSet(runningAt(schedule, k + 1)),
    asSet(runningAt(schedule, k - 1)),
    // One task dropped, then one task wrongly added.
    ...rng.shuffle(correctNames).map((n) => asSet(correctNames.filter((x) => x !== n))),
    ...rng
      .shuffle(all.filter((n) => !correctNames.includes(n)))
      .map((n) => asSet([...correctNames, n])),
    // Sets that are true at some other moment, then any remaining subset.
    ...rng.shuffle(range(0, makespan - 1)).map((t) => asSet(runningAt(schedule, t))),
    ...rng.shuffle(allSubsets(all)).map(asSet),
  ];

  return assemble(rng, correct, candidates);
}

function finishOptions(rng: Rng, schedule: ScheduledTask[], makespan: number) {
  const correct: TemporalOption = { kind: 'time', t: makespan };
  const ends = schedule.map((s) => s.end);
  const secondLast = Math.max(...ends.filter((e) => e < makespan), 0);
  const totalDur = schedule.reduce((sum, s) => sum + (s.end - s.start), 0);

  const raw = [
    makespan - 1,
    makespan + 1,
    secondLast,
    makespan + 2,
    makespan - 2,
    totalDur,
    ...rng.shuffle(range(1, makespan + 4)),
  ];
  const candidates: TemporalOption[] = raw
    .filter((t) => t >= 1)
    .map((t) => ({ kind: 'time', t }));

  return assemble(rng, correct, candidates);
}

/**
 * The ungraded warm-up. Deliberately the easiest shape the generator can make —
 * two tasks, both with fixed start times, no dependency to chase — and always the
 * "what is running at t=K" question, because the reveal timeline answers that one
 * visually and doubles as the explanation of how the module is played.
 *
 * Seeded off the module seed with its own offset, so it is deterministic but not
 * a copy of trial 1.
 */
export function generateTemporalPractice(seed: number): TemporalTrial {
  const rng = createRng((seed ^ 0x9e3779b9) >>> 0);
  const tasks = buildTasks(rng, 1);
  const schedule = simulate(tasks);
  const makespan = schedule.reduce((max, s) => Math.max(max, s.end), 0);
  const markTime = pickInterestingTime(rng, tasks, schedule, makespan);
  const { options, correctIndex } = runningOptions(rng, schedule, makespan, markTime);
  return { tasks, schedule, makespan, kind: 'running', markTime, options, correctIndex, difficulty: 1 };
}

export function generateTemporalTrials(seed: number): TemporalTrial[] {
  const rng = createRng(seed);
  return RAMP.map((difficulty, i) => {
    const tasks = buildTasks(rng, difficulty);
    const schedule = simulate(tasks);
    const makespan = schedule.reduce((max, s) => Math.max(max, s.end), 0);
    // Alternate the two question types so neither becomes a habit.
    const kind: QuestionKind = i % 2 === 0 ? 'running' : 'finish';

    if (kind === 'running') {
      const markTime = pickInterestingTime(rng, tasks, schedule, makespan);
      const { options, correctIndex } = runningOptions(rng, schedule, makespan, markTime);
      return {
        tasks,
        schedule,
        makespan,
        kind,
        markTime,
        options,
        correctIndex,
        difficulty,
      };
    }

    const { options, correctIndex } = finishOptions(rng, schedule, makespan);
    return {
      tasks,
      schedule,
      makespan,
      kind,
      markTime: makespan,
      options,
      correctIndex,
      difficulty,
    };
  });
}
