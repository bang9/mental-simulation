import type { ScheduledTask } from './generate';

/** The cube triad plus green — one colour per task, stable by definition order. */
const TASK_COLORS = [
  { bar: 'bg-cobalt', chip: 'bg-cobalt text-white' },
  { bar: 'bg-cube-red', chip: 'bg-cube-red text-white' },
  { bar: 'bg-cube-yellow', chip: 'bg-cube-yellow text-ink' },
  { bar: 'bg-good', chip: 'bg-good text-white' },
] as const;

export function taskColor(index: number) {
  return TASK_COLORS[index % TASK_COLORS.length];
}

export function TaskChip({ name, index }: { name: string; index: number }) {
  return (
    <span
      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[11px] font-600 ${taskColor(index).chip}`}
    >
      {name}
    </span>
  );
}

/** Keep the marker chip inside the card at both ends of the axis. */
function chipShift(pct: number): string {
  if (pct <= 6) return 'translateX(0)';
  if (pct >= 94) return 'translateX(-100%)';
  return 'translateX(-50%)';
}

/**
 * The payoff after answering: the schedule actually drawn out, with the asked-about
 * moment marked. Tasks outside `highlight` fade back so the answer reads at a glance.
 */
export function Timeline({
  schedule,
  makespan,
  markTime,
  markLabel,
  highlight,
}: {
  schedule: ScheduledTask[];
  makespan: number;
  markTime: number;
  markLabel: string;
  highlight: string[] | null;
}) {
  const span = Math.max(makespan, 1);
  const pct = (v: number) => `${(v / span) * 100}%`;
  const markPct = (markTime / span) * 100;
  const ticks = Array.from({ length: span + 1 }, (_, i) => i);
  const labelEvery = span > 9 ? 2 : 1;

  return (
    <div className="relative pt-6 pl-7">
      {/* Marker line spans every row plus the axis. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-6 bottom-5 left-7 right-0"
      >
        <div className="absolute top-0 bottom-0 w-px bg-ink/40" style={{ left: pct(markTime) }} />
      </div>
      <div
        className="absolute top-0 left-7 right-0 h-5"
        aria-hidden="true"
      >
        <span
          className="absolute rounded bg-ink px-1.5 py-0.5 font-mono text-[10px] whitespace-nowrap text-paper"
          style={{ left: `${markPct}%`, transform: chipShift(markPct) }}
        >
          {markLabel}
        </span>
      </div>

      <div className="flex flex-col gap-1.5">
        {schedule.map((task) => {
          const dim = highlight !== null && !highlight.includes(task.name);
          return (
            <div key={task.name} className="flex items-center gap-2">
              <span className="-ml-7 w-5 font-mono text-xs text-muted">{task.name}</span>
              <div className="relative h-5 flex-1 rounded bg-paper">
                <div
                  className={`absolute inset-y-0 rounded ${taskColor(task.index).bar} ${
                    dim ? 'opacity-25' : ''
                  }`}
                  style={{ left: pct(task.start), width: pct(task.end - task.start) }}
                />
              </div>
            </div>
          );
        })}
      </div>

      {/* Integer time axis. */}
      <div className="relative mt-1.5 h-5">
        {ticks.map((t) => (
          <span key={t} className="absolute top-0" style={{ left: pct(t) }}>
            <span className="absolute top-0 h-1.5 w-px -translate-x-1/2 bg-line" />
            {t % labelEvery === 0 && (
              <span className="absolute top-2 -translate-x-1/2 font-mono text-[10px] text-muted">
                {t}
              </span>
            )}
          </span>
        ))}
      </div>
    </div>
  );
}
