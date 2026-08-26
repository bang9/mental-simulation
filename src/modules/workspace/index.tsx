import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { createRng } from '../../lib/rng';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import { FeedbackFlash, OptionCard, ProblemPanel, TrialHeader } from '../../components/ui/trial';
import { TokenRowView } from './TokenRow';
import { generatePractice, generateTrials, SLOT_LETTERS, TRIAL_COUNT, traceStates } from './generate';
import type { Op, Row, WorkspaceTrial } from './generate';

const FEEDBACK_MS = 600;

const T: Dict<{
  eyebrow: string;
  practiceEyebrow: string;
  practiceIntro: string;
  startLabel: string;
  stepsLabel: string;
  runHint: string;
  swap: (a: string, b: string) => string;
  recolor: (a: string, b: string) => string;
  shift: string;
  question: string;
  questionSub: string;
  keyHint: string;
  practiceRight: string;
  practiceWrong: string;
  traceTitle: string;
  after: (n: number, change: string) => string;
  traceEnd: string;
  startReal: string;
}> = {
  en: {
    eyebrow: 'The whole problem — it stays on screen',
    practiceEyebrow: 'Practice — not scored',
    practiceIntro:
      'A warm-up so the mechanic is clear. Nothing gets hidden: the row and every change stay on screen, and you work out the ending in your head.',
    startLabel: 'Start',
    stepsLabel: 'Changes, in order',
    runHint: 'Reading it again will not help — run it once in your head. Time counts.',
    swap: (a, b) => `Swap ${a} and ${b}`,
    recolor: (a, b) => `${a} takes the color ${b} has at this point`,
    shift: 'Everyone moves one slot right; the last one wraps to the front',
    question: 'Which row is it at the end?',
    questionSub: 'Apply every change from top to bottom, then pick the row you land on.',
    keyHint: 'Click a row, or press 1–4',
    practiceRight: 'That is it. Here is the same run, one change at a time.',
    practiceWrong: 'Not quite. Here is the same run, one change at a time.',
    traceTitle: 'How it runs',
    after: (n, change) => `After ${n}. ${change}`,
    traceEnd: 'That last row is the answer. In the real trials you never see these middle rows.',
    startReal: 'Start the real trials',
  },
  ko: {
    eyebrow: '문제 전체 — 계속 화면에 있어요',
    practiceEyebrow: '연습 — 점수에 안 들어가요',
    practiceIntro:
      '어떻게 푸는지 감 잡는 연습이에요. 아무것도 안 가립니다. 줄도 지시도 계속 화면에 있고, 끝 상태만 머릿속으로 구하면 돼요.',
    startLabel: '시작',
    stepsLabel: '지시, 위에서부터 순서대로',
    runHint: '다시 읽어도 안 풀려요. 머릿속에서 한 번에 굴리세요. 시간도 점수에 들어갑니다.',
    swap: (a, b) => `${a}와 ${b}를 서로 바꿉니다`,
    recolor: (a, b) => `${a}가 이 시점의 ${b} 색을 가져옵니다`,
    shift: '모두 오른쪽으로 한 칸씩 가고, 맨 끝은 맨 앞으로 옵니다',
    question: '끝났을 때 줄은 어느 것일까요?',
    questionSub: '지시를 위에서부터 다 적용한 결과를 고르세요.',
    keyHint: '줄을 클릭하거나 1–4 키를 누르세요',
    practiceRight: '맞았어요. 같은 문제를 한 단계씩 굴려볼게요.',
    practiceWrong: '아쉽네요. 같은 문제를 한 단계씩 굴려볼게요.',
    traceTitle: '이렇게 굴러가요',
    after: (n, change) => `${n}. ${change} — 그 뒤`,
    traceEnd: '맨 아래 줄이 정답이에요. 본 문제에서는 이 중간 줄들을 보여주지 않습니다.',
    startReal: '본 문제 시작',
  },
};

