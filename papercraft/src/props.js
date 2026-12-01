// The picnic clutter, every piece designed for this world: ketchup and mustard bottles and red cups as slotted crosses,
// a watermelon slice as a half cross, the basket and the sandwich as folded prisms, the paper plate, bottle caps,
// napkins, cookie and lemon slice as flat stepped stacks of die-cut layers, the fork as a flat die-cut. Sizes are in
// world units against the car (3.6 long), at ~0.6-0.7 of the reference sheet's ratios so the table stays raceable.
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, prismFold } from 'papercraft/lib/paperkit-3d.js';

export const C = {
  wood: '#d6c3a0', woodDark: '#b39572', woodGap: '#5e4330', woodPale: '#e6d6b8',
  check: '#c7453a', checkDark: '#a93228', cloth: '#f1e6cf',
  road: '#8d877c', roadDark: '#6f6a61', roadLine: '#f2e7cf',
  ketchup: '#c6392b', mustard: '#e3b12f', cup: '#c8352c', cream: '#f2e6cc', ink: '#35221a',
  leaf: '#6f8a3c', lettuce: '#8aa53f', bread: '#e1b46a', crust: '#b5743a', tomato: '#d2462f', cheese: '#efc443',
  melon: '#d9493f', rind: '#4f7d3a', rindPale: '#cfdc9a', wicker: '#c89652', wickerDark: '#8d5d2c',
  silver: '#bdbab0', grape: '#6c4070', grapeGreen: '#a2ad4c', apple: '#b8392b', lemon: '#efcd45', cookie: '#c48a4a', choc: '#4a2c1c',
};
const D = P2.draw2, sh = P2.shade;
const R = (r, a, b) => a + r() * (b - a);

