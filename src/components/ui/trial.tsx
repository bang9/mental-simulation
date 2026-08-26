import type { ReactNode } from 'react';
import { useT } from '../../i18n';
import type { Dict } from '../../i18n';

const T: Dict<{
  trial: string;
  given: string;
  correct: string;
  wrong: string;
}> = {
  en: {
    trial: 'Trial',
    given: 'The setup — stays on screen',
    correct: 'Correct',
    wrong: 'Missed',
  },
  ko: {
    trial: '문제',
    given: '주어진 것 — 계속 보여요',
    correct: '정답',
    wrong: '오답',
  },
};

/**
 * Always-visible problem panel. The spec stays on screen for the whole trial —
 * the only thing hidden is the evolving state in the participant's head.
 */
export function ProblemPanel({ children, eyebrow }: { children: ReactNode; eyebrow?: string }) {
  const t = useT(T);
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <p className="border-b border-line px-5 py-2.5 font-mono text-[11px] tracking-widest text-muted uppercase">
        {eyebrow ?? t.given}
      </p>
      <div className="px-5 py-6">{children}</div>
    </div>
  );
}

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
