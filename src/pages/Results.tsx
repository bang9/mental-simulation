import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useT } from '../i18n';
import type { Dict } from '../i18n';
import { decodeResult } from '../lib/share';
import { useSession } from '../state/session';
import { AxisDetail } from '../components/results/AxisDetail';
import { DetailedAnalysis } from '../components/results/DetailedAnalysis';
import { ProfileCard } from '../components/results/ProfileCard';
import { ResultActions } from '../components/results/ResultActions';
import { ScoreRadar } from '../components/results/ScoreRadar';

const T: Dict<{
  sharedBadge: string;
  compositeEyebrow: string;
  compositeTitle: string;
  compositeLead: string;
  shapeTitle: string;
  axesTitle: string;
  legacyNote: string;
  honesty: string;
}> = {
  en: {
    sharedBadge: 'Shared result',
    compositeEyebrow: '01 · COMPOSITE',
    compositeTitle: 'Composite analysis',
    compositeLead: 'Each axis combines 80% accuracy with 20% correct-answer speed. If timing data is too thin, that axis uses accuracy alone.',
    shapeTitle: 'Composite profile',
    axesTitle: 'Composite axis scores',
    legacyNote: 'Accuracy and time details were not saved for this older result.',
    honesty:
      'This is a self-experiment for fun, not a standardized psychometric instrument. Scores move with sleep, screen size, and how many times you have played.',
  },
  ko: {
    sharedBadge: '공유된 결과',
    compositeEyebrow: '01 · 종합',
    compositeTitle: '종합 분석',
    compositeLead: '각 축은 정확도 80%와 정답 문제의 시간 점수 20%를 합칩니다. 시간 자료가 부족한 축은 정확도만 사용합니다.',
    shapeTitle: '종합 프로필',
    axesTitle: '축별 종합 점수',
    legacyNote: '이전 버전의 결과라 정확도와 시간 상세 데이터가 저장되어 있지 않아요.',
    honesty:
      '재미로 해보는 자가 실험이지, 표준화된 심리 검사는 아니에요. 잠, 화면 크기, 몇 번 해봤는지에 따라 점수는 얼마든지 달라져요.',
  },
};

export default function Results() {
  const t = useT(T);
  const [params] = useSearchParams();
  const sessionResult = useSession((s) => s.result);

  const payload = params.get('d');
  // A `d` in the URL is an encoded run. Without `mine=1` it came from a shared
  // link; with it, History opened one of this device's own saved runs.
  const fromHistory = params.get('mine') === '1';
  const decoded = useMemo(() => (payload ? decodeResult(payload) : null), [payload]);
  const result = decoded ?? sessionResult;

  if (!result) return <Navigate to="/" replace />;
  const shared = decoded !== null && !fromHistory;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-12">
      {shared && (
        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 font-mono text-[11px] tracking-widest text-muted uppercase">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-cube-yellow" />
          {t.sharedBadge}
        </p>
      )}

      <ProfileCard result={result} />

      <section className="mt-10 border-t border-line pt-8">
        <p className="font-mono text-[11px] tracking-widest text-cobalt uppercase">
          {t.compositeEyebrow}
        </p>
        <h2 className="mt-2 font-display text-2xl font-700 tracking-tight sm:text-3xl">
          {t.compositeTitle}
        </h2>
        <p className="mt-2 text-sm text-muted">{t.compositeLead}</p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)]">
          <section className="rounded-2xl border border-line bg-surface p-6">
            <h3 className="font-mono text-[11px] tracking-widest text-muted uppercase">
              {t.shapeTitle}
            </h3>
            <div className="mt-4">
              <ScoreRadar scores={result.scores} />
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-6">
            <h3 className="mb-4 font-mono text-[11px] tracking-widest text-muted uppercase">
              {t.axesTitle}
            </h3>
            <AxisDetail scores={result.scores} />
          </section>
        </div>
      </section>

      {result.analysis ? (
        <DetailedAnalysis analysis={result.analysis} />
      ) : (
        <p className="mt-8 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-muted">
          {t.legacyNote}
        </p>
      )}

      <div className="mt-10">
        <ResultActions result={result} shared={shared} />
      </div>

      <p className="mt-10 border-t border-line pt-5 text-xs leading-relaxed text-muted">
        {t.honesty}
      </p>
    </div>
  );
}
