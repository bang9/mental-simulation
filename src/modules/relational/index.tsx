import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FeedbackFlash, OptionCard, ProblemPanel, TrialHeader } from '../../components/ui/trial';
import { useT } from '../../i18n';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import { RELATIONAL_COPY } from './copy';
import type { Seg } from './copy';
import { RELATIONAL_TRIAL_COUNT, generatePracticeTrial, generateTrials } from './generate';
import type { DimensionId, RelationalTrial, Statement } from './generate';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const FEEDBACK_MS = 700;

/**
 * Scored trials auto-advance on a timer; the ungraded warm-up waits for the
 * button instead, so nobody is rushed through the one explanation they get.
 */
type ViewMode =
  | { kind: 'scored'; index: number; total: number; onAnswer: (outcome: TrialOutcome) => void }
  | { kind: 'practice'; onDone: () => void };

/** One dot colour per comparison, so the frame of reference is felt, not just read. */
const DIM_DOT: Record<DimensionId, string> = {
  height: 'bg-cobalt',
  speed: 'bg-cube-yellow',
  age: 'bg-cube-red',
};

function Segments({ segs }: { segs: Seg[] }) {
  return (
    <>
      {segs.map((seg, i) => {
        if (seg.kind === 'name') {
          return (
            <span key={i} className="font-display font-600 text-ink">
              {seg.text}
            </span>
          );
        }
        if (seg.kind === 'rel') {
          return (
            <span key={i} className="font-600 text-cobalt">
              {seg.text}
            </span>
          );
        }
        return (
          <span key={i} className="text-muted">
            {seg.text}
          </span>
        );
      })}
    </>
  );
}