// ---- standing pieces: [outline, print] ---------------------------------------------------------------------------
export function ketchup(seed = 1) {
  const r = P2.rng(seed);
  return P2.drawnPiece((g, ink) => {
    const rr = P2.rng(seed);
    g.fillStyle = ink(C.ketchup); D.rect(g, -1.5, 0, 3, 5.6, 0.7); D.poly(g, [[-1.5, 5.1], [1.5, 5.1], [0.8, 6.5], [-0.8, 6.5]]);
    g.fillStyle = ink('#f0e3c6'); D.rect(g, -0.85, 6.2, 1.7, 1.15, 0.25);
    g.fillStyle = ink('#e9dbbb'); D.poly(g, [[-0.32, 7.25], [0.32, 7.25], [0.1, 8.3], [-0.1, 8.3]]);
    g.fillStyle = ink('#f3e6c8'); D.rect(g, -1.2, 1.2, 2.4, 3.0, 0.35);
    g.fillStyle = ink(C.tomato); D.ell(g, 0, 2.75, 0.68, 0.6);
    g.fillStyle = ink(C.leaf); D.poly(g, [[-0.45, 3.35], [0, 3.15], [0.45, 3.4], [0.1, 3.55], [0, 3.85], [-0.12, 3.55]]);
    g.fillStyle = ink('#8a2418', 'print'); D.rect(g, -0.9, 1.5, 1.8, 0.22, 0.1); D.rect(g, -0.6, 1.85, 1.2, 0.12, 0.06);
    g.fillStyle = ink('#e46a50', 'print'); D.rect(g, -1.2, 0.35, 0.22, 4.8, 0.11);
    g.fillStyle = ink('#c9b48e', 'print'); for (let i = 0; i < 4; i++) D.rect(g, -0.8, 6.35 + i * 0.25, 1.6, 0.06);
    void rr;
  }, { w: 3.3, h: 8.5, name: 'ketchup' });
}
export function mustard(seed = 2) {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.mustard); D.rect(g, -1.45, 0, 2.9, 5.7, 0.8); D.poly(g, [[-1.45, 5.2], [1.45, 5.2], [0.7, 6.4], [-0.7, 6.4]]);
    g.fillStyle = ink('#d99a1e'); D.rect(g, -0.8, 6.1, 1.6, 1.2, 0.25);
    g.fillStyle = ink('#d99a1e'); D.poly(g, [[-0.3, 7.2], [0.3, 7.2], [0.1, 8.4], [-0.1, 8.4]]);
    g.fillStyle = ink('#4b3222'); D.rect(g, -1.15, 1.3, 2.3, 3.1, 0.3);
    g.fillStyle = ink('#f0c84a'); D.ell(g, 0, 2.9, 0.62, 0.62);
    g.fillStyle = ink('#4b3222', 'print'); D.poly(g, [[-0.4, 2.65], [0.4, 2.65], [0.45, 3.2], [0.2, 2.95], [0, 3.3], [-0.2, 2.95], [-0.45, 3.2]]);
    g.fillStyle = ink('#f0c84a', 'print'); D.rect(g, -0.8, 1.6, 1.6, 0.18, 0.08);
    g.fillStyle = ink('#f3d677', 'print'); D.rect(g, -1.15, 0.35, 0.22, 4.9, 0.11);
  }, { w: 3.2, h: 8.6, name: 'mustard' });
}
export function cup(seed = 3) {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.cup); D.poly(g, [[-1.75, 0], [1.75, 0], [2.5, 7.0], [-2.5, 7.0]]);
    g.fillStyle = ink(C.cream); D.poly(g, [[-2.55, 6.35], [2.55, 6.35], [2.6, 7.3], [-2.6, 7.3]]);
    g.fillStyle = ink(sh(C.cup, -0.18)); D.poly(g, [[-1.9, 1.3], [1.9, 1.3], [1.95, 1.75], [-1.95, 1.75]]); D.poly(g, [[-2.05, 2.3], [2.05, 2.3], [2.1, 2.7], [-2.1, 2.7]]);
    g.fillStyle = ink('#e2675a', 'print'); D.poly(g, [[-1.45, 0.4], [-1.15, 0.4], [-1.75, 6.1], [-2.05, 6.1]]);
    g.fillStyle = ink('#8f2119', 'print'); D.poly(g, [[1.2, 0.4], [1.5, 0.4], [2.1, 6.1], [1.8, 6.1]]);
  }, { w: 5.4, h: 7.5, name: 'cup' });
}
export function apple(seed = 4) {
  return P2.drawnPiece((g, ink) => {
    g.fillStyle = ink(C.apple); D.ell(g, -0.75, 1.35, 1.2, 1.35); D.ell(g, 0.75, 1.35, 1.2, 1.35);
    g.fillStyle = ink('#6b4024'); D.rect(g, -0.1, 2.4, 0.2, 0.9, 0.08);
    g.fillStyle = ink(C.lettuce); D.ell(g, 0.55, 3.0, 0.6, 0.25, 0.5);
    g.fillStyle = ink('#e2715c', 'print'); D.ell(g, -1.0, 1.8, 0.28, 0.5, 0.3);
  }, { w: 4.2, h: 3.5, name: 'apple' });
}
export function grapes(seed = 5, col = C.grape) {
  return P2.drawnPiece((g, ink) => {
    const r = P2.rng(seed);
    g.fillStyle = ink('#6b4a2a'); D.rect(g, -0.12, 3.2, 0.24, 1.3, 0.08);
    g.fillStyle = ink(C.leaf); D.ell(g, 0.6, 4.1, 0.75, 0.35, 0.4);
    const rows = [[0.55, 1], [1.2, 2], [1.85, 3], [2.5, 4], [3.15, 4]];
    g.fillStyle = ink(col);
    for (const [y, n] of rows) for (let i = 0; i < n; i++) D.ell(g, (i - (n - 1) / 2) * 0.82 + R(r, -0.08, 0.08), y + R(r, -0.06, 0.06), 0.48, 0.48);
    g.fillStyle = ink(sh(col, 0.35), 'print');
    for (const [y, n] of rows) for (let i = 0; i < n; i++) D.ell(g, (i - (n - 1) / 2) * 0.82 - 0.15, y + 0.15, 0.12, 0.12);
  }, { w: 4.6, h: 4.8, name: 'grapes' });
}
export function shaker(seed = 6, salt = true) {
  return P2.drawnPiece((g, ink) => {
    const top = salt ? '#c8453a' : '#4a3a30';
    g.fillStyle = ink(salt ? '#efe7d6' : '#5d4c40'); D.rect(g, -1.0, 0, 2.0, 3.4, 0.35);
    g.fillStyle = ink(top); D.rect(g, -1.05, 3.1, 2.1, 0.7, 0.2); D.ell(g, 0, 3.8, 1.0, 0.5);
    g.fillStyle = ink(salt ? '#d8cdb5' : '#b7a58e', 'print'); D.rect(g, -0.7, 1.2, 1.4, 0.9, 0.2);
    g.fillStyle = ink(C.ink, 'print'); g.font = 'bold 0.8px Georgia'; g.save(); g.translate(0, 1.4); g.scale(1, -1); g.textAlign = 'center'; g.fillText(salt ? 'S' : 'P', 0, 0); g.restore();
    g.fillStyle = ink('#f6efdc', 'print'); for (const x of [-0.35, 0, 0.35]) D.ell(g, x, 3.9, 0.07, 0.07);
  }, { w: 2.3, h: 4.4, name: 'shaker' });
}
export function strawberry(seed = 7) {
  return P2.drawnPiece((g, ink) => {
    const r = P2.rng(seed);
    g.fillStyle = ink('#c8352e'); D.poly(g, [[0, 0], [1.05, 1.3], [1.0, 2.0], [0.4, 2.3], [-0.4, 2.3], [-1.0, 2.0], [-1.05, 1.3]]);
    g.fillStyle = ink(C.lettuce); D.poly(g, [[-0.9, 2.15], [-0.3, 2.0], [0, 2.7], [0.3, 2.0], [0.9, 2.15], [0.35, 2.4], [0, 2.55], [-0.35, 2.4]]);
    g.fillStyle = ink('#f3dc8a', 'print'); for (let i = 0; i < 12; i++) D.ell(g, R(r, -0.7, 0.7) * (0.4 + 0.6 * i / 12), 0.4 + i * 0.14, 0.05, 0.08);
  }, { w: 2.3, h: 2.8, name: 'strawberry' });
}
export function melonSlice(seed = 8) {
  // a wedge pointing up, the rind along the bottom arc, cut flat where it rests on the table
  const cx = 0, cy = 7, Rr = 6.6, a0 = Math.PI * 1.5 - 0.62, a1 = Math.PI * 1.5 + 0.62, flat = 0.5;
  const pts = [[cx, cy]];
  for (let i = 0; i <= 24; i++) { const a = a0 + (a1 - a0) * i / 24; pts.push([cx + Math.cos(a) * Rr, Math.max(flat, cy + Math.sin(a) * Rr)]); }
  const out = pts.map(([x, y]) => [x, y - flat]).filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-3);
  const paint = (P) => {
    const ccy = cy - flat;
    P.gradient(sh(C.melon, 0.12), sh(C.melon, -0.1), 0.4); P.felt(0.4);
    P.layer((g) => { g.beginPath(); g.arc(cx, ccy, Rr + 0.5, a0 - 0.2, a1 + 0.2); g.arc(cx, ccy, Rr - 1.35, a1 + 0.2, a0 - 0.2, true); g.closePath(); g.fill(); }, C.rindPale, { lip: 0.7, shadow: 0.8 });
    P.layer((g) => { g.beginPath(); g.arc(cx, ccy, Rr + 0.5, a0 - 0.2, a1 + 0.2); g.arc(cx, ccy, Rr - 0.7, a1 + 0.2, a0 - 0.2, true); g.closePath(); g.fill(); }, C.rind, { lip: 0.6, shadow: 0.8 });
    P.draw((g) => { g.strokeStyle = P2.rgba('#86ad55', 0.7); g.lineWidth = 0.12; for (let k = 0; k < 9; k++) { const a = a0 + (a1 - a0) * (k + 0.5) / 9; g.beginPath(); g.moveTo(cx + Math.cos(a) * (Rr - 0.6), ccy + Math.sin(a) * (Rr - 0.6)); g.lineTo(cx + Math.cos(a) * (Rr + 0.2), ccy + Math.sin(a) * (Rr + 0.2)); g.stroke(); } });
    const r = P2.rng(seed);
    P.layer((g) => { for (let k = 0; k < 11; k++) { const a = a0 + 0.15 + (a1 - a0 - 0.3) * r(), d = R(r, 1.6, 4.4); const x = cx + Math.cos(a) * d, y = ccy + Math.sin(a) * d; P2.fillLeaf(g, x, y, 0.55, a + Math.PI, 0.5); } }, '#2f2018', { lip: 0.5, shadow: 0.4 });
    P.innerShade(sh(C.melon, -0.6), { alpha: 0.3, blurPx: 8 });
  };
  return [out, paint];
}
export function flashCard(text, col) {
  const w = 5.2, h = 6.4;
  const pts = P2.shape.roundedRect ? P2.shape.roundedRect(w, h, 0.5) : P2.shape.rect(w, h);
  const paint = (P) => {
    const { box } = P;
    P.gradient(sh(C.cream, 0.04), sh(C.cream, -0.06), 0.5); P.felt(0.5);
    const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
    P.layer((g) => { g.beginPath(); g.roundRect(box.x0 + 0.35, box.y0 + 0.35, box.w - 0.7, box.h - 0.7, 0.35); g.fill(); }, col, { lip: 0.8, shadow: 0.9 });
    P.layer((g) => { g.save(); g.translate(cx, cy - 0.15); g.scale(1, -1); g.font = `bold ${text.length > 1 ? 2.7 : 4.6}px Georgia`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 0, 0); g.restore(); }, C.cream, { lip: 0.9, shadow: 1.2 });
  };
  return [pts, paint];
}