function useOpText(): (op: Op) => string {
  const t = useT(T);
  return useCallback(
    (op: Op) => {
      if (op.kind === 'swap') return t.swap(SLOT_LETTERS[op.a], SLOT_LETTERS[op.b]);
      if (op.kind === 'recolor') return t.recolor(SLOT_LETTERS[op.target], SLOT_LETTERS[op.source]);
      return t.shift;
    },
    [t],
  );
}

/** Number keys as a shortcut for the option grid. */
function useNumberKeys(count: number, enabled: boolean, pick: (i: number) => void) {
  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= count) pick(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [count, enabled, pick]);
}

/** The op list, numbered and fully visible for the whole trial. */
function OpList({ ops }: { ops: readonly Op[] }) {
  const opText = useOpText();
  return (
    <ol className="space-y-2">
      {ops.map((op, i) => (
        <li key={i} className="flex items-start gap-3">
          <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-md bg-paper font-mono text-[11px] text-muted">
            {i + 1}
          </span>
          <span className="text-sm leading-relaxed sm:text-base">{opText(op)}</span>
        </li>
      ))}
    </ol>
  );
}

/** Start row + full op list — the entire spec, identical in practice and scored trials. */
function ProblemBody({ trial, hint }: { trial: WorkspaceTrial; hint?: string }) {
  const t = useT(T);
  return (
    <div className="space-y-6">
      <div>
        <p className="mb-4 font-mono text-[11px] tracking-widest text-muted uppercase">
          {t.startLabel}
        </p>
        <div className="overflow-x-auto">
          <TokenRowView row={trial.initial} />
        </div>
      </div>

      <div className="border-t border-line pt-5">
        <p className="mb-3 font-mono text-[11px] tracking-widest text-muted uppercase">
          {t.stepsLabel}
        </p>
        <OpList ops={trial.ops} />
      </div>

      {hint !== undefined && <p className="border-t border-line pt-4 text-xs text-muted">{hint}</p>}
    </div>
  );
}

