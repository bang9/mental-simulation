import { useEffect, useState } from 'react';
import { useT } from '../../i18n';
import { SPATIAL_COPY } from './copy';
import { CubeOptions, CubeProblem } from './CubeStage';
import { PRACTICE_TRIAL } from './trials';

/**
 * One ungraded warm-up before the scored six, so nobody meets the format for
 * the first time on a trial that counts. It is a fixed trial with a hand-written
 * explanation: after answering, the participant is told where each specified
 * face ended up, and that a face nobody coloured means "can't know".
 *
 * Nothing here reaches `onComplete` — no outcome, no response time.
 */
export function Practice({ onDone }: { onDone: () => void }) {
  const t = useT(SPATIAL_COPY);
  const [picked, setPicked] = useState<number | null>(null);
  const trial = PRACTICE_TRIAL;
  const correct = picked === trial.correctIndex;

  useEffect(() => {
    if (picked !== null) return;
    const onKey = (event: KeyboardEvent) => {
      const option = Number(event.key) - 1;
      if (option < 0 || option > 3 || !Number.isInteger(option)) return;
      setPicked(option);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [picked]);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className="rounded-md bg-cobalt-soft px-2 py-1 font-mono text-[11px] tracking-widest text-cobalt uppercase">
          {t.practiceEyebrow}
        </span>
        <p className="text-sm text-muted">{t.practiceLead}</p>
      </div>

      <CubeProblem trial={trial} />

      <div className="mt-7">
        <div className="mb-4 text-center">
          <h2 className="font-display text-lg font-600">
            {t.cubeQuestion(t.faceLong[trial.query])}
          </h2>
          <p className="mt-1 text-xs text-muted">{t.stillNote}</p>
          <p className="mt-2 font-mono text-[11px] text-muted">{t.keyHint}</p>
        </div>
        <CubeOptions trial={trial} picked={picked} onPick={setPicked} />
      </div>

      {picked === null ? null : (
        <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
          <p className="mb-2 flex flex-wrap items-baseline gap-x-2">
            <span
              className={`font-display text-sm font-600 ${
                correct ? 'text-good-strong' : 'text-cube-red'
              }`}
            >
              {correct ? t.practiceRight : t.practiceWrong}
            </span>
            <span className="font-display text-sm font-600 text-ink">
              {t.practiceAnswer(
                trial.answer === 'unknown' ? t.unknownAnswer : t.colorNames[trial.answer],
              )}
            </span>
          </p>
          <p className="text-sm leading-6 text-muted">{t.practiceExplain}</p>
          <button
            onClick={onDone}
            className="mt-5 rounded-xl bg-cobalt px-5 py-2.5 font-display font-600 text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
          >
            {t.practiceStart}
          </button>
        </div>
      )}
    </div>
  );
}
