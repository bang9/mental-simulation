import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { useTheme } from '../../state/theme';

/**
 * The landing hero's "inner workspace": a wireframe unit cube tumbling slowly,
 * a cobalt marker orbiting one of its corners, and a few faint satellite cells
 * drifting around it. Flat basic materials only — no lights, no tone mapping —
 * so the scene reads as a clean lab diagram on `bg-paper` in both themes.
 *
 * Decorative: the canvas is aria-hidden and never takes pointer events.
 */

interface Palette {
  /** Cube and satellite wireframe colour. */
  edge: string;
  edgeOpacity: number;
  satelliteOpacity: number;
  faceOpacity: number;
  cobalt: string;
  red: string;
  yellow: string;
}

const LIGHT: Palette = {
  edge: '#171a21',
  edgeOpacity: 0.42,
  satelliteOpacity: 0.2,
  faceOpacity: 0.16,
  cobalt: '#2545d9',
  red: '#dd3d3d',
  yellow: '#eaab00',
};

const DARK: Palette = {
  edge: '#eceff5',
  edgeOpacity: 0.4,
  satelliteOpacity: 0.18,
  faceOpacity: 0.22,
  cobalt: '#6c84ff',
  red: '#f16a6a',
  yellow: '#f2c53d',
};

const BASE_ROT_X = 0.46;
const BASE_ROT_Y = 0.64;
/** Radius of the marker's little orbit around the cube corner. */
const ORBIT_R = 0.13;

const SATELLITES = [
  { position: [-1.62, 0.92, -0.7], size: 0.2, spin: 0.19, bob: 0.1, phase: 0.0 },
  { position: [1.58, -0.86, -0.4], size: 0.13, spin: -0.26, bob: 0.07, phase: 1.9 },
  { position: [1.18, 1.18, 0.45], size: 0.1, spin: 0.31, bob: 0.06, phase: 3.5 },
] as const;

/** Shared box + edge geometry for the cube and every satellite. */
function useCubeGeometry() {
  const geo = useMemo(() => {
    const box = new THREE.BoxGeometry(1, 1, 1);
    return { box, edges: new THREE.EdgesGeometry(box) };
  }, []);
  useEffect(() => {
    const { box, edges } = geo;
    return () => {
      box.dispose();
      edges.dispose();
    };
  }, [geo]);
  return geo;
}

