import { OptionCard, ProblemPanel } from '../../components/ui/trial';
import { useT } from '../../i18n';
import { ColorCubeView } from './ColorCube';
import { SPATIAL_COPY } from './copy';
import type { CubeSpec } from './geometry';
import { FACE_IDS } from './geometry';
import { StepList } from './Steps';
import { CUBE_ANSWERS } from './trials';
import type { CubeAnswer, CubeTrial } from './trials';

const SWATCH: Record<CubeAnswer, string> = {
  red: 'bg-cube-red',
  blue: 'bg-cobalt',
  yellow: 'bg-cube-yellow',
  unknown: 'border border-dashed border-muted',
};

/** `Top = red · Front = blue · Right = yellow`, with a swatch on each pair. */
function SpecLine({ spec }: { spec: CubeSpec }) {
  const t = useT(SPATIAL_COPY);
  const plain = FACE_IDS.map(
    (face) => `${t.faceShort[face]} = ${t.colorNames[spec[face]]}`,
  ).join(' · ');
  return (
    <p
      aria-label={t.specAria(plain)}
      className="flex flex-wrap items-center gap-x-2 gap-y-1.5 font-mono text-[13px] text-ink"
    >
      {FACE_IDS.map((face, i) => (
        <span key={face} className="flex items-center gap-1.5">
          {i > 0 ? (
            <span aria-hidden="true" className="pr-1 text-muted">
              ·
            </span>
          ) : null}
          <span
            aria-hidden="true"
            className={`h-3 w-3 rounded-[3px] ${SWATCH[spec[face]]}`}
          />
          {t.faceShort[face]} = {t.colorNames[spec[face]]}
        </span>
      ))}
    </p>
  );
}

/**
 * Everything the trial gives you, in one panel that appears all at once:
 * the cube, the colour spec and every turn to apply. It stays put until the
 * answer is in — the only thing being held anywhere is the running state in
 * the participant's head.
 */
export function CubeProblem({ trial }: { trial: CubeTrial }) {
  const t = useT(SPATIAL_COPY);
  const colors = {
    top: t.colorNames[trial.spec.top],
    front: t.colorNames[trial.spec.front],
    right: t.colorNames[trial.spec.right],
  };
  return (
    <ProblemPanel>
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-7">
        <div className="sm:w-[42%] sm:shrink-0">
          <ColorCubeView
            className="h-[190px] w-full sm:h-[230px]"
            label={t.cubeAlt(colors)}
            spec={trial.spec}
          />
          <div className="mt-2">
            <SpecLine spec={trial.spec} />
            <p className="mt-1.5 text-xs text-muted">{t.unspecifiedNote}</p>
          </div>
        </div>
        <div className="min-w-0 flex-1 border-t border-line pt-5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-7">
          <StepList ops={trial.ops} />
        </div>
      </div>
    </ProblemPanel>
  );
}

const OPTION_LABELS = ['1', '2', '3', '4'];

export function CubeOptions({
  trial,
  picked,
  onPick,
}: {
  trial: CubeTrial;
  picked: number | null;
  onPick: (option: number) => void;
}) {
  const t = useT(SPATIAL_COPY);
  const answered = picked !== null;
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {CUBE_ANSWERS.map((answer, i) => {
        const ring = !answered
          ? ''
          : i === trial.correctIndex
            ? 'ring-2 ring-good ring-offset-2 ring-offset-paper'
            : picked === i
              ? 'ring-2 ring-cube-red ring-offset-2 ring-offset-paper'
              : '';
        return (
          <div key={answer} className={`grid rounded-xl ${ring}`}>
            <OptionCard
              label={OPTION_LABELS[i]}
              selected={picked === i}
              disabled={answered}
              onClick={() => onPick(i)}
            >
              <span className="flex w-full items-center gap-2.5 py-1">
                <span
                  aria-hidden="true"
                  className={`h-6 w-6 shrink-0 rounded-md ${SWATCH[answer]}`}
                />
                <span className="font-display text-sm font-600 text-ink">
                  {answer === 'unknown' ? t.unknownAnswer : t.colorNames[answer]}
                </span>
              </span>
            </OptionCard>
          </div>
        );
      })}
    </div>
  );
}
