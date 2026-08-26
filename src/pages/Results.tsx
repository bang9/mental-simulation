import { useMemo } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useT } from '../i18n';
import type { Dict } from '../i18n';
import { decodeResult } from '../lib/share';
import { useSession } from '../state/session';
import { AxisDetail } from '../components/results/AxisDetail';
import { ProfileCard } from '../components/results/ProfileCard';
import { ResultActions } from '../components/results/ResultActions';
import { ScoreRadar } from '../components/results/ScoreRadar';

const T: Dict<{
  sharedBadge: string;
  shapeTitle: string;
  axesTitle: string;
  honesty: string;
}> = {
  en: {
    sharedBadge: 'Shared result',
    shapeTitle: 'Profile shape',
    axesTitle: 'Axis breakdown',
    honesty:
      'This is a self-experiment for fun, not a standardized psychometric instrument. Scores move with sleep, screen size, and how many times you have played.',
  },
  ko: {
    sharedBadge: '공유된 결과',
    shapeTitle: '프로필 형태',
    axesTitle: '축별 상세',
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

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1fr)]">
        <section className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="font-mono text-[11px] tracking-widest text-muted uppercase">
            {t.shapeTitle}
          </h2>
          <div className="mt-4">
            <ScoreRadar scores={result.scores} />
          </div>
        </section>

        <section className="rounded-2xl border border-line bg-surface p-6">
          <h2 className="mb-4 font-mono text-[11px] tracking-widest text-muted uppercase">
            {t.axesTitle}
          </h2>
          <AxisDetail scores={result.scores} />
        </section>
      </div>

      <div className="mt-8">
        <ResultActions result={result} shared={shared} />
      </div>

      <p className="mt-10 border-t border-line pt-5 text-xs leading-relaxed text-muted">
        {t.honesty}
      </p>
    </div>
  );
}
