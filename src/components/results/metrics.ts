import { AXIS_IDS } from '../../lib/types';
import type { AxisId, ResultAnalysis, ScoreAxisId } from '../../lib/types';
import type { Lang } from '../../i18n';

/** Mental Simulation Index: the mean of the six measured axes (efficiency is derived, so it sits out). */
export function meanIndex(scores: Record<ScoreAxisId, number>): number {
  const sum = AXIS_IDS.reduce((total, id) => total + (scores[id] ?? 0), 0);
  return Math.round(sum / AXIS_IDS.length);
}

/** The signature strength: highest-scoring measured axis (first one wins a tie, keeping it stable). */
export function topAxis(scores: Record<ScoreAxisId, number>): AxisId {
  return AXIS_IDS.reduce((best, id) => ((scores[id] ?? 0) > (scores[best] ?? 0) ? id : best), AXIS_IDS[0]);
}

export function meanAccuracy(analysis: ResultAnalysis): number {
  return Math.round(
    AXIS_IDS.reduce((total, id) => total + analysis[id].accuracy, 0) / AXIS_IDS.length,
  );
}

export function meanTimeScore(analysis: ResultAnalysis): number | null {
  const available = AXIS_IDS.map((id) => analysis[id].timeScore).filter(
    (score): score is number => score !== null,
  );
  if (available.length === 0) return null;
  return Math.round(available.reduce((total, score) => total + score, 0) / available.length);
}

const locale = (lang: Lang) => (lang === 'ko' ? 'ko-KR' : 'en-US');

export function formatDate(at: number, lang: Lang): string {
  return new Date(at).toLocaleDateString(locale(lang), {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function formatDateTime(at: number, lang: Lang): string {
  return new Date(at).toLocaleString(locale(lang), {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
