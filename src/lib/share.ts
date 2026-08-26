import type { AssessmentResult, ScoreAxisId } from './types';
import { SCORE_AXIS_IDS } from './types';
import { profileType } from './scoring';

/**
 * Compact URL payload: `1.<epochSeconds>.<s0>-<s1>-...-<s6>`
 * Score order follows SCORE_AXIS_IDS. Profile is re-derived on decode.
 */
export function encodeResult(result: AssessmentResult): string {
  const scores = SCORE_AXIS_IDS.map((id) => result.scores[id] ?? 0).join('-');
  return `1.${Math.floor(result.at / 1000)}.${scores}`;
}

export function decodeResult(payload: string): AssessmentResult | null {
  const [v, at, scorePart] = payload.split('.');
  if (v !== '1' || !at || !scorePart) return null;
  const parts = scorePart.split('-').map(Number);
  if (parts.length !== SCORE_AXIS_IDS.length || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const scores = {} as Record<ScoreAxisId, number>;
  SCORE_AXIS_IDS.forEach((id, i) => {
    scores[id] = Math.min(100, Math.max(0, Math.round(parts[i])));
  });
  const atMs = Number(at) * 1000;
  if (!Number.isFinite(atMs) || atMs <= 0) return null;
  return { v: 1, at: atMs, scores, profile: profileType(scores) };
}

/** Absolute shareable URL for a result (hash-router friendly). */
export function shareUrl(result: AssessmentResult): string {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/result?d=${encodeResult(result)}`;
}
