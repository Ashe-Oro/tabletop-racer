import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { START_DISTANCE, TRACK_HALF } from './track.js';

export function printCircuit(tools, bounds, track, definition) {
  const { g, ppu, X, Z, rnd: r } = tools;
  const C = definition.palette;
  const roadDark = C.roadDark ?? P2.shade(C.road, -0.2);
  definition.paintGround(tools, bounds, track);
  const path = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
  // the road: a torn strip of warm grey card laid round the circuit, with a pale fibrous fringe and a soft shadow
  const ring = (side, extra, jit) => { const out = []; for (let i = 0; i < track.N; i += 2) { const j = jit ? (r() - 0.5) * 0.14 + Math.sin(i * 0.37) * 0.06 : 0, w = TRACK_HALF + extra + j; out.push([track.x[i] + track.nx(i) * side * w, track.z[i] + track.nz(i) * side * w]); } return out; };
  const ringPath = (a, b) => { g.beginPath(); a.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); b.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
  const outer = ring(1, 0.55, true), inner = ring(-1, 0.55, true);
  for (const [o, a] of [[0.6, 0.08], [0.4, 0.12], [0.22, 0.16]]) { g.save(); g.translate(o * ppu, o * 0.7 * ppu); ringPath(outer, inner); g.fillStyle = `rgba(60,32,14,${a})`; g.fill('evenodd'); g.restore(); }
  ringPath(outer, inner); g.fillStyle = C.road; g.fill('evenodd');
  g.save(); ringPath(outer, inner); g.clip('evenodd');
  // mottle + grit + worn lanes
  for (let k = 0; k < 1800; k++) { const i = Math.floor(r() * track.N), l = (r() - 0.5) * 2 * TRACK_HALF, x = track.x[i] + track.nx(i) * l, z = track.z[i] + track.nz(i) * l; g.fillStyle = P2.rgba(r() < 0.5 ? roadDark : '#a8a296', 0.12); g.beginPath(); g.arc(X(x), Z(z), (0.6 + r() * 1.8) * ppu, 0, 7); g.fill(); }
  for (let k = 0; k < 10400; k++) { const i = Math.floor(r() * track.N), l = (r() - 0.5) * 2 * TRACK_HALF, x = track.x[i] + track.nx(i) * l, z = track.z[i] + track.nz(i) * l; g.fillStyle = r() < 0.6 ? P2.rgba('#5f5a52', 0.5) : P2.rgba('#d8d0c0', 0.55); g.beginPath(); g.arc(X(x), Z(z), (0.05 + r() * 0.06) * ppu, 0, 7); g.fill(); }
  for (const lane of [-2.4, 2.4]) { g.strokeStyle = P2.rgba(roadDark, 0.18); g.lineWidth = 1.6 * ppu; g.beginPath(); for (let i = 0; i <= track.N; i += 3) { const ii = i % track.N, x = track.x[ii] + track.nx(ii) * lane, z = track.z[ii] + track.nz(ii) * lane; i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)); } g.stroke(); }
  definition.paintRoad?.(tools, bounds, track);
  g.restore();
  g.strokeStyle = 'rgba(248,240,222,0.75)'; g.lineWidth = 0.16 * ppu; ringPath(outer, inner); g.stroke();
  // rumble strips where the road bends: red and cream blocks along both edges
  const iS = Math.round(START_DISTANCE / track.ds);
  for (let i = 0; i < track.N; i += 3) {
    if (Math.abs(track.curv[i]) < 0.014) continue;
    const blk = Math.floor(i / 3) % 2;
    for (const side of [-1, 1]) {
      const a = TRACK_HALF - 0.95, b = TRACK_HALF - 0.05, i2 = (i + 3) % track.N;
      const q = [[i, a], [i, b], [i2, b], [i2, a]].map(([ii, w]) => [track.x[ii] + track.nx(ii) * side * w, track.z[ii] + track.nz(ii) * side * w]);
      path(q); g.fillStyle = blk ? P2.rgba(C.rumble ?? C.kerb, 0.92) : P2.rgba(C.rumbleLight ?? C.cream, 0.95); g.fill();
    }
  }
  // dashed centre line (not on the start line), chevrons before the sharpest bends
  g.strokeStyle = P2.rgba(C.roadLine, 0.85); g.lineWidth = 0.32 * ppu; g.lineCap = 'round';
  for (let i = 0; i < track.N; i += 10) { if (Math.abs(((i - iS) % track.N + track.N) % track.N) < 12) continue; const i2 = (i + 5) % track.N; g.beginPath(); g.moveTo(X(track.x[i]), Z(track.z[i])); g.lineTo(X(track.x[i2]), Z(track.z[i2])); g.stroke(); }
  // the checker start line and the grid boxes
  for (let row = 0; row < 2; row++) for (let k = 0; k < 12; k++) {
    const w0 = -TRACK_HALF + k * (2 * TRACK_HALF / 12), w1 = w0 + 2 * TRACK_HALF / 12, s0 = iS + row * 2, s1 = s0 + 2;
    const q = [[s0, w0], [s0, w1], [s1, w1], [s1, w0]].map(([ii, w]) => [track.x[ii % track.N] + track.nx(ii % track.N) * w, track.z[ii % track.N] + track.nz(ii % track.N) * w]);
    path(q); g.fillStyle = (k + row) % 2 ? C.cream : '#2f2622'; g.fill();
  }
  g.strokeStyle = P2.rgba(C.roadLine, 0.85); g.lineWidth = 0.22 * ppu;
  for (let slot = 0; slot < 4; slot++) {
    const s = iS - Math.round((7 + slot * 5) / track.ds) - 5, side = slot % 2 ? 2.4 : -2.4;
    const pt = (ds, dl) => { const ii = (s + ds + track.N) % track.N; return [X(track.x[ii] + track.nx(ii) * (side + dl)), Z(track.z[ii] + track.nz(ii) * (side + dl))]; };
    g.beginPath(); g.moveTo(...pt(0, -1.3)); g.lineTo(...pt(10, -1.3)); g.lineTo(...pt(10, 1.3)); g.lineTo(...pt(0, 1.3)); g.stroke();
  }
  definition.finishGround?.(tools, bounds, track);
}
