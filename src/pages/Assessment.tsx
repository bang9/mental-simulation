import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useT } from '../i18n';
import type { Dict } from '../i18n';
import { AXIS_META } from '../lib/axisMeta';
import { buildResult } from '../lib/scoring';
import { saveResult } from '../lib/storage';
import type { ModuleOutcome } from '../lib/types';
import { BASELINES, MODULES } from '../modules/registry';
import { useSession } from '../state/session';

const T: Dict<{
  module: string;
  ofTotal: (n: number) => string;
  start: string;
  scoring: string;
  progress: string;
}> = {
  en: {
    module: 'Module',
    ofTotal: (n) => `of ${n}`,
    start: 'Start module',
    scoring: 'Scoring your run…',
    progress: 'Assessment progress',
  },
  ko: {
    module: '모듈',
    ofTotal: (n) => `/ 총 ${n}개`,
    start: '모듈 시작',
    scoring: '결과를 계산하는 중…',
    progress: '검사 진행 상황',
  },
};

function ProgressRail({ current }: { current: number }) {
  const meta = useT(AXIS_META);
  const t = useT(T);
  return (
    <ol className="flex items-center gap-1.5" aria-label={t.progress}>
      {MODULES.map((m, i) => (
        <li key={m.id} className="flex items-center gap-1.5">
          <span
            title={meta[m.id].label}
            className={`block h-1.5 rounded-full transition-all duration-500 ${
              i < current
                ? 'w-6 bg-cobalt'
                : i === current
                  ? 'w-10 bg-cobalt'
                  : 'w-6 bg-line'
            }`}
          />
        </li>
      ))}
    </ol>
  );
}

export default function Assessment() {
  const navigate = useNavigate();
  const t = useT(T);
  const meta = useT(AXIS_META);
  const { seed, moduleIndex, outcomes, result, completeModule, finishSession } = useSession();
  const [phase, setPhase] = useState<'intro' | 'running' | 'scoring'>('intro');
  const navTimer = useRef(0);

  // Past the last module there is nothing to run (e.g. Back from the results page).
  const exhausted = moduleIndex >= MODULES.length;

  // No active session (direct URL visit / refresh) — back to landing.
  useEffect(() => {
    if (seed === 0) {
      navigate('/', { replace: true });
    } else if (exhausted && phase !== 'scoring') {
      navigate(result ? '/result' : '/', { replace: true });
    }
  }, [seed, exhausted, phase, result, navigate]);

  useEffect(() => () => window.clearTimeout(navTimer.current), []);

  const module = exhausted ? null : MODULES[moduleIndex];

  const handleComplete = useCallback(
    (outcome: ModuleOutcome) => {
      completeModule(outcome);
      if (moduleIndex + 1 >= MODULES.length) {
        setPhase('scoring');
        const scored = buildResult([...outcomes, outcome], BASELINES);
        finishSession(scored);
        saveResult(scored);
        // Brief beat so the transition doesn't feel like a glitch.
        navTimer.current = window.setTimeout(() => navigate('/result'), 900);
      } else {
        setPhase('intro');
      }
    },
    [completeModule, finishSession, moduleIndex, navigate, outcomes],
  );

  if (seed === 0) return null;

  if (phase === 'scoring') {
    return (
      <div className="flex min-h-[70vh] flex-col items-center justify-center gap-4">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-line border-t-cobalt" />
        <p className="text-sm text-muted">{t.scoring}</p>
      </div>
    );
  }

  // Redirecting (handled by the effect above) — nothing left to render.
  if (module === null) return null;

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
      <div className="mb-8 flex items-center justify-between">
        <p className="font-mono text-xs text-muted">
          {t.module} {moduleIndex + 1} {t.ofTotal(MODULES.length)}
        </p>
        <ProgressRail current={moduleIndex} />
      </div>

      {phase === 'intro' ? (
        <div className="flex min-h-[55vh] flex-col items-center justify-center text-center">
          <p className="mb-3 font-mono text-xs tracking-widest text-cobalt uppercase">
            {String(moduleIndex + 1).padStart(2, '0')}
          </p>
          <h1 className="font-display text-3xl font-700 tracking-tight sm:text-4xl">
            {meta[module.id].label}
          </h1>
          <p className="mt-3 max-w-md text-muted">{meta[module.id].task}</p>
          <button
            onClick={() => setPhase('running')}
            className="mt-8 rounded-xl bg-cobalt px-6 py-3 font-display font-600 text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {t.start}
          </button>
        </div>
      ) : (
        <module.Component
          key={`${module.id}-${seed}`}
          seed={(seed ^ ((moduleIndex + 1) * 0x9e3779b9)) >>> 0}
          onComplete={handleComplete}
        />
      )}
    </div>
  );
}
