import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useT } from '../../i18n';
import type { Dict } from '../../i18n';
import { createRng } from '../../lib/rng';
import type { ModuleDef, ModuleRunnerProps, TrialOutcome } from '../../lib/types';
import { ColorChip, Glyph, ShapeChip } from './Glyph';
import {
  BLOCK_LEN,
  COUNTDOWN_STEP_MS,
  GAP_MS,
  INTERSTITIAL_MS,
  MIN_RESPONSE_MS,
  STIMULUS_TIMEOUT_MS,
  TOTAL_TRIALS,
  buildTrials,
} from './generate';
import type { Side } from './generate';

interface Strings {
  briefTitle: string;
  briefBody: string;
  start: string;
  ready: string;
  rule: string;
  byColor: string;
  byShape: string;
  left: string;
  right: string;
  streak: string;
  switchTitle: string;
  switchBody: string;
  blockTag: (n: number) => string;
  done: string;
  red: string;
  cobalt: string;
  triangle: string;
  circle: string;
}

const T: Dict<Strings> = {
  en: {
    briefTitle: 'One rule, then another',
    briefBody:
      'A symbol appears in the middle. Send it left or right by the rule below — buttons or arrow keys, whichever is faster for you. Each symbol waits 2.5 seconds, then counts as a miss. Halfway through, the rule changes.',
    start: 'Start block 1',
    ready: 'Get ready',
    rule: 'Rule',
    byColor: 'Go by colour',
    byShape: 'Go by shape',
    left: 'Left',
    right: 'Right',
    streak: 'Streak',
    switchTitle: 'The rule changes now',
    switchBody: 'Colour stops deciding. Go by shape.',
    blockTag: (n) => `Block ${n} of 2`,
    done: 'Both blocks done',
    red: 'Red',
    cobalt: 'Cobalt',
    triangle: 'Triangle',
    circle: 'Circle',
  },
  ko: {
    briefTitle: '규칙 하나, 그다음 또 하나',
    briefBody:
      '가운데에 기호가 하나씩 나옵니다. 아래 규칙대로 왼쪽이나 오른쪽으로 보내세요. 버튼이든 방향키든 더 빠른 쪽으로요. 한 기호당 2.5초, 넘기면 오답입니다. 중간에 규칙이 한 번 바뀝니다.',
    start: '1블록 시작',
    ready: '준비',
    rule: '규칙',
    byColor: '색으로 판단',
    byShape: '모양으로 판단',
    left: '왼쪽',
    right: '오른쪽',
    streak: '연속',
    switchTitle: '지금부터 규칙이 바뀝니다',
    switchBody: '색은 이제 상관없어요. 모양으로 판단하세요.',
    blockTag: (n) => `${n}블록 / 2`,
    done: '두 블록 모두 끝',
    red: '빨강',
    cobalt: '코발트',
    triangle: '삼각형',
    circle: '원',
  },
};

type Phase = 'brief' | 'countdown' | 'stimulus' | 'gap' | 'interstitial' | 'done';
type Pulse = { side: Side | null; correct: boolean };

const EYEBROW = 'font-mono text-[11px] tracking-widest uppercase';

/** One `cue → side` line of the active rule. */
function RuleLine({ cue, side, arrow }: { cue: ReactNode; side: string; arrow: string }) {
  return (
    <span className="flex items-center gap-2">
      <span className="flex h-5 w-5 items-center justify-center">{cue}</span>
      <span aria-hidden="true" className="text-muted">
        →
      </span>
      <span className="font-display text-sm font-600">{side}</span>
      <kbd className="rounded border border-line bg-paper px-1 font-mono text-[11px] text-muted">
        {arrow}
      </kbd>
    </span>
  );
}

function RuleMapping({ block, t }: { block: 1 | 2; t: Strings }) {
  return (
    <div className="flex items-center gap-5">
      <RuleLine
        cue={block === 1 ? <ColorChip color="red" /> : <ShapeChip shape="triangle" />}
        side={t.left}
        arrow="←"
      />
      <RuleLine
        cue={block === 1 ? <ColorChip color="cobalt" /> : <ShapeChip shape="circle" />}
        side={t.right}
        arrow="→"
      />
    </div>
  );
}

