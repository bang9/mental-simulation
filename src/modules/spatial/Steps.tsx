import { useT } from '../../i18n';
import { SPATIAL_COPY } from './copy';
import type { OpId } from './geometry';
import { RotationGlyph } from './RotationGlyph';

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
            <li key={i} className="flex items-center gap-3">
              <RotationGlyph op={op} />
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-cobalt font-mono text-[11px] text-cobalt">
                {i + 1}
              </span>
              <p className="text-[0.95rem] leading-6">
                <span className="font-display font-600 text-ink">{copy.name}</span>
                <span className="text-muted"> — {copy.outcome}</span>
              </p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