// ---- flat stacks (lying on the table, layers telescope up on the hinge) ---------------------------------------------
const FLAT_LIGHT = [-0.82, -0.57];   // the key's direction in a flat card's print (x right, y = away from the camera)
export function flatCard(H, pts, paint, { seed = 1, thickness = 0.07, ppu = 40, holes = null } = {}) {
  const m = makeCard(pts, { paint, paper: H.paper, thickness, edgeWidth: 0.06, pxPerUnit: ppu, seed, back: false, folds: [], contact: null, rimLight: FLAT_LIGHT, holes });
  m.rotation.x = -Math.PI / 2; m.castShadow = true; m.receiveShadow = true;
  return m;
}
/** layers: [{ mesh, y, rot }]; the group telescopes from flat (p = 0) to its stacked heights (p = 1). */
export function flatStack(layers) {
  const g = new THREE.Group();
  for (const L of layers) { L.mesh.rotation.z = L.rot || 0; g.add(L.mesh); }
  const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  g.userData.follow = (p) => layers.forEach((L, i) => { const e = Math.max(0, p) * (0.6 + 0.4 * sm(i * 0.1, 0.6 + i * 0.1, p)); L.mesh.position.y = 0.03 + i * 0.012 * (1 - e) + L.y * e; });
  g.userData.follow(1);
  return g;
}
const circ = (r, n = 40, wob = 0, rnd = null) => Array.from({ length: n }, (_, i) => { const a = i / n * Math.PI * 2, k = 1 + (rnd ? (rnd() - 0.5) * wob : 0); return [Math.cos(a) * r * k, Math.sin(a) * r * k]; });
const scallop = (r, n, d) => Array.from({ length: n * 6 }, (_, i) => { const a = i / (n * 6) * Math.PI * 2, k = r - d * (1 - Math.abs(Math.sin(a * n / 2 * 1))) ; return [Math.cos(a) * k, Math.sin(a) * k]; });
const crimp = (r, n) => Array.from({ length: n * 2 }, (_, i) => { const a = i / (n * 2) * Math.PI * 2, k = i % 2 ? r : r * 0.9; return [Math.cos(a) * k, Math.sin(a) * k]; });

