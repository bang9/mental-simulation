import { useLang, useT } from '../../i18n';
import type { Dict, Lang } from '../../i18n';
import { AXIS_META } from '../../lib/axisMeta';
import { AXIS_IDS } from '../../lib/types';
import type { AxisAnalysis, ResultAnalysis } from '../../lib/types';
import { meanAccuracy, meanTimeScore } from './metrics';

const T: Dict<{
  accuracyEyebrow: string;
  accuracyTitle: string;
  accuracyLead: string;
  accuracyOverall: string;
  difficulty: (level: number) => string;
  timeEyebrow: string;
  timeTitle: string;
  timeLead: string;
  timeOverall: string;
  median: string;
  baseline: (time: string) => string;
  sample: (correct: number, total: number) => string;
  faster: (percent: number) => string;
  slower: (percent: number) => string;
  similar: string;
  insufficient: string;
  timeScore: string;
}> = {
  en: {
    accuracyEyebrow: '02 · ACCURACY',
    accuracyTitle: 'Accuracy analysis',
    accuracyLead: 'Difficulty-weighted correctness, separated from response speed.',
    accuracyOverall: 'Overall accuracy',
    difficulty: (level) => `Level ${level}`,
    timeEyebrow: '03 · TIME',
    timeTitle: 'Time analysis',
    timeLead: 'Median response time on correct answers only. Modules are compared with their own expected pace.',
    timeOverall: 'Overall time score',
    median: 'Correct-answer median',
    baseline: (time) => `baseline ${time}`,
    sample: (correct, total) => `${correct}/${total} correct answers analysed`,
    faster: (percent) => `${percent}% faster than baseline`,
    slower: (percent) => `${percent}% slower than baseline`,
    similar: 'Close to baseline',
    insufficient: 'Not enough correct answers',
    timeScore: 'Time score',
  },
  ko: {
    accuracyEyebrow: '02 · 정확도',
    accuracyTitle: '정확도 분석',
    accuracyLead: '응답 속도와 분리한 난이도 가중 정답 점수입니다.',
    accuracyOverall: '전체 정확도',
    difficulty: (level) => `난이도 ${level}`,
    timeEyebrow: '03 · 시간',
    timeTitle: '시간 분석',
    timeLead: '정답 문제의 중앙 응답 시간만 사용하고, 각 모듈의 기준 시간과 따로 비교합니다.',
    timeOverall: '전체 시간 점수',
    median: '정답 중앙 시간',
    baseline: (time) => `기준 ${time}`,
    sample: (correct, total) => `정답 ${correct}/${total}개 분석`,
    faster: (percent) => `기준보다 ${percent}% 빠름`,
    slower: (percent) => `기준보다 ${percent}% 느림`,
    similar: '기준과 비슷함',
    insufficient: '정답 수가 부족해 분석하지 않음',
    timeScore: '시간 점수',
  },
};

function formatDuration(ms: number, lang: Lang): string {
  if (ms < 1000) return `${Math.round(ms)} ms`;
  const seconds = ms / 1000;
  const value = seconds.toLocaleString(lang === 'ko' ? 'ko-KR' : 'en-US', {
    minimumFractionDigits: seconds < 10 ? 1 : 0,
    maximumFractionDigits: 1,
  });
  return lang === 'ko' ? `${value}초` : `${value}s`;
}

function SectionHeading({
  eyebrow,
  title,
  lead,
  score,
  scoreLabel,
}: {
  eyebrow: string;
  title: string;
  lead: string;
  score: number | null;
  scoreLabel: string;
}) {
  return (
    <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="font-mono text-[11px] tracking-widest text-cobalt uppercase">{eyebrow}</p>
        <h2 className="mt-2 font-display text-2xl font-700 tracking-tight sm:text-3xl">{title}</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{lead}</p>
      </div>
      <div className="shrink-0 border-l-2 border-cobalt pl-4 sm:min-w-40">
        <p className="font-mono text-[10px] tracking-widest text-muted uppercase">{scoreLabel}</p>
        <p className="mt-1 font-mono text-3xl tabular-nums text-cobalt">{score ?? '—'}</p>
      </div>
    </div>
  );
}

