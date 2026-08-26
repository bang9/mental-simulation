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

/** Derived axis computed from accuracy × response time across modules. */
export type DerivedAxisId = 'efficiency';

export type ScoreAxisId = AxisId | DerivedAxisId;

export const SCORE_AXIS_IDS: ScoreAxisId[] = [...AXIS_IDS, 'efficiency'];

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
  /** Expected per-trial response time used to normalise the efficiency score. */
  baselineRtMs: number;
  Component: ComponentType<ModuleRunnerProps>;
}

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
  v: 1;
  /** Completion timestamp (epoch ms). */
  at: number;
  /** 0–100 per score axis. */
  scores: Record<ScoreAxisId, number>;
  profile: ProfileTypeId;
}
