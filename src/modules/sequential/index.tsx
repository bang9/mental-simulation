import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { FeedbackFlash, OptionCard, ProblemPanel, TrialHeader } from '../../components/ui/trial';
import { useT } from '../../i18n';
import type { Dict } from '../../i18n';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import { TRIAL_COUNT, generateTrials } from './generate';
import type { Op, SeqTrial, VarName } from './generate';

const FEEDBACK_MS = 600;

const T: Dict<{
  primer: string;
  eyebrow: string;
  practiceEyebrow: string;
  practiceIntro: string;
  start: string;
  steps: string;
  runHint: string;
  question: string;
  pick: string;
  optionLabel: (i: number) => string;
  practiceRight: string;
  practiceWrong: string;
  traceTitle: string;
  traceEnd: string;
  startReal: string;
}> = {
  en: {
    primer: 'The arithmetic stays trivial on purpose — the work is carrying the values.',
    eyebrow: 'The program — it stays on screen',
    practiceEyebrow: 'Practice — not scored',
    practiceIntro:
      'A warm-up so the mechanic is clear. Nothing gets hidden: the starting values and every line stay on screen. Run the lines top to bottom against the values as they are at that moment, and pick where you end up.',
    start: 'Start',
    steps: 'Then, in order',
    runHint: 'Reading it again will not help — run it once in your head. Time counts.',
    question: 'Final values',
    pick: 'Run the lines top to bottom, then pick the row you end on.',
    optionLabel: (i) => `Option ${i}`,
    practiceRight: 'That is it. Here is the same program, one line at a time.',
    practiceWrong: 'Not quite. Here is the same program, one line at a time.',
    traceTitle: 'How it runs',
    traceEnd: 'That last row is the answer. In the real trials you never see these middle values.',
    startReal: 'Start the real trials',
  },
  ko: {
    primer: '계산은 일부러 쉽게 냈어요. 어려운 건 값을 끝까지 들고 가는 쪽입니다.',
    eyebrow: '프로그램 — 계속 화면에 있어요',
    practiceEyebrow: '연습 — 점수에 안 들어가요',
    practiceIntro:
      '어떻게 푸는지 감 잡는 연습이에요. 아무것도 안 가립니다. 시작 값도 각 줄도 계속 화면에 있어요. 위에서부터 한 줄씩, 그 시점의 값으로 계산해서 최종 값을 고르면 됩니다.',
    start: '시작',
    steps: '그다음, 위에서부터 순서대로',
    runHint: '다시 읽어도 안 풀려요. 머릿속에서 한 번에 굴리세요. 시간도 점수에 들어갑니다.',
    question: '최종 값',
    pick: '위에서부터 한 줄씩 실행한 결과와 같은 줄을 고르세요.',
    optionLabel: (i) => `${i}번`,
    practiceRight: '맞았어요. 같은 프로그램을 한 줄씩 돌려볼게요.',
    practiceWrong: '아쉽네요. 같은 프로그램을 한 줄씩 돌려볼게요.',
    traceTitle: '이렇게 돌아가요',
    traceEnd: '맨 아래 줄이 정답이에요. 본 문제에서는 이 중간 값들을 보여주지 않습니다.',
    startReal: '본 문제 시작',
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

function V({ name }: { name: VarName }) {
  return <span className={`font-700 ${VAR_TONE[name]}`}>{name}</span>;
}

/** `A = 2` — one of the printed starting values. */
function InitLine({ name, value }: { name: VarName; value: number }) {
  return (
    <p className="font-mono text-base sm:text-lg">
      <V name={name} />
      <span className="mx-2 text-muted">=</span>
      <span className="tabular-nums">{value}</span>
    </p>
  );
}

/** `A = A + C` — one assignment, exactly as it will be evaluated. */
function OpLine({ op, vars }: { op: Op; vars: VarName[] }) {
  return (
    <span className="font-mono text-base sm:text-lg">
      <V name={vars[op.target]} />
      <span className="mx-2 text-muted">=</span>
      <V name={vars[op.left]} />
      <span className="mx-2 text-muted">{op.sign}</span>
      {op.right.kind === 'var' ? (
        <V name={vars[op.right.idx]} />
      ) : (
        <span className="tabular-nums">{op.right.value}</span>
      )}
    </span>
  );
}

function NumberedLine({ n, children }: { n: number; children: ReactNode }) {
  return (
    <li className="flex items-baseline gap-3">
      <span className="w-4 shrink-0 text-right font-mono text-[11px] text-muted tabular-nums">
        {n}
      </span>
      {children}
    </li>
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

/** Values inline, e.g. `A 3, B 8`. Used in the practice trace only. */
function StateInline({ vars, state }: { vars: VarName[]; state: number[] }) {
  return (
    <span className="font-mono text-sm">
      {vars.map((name, i) => (
        <span key={name}>
          {i > 0 && <span className="text-muted">, </span>}
          <span className={VAR_TONE[name]}>{name}</span>{' '}
          <span className="tabular-nums">{state[i]}</span>
        </span>
      ))}
    </span>
  );
}

/** Starting values + the full listing — the entire program, all of it, at once. */
function ProgramBody({ trial, hint }: { trial: SeqTrial; hint?: string }) {
  const t = useT(T);
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-3 font-mono text-[11px] tracking-widest text-muted uppercase">{t.start}</p>
        <div className="space-y-1.5">
          {trial.vars.map((name, i) => (
            <InitLine key={name} name={name} value={trial.states[0][i]} />
          ))}
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <p className="mb-3 font-mono text-[11px] tracking-widest text-muted uppercase">{t.steps}</p>
        <ol className="space-y-1.5">
          {trial.ops.map((op, i) => (
            <NumberedLine key={i} n={i + 1}>
              <OpLine op={op} vars={trial.vars} />
            </NumberedLine>
          ))}
        </ol>
      </div>

      {hint !== undefined && <p className="border-t border-line pt-4 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function OptionGrid({
  trial,
  picked,
  locked,
  onPick,
  correctIndex,
}: {
  trial: SeqTrial;
  picked: number | null;
  locked: boolean;
  onPick: (i: number) => void;
  /** When set, the correct card is outlined — used only after the practice answer. */
  correctIndex?: number;
}) {
  const t = useT(T);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {trial.options.map((state, i) => (
        <div
          key={i}
          className={
            correctIndex === i
              ? 'rounded-xl ring-2 ring-good ring-offset-2 ring-offset-paper'
              : undefined
          }
        >
          <OptionCard
            label={t.optionLabel(i + 1)}
            selected={picked === i}
            disabled={locked}
            onClick={() => onPick(i)}
          >
            <StateRow vars={trial.vars} state={state} />
          </OptionCard>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- practice -- */

/** Each line followed by the values it leaves behind — shown after the practice answer. */
function Trace({ trial }: { trial: SeqTrial }) {
  const t = useT(T);
  return (
    <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
      <p className="font-mono text-[11px] tracking-widest text-muted uppercase">{t.traceTitle}</p>
      <ol className="mt-4 space-y-3">
        <li className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-mono text-[11px] text-muted">{t.start}</span>
          <StateInline vars={trial.vars} state={trial.states[0]} />
        </li>
        {trial.ops.map((op, i) => (
          <li
            key={i}
            className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-line pt-3"
          >
            <span className="w-4 shrink-0 text-right font-mono text-[11px] text-muted tabular-nums">
              {i + 1}
            </span>
            <OpLine op={op} vars={trial.vars} />
            <span className="text-muted">→</span>
            <StateInline vars={trial.vars} state={trial.states[i + 1]} />
          </li>
        ))}
      </ol>
      <p className="mt-5 text-sm text-muted">{t.traceEnd}</p>
    </div>
  );
}

function PracticeTrial({ trial, onDone }: { trial: SeqTrial; onDone: () => void }) {
  const t = useT(T);
  const [picked, setPicked] = useState<number | null>(null);
  const pick = useCallback((i: number) => setPicked((p) => (p === null ? i : p)), []);

  return (
    <div>
      <p className="mb-3 font-mono text-xs tracking-widest text-cobalt uppercase">
        {t.practiceEyebrow}
      </p>
      <p className="mb-5 text-sm text-muted">{t.practiceIntro}</p>

      <ProblemPanel eyebrow={t.eyebrow}>
        <ProgramBody trial={trial} />
      </ProblemPanel>

      <div className="mt-8 space-y-4">
        <div>
          <p className="font-display text-xl font-700 tracking-tight">{t.question}</p>
          <p className="mt-1 text-sm text-muted">{t.pick}</p>
        </div>
        <OptionGrid
          trial={trial}
          picked={picked}
          locked={picked !== null}
          onPick={pick}
          correctIndex={picked === null ? undefined : trial.correctIndex}
        />
      </div>

      {picked !== null && (
        <div>
          <p className="mt-6 font-display text-lg font-600">
            {picked === trial.correctIndex ? t.practiceRight : t.practiceWrong}
          </p>
          <Trace trial={trial} />
          <div className="mt-6 flex justify-center">
            <button
              onClick={onDone}
              className="rounded-xl bg-cobalt px-6 py-3 font-display font-600 text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {t.startReal}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------- scored trial -- */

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
  const [picked, setPicked] = useState<number | null>(null);
  const shownAt = useRef(0);
  const answered = useRef(false);

  // The listing lands complete in one paint, so the clock starts the moment it is visible.
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  const choose = useCallback(
    (i: number) => {
      if (answered.current) return;
      answered.current = true;
      const rtMs = performance.now() - shownAt.current;
      setPicked(i);
      onAnswer(i === trial.correctIndex, rtMs);
    },
    [onAnswer, trial.correctIndex],
  );

  return (
    <div>
      <TrialHeader index={trial.index} total={total} />
      {trial.index === 0 && <p className="mb-5 text-sm text-muted">{t.primer}</p>}

      <ProblemPanel eyebrow={t.eyebrow}>
        <ProgramBody trial={trial} hint={t.runHint} />
      </ProblemPanel>

      <div className="mt-8 space-y-4">
        <div>
          <p className="font-display text-xl font-700 tracking-tight">{t.question}</p>
          <p className="mt-1 text-sm text-muted">{t.pick}</p>
        </div>
        <OptionGrid trial={trial} picked={picked} locked={picked !== null} onPick={choose} />
      </div>
    </div>
  );
}

function SequentialRunner({ seed, onComplete }: ModuleRunnerProps) {
  const { practice, trials } = useMemo(() => generateTrials(seed), [seed]);
  const [warmedUp, setWarmedUp] = useState(false);
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);
  const outcomes = useRef<TrialOutcome[]>([]);
  const finished = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Without this, leaving mid-flash still fires onComplete and advances the session.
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

  if (!warmedUp) {
    return <PracticeTrial trial={practice} onDone={() => setWarmedUp(true)} />;
  }

  return (
    <>
      <FeedbackFlash state={flash} />
      <TrialView key={index} trial={trials[index]} total={trials.length} onAnswer={handleAnswer} />
    </>
  );
}

export const sequentialModule: ModuleDef = {
  id: 'sequential',
  trialCount: TRIAL_COUNT,
  /**
   * Nothing is hidden, so the clock covers the whole job: read the listing and run it.
   * That is a far longer window than the old options-only measurement.
   */
  baselineRtMs: 13000,
  Component: SequentialRunner,
};
