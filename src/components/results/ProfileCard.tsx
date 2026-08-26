import { useLang, useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { PROFILE_META } from '../../lib/axisMeta';
import type { AssessmentResult } from '../../lib/types';
import { formatDate, meanIndex } from './metrics';

const T: Dict<{ eyebrow: string; index: string; outOf: string }> = {
  en: { eyebrow: 'MENTAL SIMULATION PROFILE', index: 'Mental Simulation Index', outOf: '/ 100' },
  ko: { eyebrow: 'MENTAL SIMULATION PROFILE', index: '멘탈 시뮬레이션 지수', outOf: '/ 100' },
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

        <div className="border-t border-line pt-6 sm:min-w-44 sm:border-t-0 sm:border-l sm:pt-1 sm:pl-9">
          <p className="font-mono text-[11px] tracking-widest text-muted uppercase">{t.index}</p>
          <p className="mt-3 font-mono text-cobalt">
            <span className="text-5xl tabular-nums sm:text-6xl">{index}</span>
            <span className="ml-1.5 text-base text-muted">{t.outOf}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