export function plate(H, seed = 11, r0 = 7.6) {
  const rim = scallop(r0, 28, 0.32), well = circ(r0 * 0.7, 48), ring = circ(r0 * 0.92, 56);
  const base = flatCard(H, rim, (P) => {
    P.gradient('#f4ecdc', '#e4d7bf', 0.6); P.felt(0.4);
    P.draw((g) => { g.strokeStyle = P2.rgba('#bfae90', 0.55); g.lineWidth = 0.06; for (let i = 0; i < 56; i++) { const a = i / 56 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * r0 * 0.72, Math.sin(a) * r0 * 0.72); g.lineTo(Math.cos(a) * r0 * 0.97, Math.sin(a) * r0 * 0.97); g.stroke(); } });
    P.layer((g) => { g.beginPath(); P2.tracePath(g, well); g.fill(); }, '#efe5d1', { lip: 0.9, shadow: 1.4, shade: 0.4 });
    P.draw((g) => { g.strokeStyle = P2.rgba('#d1c19f', 0.5); g.lineWidth = 0.09; g.beginPath(); g.arc(0, 0, r0 * 0.6, 0, 7); g.stroke(); });
  }, { seed, thickness: 0.1 });
  // a raised rim ring: an annulus layer over the base
  const rimRing = flatCard(H, ring, (P) => { P.gradient('#f7f0e2', '#e8dcc5', 0.6); P.felt(0.3);
    P.draw((g) => { g.strokeStyle = P2.rgba('#c4b394', 0.5); g.lineWidth = 0.05; for (let i = 0; i < 56; i++) { const a = (i + 0.5) / 56 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * r0 * 0.72, Math.sin(a) * r0 * 0.72); g.lineTo(Math.cos(a) * r0 * 0.9, Math.sin(a) * r0 * 0.9); g.stroke(); } });
  }, { seed: seed + 1, thickness: 0.1, holes: [circ(r0 * 0.7, 48).slice().reverse()] });
  return flatStack([{ mesh: base, y: 0.08 }, { mesh: rimRing, y: 0.26 }]);
}
export function bottleCap(H, col = '#c8352c', seed = 21, r0 = 1.7, stack = 1) {
  const layers = [];
  for (let s = 0; s < stack; s++) {
    const y0 = s * 0.75, rot = s * 0.4 + seed * 0.1;
    layers.push({ mesh: flatCard(H, crimp(r0, 21), (P) => { P.gradient(sh(col, 0.08), sh(col, -0.22), 0.6); P.felt(0.3); P.draw((g) => { g.strokeStyle = P2.rgba(sh(col, -0.45), 0.6); g.lineWidth = 0.07; g.beginPath(); g.arc(0, 0, r0 * 0.82, 0, 7); g.stroke(); }); }, { seed: seed + s * 3, thickness: 0.45 }), y: y0 + 0.25, rot });
    layers.push({ mesh: flatCard(H, circ(r0 * 0.78, 32), (P) => {
      P.gradient(sh(col, 0.16), sh(col, -0.04), 0.6); P.felt(0.3);
      P.layer((g) => { g.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, rr = i % 2 ? r0 * 0.22 : r0 * 0.5; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fill(); }, C.cream, { lip: 0.5, shadow: 0.6 });
    }, { seed: seed + s * 3 + 1, thickness: 0.08 }), y: y0 + 0.52, rot });
  }
  return flatStack(layers);
}
function gingham(P, sq = 1.1, base = C.cloth, col = C.check) {
  const { box } = P;
  P.fill(base);
  P.draw((g) => {
    g.fillStyle = P2.rgba(col, 0.55);
    for (let x = Math.floor(box.x0 / sq) * sq; x < box.x1; x += sq * 2) g.fillRect(x, box.y0, sq, box.h);
    for (let y = Math.floor(box.y0 / sq) * sq; y < box.y1; y += sq * 2) g.fillRect(box.x0, y, box.w, sq);
    g.strokeStyle = P2.rgba('#ffffff', 0.12); g.lineWidth = 0.04;
    for (let y = box.y0; y < box.y1; y += 0.18) { g.beginPath(); g.moveTo(box.x0, y); g.lineTo(box.x1, y); g.stroke(); }
  });
  P.felt(0.35);
}
export function napkins(H, seed = 31, n = 4) {
  const r = P2.rng(seed), layers = [];
  for (let i = 0; i < n; i++) {
    const s = 6.4 - i * 0.15, sq = [[-s / 2, -s / 2], [s / 2, -s / 2], [s / 2, s / 2], [-s / 2, s / 2]];
    const mesh = flatCard(H, sq, (P) => { gingham(P, 1.0); P.draw((g) => { g.strokeStyle = P2.rgba('#8a2a20', 0.35); g.lineWidth = 0.08; g.beginPath(); g.moveTo(0, -s / 2); g.lineTo(0, s / 2); g.moveTo(-s / 2, 0); g.lineTo(s / 2, 0); g.stroke(); }); P.innerShade('#6a2a1a', { alpha: 0.2, blurPx: 6 }); }, { seed: seed + i, thickness: 0.06 });
    mesh.position.x = R(r, -0.5, 0.5); mesh.position.z = R(r, -0.5, 0.5);
    layers.push({ mesh, y: 0.08 + i * 0.16, rot: R(r, -0.25, 0.25) });
  }
  return flatStack(layers);
}
export function cookie(H, seed = 41, r0 = 2.2) {
  const r = P2.rng(seed);
  const base = flatCard(H, circ(r0, 36, 0.08, r), (P) => {
    P.gradient(sh(C.cookie, 0.12), sh(C.cookie, -0.14), 0.6); P.felt(0.5);
    const rr = P2.rng(seed + 5);
    P.layer((g) => { for (let i = 0; i < 9; i++) { const a = rr() * 6.28, d = Math.sqrt(rr()) * r0 * 0.75; g.beginPath(); g.ellipse(Math.cos(a) * d, Math.sin(a) * d, 0.24, 0.18, rr() * 3, 0, 7); g.fill(); } }, C.choc, { lip: 0.6, shadow: 0.7 });
    P.marks('dot', { color: sh(C.cookie, -0.4), alpha: 0.35, size: 0.04, density: 0.6 });
  }, { seed, thickness: 0.35 });
  return flatStack([{ mesh: base, y: 0.2 }]);
}
export function lemonSlice(H, seed = 51, r0 = 1.9) {
  const m = flatCard(H, circ(r0, 36), (P) => {
    P.fill('#e8c13a');
    P.layer((g) => { g.beginPath(); g.arc(0, 0, r0 * 0.86, 0, 7); g.fill(); }, '#f6efc8', { lip: 0.4, shadow: 0.5 });
    P.layer((g) => { for (let i = 0; i < 9; i++) { const a0 = i / 9 * Math.PI * 2 + 0.06, a1 = (i + 1) / 9 * Math.PI * 2 - 0.06; g.beginPath(); g.moveTo(Math.cos((a0 + a1) / 2) * 0.15, Math.sin((a0 + a1) / 2) * 0.15); g.arc(0, 0, r0 * 0.78, a0, a1); g.closePath(); g.fill(); } }, C.lemon, { lip: 0.5, shadow: 0.5 });
  }, { seed, thickness: 0.15 });
  return flatStack([{ mesh: m, y: 0.1 }]);
}
// A folded strip of gingham stock supports a loose item when its card rises.
// Both legs pivot from the ridge so their lower edges stay on the table.
export function paperRest(H, art, { foot, ridge, width, angle, seed }) {
  const root = new THREE.Group(), hinge = new THREE.Group(), rest = new THREE.Group();
  root.add(hinge, rest); hinge.add(art);
  hinge.position.z = foot; art.position.z = -foot; rest.position.z = ridge;
  const reach = foot - ridge, legLength = reach * Math.sin(angle) * 1.23;
  const pts = [[-width / 2, 0], [width / 2, 0], [width / 2, -legLength], [-width / 2, -legLength]];
  const materials = H.printed(pts, P => gingham(P, 0.52), {res: 0.65});
  const legs = [-1, 1].map(() => {
    const card = makeCard(pts, {materials, seed}); rest.add(card); return card;
  });
  root.userData.follow = p => {
    const pitch = angle * Math.max(0, p);
    hinge.rotation.x = pitch;
    const height = reach * Math.sin(pitch);
    rest.position.set(0, 0.045 + height, foot - reach * Math.cos(pitch));
    const fold = Math.acos(Math.min(1, height / legLength));
    legs[0].rotation.x = fold; legs[1].rotation.x = -fold;
    art.userData.follow(p);
  };
  return root;
}