/** Drains over the response window so the deadline is felt, not read. */
function DeadlineBar() {
  const [started, setStarted] = useState(false);
  useEffect(() => {
    const raf = requestAnimationFrame(() => setStarted(true));
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <div aria-hidden="true" className="absolute inset-x-px bottom-px h-1 overflow-hidden rounded-b-2xl">
      <div
        className="h-full bg-muted/40 transition-[width] ease-linear"
        style={{ width: started ? '0%' : '100%', transitionDuration: `${STIMULUS_TIMEOUT_MS}ms` }}
      />
    </div>
  );
}

function AnswerButton({
  side,
  label,
  arrow,
  live,
  pulse,
  onPick,
}: {
  side: Side;
  label: string;
  arrow: string;
  live: boolean;
  pulse: Pulse | null;
  onPick: (side: Side) => void;
}) {
  const hit = pulse !== null && pulse.side === side ? pulse : null;
  const tone = hit
    ? hit.correct
      ? 'border-good ring-4 ring-good/25 bg-surface'
      : 'border-cube-red ring-4 ring-cube-red/25 bg-surface'
    : live
      ? 'border-line bg-surface hover:border-cobalt hover:bg-cobalt-soft active:scale-[0.99]'
      : 'border-line bg-surface opacity-60';
  return (
    <button
      type="button"
      onClick={() => onPick(side)}
      disabled={!live}
      aria-label={label}
      className={`flex min-h-[64px] items-center justify-center gap-3 rounded-xl border font-display text-base font-600 transition-all ${tone} ${
        live ? 'cursor-pointer' : 'cursor-default'
      }`}
    >
      {side === 'left' ? (
        <>
          <span aria-hidden="true" className="font-mono text-xl text-muted">
            {arrow}
          </span>
          {label}
        </>
      ) : (
        <>
          {label}
          <span aria-hidden="true" className="font-mono text-xl text-muted">
            {arrow}
          </span>
        </>
      )}
    </button>
  );
}

function FlexibilityRunner({ seed, onComplete }: ModuleRunnerProps) {
  const t = useT(T);
  const trials = useMemo(() => buildTrials(createRng(seed)), [seed]);

  const [phase, setPhase] = useState<Phase>('brief');
  const [cursor, setCursor] = useState(0);
  const [tick, setTick] = useState(3);
  const [pulse, setPulse] = useState<Pulse | null>(null);
  const [streak, setStreak] = useState(0);

  const startedAt = useRef(0);
  const answered = useRef(false);
  const collected = useRef<TrialOutcome[]>([]);
  const finished = useRef(false);

  const trial = trials[Math.min(cursor, TOTAL_TRIALS - 1)];
  const block = trial.block;

  const submit = useCallback(
    (side: Side | null) => {
      if (answered.current) return;
      const current = trials[cursor];
      const timedOut = side === null;
      const rtMs = timedOut
        ? STIMULUS_TIMEOUT_MS
        : Math.round(performance.now() - startedAt.current);
      // Too fast to be a real answer — leave the trial live instead of recording it.
      if (!timedOut && rtMs < MIN_RESPONSE_MS) return;
      answered.current = true;
      const correct = !timedOut && side === current.answer;
      collected.current.push({ correct, rtMs, difficulty: current.difficulty });
      setStreak((s) => (correct ? s + 1 : 0));
      setPulse({ side, correct });
      setPhase('gap');
    },
    [cursor, trials],
  );

  // 3 · 2 · 1 before each block.
  useEffect(() => {
    if (phase !== 'countdown') return;
    // Hand off on the last tick, not after it, so no "0" frame is painted.
    const id = setTimeout(
      () => (tick <= 1 ? setPhase('stimulus') : setTick(tick - 1)),
      COUNTDOWN_STEP_MS,
    );
    return () => clearTimeout(id);
  }, [phase, tick]);

  // A stimulus is up: the clock starts here and stops on answer or timeout.
  useEffect(() => {
    if (phase !== 'stimulus') return;
    answered.current = false;
    startedAt.current = performance.now();
    const id = setTimeout(() => submit(null), STIMULUS_TIMEOUT_MS);
    return () => clearTimeout(id);
  }, [phase, cursor, submit]);

  // Blank gap, then the next stimulus / the rule switch / the end.
  useEffect(() => {
    if (phase !== 'gap') return;
    const id = setTimeout(() => {
      setPulse(null);
      const next = cursor + 1;
      if (next >= TOTAL_TRIALS) {
        setPhase('done');
        return;
      }
      setCursor(next);
      if (next === BLOCK_LEN) {
        setPhase('interstitial');
      } else {
        setPhase('stimulus');
      }
    }, GAP_MS);
    return () => clearTimeout(id);
  }, [phase, cursor]);

  useEffect(() => {
    if (phase !== 'interstitial') return;
    const id = setTimeout(() => {
      setTick(3);
      setPhase('countdown');
    }, INTERSTITIAL_MS);
    return () => clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== 'done' || finished.current) return;
    finished.current = true;
    onComplete({ axis: 'flexibility', trials: collected.current });
  }, [phase, onComplete]);

  useEffect(() => {
    if (phase !== 'stimulus') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      // A held key fires OS auto-repeat; only the initial press is an answer.
      if (e.repeat) return;
      e.preventDefault();
      submit(e.key === 'ArrowLeft' ? 'left' : 'right');
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [phase, submit]);

  if (phase === 'brief') {
    return (
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5 py-6 text-center">
        <p className={`${EYEBROW} text-cobalt`}>{t.blockTag(1)}</p>
        <h2 className="font-display text-2xl font-700 tracking-tight">{t.briefTitle}</h2>
        <p className="text-sm leading-relaxed text-muted">{t.briefBody}</p>
        <div className="w-full rounded-xl border border-line bg-surface px-4 py-4">
          <p className={`${EYEBROW} mb-3 text-cobalt`}>
            {t.rule} · {t.byColor}
          </p>
          <div className="flex justify-center">
            <RuleMapping block={1} t={t} />
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            setTick(3);
            setPhase('countdown');
          }}
          className="mt-1 rounded-xl bg-cobalt px-6 py-3 font-display font-600 text-white transition-transform hover:scale-[1.02] active:scale-[0.98]"
        >
          {t.start}
        </button>
      </div>
    );
  }

  if (phase === 'done') {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <p className="text-sm text-muted">{t.done}</p>
      </div>
    );
  }

  const frame =
    pulse === null
      ? 'border-line'
      : pulse.correct
        ? 'border-good ring-4 ring-good/20'
        : 'border-cube-red ring-4 ring-cube-red/20';
  const live = phase === 'stimulus';
  const glyphLabel = `${trial.stim.color === 'red' ? t.red : t.cobalt} ${
    trial.stim.shape === 'triangle' ? t.triangle : t.circle
  }`;

  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4">
      <div className="flex items-center justify-between gap-3">
        <p className={`${EYEBROW} text-muted`}>{t.blockTag(block)}</p>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2" aria-hidden="true">
            {[0, 1].map((b) => (
              <div key={b} className="flex gap-[3px]">
                {Array.from({ length: BLOCK_LEN }, (_, i) => {
                  const idx = b * BLOCK_LEN + i;
                  return (
                    <span
                      key={i}
                      className={`h-1 w-1.5 rounded-full ${
                        idx < cursor ? 'bg-cobalt' : idx === cursor ? 'bg-ink' : 'bg-line'
                      }`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
          <p
            aria-hidden={streak <= 1}
            className={`${EYEBROW} w-[84px] shrink-0 text-right text-good transition-opacity ${
              streak > 1 ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {t.streak} {streak}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 rounded-xl border border-line bg-surface px-4 py-3">
        <p className={`${EYEBROW} text-cobalt`}>
          {t.rule} · {block === 1 ? t.byColor : t.byShape}
        </p>
        <RuleMapping block={block} t={t} />
      </div>

      <div
        className={`relative flex h-[280px] items-center justify-center rounded-2xl border bg-surface transition-all duration-150 sm:h-[320px] ${frame}`}
      >
        {phase === 'countdown' ? (
          <div className="flex flex-col items-center gap-2">
            <span className="font-display text-7xl font-700 tabular-nums">{tick}</span>
            <span className={`${EYEBROW} text-muted`}>{t.ready}</span>
          </div>
        ) : phase === 'stimulus' ? (
          <div key={cursor} className="flex flex-col items-center">
            <Glyph shape={trial.stim.shape} color={trial.stim.color} label={glyphLabel} />
            <DeadlineBar />
          </div>
        ) : null}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <AnswerButton
          side="left"
          label={t.left}
          arrow="←"
          live={live}
          pulse={pulse}
          onPick={submit}
        />
        <AnswerButton
          side="right"
          label={t.right}
          arrow="→"
          live={live}
          pulse={pulse}
          onPick={submit}
        />
      </div>

      {phase === 'interstitial' ? (
        <div
          role="status"
          className="fixed inset-0 z-40 flex flex-col items-center justify-center gap-4 bg-paper px-6 text-center"
        >
          <p className={`${EYEBROW} text-cube-red`}>{t.blockTag(2)}</p>
          <h2 className="font-display text-3xl font-700 tracking-tight sm:text-4xl">
            {t.switchTitle}
          </h2>
          <p className="max-w-sm text-muted">{t.switchBody}</p>
          <div className="mt-3 rounded-xl border border-line bg-surface px-5 py-4">
            <p className={`${EYEBROW} mb-3 text-cobalt`}>
              {t.rule} · {t.byShape}
            </p>
            <RuleMapping block={2} t={t} />
          </div>
        </div>
      ) : null}
    </div>
  );
}

export const flexibilityModule: ModuleDef = {
  id: 'flexibility',
  trialCount: TOTAL_TRIALS,
  baselineRtMs: 1100,
  Component: FlexibilityRunner,
};