function CompareChip({ dim }: { dim: DimensionId }) {
  const copy = useT(RELATIONAL_COPY);
  return (
    <div className="inline-flex items-center gap-2.5 rounded-lg border border-line bg-surface px-3 py-1.5">
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${DIM_DOT[dim]}`} />
      <span className="font-mono text-[11px] tracking-widest text-muted uppercase">
        {copy.compareLabel}
      </span>
      <span className="font-display text-sm font-600">{copy.dimLabel[dim]}</span>
    </div>
  );
}

/**
 * Every statement at once, readable for the whole trial. No staggered entrance:
 * revealing consecutive information one line at a time would put the earlier lines
 * into memory instead of on screen, which is the thing this module no longer tests.
 * The decoy sits in here looking exactly like the rest — spotting that it is
 * off-dimension is part of the work.
 */
function StatementPanel({ statements }: { statements: Statement[] }) {
  const copy = useT(RELATIONAL_COPY);
  return (
    <ProblemPanel eyebrow={copy.panelLabel}>
      <ul className="space-y-2.5">
        {statements.map((s, i) => (
          <li key={i} className="flex items-start gap-3">
            <span className="mt-0.5 shrink-0 rounded-md bg-paper px-1.5 py-0.5 font-mono text-[11px] text-muted">
              {i + 1}
            </span>
            <p className="text-[15px] leading-relaxed text-ink">
              <Segments segs={copy.sentence(s)} />
            </p>
          </li>
        ))}
      </ul>
      <p className="-mx-5 mt-5 border-t border-line px-5 pt-3 text-xs text-muted">{copy.hint}</p>
    </ProblemPanel>
  );
}

/**
 * The warm-up payoff: the chain the statements actually add up to, most → least,
 * with the asked-about person marked. Makes "combine them into one order" literal.
 */
function OrderChain({ order, answer }: { order: number[]; answer: number }) {
  const copy = useT(RELATIONAL_COPY);
  return (
    <ol className="flex flex-wrap items-center gap-2">
      {order.map((nameIndex, i) => (
        <li key={nameIndex} className="flex items-center gap-2">
          {i > 0 && (
            <span aria-hidden="true" className="font-mono text-sm text-muted">
              &gt;
            </span>
          )}
          <span
            className={`rounded-lg px-3 py-1.5 font-display text-lg font-600 ${
              nameIndex === answer ? 'bg-cobalt text-white' : 'bg-paper text-ink'
            }`}
          >
            {copy.names[nameIndex]}
          </span>
        </li>
      ))}
    </ol>
  );
}

function RelationalTrialView({ trial, mode }: { trial: RelationalTrial; mode: ViewMode }) {
  const copy = useT(RELATIONAL_COPY);
  const [picked, setPicked] = useState<number | null>(null);
  const startedAt = useRef(0);

  // Statements, question and options all land on the first frame, so that is where
  // the clock starts. This component is remounted per trial.
  useEffect(() => {
    startedAt.current = performance.now();
  }, []);

  const answer = useCallback(
    (nameIndex: number) => {
      if (picked !== null) return;
      const rtMs = Math.round(performance.now() - startedAt.current);
      setPicked(nameIndex);
      // The warm-up reports nothing: no outcome, no response time.
      if (mode.kind === 'scored') {
        mode.onAnswer({ correct: nameIndex === trial.answer, rtMs, difficulty: trial.difficulty });
      }
    },
    [mode, picked, trial.answer, trial.difficulty],
  );

  const answered = picked !== null;
  const optionGrid =
    trial.options.length === 3 ? 'grid grid-cols-3 gap-3' : 'grid grid-cols-2 gap-3 sm:grid-cols-4';

  return (
    <div>
      {mode.kind === 'scored' ? (
        <TrialHeader index={mode.index} total={mode.total} />
      ) : (
        <div className="mb-4">
          <p className="font-mono text-xs tracking-widest text-cobalt uppercase">{copy.practice}</p>
          <p className="mt-2 text-sm text-muted">{copy.practiceLead}</p>
        </div>
      )}

      <div className="mb-4">
        <CompareChip dim={trial.dim} />
      </div>

      <div className="space-y-5">
        <StatementPanel statements={trial.statements} />

        <p className="text-center font-display text-2xl font-700 tracking-tight text-balance sm:text-3xl">
          {copy.question(trial.dim, trial.rank)}
        </p>

        <div>
          <p className="mb-3 font-mono text-[11px] tracking-widest text-muted uppercase">
            {copy.optionsLabel}
          </p>
          <div className={optionGrid}>
            {trial.options.map((nameIndex, i) => {
              const ring = !answered
                ? ''
                : nameIndex === trial.answer
                  ? 'ring-2 ring-good ring-offset-2 ring-offset-paper'
                  : picked === nameIndex
                    ? 'ring-2 ring-cube-red ring-offset-2 ring-offset-paper'
                    : '';
              return (
                <div key={nameIndex} className={`grid rounded-xl ${ring}`}>
                  <OptionCard
                    label={OPTION_LABELS[i]}
                    selected={picked === nameIndex}
                    disabled={answered}
                    onClick={() => answer(nameIndex)}
                  >
                    <span className="py-4 font-display text-xl font-600">
                      {copy.names[nameIndex]}
                    </span>
                  </OptionCard>
                </div>
              );
            })}
          </div>
        </div>

        {answered && mode.kind === 'practice' && (
          <div className="rounded-2xl border border-line bg-cobalt-soft px-5 py-4">
            <p className="font-mono text-[11px] tracking-widest text-muted uppercase">
              {copy.orderLabel}
            </p>
            <div className="mt-3">
              <OrderChain order={trial.order} answer={trial.answer} />
            </div>
            <p className="mt-4 text-[15px] leading-relaxed">{copy.practiceWhy(trial.dim)}</p>
            <button
              onClick={mode.onDone}
              className="mt-4 rounded-xl bg-cobalt px-5 py-2.5 font-display font-600 text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              {copy.startReal}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function RelationalRunner({ seed, onComplete }: ModuleRunnerProps) {
  const trials = useMemo(() => generateTrials(seed), [seed]);
  const practice = useMemo(() => generatePracticeTrial(seed), [seed]);
  const [warmedUp, setWarmedUp] = useState(false);
  const [index, setIndex] = useState(0);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);
  const collected = useRef<TrialOutcome[]>([]);
  const finished = useRef(false);
  const advanceTimer = useRef(0);

  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  const handleAnswer = useCallback(
    (outcome: TrialOutcome) => {
      if (finished.current) return;
      collected.current = [...collected.current, outcome];
      setFlash(outcome.correct ? 'correct' : 'wrong');
      advanceTimer.current = window.setTimeout(() => {
        setFlash(null);
        if (collected.current.length >= trials.length) {
          if (finished.current) return;
          finished.current = true;
          onComplete({ axis: 'relational', trials: collected.current });
          return;
        }
        setIndex((i) => i + 1);
      }, FEEDBACK_MS);
    },
    [onComplete, trials.length],
  );

  const startReal = useCallback(() => setWarmedUp(true), []);

  // The warm-up is never scored and never lands in `collected`.
  if (!warmedUp) {
    return (
      <RelationalTrialView
        key="practice"
        trial={practice}
        mode={{ kind: 'practice', onDone: startReal }}
      />
    );
  }

  const trial = trials[index];
  if (!trial) return null;

  return (
    <div>
      <FeedbackFlash state={flash} />
      <RelationalTrialView
        key={index}
        trial={trial}
        mode={{ kind: 'scored', index, total: trials.length, onAnswer: handleAnswer }}
      />
    </div>
  );
}

export const relationalModule: ModuleDef = {
  id: 'relational',
  trialCount: RELATIONAL_TRIAL_COUNT,
  baselineRtMs: 10000,
  Component: RelationalRunner,
};
