import type { ComponentType } from 'react';

/** The six measured cognitive axes, in assessment order. */
export const AXIS_IDS = [
  'workspace',
  'spatial',
  'sequential',
  'temporal',
  'relational',
  'flexibility',
] as const;

export type AxisId = (typeof AXIS_IDS)[number];

/** Internal aggregate kept for v1 compatibility; v2 uses it as the overall time score. */
export type DerivedAxisId = 'efficiency';

export type ScoreAxisId = AxisId | DerivedAxisId;

/** The six axes shown in the profile. Speed is analysed separately. */
export const SCORE_AXIS_IDS: AxisId[] = [...AXIS_IDS];

/** Score order used by the original share-link format. */
export const LEGACY_SCORE_AXIS_IDS: ScoreAxisId[] = [...AXIS_IDS, 'efficiency'];

export interface TrialOutcome {
  correct: boolean;
  /** Response time in ms, measured from the moment answering becomes possible. */
  rtMs: number;
  /** Difficulty weight, 1 (easy) to 3 (hard). */
  difficulty: number;
}

export interface ModuleOutcome {
  axis: AxisId;
  trials: TrialOutcome[];
  /** Module-specific extras. Nothing consumes these yet — scoring reads `trials` only. */
  meta?: Record<string, number>;
}

export interface ModuleRunnerProps {
  /** Seed for deterministic-but-random trial generation. */
  seed: number;
  onComplete: (outcome: ModuleOutcome) => void;
}

export interface ModuleDef {
  id: AxisId;
  trialCount: number;
  /** Expected per-trial response time used to normalise the module's time score. */
  baselineRtMs: number;
  Component: ComponentType<ModuleRunnerProps>;
}

export interface DifficultySummary {
  difficulty: number;
  correct: number;
  total: number;
  accuracy: number;
}

export interface AxisAnalysis {
  /** Difficulty-weighted correctness, 0–100. */
  accuracy: number;
  /** Correct-answer speed against the module baseline, or null with too little data. */
  timeScore: number | null;
  /** Median response time across correct answers only. */
  medianRtMs: number | null;
  baselineRtMs: number;
  correctTrials: number;
  totalTrials: number;
  byDifficulty: DifficultySummary[];
}

export type ResultAnalysis = Record<AxisId, AxisAnalysis>;

export type ProfileTypeId =
  | 'simulator'
  | 'navigator'
  | 'architect'
  | 'transformer'
  | 'orchestrator'
  | 'allrounder'
  /** Flat profile, but low overall — balanced is not the same as strong. */
  | 'apprentice';

export interface AssessmentResult {
  /** Schema version for stored/shared payloads. */
  v: 1 | 2;
  /** Completion timestamp (epoch ms). */
  at: number;
  /** 0–100 per score axis. */
  scores: Record<ScoreAxisId, number>;
  /** Added in v2. Older saved/shared runs intentionally omit detailed analysis. */
  analysis?: ResultAnalysis;
  profile: ProfileTypeId;
}
