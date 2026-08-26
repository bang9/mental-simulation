import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { createRng } from '../../lib/rng';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import { FeedbackFlash, MemorizeBar, OptionCard, TrialHeader, Veil } from '../../components/ui/trial';
import { GhostRowView, TokenRowView } from './TokenRow';
import { generateTrials, SLOT_LETTERS, TRIAL_COUNT } from './generate';
import type { Op, WorkspaceTrial } from './generate';

/** One instruction on screen at a time — the gap is the working-memory load. */
const OP_MS = 2200;
const FEEDBACK_MS = 600;

const T: Dict<{
  memorizeHint: string;
  step: string;
  swap: (a: string, b: string) => string;
  recolor: (a: string, b: string) => string;
  shift: string;
  question: string;
  questionSub: string;
  keyHint: string;
}> = {
  en: {
    memorizeHint: 'Hold this row. The changes arrive one at a time, and each one disappears.',
    step: 'Change',
    swap: (a, b) => `Swap ${a} and ${b}`,
    recolor: (a, b) => `${a} takes ${b}'s current color`,
    shift: 'Everyone moves one slot right; the last wraps to the front',
    question: 'Which row is it now?',
    questionSub: 'Pick the arrangement after every change.',
    keyHint: 'Click a row, or press 1–4',
  },
  ko: {
    memorizeHint: '이 줄을 그대로 기억하세요. 지시는 하나씩 나왔다가 사라집니다.',
    step: '지시',
    swap: (a, b) => `${a}와 ${b}를 서로 바꿉니다`,
    recolor: (a, b) => `${a}가 ${b}의 지금 색을 가져옵니다`,
    shift: '모두 오른쪽으로 한 칸씩 가고, 맨 끝은 맨 앞으로 옵니다',
    question: '지금 배치는 어느 것일까요?',
    questionSub: '지시를 전부 적용한 뒤의 줄을 고르세요.',
    keyHint: '줄을 클릭하거나 1–4 키를 누르세요',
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

/** Fades a line in on mount; remount it with a key to replay. */
function OpLine({ text }: { text: string }) {
  const [shown, setShown] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setShown(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <p
      className={`max-w-md text-center font-display text-xl leading-snug font-600 text-balance transition-all duration-300 sm:text-2xl ${
        shown ? 'translate-y-0 opacity-100' : 'translate-y-1.5 opacity-0'
      }`}
    >
      {text}
    </p>
  );
}

type Phase = 'memorize' | 'ops' | 'answer' | 'done';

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
  const opText = useOpText();
  const [phase, setPhase] = useState<Phase>('memorize');
  const [opIndex, setOpIndex] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const openedAt = useRef(0);
  const answered = useRef(false);

  // Instructions auto-advance with no pause; the previous one is gone for good.
  useEffect(() => {
    if (phase !== 'ops') return;
    const isLast = opIndex + 1 >= trial.ops.length;
    const timer = setTimeout(() => {
      if (isLast) setPhase('answer');
      else setOpIndex(opIndex + 1);
    }, OP_MS);
    return () => clearTimeout(timer);
  }, [phase, opIndex, trial.ops.length]);

  // rt is measured from the moment the options become answerable.
  useEffect(() => {
    if (phase === 'answer') openedAt.current = performance.now();
  }, [phase]);

  const answer = useCallback(
    (choice: number) => {
      if (phase !== 'answer' || answered.current) return;
      answered.current = true;
      const rtMs = performance.now() - openedAt.current;
      setPicked(choice);
      setPhase('done');
      onAnswer(choice === trial.correctIndex, rtMs);
    },
    [phase, trial.correctIndex, onAnswer],
  );

  useEffect(() => {
    if (phase !== 'answer') return;
    const onKey = (e: KeyboardEvent) => {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= trial.options.length) answer(n - 1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, answer, trial.options.length]);

  return (
    <div>
      <TrialHeader index={index} total={total} />

      {phase === 'memorize' && (
        <div>
          <MemorizeBar ms={trial.memorizeMs} onDone={() => setPhase('ops')} />
          <div className="mt-5 rounded-2xl border border-line bg-surface px-5 py-10">
            <TokenRowView row={trial.initial} />
          </div>
          <p className="mx-auto mt-4 max-w-sm text-center text-sm text-balance text-muted">
            {t.memorizeHint}
          </p>
        </div>
      )}

      {phase === 'ops' && (
        <Veil>
          <div className="flex flex-col items-center gap-8">
            <GhostRowView slots={trial.initial.length} />
            <div className="flex min-h-[110px] flex-col items-center justify-center gap-4">
              <p className="font-mono text-[11px] tracking-widest text-cobalt uppercase">
                {t.step} {opIndex + 1}/{trial.ops.length}
              </p>
              <OpLine key={opIndex} text={opText(trial.ops[opIndex])} />
              <div className="flex gap-1.5" aria-hidden="true">
                {trial.ops.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1.5 w-1.5 rounded-full ${i <= opIndex ? 'bg-cobalt' : 'bg-line'}`}
                  />
                ))}
              </div>
            </div>
          </div>
        </Veil>
      )}

      {(phase === 'answer' || phase === 'done') && (
        <div>
          <h2 className="text-center font-display text-lg font-600">{t.question}</h2>
          <p className="mt-1 text-center text-sm text-muted">{t.questionSub}</p>
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {trial.options.map((row, i) => (
              <OptionCard
                key={i}
                label={String(i + 1)}
                selected={picked === i}
                disabled={phase === 'done'}
                onClick={() => answer(i)}
              >
                <div className="w-full overflow-x-auto py-2">
                  <TokenRowView row={row} size="sm" />
                </div>
              </OptionCard>
            ))}
          </div>
          <p className="mt-4 text-center font-mono text-[11px] text-muted">{t.keyHint}</p>
        </div>
      )}
    </div>
  );
}

function WorkspaceRunner({ seed, onComplete }: ModuleRunnerProps) {
  const trials = useMemo(() => generateTrials(createRng(seed)), [seed]);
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
  baselineRtMs: 7000,
  Component: WorkspaceRunner,
};