export function fork(H, seed = 61) {
  // a die-cut fork, 14 long, lying along its local y (head at +y)
  const pts = [[-0.45, 0], [0.45, 0], [0.55, 6.6], [0.45, 8.1], [1.15, 9.4], [1.2, 12.6], [0.85, 12.6], [0.8, 10.0], [0.45, 10.0], [0.42, 12.9], [0.1, 12.9], [0.08, 10.0], [-0.08, 10.0], [-0.1, 12.9], [-0.42, 12.9], [-0.45, 10.0], [-0.8, 10.0], [-0.85, 12.6], [-1.2, 12.6], [-1.15, 9.4], [-0.45, 8.1], [-0.55, 6.6]];
  const handle = [[-0.62, -0.2], [0.62, -0.2], [0.75, 4.8], [0.42, 6.0], [-0.42, 6.0], [-0.75, 4.8]];
  const outer = [...handle.slice(0, 3), [0.55, 6.6], [0.45, 8.1], ...pts.slice(4, -2), [-0.45, 8.1], [-0.55, 6.6], ...handle.slice(-1)];
  const metal = (P) => { P.gradient('#d9d6cc', '#9f9b90', 1.2); P.felt(0.3); P.layer((g) => { g.fillRect(-0.18, 0.3, 0.12, 12); }, '#ece8de', { lip: 0.2, shadow: 0.3 }); };
  const m = flatCard(H, outer, metal, { seed, thickness: 0.12 });
  const inset = flatCard(H, [[-0.42, 0.3], [0.42, 0.3], [0.5, 4.4], [0, 5.2], [-0.5, 4.4]], (P) => { P.gradient('#e6e2d8', '#aaa69b', 1.0); }, { seed: seed + 1, thickness: 0.06 });
  return flatStack([{ mesh: m, y: 0.08 }, { mesh: inset, y: 0.18 }]);
}

