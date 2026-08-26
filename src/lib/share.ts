import type { AssessmentResult, AxisAnalysis, ResultAnalysis, ScoreAxisId } from './types';
import { AXIS_IDS, LEGACY_SCORE_AXIS_IDS } from './types';
import { profileType, scoresFromAnalysis } from './scoring';

/**
 * v1: `1.<epochSeconds>.<s0>-...-<s6>` — legacy scores only.
 * v2: a base64url-encoded numeric tuple containing the six analysis summaries.
 */
export function encodeResult(result: AssessmentResult): string {
  const analysis = result.analysis;
  if (analysis) {
    const axes = AXIS_IDS.map((id) => {
      const axis = analysis[id];
      return [
        axis.accuracy,
        axis.timeScore ?? -1,
        axis.medianRtMs ?? -1,
        axis.baselineRtMs,
        axis.correctTrials,
        axis.totalTrials,
        axis.byDifficulty.flatMap((row) => [row.difficulty, row.correct, row.total]),
      ];
    });
    const json = JSON.stringify([Math.floor(result.at / 1000), axes]);
    const encoded = btoa(json).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/u, '');
    return `2.${encoded}`;
  }

  const scores = LEGACY_SCORE_AXIS_IDS.map((id) => result.scores[id] ?? 0).join('-');
  return `1.${Math.floor(result.at / 1000)}.${scores}`;
}

function decodeLegacy(payload: string): AssessmentResult | null {
  const [v, at, scorePart] = payload.split('.');
  if (v !== '1' || !at || !scorePart) return null;
  const parts = scorePart.split('-').map(Number);
  if (parts.length !== LEGACY_SCORE_AXIS_IDS.length || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const scores = {} as Record<ScoreAxisId, number>;
  LEGACY_SCORE_AXIS_IDS.forEach((id, i) => {
    scores[id] = Math.min(100, Math.max(0, Math.round(parts[i])));
  });
  const atMs = Number(at) * 1000;
  if (!Number.isFinite(atMs) || atMs <= 0) return null;
  return { v: 1, at: atMs, scores, profile: profileType(scores) };
}

function safeScore(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.min(100, Math.max(0, Math.round(value)));
}

function decodeAxis(value: unknown): AxisAnalysis | null {
  if (!Array.isArray(value) || value.length !== 7) return null;
  const [rawAccuracy, rawTime, rawMedian, rawBaseline, rawCorrect, rawTotal, rawDifficulty] = value;
  const accuracy = safeScore(rawAccuracy);
  const timeScore = rawTime === -1 ? null : safeScore(rawTime);
  if (
    accuracy === null ||
    (timeScore === null && rawTime !== -1) ||
    typeof rawBaseline !== 'number' ||
    !Number.isFinite(rawBaseline) ||
    rawBaseline <= 0 ||
    typeof rawCorrect !== 'number' ||
    typeof rawTotal !== 'number' ||
    !Number.isInteger(rawCorrect) ||
    !Number.isInteger(rawTotal) ||
    rawCorrect < 0 ||
    rawTotal < rawCorrect ||
    !Array.isArray(rawDifficulty) ||
    rawDifficulty.length % 3 !== 0
  ) {
    return null;
  }
  const medianRtMs = rawMedian === -1 ? null : Number(rawMedian);
  if (medianRtMs !== null && (!Number.isFinite(medianRtMs) || medianRtMs <= 0)) return null;

  const byDifficulty = [];
  for (let i = 0; i < rawDifficulty.length; i += 3) {
    const difficulty = Number(rawDifficulty[i]);
    const correct = Number(rawDifficulty[i + 1]);
    const total = Number(rawDifficulty[i + 2]);
    if (
      !Number.isInteger(difficulty) ||
      !Number.isInteger(correct) ||
      !Number.isInteger(total) ||
      correct < 0 ||
      total < correct
    ) {
      return null;
    }
    byDifficulty.push({
      difficulty,
      correct,
      total,
      accuracy: total === 0 ? 0 : Math.round((correct / total) * 100),
    });
  }

  return {
    accuracy,
    timeScore,
    medianRtMs,
    baselineRtMs: Math.round(rawBaseline),
    correctTrials: rawCorrect,
    totalTrials: rawTotal,
    byDifficulty,
  };
}

function decodeDetailed(payload: string): AssessmentResult | null {
  if (!payload.startsWith('2.')) return null;
  try {
    const encoded = payload.slice(2).replaceAll('-', '+').replaceAll('_', '/');
    const padded = encoded.padEnd(Math.ceil(encoded.length / 4) * 4, '=');
    const parsed: unknown = JSON.parse(atob(padded));
    if (!Array.isArray(parsed) || parsed.length !== 2) return null;
    const [at, axes] = parsed;
    if (typeof at !== 'number' || !Number.isFinite(at) || at <= 0 || !Array.isArray(axes)) {
      return null;
    }
    if (axes.length !== AXIS_IDS.length) return null;
    const analysis = {} as ResultAnalysis;
    for (let i = 0; i < AXIS_IDS.length; i++) {
      const decoded = decodeAxis(axes[i]);
      if (!decoded) return null;
      analysis[AXIS_IDS[i]] = decoded;
    }
    const scores = scoresFromAnalysis(analysis);
    return { v: 2, at: at * 1000, scores, analysis, profile: profileType(scores) };
  } catch {
    return null;
  }
}

export function decodeResult(payload: string): AssessmentResult | null {
  return payload.startsWith('2.') ? decodeDetailed(payload) : decodeLegacy(payload);
}

/** Absolute shareable URL for a result (hash-router friendly). */
export function shareUrl(result: AssessmentResult): string {
  const base = `${location.origin}${location.pathname}`;
  return `${base}#/result?d=${encodeResult(result)}`;
}
