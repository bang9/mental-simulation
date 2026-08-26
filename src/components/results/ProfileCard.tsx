import { useLang, useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { PROFILE_META } from '../../lib/axisMeta';
import type { AssessmentResult } from '../../lib/types';
import { formatDate, meanAccuracy, meanIndex, meanTimeScore } from './metrics';

const T: Dict<{
  eyebrow: string;
  index: string;
  accuracy: string;
  time: string;
  formula: string;
  outOf: string;
}> = {
  en: {
    eyebrow: 'MENTAL SIMULATION PROFILE',
    index: 'Composite score',
    accuracy: 'Accuracy',
    time: 'Time',
    formula: '80% accuracy · 20% time',
    outOf: '/ 100',
  },
  ko: {
    eyebrow: 'MENTAL SIMULATION PROFILE',
    index: '종합 점수',
    accuracy: '정확도',
    time: '시간',
    formula: '정확도 80% · 시간 20%',
    outOf: '/ 100',
  },
};

/** The cube triad as a thin three-part rule — the brand mark, quietly. */
function TriadRule() {
  return (
    <div aria-hidden="true" className="flex gap-1">
      <span className="h-1 w-6 rounded-full bg-cube-red" />
      <span className="h-1 w-6 rounded-full bg-cube-yellow" />
      <span className="h-1 w-6 rounded-full bg-cobalt" />
    </div>
  );
}

export function ProfileCard({ result }: { result: AssessmentResult }) {
  const { lang } = useLang();
  const t = useT(T);
  const profile = useT(PROFILE_META)[result.profile];
  const index = meanIndex(result.scores);
  const accuracy = result.analysis ? meanAccuracy(result.analysis) : null;
  const time = result.analysis ? meanTimeScore(result.analysis) : null;

  return (
    <section className="rounded-2xl border border-line bg-surface p-6 sm:p-9">
      <div className="grid gap-7 sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-10">
        <div>
          <TriadRule />
          <p className="mt-4 font-mono text-[11px] tracking-widest text-muted uppercase">
            {t.eyebrow}
          </p>
          <h1 className="mt-2 font-display text-4xl font-700 tracking-tight sm:text-5xl">
            {profile.name}
          </h1>
          <p className="mt-2 font-display text-lg text-cobalt">{profile.tagline}</p>
          <p className="mt-4 max-w-xl leading-relaxed text-muted">{profile.description}</p>
          <p className="mt-5 font-mono text-xs text-muted">{formatDate(result.at, lang)}</p>
        </div>

        <div className="border-t border-line pt-6 sm:min-w-64 sm:border-t-0 sm:border-l sm:pt-1 sm:pl-9">
          <p className="font-mono text-[11px] tracking-widest text-muted uppercase">{t.index}</p>
          <p className="mt-3 font-mono text-cobalt">
            <span className="text-5xl tabular-nums sm:text-6xl">{index}</span>
            <span className="ml-1.5 text-base text-muted">{t.outOf}</span>
          </p>
          {result.analysis && (
            <div className="mt-6 border-t border-line pt-4">
              <p className="font-mono text-[10px] tracking-wider text-muted uppercase">{t.formula}</p>
              <div className="mt-3 grid grid-cols-2 gap-4">
                <div>
                  <p className="font-mono text-[10px] tracking-widest text-muted uppercase">
                    {t.accuracy}
                  </p>
                  <p className="mt-1 font-mono text-xl tabular-nums text-ink">{accuracy}</p>
                </div>
                <div className="border-l border-line pl-4">
                  <p className="font-mono text-[10px] tracking-widest text-muted uppercase">
                    {t.time}
                  </p>
                  <p className="mt-1 font-mono text-xl tabular-nums text-ink">{time ?? '—'}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
