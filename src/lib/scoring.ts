import type {
  AssessmentResult,
  AxisAnalysis,
  AxisId,
  ModuleOutcome,
  ProfileTypeId,
  ResultAnalysis,
  ScoreAxisId,
} from './types';
import { AXIS_IDS } from './types';

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export const ACCURACY_WEIGHT = 0.8;
export const TIME_WEIGHT = 0.2;
export const MIN_TIMED_CORRECT = 2;

/** Difficulty-weighted accuracy, 0–100. */
export function axisScore(outcome: ModuleOutcome): number {
  const totalWeight = outcome.trials.reduce((s, t) => s + t.difficulty, 0);
  if (totalWeight === 0) return 0;
  const earned = outcome.trials.reduce((s, t) => s + (t.correct ? t.difficulty : 0), 0);
  return Math.round((earned / totalWeight) * 100);
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
}

/** The expected pace maps to 80; 20% faster reaches 100. */
export function timeScoreFromMedian(medianRtMs: number, baselineRtMs: number): number {
  return Math.round(clamp((baselineRtMs / Math.max(medianRtMs, 200)) * 80, 0, 100));
}

export function analyzeAxis(outcome: ModuleOutcome, baselineRtMs: number): AxisAnalysis {
  const correct = outcome.trials.filter((trial) => trial.correct);
  const medianRtMs = median(correct.map((trial) => trial.rtMs));
  const timeScore =
    correct.length >= MIN_TIMED_CORRECT && medianRtMs !== null
      ? timeScoreFromMedian(medianRtMs, baselineRtMs)
      : null;
  const difficulties = [...new Set(outcome.trials.map((trial) => trial.difficulty))].sort(
    (a, b) => a - b,
  );

  return {
    accuracy: axisScore(outcome),
    timeScore,
    medianRtMs,
    baselineRtMs,
    correctTrials: correct.length,
    totalTrials: outcome.trials.length,
    byDifficulty: difficulties.map((difficulty) => {
      const trials = outcome.trials.filter((trial) => trial.difficulty === difficulty);
      const correctAtDifficulty = trials.filter((trial) => trial.correct).length;
      return {
        difficulty,
        correct: correctAtDifficulty,
        total: trials.length,
        accuracy: trials.length === 0 ? 0 : Math.round((correctAtDifficulty / trials.length) * 100),
      };
    }),
  };
}

export function compositeAxisScore(analysis: AxisAnalysis): number {
  if (analysis.timeScore === null) return analysis.accuracy;
  return Math.round(
    analysis.accuracy * ACCURACY_WEIGHT + analysis.timeScore * TIME_WEIGHT,
  );
}

export function scoresFromAnalysis(analysis: ResultAnalysis): Record<ScoreAxisId, number> {
  const scores = {} as Record<ScoreAxisId, number>;
  for (const id of AXIS_IDS) scores[id] = compositeAxisScore(analysis[id]);
  const timeScores = AXIS_IDS.map((id) => analysis[id].timeScore).filter(
    (score): score is number => score !== null,
  );
  scores.efficiency =
    timeScores.length === 0
      ? 0
      : Math.round(timeScores.reduce((sum, score) => sum + score, 0) / timeScores.length);
  return scores;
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
  const byAxis = new Map(outcomes.map((outcome) => [outcome.axis, outcome]));
  const analysis = {} as ResultAnalysis;
  for (const id of AXIS_IDS) {
    analysis[id] = analyzeAxis(byAxis.get(id) ?? { axis: id, trials: [] }, baselines[id]);
  }
  const scores = scoresFromAnalysis(analysis);
  return { v: 2, at: Date.now(), scores, analysis, profile: profileType(scores) };
}