function OptionGrid({
  options,
  picked,
  locked,
  onPick,
  correctIndex,
}: {
  options: Row[];
  picked: number | null;
  locked: boolean;
  onPick: (i: number) => void;
  /** When set, the correct card is outlined — used only after the practice answer. */
  correctIndex?: number;
}) {
  return (
    <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
      {options.map((row, i) => (
        <div
          key={i}
          className={correctIndex === i ? 'rounded-xl ring-2 ring-good ring-offset-2 ring-offset-paper' : undefined}
        >
          <OptionCard
            label={String(i + 1)}
            selected={picked === i}
            disabled={locked}
            onClick={() => onPick(i)}
          >
            <div className="w-full overflow-x-auto py-2">
              <TokenRowView row={row} size="sm" />
            </div>
          </OptionCard>
        </div>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------- practice -- */

/** The step-by-step run, shown only after the practice answer. */
function Trace({ trial }: { trial: WorkspaceTrial }) {
  const t = useT(T);
  const opText = useOpText();
  const states = traceStates(trial.initial, trial.ops);
  return (
    <div className="mt-6 rounded-2xl border border-line bg-surface p-5">
      <p className="font-mono text-[11px] tracking-widest text-muted uppercase">{t.traceTitle}</p>
      <ol className="mt-4 space-y-4">
        {states.map((row, i) => (
          <li key={i} className="flex flex-col gap-2 border-t border-line pt-4 first:border-0 first:pt-0">
            <p className="font-mono text-[11px] text-muted">
              {i === 0 ? t.startLabel : t.after(i, opText(trial.ops[i - 1]))}
            </p>
            <div className="overflow-x-auto">
              <TokenRowView row={row} size="sm" />
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-5 text-sm text-muted">{t.traceEnd}</p>
    </div>
  );
}

function PracticeTrial({ trial, onDone }: { trial: WorkspaceTrial; onDone: () => void }) {
  const t = useT(T);
  const [picked, setPicked] = useState<number | null>(null);
  const pick = useCallback((i: number) => setPicked((p) => (p === null ? i : p)), []);
  useNumberKeys(trial.options.length, picked === null, pick);

  return (
    <div>
      <p className="mb-3 font-mono text-xs tracking-widest text-cobalt uppercase">
        {t.practiceEyebrow}
      </p>
      <p className="mb-5 text-sm text-muted">{t.practiceIntro}</p>

      <ProblemPanel eyebrow={t.eyebrow}>
        <ProblemBody trial={trial} />
      </ProblemPanel>

      <div className="mt-8">
        <h2 className="text-center font-display text-lg font-600">{t.question}</h2>
        <p className="mt-1 text-center text-sm text-muted">{t.questionSub}</p>
        <OptionGrid
          options={trial.options}
          picked={picked}
          locked={picked !== null}
          onPick={pick}
          correctIndex={picked === null ? undefined : trial.correctIndex}
        />
        {picked === null && (
          <p className="mt-4 text-center font-mono text-[11px] text-muted">{t.keyHint}</p>
        )}
      </div>

      {picked !== null && (
        <div>
          <p className="mt-6 text-center font-display text-lg font-600">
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

function Trial({
  trial,
  index,
  total,
  onAnswer,
}: {
  trial: WorkspaceTrial;
  index: number;
  total: number;
  onAnswer: (correct: boolean, rtMs: number) => void;
}) {
  const t = useT(T);
  const [picked, setPicked] = useState<number | null>(null);
  const shownAt = useRef(0);
  const answered = useRef(false);

  // The whole problem lands in one paint, so the clock starts the moment it is visible.
  useEffect(() => {
    shownAt.current = performance.now();
  }, []);

  const answer = useCallback(
    (choice: number) => {
      if (answered.current) return;
      answered.current = true;
      const rtMs = performance.now() - shownAt.current;
      setPicked(choice);
      onAnswer(choice === trial.correctIndex, rtMs);
    },
    [trial.correctIndex, onAnswer],
  );

  useNumberKeys(trial.options.length, true, answer);

  return (
    <div>
      <TrialHeader index={index} total={total} />

      <ProblemPanel eyebrow={t.eyebrow}>
        <ProblemBody trial={trial} hint={t.runHint} />
      </ProblemPanel>

      <div className="mt-8">
        <h2 className="text-center font-display text-lg font-600">{t.question}</h2>
        <p className="mt-1 text-center text-sm text-muted">{t.questionSub}</p>
        <OptionGrid
          options={trial.options}
          picked={picked}
          locked={picked !== null}
          onPick={answer}
        />
        <p className="mt-4 text-center font-mono text-[11px] text-muted">{t.keyHint}</p>
      </div>
    </div>
  );
}

function WorkspaceRunner({ seed, onComplete }: ModuleRunnerProps) {
  // One rng drives practice then the six scored trials, so the whole module is
  // still a pure function of the seed.
  const { practice, trials } = useMemo(() => {
    const rng = createRng(seed);
    return { practice: generatePractice(rng), trials: generateTrials(rng) };
  }, [seed]);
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
          onComplete({ axis: 'workspace', trials: outcomes.current });
        } else {
          setIndex(index + 1);
        }
      }, FEEDBACK_MS);
    },
    [index, trials, onComplete],
  );

  if (!warmedUp) {
    return <PracticeTrial trial={practice} onDone={() => setWarmedUp(true)} />;
  }

  return (
    <>
      <FeedbackFlash state={flash} />
      <Trial
        key={index}
        trial={trials[index]}
        index={index}
        total={trials.length}
        onAnswer={handleAnswer}
      />
    </>
  );
}

export const workspaceModule: ModuleDef = {
  id: 'workspace',
  trialCount: TRIAL_COUNT,
  /**
   * Nothing is hidden, so the clock covers the whole job: read the row, read the ops,
   * run them. That is a much longer window than the old options-only measurement.
   */
  baselineRtMs: 12000,
  Component: WorkspaceRunner,
};
