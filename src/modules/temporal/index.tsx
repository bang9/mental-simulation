import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FeedbackFlash, MemorizeBar, OptionCard, TrialHeader, Veil } from '../../components/ui/trial';
import { useT } from '../../i18n';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import {
  TEMPORAL_TRIAL_COUNT,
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

function SpecCard({ trial }: { trial: TemporalTrial }) {
  const t = useT(TEMPORAL_T);
  return (
    <div className="rounded-2xl border border-line bg-surface">
      <p className="border-b border-line px-5 py-2.5 font-mono text-[11px] tracking-widest text-muted uppercase">
        {t.spec}
      </p>
      <ul className="flex flex-col gap-3 px-5 py-6">
        {trial.tasks.map((task, i) => (
          <li key={task.name} className="flex items-center gap-3">
            <TaskChip name={task.name} index={i} />
            <span className="text-[15px] leading-snug">{specLine(t, task)}</span>
          </li>
        ))}
      </ul>
      <p className="border-t border-line px-5 py-2.5 text-xs text-muted">{t.rule}</p>
    </div>
  );
}

/** The payoff card: the schedule that was actually running, drawn out. */
function RevealCard({ trial, truth }: { trial: TemporalTrial; truth: string[] | null }) {
  const t = useT(TEMPORAL_T);
  const ref = useRef<HTMLDivElement>(null);

  // It only shows for ~2s, so make sure it is on screen even on short viewports.
  // `behavior` is picked here because an explicit 'smooth' argument beats any CSS
  // rule, so the global reduced-motion block cannot suppress this one.
  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    ref.current?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' });
  }, []);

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

function TemporalTrialView({
  trial,
  index,
  total,
  onAnswer,
}: {
  trial: TemporalTrial;
  index: number;
  total: number;
  onAnswer: (outcome: TrialOutcome) => void;
}) {
  const t = useT(TEMPORAL_T);
  const [phase, setPhase] = useState<'memorize' | 'answer' | 'reveal'>('memorize');
  const [picked, setPicked] = useState<number | null>(null);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);
  const [answered, setAnswered] = useState<{ correct: boolean; rtMs: number } | null>(null);
  const startedAt = useRef(0);
  const onAnswerRef = useRef(onAnswer);
  onAnswerRef.current = onAnswer;

  // rtMs is measured from the moment the question and options become answerable.
  useEffect(() => {
    if (phase === 'answer') startedAt.current = performance.now();
  }, [phase]);

  useEffect(() => {
    if (!answered) return;
    const flashTimer = setTimeout(() => setFlash(null), FLASH_MS);
    const advance = setTimeout(
      () =>
        onAnswerRef.current({
          correct: answered.correct,
          rtMs: answered.rtMs,
          difficulty: trial.difficulty,
        }),
      REVEAL_MS,
    );
    return () => {
      clearTimeout(flashTimer);
      clearTimeout(advance);
    };
  }, [answered, trial.difficulty]);

  const choose = (i: number) => {
    if (phase !== 'answer') return;
    const rtMs = performance.now() - startedAt.current;
    const correct = i === trial.correctIndex;
    setPicked(i);
    setPhase('reveal');
    setFlash(correct ? 'correct' : 'wrong');
    setAnswered({ correct, rtMs });
  };

  const truth = trial.kind === 'running' ? runningAt(trial.schedule, trial.markTime) : null;
  const question = trial.kind === 'running' ? t.qRunning(trial.markTime) : t.qFinish;

  return (
    <div>
      <TrialHeader index={index} total={total} />
      <FeedbackFlash state={flash} />

      {phase === 'memorize' ? (
        <div className="flex flex-col gap-4">
          <MemorizeBar ms={trial.memorizeMs} onDone={() => setPhase('answer')} />
          <SpecCard trial={trial} />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <Veil>
            <p className="mb-2 text-center font-mono text-[11px] tracking-widest text-muted uppercase">
              {t.question}
            </p>
            <p className="text-center font-display text-xl font-600 tracking-tight sm:text-2xl">
              {question}
            </p>
          </Veil>

          <div className="grid grid-cols-2 gap-3">
            {trial.options.map((option, i) => {
              const isCorrect = i === trial.correctIndex;
              const revealed = phase === 'reveal';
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

          {phase === 'reveal' && <RevealCard trial={trial} truth={truth} />}
        </div>
      )}
    </div>
  );
}

function TemporalRunner({ seed, onComplete }: ModuleRunnerProps) {
  const trials = useMemo(() => generateTemporalTrials(seed), [seed]);
  const [index, setIndex] = useState(0);
  const collected = useRef<TrialOutcome[]>([]);
  const finished = useRef(false);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const handleAnswer = useCallback(
    (outcome: TrialOutcome) => {
      if (finished.current) return;
      collected.current = [...collected.current, outcome];
      if (collected.current.length >= trials.length) {
        finished.current = true;
        onCompleteRef.current({ axis: 'temporal', trials: collected.current });
        return;
      }
      setIndex((i) => i + 1);
    },
    [trials.length],
  );

  const trial = trials[index];
  if (!trial) return null;

  return (
    <TemporalTrialView
      key={index}
      trial={trial}
      index={index}
      total={trials.length}
      onAnswer={handleAnswer}
    />
  );
}

export const temporalModule: ModuleDef = {
  id: 'temporal',
  trialCount: TEMPORAL_TRIAL_COUNT,
  baselineRtMs: 9000,
  Component: TemporalRunner,
};
