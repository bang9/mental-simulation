import { useEffect, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { prefersReducedMotion } from '../results/useReveal';
import { useT } from '../../i18n';
import type { Dict } from '../../i18n';

const T: Dict<{ trial: string; memorize: string; hidden: string; correct: string; wrong: string }> = {
  en: { trial: 'Trial', memorize: 'Memorize', hidden: 'From memory', correct: 'Correct', wrong: 'Missed' },
  ko: { trial: '문제', memorize: '외우세요', hidden: '기억으로 풀기', correct: '정답', wrong: '오답' },
};

export function TrialHeader({ index, total }: { index: number; total: number }) {
  const t = useT(T);
  return (
    <div className="mb-4 flex items-center justify-between">
      <p className="font-mono text-xs text-muted">
        {t.trial} {index + 1}/{total}
      </p>
      <div className="flex gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span
            key={i}
            className={`h-1 w-4 rounded-full ${i <= index ? 'bg-cobalt' : 'bg-line'}`}
          />
        ))}
      </div>
    </div>
  );
}

/** Discrete drops used for the reduced-motion countdown: 100 → 75 → 50 → 25 → 0. */
const REDUCED_STEPS = 4;

/**
 * Width and transition length for a countdown bar that empties over `ms`.
 *
 * Normally one CSS width transition does the work. Under `prefers-reduced-motion` the
 * global stylesheet collapses every transition to a single frame, which would leave the
 * bar sitting at 0% for the whole window — it reads as already expired. So in that case
 * we step the width down on a timer instead: still a timing cue, no continuous motion.
 *
 * Keep `ms` stable for the lifetime of one mount (remount with a key per step/trial).
 */
export function useCountdownWidth(ms: number): { width: string; transitionMs: number } {
  const [reduced] = useState(prefersReducedMotion);
  const [left, setLeft] = useState(1);

  useEffect(() => {
    if (reduced) {
      const timer = setInterval(() => {
        setLeft((v) => Math.max(0, v - 1 / REDUCED_STEPS));
      }, ms / REDUCED_STEPS);
      return () => clearInterval(timer);
    }
    // Start the transition on the next frame so the bar animates from full width.
    const raf = requestAnimationFrame(() => setLeft(0));
    return () => cancelAnimationFrame(raf);
  }, [ms, reduced]);

  return { width: `${Math.round(left * 100)}%`, transitionMs: reduced ? 0 : ms };
}

/**
 * Countdown bar for the memorize phase. Fires onDone once after `ms`.
 * Keep `ms` stable for the lifetime of one mount (remount per trial with a key).
 */
export function MemorizeBar({ ms, onDone }: { ms: number; onDone: () => void }) {
  const t = useT(T);
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const { width, transitionMs } = useCountdownWidth(ms);

  useEffect(() => {
    const timer = setTimeout(() => onDoneRef.current(), ms);
    return () => clearTimeout(timer);
  }, [ms]);

  return (
    <div className="flex items-center gap-3" role="timer" aria-label={t.memorize}>
      <span className="font-mono text-xs tracking-widest text-cobalt uppercase">{t.memorize}</span>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
        <div
          className="h-full rounded-full bg-cobalt transition-[width] ease-linear"
          style={{ width, transitionDuration: `${transitionMs}ms` }}
        />
      </div>
    </div>
  );
}

/** Panel shown while the stimulus is hidden and instructions play. */
export function Veil({ children }: { children: ReactNode }) {
  const t = useT(T);
  return (
    <div className="relative overflow-hidden rounded-2xl border border-line bg-surface">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.05]"
        style={{
          backgroundImage:
            'repeating-linear-gradient(-45deg, currentColor 0 1px, transparent 1px 9px)',
        }}
      />
      <p className="border-b border-line px-5 py-2.5 font-mono text-[11px] tracking-widest text-muted uppercase">
        {t.hidden}
      </p>
      <div className="relative px-5 py-8">{children}</div>
    </div>
  );
}

export function OptionCard({
  label,
  selected,
  onClick,
  children,
  disabled,
}: {
  label: string;
  selected?: boolean;
  onClick: () => void;
  children: ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      aria-pressed={selected}
      className={`group flex min-w-0 flex-col items-stretch gap-2 rounded-xl border p-3 text-left transition-all ${
        selected
          ? 'border-cobalt bg-cobalt-soft'
          : 'border-line bg-surface hover:border-muted/50'
      } ${disabled ? 'cursor-default opacity-60' : 'cursor-pointer'}`}
    >
      <span
        className={`self-start rounded-md px-1.5 py-0.5 font-mono text-[11px] ${
          selected ? 'bg-cobalt text-white' : 'bg-paper text-muted'
        }`}
      >
        {label}
      </span>
      {/* min-w-0: intrinsically sized children (a <canvas>) must not set the card's width. */}
      <div className="flex min-w-0 flex-1 items-center justify-center">{children}</div>
    </button>
  );
}

/** Brief correct/wrong flash between trials. */
export function FeedbackFlash({ state }: { state: 'correct' | 'wrong' | null }) {
  const t = useT(T);
  if (!state) return null;
  return (
    <div
      role="status"
      className={`fixed inset-x-0 top-14 z-30 mx-auto w-fit rounded-full px-4 py-1.5 font-display text-sm font-600 text-white ${
        state === 'correct' ? 'bg-good' : 'bg-cube-red'
      }`}
    >
      {state === 'correct' ? t.correct : t.wrong}
    </div>
  );
}
