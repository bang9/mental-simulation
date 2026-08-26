import type { Lang } from '../../i18n';
import { AXIS_META, PROFILE_META } from '../../lib/axisMeta';
import { SCORE_AXIS_IDS } from '../../lib/types';
import type { AssessmentResult } from '../../lib/types';
import { formatDate, meanAccuracy, meanIndex, meanTimeScore, topAxis } from './metrics';
import { axisAngle, labelAnchor, labelBaseline, labelLines, polar, ringPoints, scorePoints, tracePolygon } from './radar';

/**
 * Draws the shareable 1200×630 profile card programmatically on an offscreen canvas —
 * in the viewer's current language and current theme colours — and returns a PNG data URL.
 */

const W = 1200;
const H = 630;
const PAD = 64;

const DISPLAY = '"Space Grotesk", "IBM Plex Sans KR", system-ui, sans-serif';
const SANS = '"IBM Plex Sans", "IBM Plex Sans KR", system-ui, sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, monospace';

const RADAR = { cx: 900, cy: 210, r: 124, labelR: 144, lineH: 16 };
const RINGS = [0.25, 0.5, 0.75, 1];

const CARD_T: Record<
  Lang,
  { eyebrow: string; index: string; accuracy: string; time: string; outOf: string; note: string }
> = {
  en: {
    eyebrow: 'MENTAL SIMULATION PROFILE',
    index: 'COMPOSITE SCORE',
    accuracy: 'ACCURACY',
    time: 'TIME',
    outOf: '/ 100',
    note: 'For fun — not a clinical instrument',
  },
  ko: {
    eyebrow: 'MENTAL SIMULATION PROFILE',
    index: '종합 점수',
    accuracy: '정확도',
    time: '시간',
    outOf: '/ 100',
    note: '재미로 하는 자가 실험, 임상 검사가 아닙니다',
  },
};

/** Theme tokens, read live off :root. Fallbacks are the documented light-mode token values. */
function palette() {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    paper: read('--c-paper', '#f5f6f8'),
    surface: read('--c-surface', '#ffffff'),
    ink: read('--c-ink', '#171a21'),
    muted: read('--c-muted', '#5b6373'),
    line: read('--c-line', '#e2e5ec'),
    cobalt: read('--c-cobalt', '#2545d9'),
    red: read('--c-red', '#dd3d3d'),
    yellow: read('--c-yellow', '#eaab00'),
  };
}

