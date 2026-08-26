/* ------------------------------------------------------------------ *
 * Integer orientation maths.
 *
 * An orientation is a 3x3 integer rotation matrix in WORLD axes
 * (+X right, +Y up, +Z toward the camera). Cells are transformed in JS
 * and re-normalised, never by accumulating three.js rotations — the
 * assessment compares canonical cell layouts, so the transform has to be
 * exact and shared by both the renderer and the answer checker.
 *
 * Deliberately dependency-free: trial generation is pure integer
 * arithmetic and must be importable without pulling in React or three.js.
 * ------------------------------------------------------------------ */

export type Vec3 = [number, number, number];
/** Row-major 3x3 integer matrix. */
export type Mat3 = [Vec3, Vec3, Vec3];

export const IDENTITY: Mat3 = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** Matrix product `a · b` (apply b first, then a). */
export function multiplyMat(a: Mat3, b: Mat3): Mat3 {
  const out: Mat3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 3; c++) {
      out[r][c] = a[r][0] * b[0][c] + a[r][1] * b[1][c] + a[r][2] * b[2][c];
    }
  }
  return out;
}

export function applyMat(m: Mat3, v: Vec3): Vec3 {
  return [
    m[0][0] * v[0] + m[0][1] * v[1] + m[0][2] * v[2],
    m[1][0] * v[0] + m[1][1] * v[1] + m[1][2] * v[2],
    m[2][0] * v[0] + m[2][1] * v[1] + m[2][2] * v[2],
  ];
}

/**
 * Rotate every cell and translate the result so its minimum corner sits at
 * the origin. Cell order (and therefore the marker's index) is preserved,
 * which makes the output a canonical form: two orientations look identical
 * exactly when their normalised cell sets and marker cell match.
 */
export function orientCells(cells: readonly Vec3[], m: Mat3): Vec3[] {
  const moved = cells.map((c) => applyMat(m, c));
  const min: Vec3 = [Infinity, Infinity, Infinity];
  for (const c of moved) {
    for (let i = 0; i < 3; i++) if (c[i] < min[i]) min[i] = c[i];
  }
  return moved.map((c): Vec3 => [c[0] - min[0], c[1] - min[1], c[2] - min[2]]);
}
