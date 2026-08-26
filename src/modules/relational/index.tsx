import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FeedbackFlash, MemorizeBar, OptionCard, TrialHeader, Veil } from '../../components/ui/trial';
import { useT } from '../../i18n';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import { RELATIONAL_COPY } from './copy';
import type { Seg } from './copy';
import { RELATIONAL_TRIAL_COUNT, generateTrials } from './generate';
import type { DimensionId, RelationalTrial, Statement } from './generate';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const FEEDBACK_MS = 600;
const STAGGER_MS = 70;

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
        return <span key={i}>{seg.text}</span>;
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

/** Reveals list items one at a time; the global reduced-motion rule flattens it. */
function useStagger(count: number): number {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    setShown(0);
    const timers = Array.from({ length: count }, (_, i) =>
      window.setTimeout(() => setShown((v) => Math.max(v, i + 1)), i * STAGGER_MS),
    );
    return () => timers.forEach((id) => window.clearTimeout(id));
  }, [count]);
  return shown;
}

function StatementList({ statements }: { statements: Statement[] }) {
  const copy = useT(RELATIONAL_COPY);
  const shown = useStagger(statements.length);
  return (
    <ul className="space-y-2.5">
      {statements.map((s, i) => (
        <li
          key={i}
          className={`flex items-start gap-3 rounded-xl border border-line bg-surface px-4 py-3 transition-all duration-300 ${
            i < shown ? 'translate-y-0 opacity-100' : 'translate-y-1 opacity-0'
          }`}
        >
          <span className="mt-0.5 shrink-0 rounded-md bg-paper px-1.5 py-0.5 font-mono text-[11px] text-muted">
            {i + 1}
          </span>
          <p className="text-[15px] leading-relaxed text-muted">
            <Segments segs={copy.sentence(s)} />
          </p>
        </li>
      ))}
    </ul>
  );
}

function RelationalRunner({ seed, onComplete }: ModuleRunnerProps) {
  const copy = useT(RELATIONAL_COPY);
  const trials = useMemo(() => generateTrials(seed), [seed]);

  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'memorize' | 'answer'>('memorize');
  const [picked, setPicked] = useState<number | null>(null);
  const [flash, setFlash] = useState<'correct' | 'wrong' | null>(null);

  const startedAt = useRef(0);
  const results = useRef<TrialOutcome[]>([]);
  const finished = useRef(false);
  const advanceTimer = useRef(0);

  const trial: RelationalTrial = trials[index];

  // The clock starts the frame the question and options are on screen.
  useEffect(() => {
    if (phase === 'answer') startedAt.current = performance.now();
  }, [phase, index]);

  useEffect(() => () => window.clearTimeout(advanceTimer.current), []);

  const answer = useCallback(
    (nameIndex: number) => {
      if (picked !== null) return;
      const rtMs = performance.now() - startedAt.current;
      const correct = nameIndex === trial.answer;
      results.current.push({ correct, rtMs, difficulty: trial.difficulty });
      setPicked(nameIndex);
      setFlash(correct ? 'correct' : 'wrong');

      advanceTimer.current = window.setTimeout(() => {
        setFlash(null);
        if (index + 1 >= trials.length) {
          if (finished.current) return;
          finished.current = true;
          onComplete({ axis: 'relational', trials: results.current });
          return;
        }
        setIndex(index + 1);
        setPhase('memorize');
        setPicked(null);
      }, FEEDBACK_MS);
    },
    [index, onComplete, picked, trial, trials.length],
  );

  const optionGrid =
    trial.options.length === 3
      ? 'grid grid-cols-3 gap-3'
      : 'grid grid-cols-2 gap-3 sm:grid-cols-4';

  return (
    <div>
      <FeedbackFlash state={flash} />
      <TrialHeader index={index} total={trials.length} />

      <div key={index}>
        <div className="mb-5">
          <CompareChip dim={trial.dim} />
        </div>

        {phase === 'memorize' ? (
          <div className="space-y-5">
            <MemorizeBar ms={trial.memorizeMs} onDone={() => setPhase('answer')} />
            <StatementList statements={trial.statements} />
            <p className="text-sm text-muted">{copy.memorizeHint}</p>
          </div>
        ) : (
          <div className="space-y-6">
            <Veil>
              <p className="text-center font-display text-2xl font-700 tracking-tight text-balance sm:text-3xl">
                {copy.question(trial.dim, trial.rank)}
              </p>
              <p className="mt-3 text-center text-sm text-muted">{copy.answerHint}</p>
            </Veil>

            <div>
              <p className="mb-3 font-mono text-[11px] tracking-widest text-muted uppercase">
                {copy.optionsLabel}
              </p>
              <div className={optionGrid}>
                {trial.options.map((nameIndex, i) => (
                  <OptionCard
                    key={nameIndex}
                    label={OPTION_LABELS[i]}
                    selected={picked === nameIndex}
                    disabled={picked !== null}
                    onClick={() => answer(nameIndex)}
                  >
                    <span className="py-4 font-display text-xl font-600">
                      {copy.names[nameIndex]}
                    </span>
                  </OptionCard>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export const relationalModule: ModuleDef = {
  id: 'relational',
  trialCount: RELATIONAL_TRIAL_COUNT,
  baselineRtMs: 7000,
  Component: RelationalRunner,
};
