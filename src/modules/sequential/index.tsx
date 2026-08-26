import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FeedbackFlash,
  MemorizeBar,
  OptionCard,
  TrialHeader,
  Veil,
  useCountdownWidth,
} from '../../components/ui/trial';
import { useT } from '../../i18n';
import type { Dict } from '../../i18n';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import { TRIAL_COUNT, generateTrials } from './generate';
import type { Op, SeqTrial, VarName } from './generate';

/** Encoding time tracks the load: difficulty 3 adds a fourth variable to hold. */
const MEMORIZE_MS: Record<number, number> = { 1: 3500, 2: 4000, 3: 4800 };
const OP_MS = 2400;
const FEEDBACK_MS = 600;

const T: Dict<{
  primer: string;
  start: string;
  applyNow: string;
  step: (i: number, n: number) => string;
  question: string;
  pick: string;
  optionLabel: (i: number) => string;
}> = {
  en: {
    primer: 'The arithmetic stays trivial on purpose — the work is holding the values.',
    start: 'Starting values',
    applyNow: 'Apply it to the values you are holding now.',
    step: (i, n) => `Update ${i} of ${n}`,
    question: 'Final state',
    pick: 'Pick the row that matches your values after the last update.',
    optionLabel: (i) => `Option ${i}`,
  },
  ko: {
    primer: '계산은 일부러 쉽게 냈어요. 어려운 건 값을 끝까지 들고 가는 쪽입니다.',
    start: '시작 값',
    applyNow: '지금 들고 있는 값에 적용하세요.',
    step: (i, n) => `${n}개 중 ${i}번째 갱신`,
    question: '최종 상태',
    pick: '마지막 갱신까지 끝낸 값과 같은 줄을 고르세요.',
    optionLabel: (i) => `${i}번`,
  },
};

/**
 * Each variable keeps one accent for the whole module so the binding sticks.
 * These letters are labels you have to read, so every tone is a text-safe token.
 */
const VAR_TONE: Record<VarName, string> = {
  A: 'text-cobalt',
  B: 'text-cube-red',
  C: 'text-cube-yellow-strong',
  D: 'text-good-strong',
};

function ValueCard({ name, value, tone }: { name: VarName; value: number; tone: string }) {
  return (
    <div className="flex flex-1 flex-col items-center gap-1 rounded-xl border border-line bg-surface py-5">
      <span className={`font-mono text-xs tracking-widest uppercase ${tone}`}>{name}</span>
      <span className="font-display text-4xl font-700 tabular-nums">{value}</span>
    </div>
  );
}

/** The variable letters stay on screen while values are hidden — structure, no answers. */
function GhostRow({ vars, active }: { vars: VarName[]; active: VarName[] }) {
  return (
    <div className="flex justify-center gap-2">
      {vars.map((name) => {
        const lit = active.includes(name);
        return (
          <span
            key={name}
            className={`rounded-lg border px-3 py-1 font-mono text-xs transition-colors ${
              lit ? `border-current ${VAR_TONE[name]}` : 'border-line text-muted'
            }`}
          >
            {name}
          </span>
        );
      })}
    </div>
  );
}

function opVars(op: Op, vars: VarName[]): VarName[] {
  const names = [vars[op.target], vars[op.left]];
  if (op.right.kind === 'var') names.push(vars[op.right.idx]);
  return names;
}

function Formula({ op, vars }: { op: Op; vars: VarName[] }) {
  const V = ({ name }: { name: VarName }) => (
    <span className={`font-700 ${VAR_TONE[name]}`}>{name}</span>
  );
  return (
    <p className="font-mono text-3xl tracking-tight sm:text-4xl">
      <V name={vars[op.target]} />
      <span className="mx-3 text-muted">=</span>
      <V name={vars[op.left]} />
      <span className="mx-2.5 text-muted">{op.sign}</span>
      {op.right.kind === 'var' ? (
        <V name={vars[op.right.idx]} />
      ) : (
        <span className="tabular-nums">{op.right.value}</span>
      )}
    </p>
  );
}

/** One update, faded in and timed out. Remounted per step via key. */
function OpStep({ op, vars, ms }: { op: Op; vars: VarName[]; ms: number }) {
  const [shown, setShown] = useState(false);
  const bar = useCountdownWidth(ms);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div className="flex flex-col items-center gap-6">
      <GhostRow vars={vars} active={opVars(op, vars)} />
      <div
        className="transition-all duration-300 ease-out"
        style={{ opacity: shown ? 1 : 0, transform: shown ? 'none' : 'translateY(6px)' }}
      >
        <Formula op={op} vars={vars} />
      </div>
      <div className="h-0.5 w-40 overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full bg-cobalt transition-[width] ease-linear"
          style={{ width: bar.width, transitionDuration: `${bar.transitionMs}ms` }}
        />
      </div>
    </div>
  );
}