/** Canvas has no letter-spacing everywhere yet, so eyebrows are drawn glyph by glyph. */
function drawTracked(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  spacing: number,
): void {
  let cursor = x;
  for (const ch of text) {
    ctx.fillText(ch, cursor, y);
    cursor += ctx.measureText(ch).width + spacing;
  }
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
): void {
  const rr = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

const ALIGN = { start: 'left', middle: 'center', end: 'right' } as const;

function drawRadar(
  ctx: CanvasRenderingContext2D,
  result: AssessmentResult,
  lang: Lang,
  c: ReturnType<typeof palette>,
): void {
  const { cx, cy, r, labelR, lineH } = RADAR;
  const meta = AXIS_META[lang];

  ctx.lineWidth = 1;
  ctx.strokeStyle = c.line;
  for (const f of RINGS) {
    tracePolygon(ctx, ringPoints(cx, cy, r * f));
    ctx.stroke();
  }
  SCORE_AXIS_IDS.forEach((_, i) => {
    const end = polar(cx, cy, r, axisAngle(i));
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
  });

  const vertices = scorePoints(result.scores, cx, cy, r);
  tracePolygon(ctx, vertices);
  ctx.globalAlpha = 0.14;
  ctx.fillStyle = c.cobalt;
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.strokeStyle = c.cobalt;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.stroke();

  for (const p of vertices) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = c.cobalt;
    ctx.fill();
    ctx.strokeStyle = c.paper;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  ctx.font = `400 13px ${SANS}`;
  ctx.fillStyle = c.muted;
  ctx.textBaseline = 'alphabetic';
  SCORE_AXIS_IDS.forEach((id, i) => {
    const angle = axisAngle(i);
    const at = polar(cx, cy, labelR, angle);
    const lines = labelLines(meta[id].label);
    const first = labelBaseline(angle, at.y, lines.length, lineH);
    ctx.textAlign = ALIGN[labelAnchor(angle)];
    lines.forEach((line, li) => ctx.fillText(line, at.x, first + li * lineH));
  });
  ctx.textAlign = 'left';
}

export async function renderShareCard(result: AssessmentResult, lang: Lang): Promise<string> {
  // Web fonts make or break this card; wait for them, but never block on a failure.
  try {
    await document.fonts.ready;
  } catch {
    // fonts are best-effort
  }

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2D canvas context unavailable');

  const c = palette();
  const t = CARD_T[lang];
  const axes = AXIS_META[lang];
  const profile = PROFILE_META[lang][result.profile];
  const top = topAxis(result.scores);

  ctx.fillStyle = c.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = 'alphabetic';

  // Cube triad accent
  const triad = [c.red, c.yellow, c.cobalt];
  triad.forEach((color, i) => {
    ctx.fillStyle = color;
    roundRect(ctx, PAD + i * 20, 56, 14, 14, 3);
    ctx.fill();
  });

  ctx.fillStyle = c.muted;
  ctx.font = `400 12px ${MONO}`;
  drawTracked(ctx, t.eyebrow, PAD, 104, 2.4);

  ctx.fillStyle = c.ink;
  ctx.font = `700 56px ${DISPLAY}`;
  ctx.fillText(profile.name, PAD, 170);

  ctx.fillStyle = c.cobalt;
  ctx.font = `400 19px ${SANS}`;
  ctx.fillText(profile.tagline, PAD, 206);

  ctx.fillStyle = c.muted;
  ctx.font = `400 12px ${MONO}`;
  drawTracked(ctx, t.index, PAD, 262, 2.4);

  const index = String(meanIndex(result.scores));
  ctx.fillStyle = c.cobalt;
  ctx.font = `500 54px ${MONO}`;
  ctx.fillText(index, PAD, 322);
  const indexWidth = ctx.measureText(index).width;
  ctx.fillStyle = c.muted;
  ctx.font = `400 18px ${MONO}`;
  ctx.fillText(t.outOf, PAD + indexWidth + 12, 322);

  if (result.analysis) {
    const accuracy = meanAccuracy(result.analysis);
    const time = meanTimeScore(result.analysis);
    ctx.fillStyle = c.ink;
    ctx.font = `500 13px ${MONO}`;
    ctx.fillText(`${t.accuracy} ${accuracy}  ·  ${t.time} ${time ?? '—'}`, PAD, 354);
    ctx.fillStyle = c.muted;
    ctx.font = `400 12px ${MONO}`;
    ctx.fillText(formatDate(result.at, lang), PAD, 380);
  } else {
    ctx.fillStyle = c.muted;
    ctx.font = `400 13px ${MONO}`;
    ctx.fillText(formatDate(result.at, lang), PAD, 360);
  }

  drawRadar(ctx, result, lang, c);

  ctx.strokeStyle = c.line;
  ctx.lineWidth = 1;
  ctx.beginPath();
  const dividerY = result.analysis ? 402.5 : 392.5;
  ctx.moveTo(PAD, dividerY);
  ctx.lineTo(W - PAD, dividerY);
  ctx.stroke();

  // Axis bars — three rows in each column.
  const barW = 460;
  const rowH = 38;
  const rowsPerColumn = Math.ceil(SCORE_AXIS_IDS.length / 2);
  const firstRowY = result.analysis ? 442 : 432;
  SCORE_AXIS_IDS.forEach((id, i) => {
    const col = i < rowsPerColumn ? 0 : 1;
    const x = col === 0 ? PAD : 676;
    const y = firstRowY + (i - col * rowsPerColumn) * rowH;
    const score = Math.min(100, Math.max(0, result.scores[id] ?? 0));
    const accent = id === top ? c.red : c.cobalt;

    ctx.fillStyle = c.ink;
    ctx.font = `400 15px ${SANS}`;
    ctx.textAlign = 'left';
    ctx.fillText(axes[id].label, x, y);

    ctx.fillStyle = accent;
    ctx.font = `500 15px ${MONO}`;
    ctx.textAlign = 'right';
    ctx.fillText(String(score), x + barW, y);
    ctx.textAlign = 'left';

    ctx.fillStyle = c.line;
    roundRect(ctx, x, y + 10, barW, 6, 3);
    ctx.fill();
    if (score > 0) {
      ctx.fillStyle = accent;
      roundRect(ctx, x, y + 10, (barW * score) / 100, 6, 3);
      ctx.fill();
    }
  });

  // Wordmark + honesty note
  triad.forEach((color, i) => {
    ctx.fillStyle = color;
    roundRect(ctx, PAD + i * 14, 588, 10, 10, 2);
    ctx.fill();
  });
  ctx.fillStyle = c.ink;
  ctx.font = `600 14px ${DISPLAY}`;
  ctx.fillText('Mental Simulation Lab', PAD + 52, 598);

  ctx.fillStyle = c.muted;
  ctx.font = `400 11px ${MONO}`;
  ctx.textAlign = 'right';
  ctx.fillText(t.note, W - PAD, 598);
  ctx.textAlign = 'left';

  return canvas.toDataURL('image/png');
}
