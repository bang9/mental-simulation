import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows } from '@react-three/drei';
import { BoxGeometry, EdgesGeometry } from 'three';
import type { Group } from 'three';
import { useTheme } from '../../state/theme';
import { orientCells } from '../../lib/orientation';
import type { Mat3, Vec3 } from '../../lib/orientation';

// The orientation maths lives in `src/lib/orientation.ts` so trial generation
// stays importable without React or three.js; re-exported here for convenience.
export { IDENTITY, applyMat, multiplyMat, orientCells } from '../../lib/orientation';
export type { Mat3, Vec3 } from '../../lib/orientation';

/* ------------------------------------------------------------------ *
 * Rendering
 * ------------------------------------------------------------------ */

/** Slightly shrunk cells so the seams between cubes stay readable. */
const CELL = 0.94;
const CELL_GEOMETRY = new BoxGeometry(CELL, CELL, CELL);
const EDGE_GEOMETRY = new EdgesGeometry(CELL_GEOMETRY);

interface Palette {
  cell: string;
  marker: string;
  edge: string;
  edgeOpacity: number;
  shadow: number;
  ambient: number;
  key: number;
}

/**
 * Cobalt marker + near-white cells on paper; a touch dimmer on dark.
 * Marker hexes mirror the `--c-cobalt` token per theme (light #2545D9 / dark #6C84FF).
 */
const PALETTES: Record<'light' | 'dark', Palette> = {
  light: {
    cell: '#FAFBFD',
    marker: '#2545D9',
    edge: '#171A21',
    edgeOpacity: 0.82,
    shadow: 0.3,
    ambient: 0.72,
    key: 1.05,
  },
  dark: {
    cell: '#C9CFDB',
    marker: '#6C84FF',
    edge: '#171A21',
    edgeOpacity: 0.7,
    shadow: 0.42,
    ambient: 0.86,
    key: 0.95,
  },
};

export interface PolycubeProps {
  /** Base cell coordinates, treated as unit-cube centres on the integer lattice. */
  cells: readonly Vec3[];
  /** Index into `cells` of the single cobalt marker cell. */
  markerIndex: number;
  /** Integer world-axis rotation to display the object under. */
  orientation: Mat3;
  /** Gentle ±12° sway around Y — depth cue for the memorize view only. */
  oscillate?: boolean;
  /** Soft contact shadow under the object. */
  shadow?: boolean;
}

/** The object itself. Renders inside an existing `<Canvas>`. */
export function Polycube({
  cells,
  markerIndex,
  orientation,
  oscillate = false,
  shadow = false,
}: PolycubeProps) {
  const { theme } = useTheme();
  const palette = PALETTES[theme];
  const swayRef = useRef<Group>(null);
  const invalidate = useThree((s) => s.invalidate);

  const { positions, floorY } = useMemo(() => {
    const oriented = orientCells(cells, orientation);
    const min: Vec3 = [Infinity, Infinity, Infinity];
    const max: Vec3 = [-Infinity, -Infinity, -Infinity];
    for (const c of oriented) {
      for (let i = 0; i < 3; i++) {
        if (c[i] < min[i]) min[i] = c[i];
        if (c[i] > max[i]) max[i] = c[i];
      }
    }
    const mid: Vec3 = [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2];
    return {
      positions: oriented.map((c): Vec3 => [c[0] - mid[0], c[1] - mid[1], c[2] - mid[2]]),
      floorY: -((max[1] - min[1]) / 2) - 0.62,
    };
  }, [cells, orientation]);

  // Static views run on `frameloop="demand"`; nudge them when anything visual changes.
  useEffect(() => {
    invalidate();
  }, [invalidate, positions, markerIndex, palette]);

  useFrame((state) => {
    const g = swayRef.current;
    if (!g) return;
    g.rotation.y = oscillate ? Math.sin(state.clock.elapsedTime * 0.62) * 0.209 : 0;
  });

  return (
    <>
      <group ref={swayRef}>
        {positions.map((p, i) => (
          <group key={i} position={p}>
            <mesh geometry={CELL_GEOMETRY}>
              <meshStandardMaterial
                color={i === markerIndex ? palette.marker : palette.cell}
                roughness={0.52}
                metalness={0.02}
              />
            </mesh>
            <lineSegments geometry={EDGE_GEOMETRY}>
              <lineBasicMaterial
                color={palette.edge}
                transparent
                opacity={palette.edgeOpacity}
              />
            </lineSegments>
          </group>
        ))}
      </group>
      {shadow ? (
        <ContactShadows
          position={[0, floorY, 0]}
          scale={7}
          blur={2.6}
          far={3}
          resolution={256}
          opacity={palette.shadow}
          color="#171A21"
        />
      ) : null}
    </>
  );
}

function usePrefersReducedMotion(): boolean {
  const query = '(prefers-reduced-motion: reduce)';
  const [reduced, setReduced] = useState(
    () => typeof window !== 'undefined' && window.matchMedia(query).matches,
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

export interface PolycubeViewProps extends PolycubeProps {
  className?: string;
  /** Accessible description of what the viewer is looking at. */
  label: string;
}

/**
 * Framed, self-contained view of a polycube: fixed three-quarter camera,
 * soft studio light, transparent background so the card shows through.
 * Every view shares one camera so sizes read identically across options.
 */
export function PolycubeView({ className, label, ...props }: PolycubeViewProps) {
  const { theme } = useTheme();
  const palette = PALETTES[theme];
  const reduced = usePrefersReducedMotion();
  const animate = Boolean(props.oscillate) && !reduced;

  return (
    <div className={`min-w-0 ${className ?? ''}`} role="img" aria-label={label}>
      <Canvas
        flat
        dpr={[1, 2]}
        frameloop={animate ? 'always' : 'demand'}
        camera={{ position: [4, 3.2, 6], fov: 34, near: 0.1, far: 60 }}
        gl={{ antialias: true, alpha: true }}
        style={{ width: '100%', height: '100%' }}
      >
        <ambientLight intensity={palette.ambient} />
        <directionalLight position={[5, 8, 6]} intensity={palette.key} />
        <directionalLight position={[-5, 2, -4]} intensity={0.32} />
        <Polycube {...props} oscillate={animate} />
      </Canvas>
    </div>
  );
}
