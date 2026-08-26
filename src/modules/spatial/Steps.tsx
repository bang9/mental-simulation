import { useT } from '../../i18n';
import { SPATIAL_COPY } from './copy';
import type { OpId } from './geometry';
import { RotationDemo } from './RotationGlyph';

/**
 * The full instruction list, every step visible at once. Nothing here is ever
 * staggered or revealed over time: showing consecutive steps one at a time
 * would make the participant hold the earlier ones from memory, which is the
 * exact confound this module is built to avoid.
 */
export function StepList({ ops }: { ops: readonly OpId[] }) {
  const t = useT(SPATIAL_COPY);
  return (
    <div>
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <p className="text-sm text-muted">{t.stepsLead}</p>
        <span className="shrink-0 rounded-md bg-paper px-2 py-0.5 font-mono text-[11px] text-muted">
          {t.stepsLabel(ops.length)}
        </span>
      </div>
      <ol className="flex flex-col gap-3">
        {ops.map((op, i) => {
          const copy = t.ops[op];
          return (
            <li key={i} className="flex items-center gap-3 rounded-xl border border-line bg-paper/60 p-3">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-cobalt font-mono text-[11px] text-cobalt">
                {i + 1}
              </span>
              <RotationDemo op={op} labels={t.referenceFaces} delay={i * 240} />
              <div className="min-w-0 flex-1">
                <p className="font-display text-[0.95rem] font-600 leading-5 text-ink">
                  {copy.name}
                </p>
                <p className="mt-0.5 text-xs leading-5 text-muted">{copy.outcome}</p>
                <p className="mt-1.5 font-mono text-[11px] font-600 tracking-tight text-cobalt">
                  {copy.movement}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
