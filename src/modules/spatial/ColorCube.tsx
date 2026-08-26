import { useEffect } from 'react';
import { Canvas, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { BoxGeometry, EdgesGeometry } from 'three';
import { useTheme } from '../../state/theme';
import type { CubeColor, CubeSpec, FaceId } from './geometry';

/* ------------------------------------------------------------------ *
 * The test cube: three named faces coloured, the other three left plain.
 *
 * It is a still life — the object never turns on screen, the participant
 * turns it in their head — so the canvas runs on `frameloop="demand"` and
 * only redraws when the theme or the spec changes.
 * ------------------------------------------------------------------ */

const SIZE = 2.4;
const CUBE_GEOMETRY = new BoxGeometry(SIZE, SIZE, SIZE);
const CUBE_EDGES = new EdgesGeometry(CUBE_GEOMETRY);

/** BoxGeometry material slots, in order: +X, -X, +Y, -Y, +Z, -Z. */
const FACE_SLOTS: (FaceId | null)[] = ['right', null, 'top', null, 'front', null];

interface Palette extends Record<CubeColor, string> {
  /** The three faces nobody specified — same near-neutral body as the polycube. */
  blank: string;
  edge: string;
  edgeOpacity: number;
  ambient: number;
  key: number;
  fill: number;
  shadow: number;
}

/** Hexes mirror the CSS colour tokens per theme, so cube and swatches match. */
const PALETTES: Record<'light' | 'dark', Palette> = {
  light: {
    red: '#DD3D3D',
    blue: '#2545D9',
    yellow: '#EAAB00',
    blank: '#FAFBFD',
    edge: '#171A21',
    edgeOpacity: 0.82,
    ambient: 0.58,
    key: 0.72,
    fill: 0.22,
    shadow: 0.3,
  },
  dark: {
    red: '#F16A6A',
    blue: '#6C84FF',
    yellow: '#F2C53D',
    blank: '#C9CFDB',
    edge: '#171A21',
    edgeOpacity: 0.7,
    ambient: 0.66,
    key: 0.68,
    fill: 0.2,
    shadow: 0.42,
  },
};

function Cube({ spec }: { spec: CubeSpec }) {
  const { theme } = useTheme();
  const palette = PALETTES[theme];
  const invalidate = useThree((s) => s.invalidate);

  useEffect(() => {
    invalidate();
  }, [invalidate, palette, spec]);

  return (
    <>
      <mesh geometry={CUBE_GEOMETRY}>
        {FACE_SLOTS.map((face, i) => (
          <meshStandardMaterial
            key={i}
            attach={`material-${i}`}
            color={face === null ? palette.blank : palette[spec[face]]}
            roughness={0.55}
            metalness={0.02}
          />
        ))}
      </mesh>
      <lineSegments geometry={CUBE_EDGES}>
        <lineBasicMaterial color={palette.edge} transparent opacity={palette.edgeOpacity} />
      </lineSegments>
      <ContactShadows
        position={[0, -SIZE / 2 - 0.55, 0]}
        scale={8}
        blur={2.6}
        far={3}
        resolution={256}
        opacity={palette.shadow}
        color="#171A21"
      />
    </>
  );
}

/**
 * Framed still of the cube from the front right, so top, front and right —
 * the three faces the spec names — are all visible at once. Same camera as
 * `PolycubeView`, so the two kinds of trial read at the same scale.
 */
export function ColorCubeView({
  spec,
  label,
  className,
}: {
  spec: CubeSpec;
  label: string;
  className?: string;
}) {
  const { theme } = useTheme();
  const palette = PALETTES[theme];
  return (
    <div className={`min-w-0 ${className ?? ''}`} role="img" aria-label={label}>
      <Canvas
        flat
        dpr={[1, 2]}
        frameloop="demand"
        camera={{ position: [4, 3.2, 6], fov: 34, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true }}
        style={{ width: '100%', height: '100%' }}
      >
        <ambientLight intensity={palette.ambient} />
        <directionalLight position={[5, 8, 6]} intensity={palette.key} />
        <directionalLight position={[-5, 2, -4]} intensity={palette.fill} />
        <Cube spec={spec} />
      </Canvas>
    </div>
  );
}