function AccuracyRow({ axis }: { axis: AxisAnalysis }) {
  const t = useT(T);
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center gap-3">
        <div className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-line" role="meter" aria-valuenow={axis.accuracy} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full rounded-full bg-cobalt" style={{ width: `${axis.accuracy}%` }} />
        </div>
        <span className="w-9 text-right font-mono text-sm tabular-nums">{axis.accuracy}</span>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {axis.byDifficulty.map((row) => (
          <span key={row.difficulty} className="rounded-md bg-paper px-2 py-1 font-mono text-[10px] text-muted">
            {t.difficulty(row.difficulty)} · {row.correct}/{row.total}
          </span>
        ))}
      </div>
    </div>
  );
}

function TimeComparison({ axis }: { axis: AxisAnalysis }) {
  const t = useT(T);
  if (axis.timeScore === null || axis.medianRtMs === null) {
    return <p className="text-sm text-muted">{t.insufficient}</p>;
  }
  const delta = Math.round(((axis.medianRtMs - axis.baselineRtMs) / axis.baselineRtMs) * 100);
  if (Math.abs(delta) <= 5) return <p className="text-sm text-muted">{t.similar}</p>;
  return (
    <p className={`text-sm ${delta < 0 ? 'text-good-strong' : 'text-cube-red'}`}>
      {delta < 0 ? t.faster(Math.abs(delta)) : t.slower(delta)}
    </p>
  );
}

export function DetailedAnalysis({ analysis }: { analysis: ResultAnalysis }) {
  const { lang } = useLang();
  const t = useT(T);
  const axes = useT(AXIS_META);

  return (
    <>
      <section className="mt-12 border-t border-line pt-8">
        <SectionHeading
          eyebrow={t.accuracyEyebrow}
          title={t.accuracyTitle}
          lead={t.accuracyLead}
          score={meanAccuracy(analysis)}
          scoreLabel={t.accuracyOverall}
        />
        <ul className="mt-7 divide-y divide-line border-y border-line">
          {AXIS_IDS.map((id) => (
            <li key={id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:gap-6">
              <p className="w-44 shrink-0 font-display text-sm font-600">{axes[id].label}</p>
              <AccuracyRow axis={analysis[id]} />
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 border-t border-line pt-8">
        <SectionHeading
          eyebrow={t.timeEyebrow}
          title={t.timeTitle}
          lead={t.timeLead}
          score={meanTimeScore(analysis)}
          scoreLabel={t.timeOverall}
        />
        <ul className="mt-7 divide-y divide-line border-y border-line">
          {AXIS_IDS.map((id) => {
            const axis = analysis[id];
            return (
              <li key={id} className="grid gap-3 py-4 sm:grid-cols-[minmax(0,1fr)_9rem_12rem_5rem] sm:items-center sm:gap-5">
                <div>
                  <p className="font-display text-sm font-600">{axes[id].label}</p>
                  <p className="mt-1 font-mono text-[10px] text-muted">
                    {t.sample(axis.correctTrials, axis.totalTrials)}
                  </p>
                </div>
                <div>
                  <p className="font-mono text-[10px] tracking-widest text-muted uppercase">{t.median}</p>
                  <p className="mt-1 font-mono text-base tabular-nums">
                    {axis.medianRtMs === null ? '—' : formatDuration(axis.medianRtMs, lang)}
                  </p>
                </div>
                <div>
                  <TimeComparison axis={axis} />
                  <p className="mt-1 font-mono text-[10px] text-muted">
                    {t.baseline(formatDuration(axis.baselineRtMs, lang))}
                  </p>
                </div>
                <div className="sm:text-right">
                  <p className="font-mono text-[10px] tracking-widest text-muted uppercase">{t.timeScore}</p>
                  <p className="mt-1 font-mono text-lg tabular-nums text-cobalt">{axis.timeScore ?? '—'}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