function StateRow({ vars, state }: { vars: VarName[]; state: number[] }) {
  return (
    <div className="flex w-full items-center justify-center gap-1.5 py-1.5">
      {vars.map((name, i) => (
        <span
          key={name}
          className="flex items-baseline gap-1 rounded-lg bg-paper px-2.5 py-1.5 font-mono text-sm"
        >
          <span className={VAR_TONE[name]}>{name}</span>
          <span className="text-muted">=</span>
          <span className="font-display text-lg font-700 tabular-nums">{state[i]}</span>
        </span>
      ))}
    </div>
  );
}

type Phase = 'memorize' | 'ops' | 'answer';

function TrialView({
  trial,
  total,
  onAnswer,
}: {
  trial: SeqTrial;
  total: number;
  onAnswer: (correct: boolean, rtMs: number) => void;
}) {
  const t = useT(T);
  const [phase, setPhase] = useState<Phase>('memorize');
  const [step, setStep] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const startedAt = useRef(0);

  const toOps = useCallback(() => setPhase('ops'), []);

  useEffect(() => {
    if (phase !== 'ops') return;
    const timer = setTimeout(() => {
      if (step + 1 < trial.ops.length) setStep((s) => s + 1);
      else setPhase('answer');
    }, OP_MS);
    return () => clearTimeout(timer);
  }, [phase, step, trial.ops.length]);

  useEffect(() => {
    if (phase === 'answer') startedAt.current = performance.now();
  }, [phase]);

  const choose = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    onAnswer(i === trial.correctIndex, performance.now() - startedAt.current);
  };

  return (
    <div>
      <TrialHeader index={trial.index} total={total} />
      {trial.index === 0 && <p className="mb-5 text-sm text-muted">{t.primer}</p>}

      <div className="min-h-[24rem]">
        {phase === 'memorize' && (
          <div className="space-y-5">
            <p className="font-mono text-xs tracking-widest text-muted uppercase">{t.start}</p>
            <div className="flex gap-3">
              {trial.vars.map((name, i) => (
                <ValueCard key={name} name={name} value={trial.states[0][i]} tone={VAR_TONE[name]} />
              ))}
            </div>
            <MemorizeBar ms={MEMORIZE_MS[trial.difficulty]} onDone={toOps} />
          </div>
        )}

        {phase === 'ops' && (
          <div className="space-y-4">
            <Veil>
              <div className="min-h-[13rem] py-2">
                <OpStep key={step} op={trial.ops[step]} vars={trial.vars} ms={OP_MS} />
              </div>
            </Veil>
            <div className="flex items-center justify-between">
              <p className="font-mono text-xs text-muted">{t.step(step + 1, trial.ops.length)}</p>
              <div className="flex gap-1">
                {trial.ops.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1 w-4 rounded-full ${i <= step ? 'bg-cobalt' : 'bg-line'}`}
                  />
                ))}
              </div>
            </div>
            <p className="text-sm text-muted">{t.applyNow}</p>
          </div>
        )}

        {phase === 'answer' && (
          <div className="space-y-4">
            <div>
              <p className="font-display text-xl font-700 tracking-tight">{t.question}</p>
              <p className="mt-1 text-sm text-muted">{t.pick}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {trial.options.map((state, i) => (
                <OptionCard
                  key={i}
                  label={t.optionLabel(i + 1)}
                  selected={picked === i}
                  disabled={picked !== null}
                  onClick={() => choose(i)}
                >
                  <StateRow vars={trial.vars} state={state} />
                </OptionCard>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SequentialRunner({ seed, onComplete }: ModuleRunnerProps) {
  const trials = useMemo(() => generateTrials(seed), [seed]);
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);
  const outcomes = useRef<TrialOutcome[]>([]);
  const finished = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const handleAnswer = useCallback(
    (correct: boolean, rtMs: number) => {
      const trial = trials[index];
      outcomes.current = [...outcomes.current, { correct, rtMs, difficulty: trial.difficulty }];
      setFlash(correct ? 'correct' : 'wrong');
      timer.current = setTimeout(() => {
        setFlash(null);
        if (index + 1 >= trials.length) {
          if (finished.current) return;
          finished.current = true;
          onComplete({ axis: 'sequential', trials: outcomes.current });
        } else {
          setIndex((i) => i + 1);
        }
      }, FEEDBACK_MS);
    },
    [index, onComplete, trials],
  );

  return (
    <>
      <FeedbackFlash state={flash} />
      <TrialView
        key={index}
        trial={trials[index]}
        total={trials.length}
        onAnswer={handleAnswer}
      />
    </>
  );
}

export const sequentialModule: ModuleDef = {
  id: 'sequential',
  trialCount: TRIAL_COUNT,
  /**
   * The clock starts when the option grid appears, and by then the simulation is done —
   * what is timed is picking your held values out of four short rows. The baseline has to
   * match that, or the efficiency factor saturates at its cap on every correct trial.
   */
  baselineRtMs: 2200,
  Component: SequentialRunner,
};
