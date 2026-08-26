import { useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { AXIS_META } from '../../lib/axisMeta';
import { SCORE_AXIS_IDS } from '../../lib/types';
import type { ScoreAxisId } from '../../lib/types';
import {
  axisAngle,
  labelAnchor,
  labelBaseline,
  labelLines,
  polar,
  ringPoints,
  scorePoints,
  toPolygonAttr,
} from './radar';
import { useReveal } from './useReveal';

const T: Dict<{ rings: string; alt: (pairs: string) => string }> = {
  en: {
    rings: 'rings: 25 / 50 / 75 / 100',
    alt: (pairs) => `Radar chart of six composite scores. ${pairs}`,
  },
  ko: {
    rings: '눈금: 25 / 50 / 75 / 100',
    alt: (pairs) => `여섯 개 축 종합 점수 레이더 차트. ${pairs}`,
  },
};

const CX = 220;
const CY = 172;
const R = 104;
const LABEL_R = R + 20;
const LINE_H = 14;
const RINGS = [0.25, 0.5, 0.75, 1];

export function ScoreRadar({ scores }: { scores: Record<ScoreAxisId, number> }) {
  const t = useT(T);
  const meta = useT(AXIS_META);
  const revealed = useReveal();

  const vertices = scorePoints(scores, CX, CY, R);
  const description = SCORE_AXIS_IDS.map((id) => `${meta[id].label}: ${scores[id] ?? 0}`).join(', ');

  return (
    <figure className="m-0">
      <svg
        viewBox="0 0 440 356"
        className="w-full text-muted"
        role="img"
        aria-label={t.alt(description)}
      >
        {/* Rings */}
        {RINGS.map((f) => (
          <polygon
            key={f}
            points={toPolygonAttr(ringPoints(CX, CY, R * f))}
            fill="none"
            stroke="var(--c-line)"
            strokeWidth={1}
          />
        ))}

        {/* Spokes */}
        {SCORE_AXIS_IDS.map((id, i) => {
          const end = polar(CX, CY, R, axisAngle(i));
          return (
            <line
              key={id}
              x1={CX}
              y1={CY}
              x2={end.x}
              y2={end.y}
              stroke="var(--c-line)"
              strokeWidth={1}
            />
          );
        })}

        {/* Score polygon — scales up from the centre once on mount */}
        <g
          style={{
            transformOrigin: `${CX}px ${CY}px`,
            transformBox: 'view-box',
            transform: revealed ? 'scale(1)' : 'scale(0.06)',
            opacity: revealed ? 1 : 0,
            transition: 'transform 900ms cubic-bezier(0.16, 1, 0.3, 1), opacity 400ms ease-out',
          }}
        >
          <polygon
            points={toPolygonAttr(vertices)}
            fill="var(--c-cobalt)"
            fillOpacity={0.12}
            stroke="var(--c-cobalt)"
            strokeWidth={2}
            strokeLinejoin="round"
          />
          {vertices.map((p, i) => (
            <circle
              key={SCORE_AXIS_IDS[i]}
              cx={p.x}
              cy={p.y}
              r={3.5}
              fill="var(--c-cobalt)"
              stroke="var(--c-surface)"
              strokeWidth={1.5}
            />
          ))}
        </g>

        {/* Labels */}
        {SCORE_AXIS_IDS.map((id, i) => {
          const angle = axisAngle(i);
          const at = polar(CX, CY, LABEL_R, angle);
          const lines = labelLines(meta[id].label);
          const first = labelBaseline(angle, at.y, lines.length, LINE_H);
          return (
            <text
              key={id}
              x={at.x}
              textAnchor={labelAnchor(angle)}
              fill="currentColor"
              className="font-sans"
              fontSize={11.5}
            >
              {lines.map((line, li) => (
                <tspan key={line} x={at.x} y={first + li * LINE_H}>
                  {line}
                </tspan>
              ))}
            </text>
          );
        })}
      </svg>
      <figcaption className="mt-1 text-center font-mono text-[10px] tracking-wider text-muted">
        {t.rings}
      </figcaption>
    </figure>
  );
}

/** Thumbnail version for history rows: the shape only, no labels. */
export function MiniRadar({ scores }: { scores: Record<ScoreAxisId, number> }) {
  const size = 44;
  const c = size / 2;
  const r = c - 3;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <polygon
        points={toPolygonAttr(ringPoints(c, c, r))}
        fill="none"
        stroke="var(--c-line)"
        strokeWidth={1}
      />
      <polygon
        points={toPolygonAttr(scorePoints(scores, c, c, r))}
        fill="var(--c-cobalt)"
        fillOpacity={0.16}
        stroke="var(--c-cobalt)"
        strokeWidth={1.5}
        strokeLinejoin="round"
      />
    </svg>
  );
}
