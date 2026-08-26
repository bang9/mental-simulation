import { useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { AXIS_META } from '../../lib/axisMeta';
import { SCORE_AXIS_IDS } from '../../lib/types';
import type { ScoreAxisId } from '../../lib/types';
import { topAxis } from './metrics';
import { useReveal } from './useReveal';

const T: Dict<{ signature: string; efficiencyNote: string }> = {
  en: {
    signature: 'Signature strength',
    efficiencyNote:
      'Blends accuracy with speed: only correct answers earn speed credit, compared against each module’s expected pace.',
  },
  ko: {
    signature: '대표 강점',
    efficiencyNote:
      '정확도와 속도를 함께 봅니다. 맞힌 문제만 속도 점수를 받고, 모듈마다 정해진 기준 속도와 비교해요.',
  },
};

export function AxisDetail({ scores }: { scores: Record<ScoreAxisId, number> }) {
  const t = useT(T);
  const meta = useT(AXIS_META);
  const revealed = useReveal();
  const top = topAxis(scores);

  return (
    <ul className="flex flex-col">
      {SCORE_AXIS_IDS.map((id, i) => {
        const score = Math.min(100, Math.max(0, scores[id] ?? 0));
        const isTop = id === top;
        return (
          <li
            key={id}
            className="border-b border-line py-3.5 first:pt-0 last:border-b-0 last:pb-0"
          >
            <div className="flex items-baseline justify-between gap-3">
              <h3 className="font-display text-[15px] font-600 tracking-tight">
                {meta[id].label}
                {isTop && (
                  <span className="ml-2 align-[2px] rounded-full bg-cube-red/10 px-2 py-0.5 font-mono text-[10px] tracking-wider text-cube-red uppercase">
                    {t.signature}
                  </span>
                )}
              </h3>
              <span
                className={`shrink-0 font-mono text-sm tabular-nums ${
                  isTop ? 'text-cube-red' : 'text-ink'
                }`}
              >
                {score}
              </span>
            </div>

            <div
              className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-line"
              role="meter"
              aria-valuenow={score}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={meta[id].label}
            >
              <div
                className={`h-full rounded-full ${isTop ? 'bg-cube-red' : 'bg-cobalt'}`}
                style={{
                  width: revealed ? `${score}%` : '0%',
                  transition: 'width 800ms cubic-bezier(0.16, 1, 0.3, 1)',
                  transitionDelay: `${i * 70}ms`,
                }}
              />
            </div>

            <p className="mt-2 text-[13px] leading-relaxed text-muted">{meta[id].gist}</p>
            {id === 'efficiency' && (
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{t.efficiencyNote}</p>
            )}
          </li>
        );
      })}
    </ul>
  );
}
