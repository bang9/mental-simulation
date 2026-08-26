import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FeedbackFlash, OptionCard, ProblemPanel, TrialHeader } from '../../components/ui/trial';
import { useT } from '../../i18n';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import {
  TEMPORAL_TRIAL_COUNT,
  generateTemporalPractice,
  generateTemporalTrials,
  runningAt,
  type TaskSpec,
  type TemporalOption,
  type TemporalTrial,
} from './generate';
import { TaskChip, Timeline } from './Timeline';
import { TEMPORAL_T, type TemporalStrings } from './strings';

const FLASH_MS = 650;
/** Longer than the usual beat: the reveal timeline is worth reading. */
const REVEAL_MS = 2200;

const OPTION_LABELS = ['1', '2', '3', '4'];

/**
 * Scored trials auto-advance on a timer; the ungraded warm-up waits for the
 * button instead, so nobody is rushed through the one explanation they get.
 */
type ViewMode =
  | { kind: 'scored'; index: number; total: number; onAnswer: (outcome: TrialOutcome) => void }
  | { kind: 'practice'; onDone: () => void };

function specLine(t: TemporalStrings, task: TaskSpec): string {
  if (task.start.kind === 'at') return t.lineAt(task.name, task.start.t, task.dur);
  const [first, second] = task.start.deps;
  return second === undefined
    ? t.lineAfterOne(task.name, first, task.dur)
    : t.lineAfterTwo(task.name, first, second, task.dur);
}

function optionText(t: TemporalStrings, option: TemporalOption): string {
  if (option.kind === 'time') return t.time(option.t);
  return option.names.length === 0 ? t.nothing : t.names(option.names);
}

/**
 * The schedule, readable for the entire trial. Reading it is not the task —
 * running it forward is, and the answer is nowhere on this card.
 */
function SpecPanel({ trial }: { trial: TemporalTrial }) {
  const t = useT(TEMPORAL_T);
  return (
    <ProblemPanel eyebrow={t.spec}>
      <ul className="flex flex-col gap-3">
        {trial.tasks.map((task, i) => (
          <li key={task.name} className="flex items-center gap-3">
            <TaskChip name={task.name} index={i} />
            <span className="text-[15px] leading-snug">{specLine(t, task)}</span>
          </li>
        ))}
      </ul>
      <p className="-mx-5 mt-5 border-t border-line px-5 pt-3 text-xs text-muted">{t.rule}</p>
    </ProblemPanel>
  );
}

