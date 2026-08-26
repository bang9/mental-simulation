import { SCORE_AXIS_IDS } from '../../lib/types';
import type { ScoreAxisId } from '../../lib/types';

/** Shared radar geometry — used by both the SVG radar and the PNG share card. */

export interface Pt {
  x: number;
  y: number;
}

/** Angle of axis `i`, starting at 12 o'clock and running clockwise. */
export function axisAngle(i: number, count: number = SCORE_AXIS_IDS.length): number {
  return -Math.PI / 2 + (i * 2 * Math.PI) / count;
}

export function polar(cx: number, cy: number, radius: number, angle: number): Pt {
  return { x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
}

/** The regular polygon for a ring at `radius`. */
export function ringPoints(
  cx: number,
  cy: number,
  radius: number,
  count: number = SCORE_AXIS_IDS.length,
): Pt[] {
  return Array.from({ length: count }, (_, i) => polar(cx, cy, radius, axisAngle(i, count)));
}

/** The score polygon: each vertex pulled in to its 0–100 value. */
export function scorePoints(
  scores: Record<ScoreAxisId, number>,
  cx: number,
  cy: number,
  radius: number,
): Pt[] {
  return SCORE_AXIS_IDS.map((id, i) => {
    // Plain fraction of the radius so a vertex lands exactly on the ring its score names.
    const value = Math.min(100, Math.max(0, scores[id] ?? 0));
    return polar(cx, cy, (radius * value) / 100, axisAngle(i));
  });
}

/** `x,y x,y …` for an SVG <polygon points>. */
export function toPolygonAttr(points: Pt[]): string {
  return points.map((p) => `${p.x.toFixed(2)},${p.y.toFixed(2)}`).join(' ');
}

/** Trace a closed polygon onto a canvas path (does not fill or stroke). */
export function tracePolygon(ctx: CanvasRenderingContext2D, points: Pt[]): void {
  ctx.beginPath();
  points.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
  ctx.closePath();
}

/**
 * Break an axis label into at most two lines so it fits the gutter around the radar.
 * Balances the two halves; Korean labels are short enough to stay on one line.
 */
export function labelLines(label: string, maxChars = 12): string[] {
  if (label.length <= maxChars) return [label];
  const words = label.split(' ');
  if (words.length < 2) return [label];
  let cut = 1;
  let bestDiff = Number.POSITIVE_INFINITY;
  for (let i = 1; i < words.length; i++) {
    const diff = Math.abs(
      words.slice(0, i).join(' ').length - words.slice(i).join(' ').length,
    );
    if (diff < bestDiff) {
      bestDiff = diff;
      cut = i;
    }
  }
  return [words.slice(0, cut).join(' '), words.slice(cut).join(' ')];
}

export type Anchor = 'start' | 'middle' | 'end';

/** Where a label sits relative to its vertex, from the vertex's angle. */
export function labelAnchor(angle: number): Anchor {
  const cos = Math.cos(angle);
  if (cos > 0.3) return 'start';
  if (cos < -0.3) return 'end';
  return 'middle';
}

/**
 * Baseline y for the first of `lines` label lines at a vertex.
 * Above the vertex when it sits high on the ring, below when it sits low, centred otherwise.
 */
export function labelBaseline(angle: number, y: number, lines: number, lineHeight: number): number {
  const sin = Math.sin(angle);
  if (sin < -0.3) return y - 6 - (lines - 1) * lineHeight;
  if (sin > 0.3) return y + lineHeight;
  return y + lineHeight / 3 - ((lines - 1) * lineHeight) / 2;
}
