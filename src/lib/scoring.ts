import type {
  AssessmentResult,
  AxisId,
  ModuleOutcome,
  ProfileTypeId,
  ScoreAxisId,
} from './types';
import { AXIS_IDS } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/** Difficulty-weighted accuracy, 0–100. */
export function axisScore(outcome: ModuleOutcome): number {
  const totalWeight = outcome.trials.reduce((s, t) => s + t.difficulty, 0);
  if (totalWeight === 0) return 0;
  const earned = outcome.trials.reduce((s, t) => s + (t.correct ? t.difficulty : 0), 0);
  return Math.round((earned / totalWeight) * 100);
}

/**
 * Efficiency: how fast correct answers come, relative to each module's baseline.
 * Accuracy-first — only correct trials contribute speed credit; wrong trials contribute 0.
 * Averaged per module first, so a module with many short trials cannot outvote the rest.
 */
export function efficiencyScore(
  outcomes: ModuleOutcome[],
  baselines: Record<AxisId, number>,
): number {
  const perModule: number[] = [];
  for (const o of outcomes) {
    if (o.trials.length === 0) continue;
    const baseline = baselines[o.axis];
    let sum = 0;
    for (const t of o.trials) {
      // 1.0 = at baseline speed; capped so extremes don't dominate.
      if (t.correct) sum += clamp(baseline / Math.max(t.rtMs, 200), 0.25, 1.5);
    }
    perModule.push(sum / o.trials.length);
  }
  if (perModule.length === 0) return 0;
  const mean = perModule.reduce((s, f) => s + f, 0) / perModule.length;
  return Math.round(clamp((mean / 1.25) * 100, 0, 100));
}

const PROFILE_BY_TOP_AXIS: Record<AxisId, ProfileTypeId> = {
  workspace: 'simulator',
  sequential: 'simulator',
  spatial: 'navigator',
  relational: 'architect',
  flexibility: 'transformer',
  temporal: 'orchestrator',
};

/** A flat profile only counts as all-round strength above this mean. */
const ALLROUNDER_FLOOR = 55;

/**
 * Top axis decides the profile. A flat profile (spread < 12) is an all-rounder if the
 * level is there too, otherwise an apprentice — flat and low is not a strength.
 */
export function profileType(scores: Record<ScoreAxisId, number>): ProfileTypeId {
  const measured = AXIS_IDS.map((id) => ({ id, score: scores[id] }));
  measured.sort((a, b) => b.score - a.score);
  const spread = measured[0].score - measured[measured.length - 1].score;
  if (spread < 12) {
    const mean = measured.reduce((s, m) => s + m.score, 0) / measured.length;
    return mean >= ALLROUNDER_FLOOR ? 'allrounder' : 'apprentice';
  }
  return PROFILE_BY_TOP_AXIS[measured[0].id];
}

export function buildResult(
  outcomes: ModuleOutcome[],
  baselines: Record<AxisId, number>,
): AssessmentResult {
  const scores = {} as Record<ScoreAxisId, number>;
  for (const o of outcomes) scores[o.axis] = axisScore(o);
  for (const id of AXIS_IDS) if (scores[id] === undefined) scores[id] = 0;
  scores.efficiency = efficiencyScore(outcomes, baselines);
  return { v: 1, at: Date.now(), scores, profile: profileType(scores) };
}