/** The payoff card: the schedule that was actually running, drawn out. */
function RevealCard({
  trial,
  truth,
  scrollIntoView,
}: {
  trial: TemporalTrial;
  truth: string[] | null;
  scrollIntoView: boolean;
}) {
  const t = useT(TEMPORAL_T);
  const ref = useRef<HTMLDivElement>(null);

  // In a scored trial it only shows for ~2s, so make sure it is on screen even on
  // short viewports. `behavior` is picked here because an explicit 'smooth' argument
  // beats any CSS rule, so the global reduced-motion block cannot suppress this one.
  useEffect(() => {
    if (!scrollIntoView) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, [scrollIntoView]);

  return (
    <div ref={ref} className="rounded-2xl border border-line bg-surface">
      <p className="border-b border-line px-5 py-2.5 font-mono text-[11px] tracking-widest text-muted uppercase">
        {t.trueSchedule}
      </p>
      <div className="px-5 pt-4 pb-3">
        <Timeline
          schedule={trial.schedule}
          makespan={trial.makespan}
          markTime={trial.markTime}
          markLabel={`t=${trial.markTime}`}
          highlight={truth}
        />
      </div>
      <p className="border-t border-line px-5 py-2.5 font-mono text-xs text-ink">
        {truth ? t.revealRunning(trial.markTime, truth) : t.revealFinish(trial.makespan)}
      </p>
    </div>
  );
}

function TemporalTrialView({ trial, mode }: { trial: TemporalTrial; mode: ViewMode }) {
  const t = useT(TEMPORAL_T);
  const [picked, setPicked] = useState<number | null>(null);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);
  const [answered, setAnswered] = useState<{ correct: boolean; rtMs: number } | null>(null);
  const startedAt = useRef(0);

  // Schedule, question and options all land on the first frame, so that is where
  // the clock starts. This component is remounted per trial.
  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  // Only scored trials report an outcome and move on by themselves.
  useEffect(() => {
    if (!answered) return;
    const flashTimer = setTimeout(() => setFlash(null), FLASH_MS);
    if (mode.kind !== 'scored') return () => clearTimeout(flashTimer);
    const { onAnswer } = mode;
    const advance = setTimeout(
      () => onAnswer({ correct: answered.correct, rtMs: answered.rtMs, difficulty: trial.difficulty }),
      REVEAL_MS,
    );
    return () => {
      clearTimeout(flashTimer);
      clearTimeout(advance);
    };
  }, [answered, mode, trial.difficulty]);

  const choose = useCallback(
    (i: number) => {
      if (picked !== null) return;
      const rtMs = Math.round(performance.now() - startedAt.current);
      const correct = i === trial.correctIndex;
      setPicked(i);
      setFlash(correct ? 'correct' : 'wrong');
      setAnswered({ correct, rtMs });
    },
    [picked, trial.correctIndex],
  );

  const revealed = picked !== null;
  const practice = mode.kind === 'practice';
  const truth = trial.kind === 'running' ? runningAt(trial.schedule, trial.markTime) : null;
  const question = trial.kind === 'running' ? t.qRunning(trial.markTime) : t.qFinish;

  return (
    <div>
      {mode.kind === 'scored' ? (
        <TrialHeader index={mode.index} total={mode.total} />
      ) : (
        <div className="mb-4">
          <p className="font-mono text-xs tracking-widest text-cobalt uppercase">{t.practice}</p>
          <p className="mt-2 text-sm text-muted">{t.practiceLead}</p>
        </div>
      )}
      <FeedbackFlash state={flash} />

      <div className="flex flex-col gap-5">
        <SpecPanel trial={trial} />

        <div className="text-center">
          <p className="font-mono text-[11px] tracking-widest text-muted uppercase">{t.question}</p>
          <p className="mt-1.5 font-display text-xl font-600 tracking-tight text-balance sm:text-2xl">
            {question}
          </p>
          {!practice && <p className="mt-2 text-sm text-muted">{t.hint}</p>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          {trial.options.map((option, i) => {
            const isCorrect = i === trial.correctIndex;
            const ring = revealed
              ? isCorrect
                ? 'ring-2 ring-good ring-offset-2 ring-offset-paper'
                : picked === i
                  ? 'ring-2 ring-cube-red ring-offset-2 ring-offset-paper'
                  : ''
              : '';
            // `grid` so the card stretches to fill the row even inside this wrapper.
            return (
              <div key={`${option.kind}-${i}`} className={`grid rounded-xl ${ring}`}>
                <OptionCard
                  label={OPTION_LABELS[i]}
                  selected={picked === i}
                  disabled={revealed}
                  onClick={() => choose(i)}
                >
                  <span className="px-1 py-3 text-center font-display text-lg font-600 tracking-tight">
                    {optionText(t, option)}
                  </span>
                </OptionCard>
              </div>
            );
          })}
        </div>

        {revealed && <RevealCard trial={trial} truth={truth} scrollIntoView={!practice} />}

        {revealed && mode.kind === 'practice' && (
          <div className="rounded-2xl border border-line bg-cobalt-soft px-5 py-4">
            <p className="text-[15px] leading-relaxed">{t.practiceWhy(trial.markTime)}</p>
            <button
              onClick={mode.onDone}
              className="mt-4 rounded-xl bg-cobalt px-5 py-2.5 font-display font-600 text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {t.startReal}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function TemporalRunner({ seed, onComplete }: ModuleRunnerProps) {
  const trials = useMemo(() => generateTemporalTrials(seed), [seed]);
  const practice = useMemo(() => generateTemporalPractice(seed), [seed]);
  const [warmedUp, setWarmedUp] = useState(false);
  const [index, setIndex] = useState(0);
  const collected = useRef<TrialOutcome[]>([]);
  const finished = useRef(false);

  const handleAnswer = useCallback(
    (outcome: TrialOutcome) => {
      if (finished.current) return;
      collected.current = [...collected.current, outcome];
      if (collected.current.length >= trials.length) {
        finished.current = true;
        onComplete({ axis: 'temporal', trials: collected.current });
        return;
      }
      setIndex((i) => i + 1);
    },
    [onComplete, trials.length],
  );

  const startReal = useCallback(() => setWarmedUp(true), []);

  // The warm-up is never scored and never lands in `collected`.
  if (!warmedUp) {
    return (
      <TemporalTrialView
        key="practice"
        trial={practice}
        mode={{ kind: 'practice', onDone: startReal }}
      />
    );
  }

  const trial = trials[index];
  if (!trial) return null;

  return (
    <TemporalTrialView
      key={index}
      trial={trial}
      mode={{ kind: 'scored', index, total: trials.length, onAnswer: handleAnswer }}
    />
  );
}

export const temporalModule: ModuleDef = {
  id: 'temporal',
  trialCount: TEMPORAL_TRIAL_COUNT,
  baselineRtMs: 11000,
  Component: TemporalRunner,
};
