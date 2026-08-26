import type { CSSProperties } from 'react';
import type { ReferenceFaceLabels } from './copy';
import type { OpId } from './geometry';

const CAMERA = 'rotateX(-24deg) rotateY(-32deg)';

/** CSS uses a downward-positive Y axis, so its X/Z signs differ from geometry.ts. */
const MOTION: Record<OpId, string> = {
  turnRight: 'rotateY(90deg)',
  turnLeft: 'rotateY(-90deg)',
  rollToward: 'rotateX(-90deg)',
  rollAway: 'rotateX(90deg)',
  clockwise: 'rotateZ(90deg)',
  counterclockwise: 'rotateZ(-90deg)',
};

const FACES = ['front', 'back', 'right', 'left', 'top', 'bottom'] as const;

type DemoStyle = CSSProperties & {
  '--rotation-demo-start': string;
  '--rotation-demo-end': string;
};

/**
 * A labelled reference cube that performs the instruction, then fades back to
 * its starting pose. It never uses the trial's colours, so it explains the
 * direction without revealing the state the participant has to simulate.
 */
export function RotationDemo({
  op,
  labels,
  delay = 0,
}: {
  op: OpId;
  labels: ReferenceFaceLabels;
  delay?: number;
}) {
  const style: DemoStyle = {
    '--rotation-demo-start': CAMERA,
    '--rotation-demo-end': `${CAMERA} ${MOTION[op]}`,
    animationDelay: `${delay}ms`,
  };

  return (
    <div className="rotation-demo-stage shrink-0" aria-hidden="true">
      <div className="rotation-demo-cube" style={style}>
        {FACES.map((face) => (
          <span key={face} className={`rotation-demo-face rotation-demo-face--${face}`}>
            {labels[face]}
          </span>
        ))}
      </div>
    </div>
  );
}