// ---- folded volumes ---------------------------------------------------------------------------------------------
const wickerPrint = (dark = false) => (P) => {
  const { box } = P;
  const base = dark ? sh(C.wicker, -0.12) : C.wicker;
  P.gradient(sh(base, 0.1), sh(base, -0.14), 0.3); P.felt(0.4);
  P.layer((g) => {   // woven rows: alternating short pill-shaped strands
    const h = 0.62, w = 1.1;
    for (let y = box.y0 + 0.1, row = 0; y < box.y1; y += h, row++) for (let x = box.x0 - w + (row % 2) * w * 0.5; x < box.x1; x += w) { g.beginPath(); g.roundRect(x + 0.06, y + 0.06, w - 0.12, h - 0.14, 0.22); g.fill(); }
  }, sh(base, 0.12), { lip: 0.5, shadow: 0.7 });
  P.draw((g) => { g.strokeStyle = P2.rgba(C.wickerDark, 0.55); g.lineWidth = 0.06; for (let x = box.x0; x < box.x1; x += 1.1) { g.beginPath(); g.moveTo(x, box.y0); g.lineTo(x, box.y1); g.stroke(); } });
  P.layer((g) => { g.fillRect(box.x0 - 1, box.y1 - 0.55, box.w + 2, 0.55); g.fillRect(box.x0 - 1, box.y0, box.w + 2, 0.4); }, C.wickerDark, { lip: 0.6, shadow: 0.7 });
  P.innerShade('#4a2a10', { alpha: 0.3, blurPx: 10 });
};
// The prism kit centres an upright volume by translating its body away from its hinge.
// Bring that offset in as the book opens so the folded net lies directly on the page.
function picnicPrism(footprint, opts) {
  const node = prismFold(footprint, { ...opts, center: true });
  const body = node.children[0], standingZ = body.position.z, follow = node.userData.follow;
  node.userData.follow = p => {
    follow(p);
    body.position.z = standingZ * Math.min(1, Math.max(0, p));
  };
  return node;
}

