import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { PolycubeView } from '../../components/three/Polycube';
import {
  FeedbackFlash,
  OptionCard,
  ProblemPanel,
  TrialHeader,
} from '../../components/ui/trial';
import { useT } from '../../i18n';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import { SPATIAL_COPY } from './copy';
import { CubeOptions, CubeProblem } from './CubeStage';
import { Practice } from './Practice';
import { StepList } from './Steps';
import { generateSpatialTrials, SPATIAL_TRIAL_COUNT } from './trials';
import type { CubeTrial, PolycubeTrial, SpatialTrial } from './trials';

const FEEDBACK_MS = 620;
const OPTION_LABELS = ['1', '2', '3', '4'];

/**
 * One click, one outcome. The clock starts when the trial is on screen —
 * everything the trial gives you is already there at that moment, so response
 * time measures how long the simulation took and nothing else.
 */
function useAnswer(
  correctIndex: number,
  difficulty: number,
  onAnswer: (outcome: TrialOutcome) => void,
) {
  const [picked, setPicked] = useState<number | null>(null);
  const startedAt = useRef(0);
  const answered = useRef(false);

  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  const pick = useCallback(
    (option: number) => {
      if (answered.current) return;
      answered.current = true;
      const rtMs = Math.round(performance.now() - startedAt.current);
      setPicked(option);
      onAnswer({ correct: option === correctIndex, rtMs, difficulty });
    },
    [correctIndex, difficulty, onAnswer],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const option = Number(event.key) - 1;
      if (option < 0 || option > 3 || !Number.isInteger(option)) return;
      pick(option);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pick]);

  return { picked, pick };
}

function Question({ title }: { title: string }) {
  const t = useT(SPATIAL_COPY);
  return (
    <div className="mb-4 text-center">
      <h2 className="font-display text-lg font-600">{title}</h2>
      <p className="mt-1 text-xs text-muted">{t.stillNote}</p>
      <p className="mt-2 font-mono text-[11px] text-muted">{t.keyHint}</p>
    </div>
  );
}

function CubeTrialView({
  trial,
  onAnswer,
}: {
  trial: CubeTrial;
  onAnswer: (outcome: TrialOutcome) => void;
}) {
  const t = useT(SPATIAL_COPY);
  const { picked, pick } = useAnswer(trial.correctIndex, trial.difficulty, onAnswer);
  return (
    <>
      <CubeProblem trial={trial} />
      <div className="mt-7">
        <Question title={t.cubeQuestion(t.faceLong[trial.query])} />
        <CubeOptions trial={trial} picked={picked} onPick={pick} />
      </div>
    </>
  );
}

function PolycubeTrialView({
  trial,
  onAnswer,
}: {
  trial: PolycubeTrial;
  onAnswer: (outcome: TrialOutcome) => void;
}) {
  const t = useT(SPATIAL_COPY);
  const { picked, pick } = useAnswer(trial.correctIndex, trial.difficulty, onAnswer);
  const answered = picked !== null;

  return (
    <>
      <ProblemPanel>
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-7">
          <div className="sm:w-[42%] sm:shrink-0">
            <div className="flex items-center justify-between gap-3 pb-1">
              <p className="font-mono text-[11px] tracking-widest text-muted uppercase">
                {t.objectLabel}
              </p>
              <p className="flex items-center gap-2 font-mono text-[11px] text-muted">
                <span className="h-2.5 w-2.5 rounded-[3px] bg-cobalt" aria-hidden="true" />
                {t.markerHint}
              </p>
            </div>
            <PolycubeView
              className="h-[200px] w-full sm:h-[240px]"
              label={t.objectAlt}
              cells={trial.cells}
              markerIndex={trial.markerIndex}
              orientation={trial.base}
              shadow
            />
          </div>
          <div className="min-w-0 flex-1 border-t border-line pt-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-7">
            <StepList ops={trial.ops} />
          </div>
        </div>
      </ProblemPanel>

      <div className="mt-7">
        <Question title={t.polyQuestion} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {trial.options.map((orientation, i) => {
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
    </>
  );
}

function TrialView({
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
  return (
    <div>
      <TrialHeader index={index} total={total} />
      {trial.kind === 'cube' ? (
        <CubeTrialView trial={trial} onAnswer={onAnswer} />
      ) : (
        <PolycubeTrialView trial={trial} onAnswer={onAnswer} />
      )}
    </div>
  );
}

function SpatialModule({ seed, onComplete }: ModuleRunnerProps) {
  const trials = useMemo(() => generateSpatialTrials(seed), [seed]);
  const [practising, setPractising] = useState(true);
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

  if (practising) return <Practice onDone={() => setPractising(false)} />;

  return (
    <div>
      <FeedbackFlash state={flash} />
      <TrialView
        key={index}
        trial={trials[index]}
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
  baselineRtMs: 9000,
  Component: SpatialModule,
};
