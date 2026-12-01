// Track: a closed Catmull-Rom centreline resampled by arc length, with nearest-point queries, curvature and the
// lateral frame (normal) used by the walls, the racing line, checkpoints and positions.

export const TRACK_HALF = 5.6;          // half width of the drivable paper road (car width ~1.9, length 3.6)
export const WALL = TRACK_HALF + 0.45;  // where the kerb tabs stand (lateral distance from the centreline)
export const START_DISTANCE = 48;      // arc distance to the chequered line
export const CLOTH = { x0: 24, x1: 80 };

// control points (x, z) on the table, in driving order. The camera looks toward -z, so the start straight on the
// left runs UP the screen (the chase camera sits behind the cars there) under the start gantry.
const CTRL = [
  [-110, 32], [-114, 0], [-112, -32], [-100, -62], [-72, -74], [-44, -60], [-24, -32], [0, -20], [28, -36],
  [48, -64], [80, -72], [108, -56], [116, -24], [100, 4], [76, 16], [68, 40], [48, 60], [12, 62], [-24, 52], [-60, 60], [-92, 58],
];

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [0, 1].map((k) => 0.5 * ((2 * p1[k]) + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
}

export function buildTrack(step = 0.5) {
  const n = CTRL.length, dense = [];
  for (let i = 0; i < n; i++) {
    const p0 = CTRL[(i - 1 + n) % n], p1 = CTRL[i], p2 = CTRL[(i + 1) % n], p3 = CTRL[(i + 2) % n];
    for (let k = 0; k < 80; k++) dense.push(catmull(p0, p1, p2, p3, k / 80));
  }
  // arc length resample
  const cum = [0];
  for (let i = 1; i <= dense.length; i++) { const a = dense[i - 1], b = dense[i % dense.length]; cum.push(cum[i - 1] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const L = cum[cum.length - 1], N = Math.round(L / step), ds = L / N;
  const x = new Float32Array(N), z = new Float32Array(N), tx = new Float32Array(N), tz = new Float32Array(N), curv = new Float32Array(N);
  let j = 0;
  for (let i = 0; i < N; i++) {
    const s = i * ds;
    while (cum[j + 1] < s) j++;
    const a = dense[j], b = dense[(j + 1) % dense.length], f = (s - cum[j]) / (cum[j + 1] - cum[j] || 1);
    x[i] = a[0] + (b[0] - a[0]) * f; z[i] = a[1] + (b[1] - a[1]) * f;
  }
  for (let i = 0; i < N; i++) {
    const a = (i - 2 + N) % N, b = (i + 2) % N, dx = x[b] - x[a], dz = z[b] - z[a], l = Math.hypot(dx, dz) || 1;
    tx[i] = dx / l; tz[i] = dz / l;
  }
  for (let i = 0; i < N; i++) {   // signed curvature (heading change per unit), smoothed
    const a = (i - 4 + N) % N, b = (i + 4) % N;
    const h0 = Math.atan2(tx[a], tz[a]), h1 = Math.atan2(tx[b], tz[b]);
    curv[i] = Math.atan2(Math.sin(h1 - h0), Math.cos(h1 - h0)) / (8 * ds);
  }
  // normal n = (-tz, tx): with the camera looking toward -z this is the driver's LEFT for a car heading along t
  const nx = (i) => -tz[i], nz = (i) => tx[i];
  const wrap = (i) => ((i % N) + N) % N;
  function nearest(px, pz, hint = -1, win = 50) {
    let best = -1, bd = Infinity;
    if (hint < 0) { for (let i = 0; i < N; i += 2) { const d = (x[i] - px) ** 2 + (z[i] - pz) ** 2; if (d < bd) { bd = d; best = i; } } hint = best; }
    for (let k = -win; k <= win; k++) { const i = wrap(hint + k), d = (x[i] - px) ** 2 + (z[i] - pz) ** 2; if (d < bd) { bd = d; best = i; } }
    const lat = (px - x[best]) * nx(best) + (pz - z[best]) * nz(best);
    return { i: best, lat, d: Math.sqrt(bd) };
  }
  /** distance from (px, pz) to the centreline (global, coarse then fine): used to keep props off the road */
  function distTo(px, pz) { return nearest(px, pz, -1, 6).d; }
  const at = (s) => { const i = wrap(Math.round(s / ds)); return { x: x[i], z: z[i], tx: tx[i], tz: tz[i], nx: nx(i), nz: nz(i), i }; };
  return { N, L, ds, x, z, tx, tz, nx, nz, curv, nearest, distTo, wrap, at, ctrl: CTRL };
}