export function basket(H, x, z) {
  const w = 17, d = 11, h = 7;
  const node = picnicPrism([[-w / 2, 0], [w / 2, 0], [w / 2, -d], [-w / 2, -d]], { h, roof: 'flat', paper: H.paper, seed: 801, paints: { wall: wickerPrint(false), roof: (P) => { wickerPrint(true)(P); } }, print: H.cardOpts(x, z) });
  H.popup(null, null, { node, x, z, height: h, yaw: 0 });
  // the cloth spilling out under the lid and the arched handle: cards standing through the lid
  const clothPts = (() => { const p = [[-7.6, 0], [7.6, 0]]; for (let i = 0; i <= 16; i++) { const t = i / 16, xx = 7.6 - t * 15.2; p.push([xx, 8.1 + Math.sin(t * Math.PI * 5) * 0.35 + Math.sin(t * 13) * 0.12]); } return p; })();
  H.popup(clothPts, (P) => { gingham(P, 1.1); P.innerShade('#6a2a1a', { alpha: 0.3, blurPx: 8 }); }, { x, z: z + d / 2 - 1.4, yaw: 0.02, order: -1 });
  const handle = []; const hw = 6.2, ht = 13.5, th = 0.9;
  for (let i = 0; i <= 18; i++) { const a = Math.PI * i / 18; handle.push([Math.cos(a) * hw, 5 + Math.sin(a) * (ht - 5)]); }
  const inner = []; for (let i = 18; i >= 0; i--) { const a = Math.PI * i / 18; inner.push([Math.cos(a) * (hw - th), 5 + Math.sin(a) * (ht - 5 - th)]); }
  const hp = [[-hw, 0], ...handle.slice().reverse().map(([a, b]) => [a, b]).reverse(), [hw, 0]];
  const outline = [[hw, 0], ...handle, [-hw, 0], [-hw + th, 0], ...inner.slice().reverse().reverse(), [hw - th, 0]];
  void hp;
  H.popup(outline, (P) => { P.gradient(sh(C.wicker, 0.06), sh(C.wickerDark, 0.05), 0.3); P.felt(0.4); P.marks('hatch', { color: C.wickerDark, alpha: 0.55, size: 0.04, angle: 0.8 }); P.innerShade('#4a2a10', { alpha: 0.35, blurPx: 8 }); }, { x, z: z - d / 2 + 2, yaw: 0, order: -2 });
}
const breadSide = (P) => {
  const { box } = P;
  P.fill(C.bread);
  const band = (y0, y1, col, wav = 0, opts = { lip: 0.6, shadow: 0.8 }) => P.layer((g) => { g.beginPath(); g.moveTo(box.x0 - 1, y0); for (let x = box.x0 - 1; x <= box.x1 + 1; x += 0.25) g.lineTo(x, y1 + Math.sin(x * 2.3) * wav); g.lineTo(box.x1 + 1, y0); g.closePath(); g.fill(); }, col, opts);
  band(0, 0.9, C.bread, 0.04); band(0.0, 0.25, C.crust);
  band(0.8, 1.25, C.cheese, 0.03); band(1.05, 1.55, C.tomato, 0.06); band(1.4, 1.95, C.lettuce, 0.18);
  band(1.85, 2.9, C.bread, 0.03); band(2.75, 3.05, C.crust);
  P.marks('dot', { color: sh(C.bread, -0.35), alpha: 0.35, size: 0.04, density: 0.5 });
};
export function sandwich(H, x, z, parentY = 0) {
  const s = 8.4, h = 3.05;
  const tri = [[-s / 2, 0], [s / 2, 0], [0, -s * 0.8]];
  const node = picnicPrism(tri, { h, roof: 'flat', paper: H.paper, seed: 811, paints: { wall: breadSide, roof: (P) => { P.gradient(sh(C.bread, 0.08), sh(C.bread, -0.12), 0.5); P.felt(0.5); P.marks('dot', { color: sh(C.bread, -0.35), alpha: 0.35, size: 0.035, density: 0.6 }); P.innerShade(C.crust, { alpha: 0.7, blurPx: 14 }); } }, print: H.cardOpts(x, z) });
  node.position.y = parentY;
  H.popup(null, null, { node, x, z, height: h, yaw: 0.5 });
}
export function cheese(H, x, z) {
  const s = 4.4, h = 2.4;
  const node = picnicPrism([[-s / 2, 0], [s / 2, 0], [0.4, -s]], { h, roof: 'flat', paper: H.paper, seed: 821, paints: {
    wall: (P) => { const r = P2.rng(5); P.gradient(sh(C.cheese, 0.08), sh(C.cheese, -0.12), 0.5); P.felt(0.4); P.layer((g) => { for (let i = 0; i < 5; i++) { g.beginPath(); g.ellipse(P.box.x0 + r() * P.box.w, P.box.y0 + 0.4 + r() * (P.box.h - 0.8), 0.25 + r() * 0.2, 0.2 + r() * 0.15, 0, 0, 7); g.fill(); } }, sh(C.cheese, -0.28), { lip: 0.4, shadow: 0.5 }); },
    roof: (P) => { P.gradient(sh(C.cheese, 0.14), sh(C.cheese, -0.04), 0.5); P.felt(0.4); } }, print: H.cardOpts(x, z) });
  H.popup(null, null, { node, x, z, height: h, yaw: -0.4 });
}

