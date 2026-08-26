import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PolycubeView } from '../../components/three/Polycube';
import {
  FeedbackFlash,
  MemorizeBar,
  OptionCard,
  TrialHeader,
  Veil,
} from '../../components/ui/trial';
import { useT } from '../../i18n';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import { SPATIAL_COPY } from './copy';
import { generateSpatialTrials, SPATIAL_TRIAL_COUNT } from './trials';
import type { SpatialTrial } from './trials';

const MEMORIZE_MS = 5000;
/** Gap between instructions appearing, plus the lead-in and the beat before answering. */
const FIRST_STEP_MS = 400;
const STEP_STAGGER_MS = 1800;
const SETTLE_MS = 1500;
const FEEDBACK_MS = 620;

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

function InstructionList({ trial, revealed }: { trial: SpatialTrial; revealed: number }) {
  const t = useT(SPATIAL_COPY);
  return (
    <div className="mx-auto max-w-md">
      <div className="mb-5 flex items-baseline justify-between gap-3">
        <p className="text-sm text-muted">{t.applyLead}</p>
        <span className="shrink-0 rounded-md bg-paper px-2 py-0.5 font-mono text-[11px] text-muted">
          {t.stepsLabel(trial.ops.length)}
        </span>
      </div>
      <ol className="flex flex-col gap-4" aria-live="polite">
        {trial.ops.map((op, i) => {
          const shown = i < revealed;
          const copy = t.ops[op];
          return (
            <li key={i} className="flex items-start gap-3">
              <span
                className={`mt-px flex h-6 w-6 shrink-0 items-center justify-center rounded-md border font-mono text-[11px] transition-colors duration-500 ${
                  shown ? 'border-cobalt text-cobalt' : 'border-line text-muted/60'
                }`}
              >
                {i + 1}
              </span>
              <div className="relative flex-1">
                <span
                  aria-hidden="true"
                  className={`absolute top-3 left-0 h-px w-full border-t border-dashed border-line transition-opacity duration-300 ${
                    shown ? 'opacity-0' : 'opacity-100'
                  }`}
                />
                <p
                  aria-hidden={!shown}
                  className={`relative text-[0.95rem] leading-6 transition-all duration-500 ${
                    shown ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
                  }`}
                >
                  <span className="font-display font-600 text-ink">{copy.name}</span>
                  <span className="text-muted"> — {copy.outcome}</span>
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function SpatialTrialView({
  trial,
  index,
  total,
  onAnswer,
}: {
  trial: SpatialTrial;
  index: number;
  total: number;
  onAnswer: (outcome: TrialOutcome) => void;
}) {
  const t = useT(SPATIAL_COPY);
  const [phase, setPhase] = useState<'memorize' | 'instructions' | 'answer'>('memorize');
  const [revealed, setRevealed] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const startedAt = useRef(0);

  // Instructions land one at a time and stay listed — the sequence is the load,
  // not remembering what the sequence was.
  useEffect(() => {
    if (phase !== 'instructions') return;
    const timers = trial.ops.map((_, i) =>
      window.setTimeout(() => setRevealed(i + 1), FIRST_STEP_MS + i * STEP_STAGGER_MS),
    );
    timers.push(
      window.setTimeout(
        () => setPhase('answer'),
        FIRST_STEP_MS + (trial.ops.length - 1) * STEP_STAGGER_MS + SETTLE_MS,
      ),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [phase, trial.ops]);

  // The clock starts the instant the options are on screen.
  useEffect(() => {
    if (phase === 'answer') startedAt.current = performance.now();
  }, [phase]);

  const pick = (option: number) => {
    if (picked !== null) return;
    const rtMs = Math.round(performance.now() - startedAt.current);
    setPicked(option);
    onAnswer({ correct: option === trial.correctIndex, rtMs, difficulty: trial.difficulty });
  };

  return (
    <div>
      <TrialHeader index={index} total={total} />

      {phase === 'memorize' ? (
        <>
          <div className="overflow-hidden rounded-2xl border border-line bg-surface">
            <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-2.5">
              <p className="font-mono text-[11px] tracking-widest text-muted uppercase">
                {t.objectLabel}
              </p>
              <p className="flex items-center gap-2 font-mono text-[11px] text-muted">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-cobalt" aria-hidden="true" />
                {t.markerHint}
              </p>
            </div>
            <PolycubeView
              className="h-[280px] w-full sm:h-[330px]"
              label={t.memorizeAlt}
              cells={trial.cells}
              markerIndex={trial.markerIndex}
              orientation={trial.base}
              oscillate
              shadow
            />
          </div>
          <div className="mt-5">
            <MemorizeBar ms={MEMORIZE_MS} onDone={() => setPhase('instructions')} />
          </div>
        </>
      ) : (
        <>
          <Veil>
            <InstructionList trial={trial} revealed={revealed} />
          </Veil>

          {phase === 'answer' ? (
            <div className="mt-7">
              <div className="mb-4 text-center">
                <h2 className="font-display text-lg font-600">{t.prompt}</h2>
                <p className="mt-1 text-xs text-muted">{t.promptNote}</p>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {trial.options.map((orientation, i) => {
                  const answered = picked !== null;
                  const ring = !answered
                    ? ''
                    : i === trial.correctIndex
                      ? 'ring-2 ring-good ring-offset-2 ring-offset-paper'
                      : picked === i
                        ? 'ring-2 ring-cube-red ring-offset-2 ring-offset-paper'
                        : '';
                  return (
                    <div key={i} className={`grid rounded-xl ${ring}`}>
                      <OptionCard
                        label={OPTION_LABELS[i]}
                        selected={picked === i}
                        disabled={answered}
                        onClick={() => pick(i)}
                      >
                        <PolycubeView
                          className="h-[150px] w-full sm:h-[160px]"
                          label={t.optionAlt(OPTION_LABELS[i])}
                          cells={trial.cells}
                          markerIndex={trial.markerIndex}
                          orientation={orientation}
                        />
                      </OptionCard>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </>
      )}
    </div>
  );
}

function SpatialModule({ seed, onComplete }: ModuleRunnerProps) {
  const trials = useMemo(() => generateSpatialTrials(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);
  const outcomes = useRef<TrialOutcome[]>([]);
  const finished = useRef(false);
  const advanceTimer = useRef(0);

  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  const handleAnswer = useCallback(
    (outcome: TrialOutcome) => {
      outcomes.current = [...outcomes.current, outcome];
      setFlash(outcome.correct ? 'correct' : 'wrong');
      advanceTimer.current = window.setTimeout(() => {
        setFlash(null);
        if (outcomes.current.length >= trials.length) {
          if (finished.current) return;
          finished.current = true;
          onComplete({ axis: 'spatial', trials: outcomes.current });
        } else {
          setIndex((i) => i + 1);
        }
      }, FEEDBACK_MS);
    },
    [onComplete, trials.length],
  );

  const trial = trials[index];

  return (
    <div>
      <FeedbackFlash state={flash} />
      <SpatialTrialView
        key={index}
        trial={trial}
        index={index}
        total={trials.length}
        onAnswer={handleAnswer}
      />
    </div>
  );
}

export const spatialModule: ModuleDef = {
  id: 'spatial',
  trialCount: SPATIAL_TRIAL_COUNT,
  baselineRtMs: 11000,
  Component: SpatialModule,
};