function Satellite({
  config,
  edges,
  palette,
  animate,
}: {
  config: (typeof SATELLITES)[number];
  edges: THREE.EdgesGeometry;
  palette: Palette;
  animate: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const t = useRef(0);

  useFrame((_, delta) => {
    if (!animate || !ref.current) return;
    t.current += Math.min(delta, 0.05);
    const time = t.current;
    ref.current.rotation.y = config.phase + time * config.spin;
    ref.current.rotation.x = config.phase * 0.5 + time * config.spin * 0.6;
    ref.current.position.y = config.position[1] + Math.sin(time * 0.42 + config.phase) * config.bob;
  });

  return (
    <group
      ref={ref}
      position={[config.position[0], config.position[1], config.position[2]]}
      rotation={[config.phase * 0.5, config.phase, 0]}
      scale={config.size}
    >
      <lineSegments geometry={edges}>
        <lineBasicMaterial
          color={palette.edge}
          transparent
          opacity={palette.satelliteOpacity}
          depthWrite={false}
        />
      </lineSegments>
    </group>
  );
}

/** Three inset squares standing in for the test cube's coloured faces. */
function CubeFaces({ palette }: { palette: Palette }) {
  const faces = [
    { color: palette.cobalt, position: [0, 0, 0.501], rotation: [0, 0, 0] },
    { color: palette.red, position: [0, 0.501, 0], rotation: [-Math.PI / 2, 0, 0] },
    { color: palette.yellow, position: [0.501, 0, 0], rotation: [0, Math.PI / 2, 0] },
  ] as const;
  return (
    <>
      {faces.map((f) => (
        <mesh
          key={f.color}
          position={[f.position[0], f.position[1], f.position[2]]}
          rotation={[f.rotation[0], f.rotation[1], f.rotation[2]]}
        >
          <planeGeometry args={[0.62, 0.62]} />
          <meshBasicMaterial
            color={f.color}
            transparent
            opacity={palette.faceOpacity}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      ))}
    </>
  );
}

function Workspace({ palette, animate }: { palette: Palette; animate: boolean }) {
  const { box, edges } = useCubeGeometry();
  const tumble = useRef<THREE.Group>(null);
  const marker = useRef<THREE.Mesh>(null);
  const elapsed = useRef(0);
  const { viewport, size } = useThree();

  // Wide viewports get the cube pushed right of the headline column;
  // narrow ones drop it below the text instead.
  const wide = size.width / size.height > 1.15;
  const position: [number, number, number] = wide
    ? [viewport.width * 0.2, 0.04, 0]
    : [0, -1.12, 0];
  const scale = wide ? 1.2 : 0.86;

  useFrame((_, delta) => {
    if (!animate) return;
    elapsed.current += Math.min(delta, 0.05);
    const t = elapsed.current;
    if (tumble.current) {
      tumble.current.rotation.y = BASE_ROT_Y + t * 0.13;
      tumble.current.rotation.x = BASE_ROT_X + Math.sin(t * 0.17) * 0.15;
      tumble.current.rotation.z = Math.sin(t * 0.11) * 0.05;
    }
    if (marker.current) {
      const a = t * 0.55;
      marker.current.position.set(Math.cos(a) * ORBIT_R, Math.sin(a) * ORBIT_R, 0);
    }
  });

  return (
    <group position={position} scale={scale}>
      {/* Hairline ring on the floor — grounds the cube without a heavy shadow. */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.32, 0]}>
        <ringGeometry args={[1.24, 1.253, 72]} />
        <meshBasicMaterial
          color={palette.edge}
          transparent
          opacity={palette.edgeOpacity * 0.3}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      <group ref={tumble} rotation={[BASE_ROT_X, BASE_ROT_Y, 0]}>
        <lineSegments geometry={edges}>
          <lineBasicMaterial color={palette.edge} transparent opacity={palette.edgeOpacity} />
        </lineSegments>

        <mesh geometry={box}>
          <meshBasicMaterial
            color={palette.edge}
            transparent
            opacity={palette.faceOpacity * 0.22}
            depthWrite={false}
          />
        </mesh>

        <CubeFaces palette={palette} />

        {/* Marker: a cobalt bead riding a small orbit pinned to one corner. */}
        <group position={[0.5, 0.5, 0.5]} rotation={[-0.85, 0.6, 0]}>
          <mesh>
            <ringGeometry args={[ORBIT_R - 0.005, ORBIT_R + 0.005, 48]} />
            <meshBasicMaterial
              color={palette.cobalt}
              transparent
              opacity={0.35}
              side={THREE.DoubleSide}
              depthWrite={false}
            />
          </mesh>
          <mesh ref={marker} position={[ORBIT_R, 0, 0]}>
            <sphereGeometry args={[0.055, 20, 20]} />
            <meshBasicMaterial color={palette.cobalt} />
          </mesh>
        </group>
      </group>

      {SATELLITES.map((config) => (
        <Satellite
          key={config.phase}
          config={config}
          edges={edges}
          palette={palette}
          animate={animate}
        />
      ))}
    </group>
  );
}

export function HeroScene() {
  const { theme } = useTheme();
  const palette = theme === 'dark' ? DARK : LIGHT;

  const [reduced, setReduced] = useState(false);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => setReduced(mq.matches);
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const sync = () => setVisible(!document.hidden);
    sync();
    document.addEventListener('visibilitychange', sync);
    return () => document.removeEventListener('visibilitychange', sync);
  }, []);

  // Reduced motion or a backgrounded tab: render one still frame and stop.
  const animate = !reduced && visible;

  return (
    <Canvas
      aria-hidden="true"
      flat
      dpr={[1, 1.5]}
      frameloop={animate ? 'always' : 'demand'}
      camera={{ position: [0, 0.3, 4.6], fov: 34 }}
      gl={{ antialias: true, alpha: true }}
      style={{ pointerEvents: 'none' }}
    >
      <Workspace palette={palette} animate={animate} />
    </Canvas>
  );
}