// ---- small fillers for the verges: low facing cards, printed once and stamped -------------------------------------
export const FILLERS = {
  blueberry: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#34406a'); D.ell(g, 0, 0.55, 0.58, 0.55); g.fillStyle = ink('#1f2744', 'print'); D.poly(g, [[-0.16, 1.0], [0, 0.88], [0.16, 1.0], [0.08, 1.08], [-0.08, 1.08]]); g.fillStyle = ink('#7f8fbd', 'print'); D.ell(g, -0.2, 0.68, 0.14, 0.1, 0.5); }, { w: 1.3, h: 1.2, name: 'blueberry' }),
  cherry: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#9e1f24'); D.ell(g, -0.42, 0.5, 0.5, 0.5); D.ell(g, 0.48, 0.45, 0.46, 0.45); g.fillStyle = ink('#5d4426'); g.lineWidth = 0.1; g.beginPath(); g.moveTo(-0.4, 0.9); g.quadraticCurveTo(0, 1.9, 0.2, 2.0); g.lineTo(0.25, 1.9); g.quadraticCurveTo(0.45, 1.6, 0.5, 0.85); g.lineTo(0.42, 0.85); g.quadraticCurveTo(0.3, 1.5, 0.18, 1.8); g.quadraticCurveTo(0, 1.6, -0.3, 0.9); g.fill(); g.fillStyle = ink('#e0656a', 'print'); D.ell(g, -0.6, 0.65, 0.1, 0.16, 0.4); D.ell(g, 0.3, 0.6, 0.09, 0.14, 0.4); }, { w: 2.0, h: 2.1, name: 'cherry' }),
  peanut: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#c99a5e'); D.ell(g, -0.42, 0.42, 0.45, 0.42); D.ell(g, 0.4, 0.44, 0.47, 0.44); D.rect(g, -0.42, 0.18, 0.84, 0.5); g.fillStyle = ink('#9d6f3c', 'print'); for (const x of [-0.6, -0.3, 0.25, 0.55]) D.ell(g, x, 0.45, 0.05, 0.05); D.rect(g, -0.03, 0.15, 0.06, 0.55); }, { w: 1.9, h: 1.0, name: 'peanut' }),
  chip: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#3e2518'); D.poly(g, [[-0.5, 0], [0.5, 0], [0.12, 0.85], [0, 0.95], [-0.12, 0.85]]); g.fillStyle = ink('#6b4330', 'print'); D.poly(g, [[-0.3, 0.1], [-0.15, 0.1], [-0.05, 0.7]]); }, { w: 1.1, h: 1.0, name: 'chip' }),
  tomato: () => P2.drawnPiece((g, ink) => { g.fillStyle = ink('#cf3b28'); D.ell(g, 0, 0.6, 0.66, 0.6); g.fillStyle = ink('#5f8a3a'); D.poly(g, [[-0.35, 1.1], [0, 1.0], [0.35, 1.12], [0.1, 1.2], [0, 1.4], [-0.1, 1.2]]); g.fillStyle = ink('#ec7a5c', 'print'); D.ell(g, -0.25, 0.8, 0.14, 0.1, 0.5); }, { w: 1.5, h: 1.5, name: 'tomato' }),
};

/** an apple as dome slices (round from every side) with a stem and a leaf on the top slice */
export function appleDome(H, x, z, seed = 1) {
  const r = 1.9, hs = H.dome(x, z, { r, h: r * 1.7, n: 4, yaw: (seed % 7 - 3) * 0.05, paint: [0, 1, 2, 3].map((i) => (P) => {
    const c = P2.shade(C.apple, -0.12 + i * 0.07);
    P.gradient(sh(c, 0.12), sh(c, -0.12), 0.6); P.felt(0.4);
    P.layer((g) => { g.beginPath(); g.ellipse(P.box.x0 + P.box.w * 0.3, P.box.y0 + P.box.h * 0.62, P.box.w * 0.09, P.box.h * 0.16, 0.4, 0, 7); g.fill(); }, '#e0705a', { lip: 0.3, shadow: 0 });
    P.marks('dot', { color: '#f3d48a', alpha: 0.35, size: 0.03, density: 0.35 });
    P.innerShade(sh(c, -0.6), { alpha: 0.3, blurPx: 8 });
  }) });
  const stem = P2.drawnPiece((g, ink) => { g.fillStyle = ink('#6b4024'); D.rect(g, -0.1, 0, 0.2, 4.05, 0.08); g.fillStyle = ink(C.lettuce); D.ell(g, 0.55, 3.73, 0.6, 0.24, 0.5); }, { w: 2.6, h: 4.3, name: 'stem' });
  H.popup(stem[0], stem[1], { x, z: z - 0.2, yaw: 0.2 });
  void seed; return hs;
}

/** a red party cup as an open paper tube: 12 printed walls, the cream rim band at the top, two moulded ribs */
export function cupTube(H, x, z, { r = 2.3, h = 6.2, seed = 831 } = {}) {
  const wall = (P) => {
    const { box } = P;
    P.gradient(sh(C.cup, 0.06), sh(C.cup, -0.1), 0.2); P.felt(0.4);
    P.layer((g) => { g.fillRect(box.x0 - 1, box.y1 - 0.75, box.w + 2, 0.75); }, C.cream, { lip: 0.6, shadow: 0.8 });
    P.layer((g) => { g.fillRect(box.x0 - 1, 1.1, box.w + 2, 0.32); g.fillRect(box.x0 - 1, 1.75, box.w + 2, 0.28); }, sh(C.cup, -0.2), { lip: 0.5, shadow: 0.5 });
    P.innerShade(sh(C.cup, -0.6), { alpha: 0.2, blurPx: 6 });
  };
  const node = picnicPrism(P2.shape.ngon(12, r), { h, roof: 'none', paper: H.paper, seed, paints: { wall }, print: H.cardOpts(x, z) });
  H.popup(null, null, { node, x, z, height: h, yaw: 0 });
}
