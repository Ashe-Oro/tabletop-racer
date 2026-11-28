/* Tabletop Racer, papercraft edition: the scene, the world build and the wiring.
 *
 * PAPER SPEC
 * BRIEF    a Micro Machines-style toy race on a wooden picnic table, summer afternoon in the open air; a gingham cloth
 *          strip, picnic clutter as obstacles and scenery (ketchup, mustard, plate, red cups, bottle caps, napkins,
 *          fork, basket, sandwich, watermelon, ants). Reference sheets in reference/ give the four car designs and the
 *          props' shapes and relative sizes (concepts, not craft): every piece is reinterpreted as printed card.
 * SUBJECT  the toy race read as a pop-up diorama: the reader sees the cars and the grey paper road first, the giant
 *          picnic things second. Twist: the scale: a cup is a tower, a fork a bridge-sized die-cut.
 * STOCK    cream cardstock for everything; prints are layered collages; the road is a torn strip of warm grey card.
 * PALETTE  ground wood #d9bc90 / #b98f5f grain / #6e4a2c plank gaps; cloth cream #f1e6cf + gingham red #c7453a;
 *          road #8d877c with cream line #f2e7cf; lead family: ketchup / cup reds #c6392b, mustard #e3b12f; accents:
 *          lettuce #8aa53f, F1 blue #2e5fae, taxi yellow #eeb02a; ink #35221a; shadow (leak) warm amber #9a5a2c;
 *          haze #d9bf94.
 * LIGHT    afternoon sun: key #ffdcb2 from the left and a little toward the camera (az ~55 deg off axis, ~45 up),
 *          frontal fill ~0.27, warm amber shadow tint, cloud-shadow dapple drifting over.
 * LENS     fov 26, pitch 50 (chase) / 56 (opening overview), sharp band ~40 % on the player car, blur 18 px@1080;
 *          the near kerbs and props blur along the bottom edge.
 * FORMAT   16:9 browser game; review stills 1600x900, gameplay video 1280x720 @30.
 * GROUND   plank table: long boards with grain, knots, dark gaps; a gingham strip with stitched hems; a torn grey road
 *          with rumble strips, a dashed centre line, a checker start line, cup-ring stains, crumbs, a fallen leaf.
 * LAYOUT   a closed circuit (21 control points, ~330 units) with the start straight on the left running up-screen;
 *          landmarks: basket (left infield), plate + sandwich (centre), watermelon (right pocket); groups of 4-8
 *          different pieces in every pocket and round the outside; kerb tabs lining both edges.
 * MOTION   every prop rises on its hinge in flat-stack order at load / restart; kerb tabs ripple up; flat stacks
 *          telescope; countdown flash cards flap up one by one; cars carry body roll, wheel spin and steer.
 * LIFE     ants marching a loop, butterflies at the fruit, a few leaves drifting down, dappled cloud shadows; paper
 *          confetti on hard knocks; pencil skid marks.
 * TYPES    crosses (bottles, cups, apples, grapes, shakers), half cross (melon), folded prisms (basket, sandwich, cheese),
 *          flat stepped stacks (plate, caps, napkins, cookie, lemon, fork), cards (kerb tabs, gantry, flash cards,
 *          handle, cloth), folded paper car models (cars.js).
 * SOUND    the kit's paper flaps for pop-ups and knocks; M mutes. No engine drone.
 * BANNED   gloss, grey shadows, flat vector fills, sticker halos, a visible table edge, neon colours.
 * QA       shots/: start grid, mid-race, drift, car close-up, wide overview, gameplay.mp4.
 */
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import { buildTrack, TRACK_HALF, WALL } from './track.js';
import { buildCar, DESIGNS, ORDER } from './cars.js';
import { createGame, T_COUNT, T_GO, LAPS } from './game.js';
import { createHUD } from './hud.js';
import * as PR from './props.js';

const C = PR.C;
// Big print canvases (the ground sheet) draw thousands of small marks: keep them on the CPU raster path. Accelerated 2D
// canvases are several times slower for this on software GL and many integrated GPUs (measured: 48 s vs 6 s build).
{ const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opts) { return type === '2d' && this.width * this.height > 2e6 ? gc.call(this, type, { willReadFrequently: true, ...(opts || {}) }) : gc.call(this, type, opts); }; }
const track = buildTrack(0.5);
const START = (() => { const p = track.at(24); return p; })();

const H = createHarness({
  ground: C.wood, stock: '#f7efe0',
  bounds: { x0: -120, x1: 120, z0: -120, z1: 78 },
  view: { pitch: 50, dist: 64, fov: 26, target: [START.x + 6, 1, START.z - 8] },
  roam: true, autoOpen: true, crossTurn: 26,
  light: { leak: '#9a5a2c', shadowExtent: 64, distance: 110, fillIntensity: 0.68, skyIntensity: 0.36 },
  lens: { haze: '#d9c6a4', hazeStart: 60, hazeEnd: 170, hazeAmount: 0.25, aoTint: '#5a3214', greenDesat: 0.15, shadowTint: '#3a200c', exposure: 0.8, contrast: 1.24, saturation: 0.92, tint: [1.015, 0.99, 0.985] },
});
const { THREE: T3 } = H;
const rnd = P2.rng(77);
const R = (a, b) => a + rnd() * (b - a);
// The chase camera always looks along -z (yaw 0), so pieces face +z: a card within +-14 deg, a cross's main plane
// ~24 deg off either side (both planes open, neither edge-on), wherever on the table they stand.
const yr = P2.rng(4242);
const faceYaw = (kind) => (kind ? (yr() < 0.5 ? -1 : 1) * (0.42 + (yr() - 0.5) * 0.25) : (yr() - 0.5) * 0.48);

// ---- the printed ground -------------------------------------------------------------------------------------------
const CLOTH = { x0: 12, x1: 40 };
const clothEdge = (z, side) => (side < 0 ? CLOTH.x0 : CLOTH.x1) + Math.sin(z * 0.09 + side) * 0.5 + Math.sin(z * 0.23) * 0.2;
H.printGround(({ g, ppu, X, Z, W, H: HH, rnd: r }) => {
  const B = H.bounds;
  // planks: long boards along x, each with its own tone, grain flowing round knots, dark gaps and a pale bevel
  const PW = 8.6;
  for (let z = Math.floor(B.z0 / PW) * PW, row = 0; z < B.z1; z += PW, row++) {
    const tone = P2.mix(C.wood, row % 3 === 0 ? C.woodPale : C.woodDark, 0.12 + r() * 0.16);
    g.fillStyle = tone; g.fillRect(0, Z(z), W, PW * ppu);
    // joints
    const joints = []; for (let x = B.x0 + R(10, 60); x < B.x1; x += R(55, 90)) joints.push(x);
    const knots = []; for (let k = 0; k < 4; k++) knots.push([B.x0 + r() * (B.x1 - B.x0), z + 1.5 + r() * (PW - 3), 0.5 + r() * 0.6]);
    for (const [kx, kz, kr] of knots) {
      for (let q = 4; q >= 1; q--) { g.fillStyle = P2.rgba(C.woodDark, 0.12 + q * 0.03); g.beginPath(); g.ellipse(X(kx), Z(kz), kr * q * 0.55 * ppu * 2.2, kr * q * 0.55 * ppu, 0, 0, 7); g.fill(); }
      g.fillStyle = P2.rgba('#7a5232', 0.55); g.beginPath(); g.ellipse(X(kx), Z(kz), kr * 0.9 * ppu, kr * 0.45 * ppu, 0, 0, 7); g.fill();
    }
    for (let k = 0; k < 15; k++) {
      const z0 = z + 0.3 + (PW - 0.6) * (k + r() * 0.6) / 15, amp = 0.08 + r() * 0.18, f = 0.03 + r() * 0.05, ph = r() * 6;
      g.strokeStyle = P2.rgba(k % 3 ? C.woodDark : '#a77a4a', 0.22 + r() * 0.2); g.lineWidth = (0.05 + r() * 0.08) * ppu;
      g.beginPath();
      for (let x = B.x0; x <= B.x1; x += 1.2) {
        let dz = Math.sin(x * f + ph) * amp;
        for (const [kx, kz, kr] of knots) { const dx = (x - kx) / (kr * 6), dd = z0 - kz; if (Math.abs(dx) < 1 && Math.abs(dd) < kr * 3) dz += Math.sign(dd || 1) * (1 - dx * dx) * kr * 1.4 * Math.exp(-Math.abs(dd) / (kr * 2)); }
        x === B.x0 ? g.moveTo(X(x), Z(z0 + dz)) : g.lineTo(X(x), Z(z0 + dz));
      }
      g.stroke();
    }
    for (const jx of joints) { g.fillStyle = P2.rgba(C.woodGap, 0.75); g.fillRect(X(jx), Z(z), 0.22 * ppu, PW * ppu); g.fillStyle = P2.rgba(C.woodPale, 0.5); g.fillRect(X(jx + 0.22), Z(z), 0.12 * ppu, PW * ppu);
      g.fillStyle = P2.rgba('#5a3a22', 0.7); for (const dz of [1.4, PW - 1.4]) { g.beginPath(); g.arc(X(jx + 0.9), Z(z + dz), 0.16 * ppu, 0, 7); g.fill(); g.beginPath(); g.arc(X(jx - 0.7), Z(z + dz), 0.16 * ppu, 0, 7); g.fill(); } }
    // the gap to the next board: dark, with a pale bevel on the lit lower lip
    g.fillStyle = P2.rgba(C.woodGap, 0.85); g.fillRect(0, Z(z + PW - 0.32), W, 0.32 * ppu);
    g.fillStyle = P2.rgba('#4a2e1a', 0.25); g.fillRect(0, Z(z + PW - 0.6), W, 0.28 * ppu);
    g.fillStyle = P2.rgba(C.woodPale, 0.55); g.fillRect(0, Z(z + PW), W, 0.14 * ppu);
  }
  // cup-ring stains and crumbs (sparse, clustered)
  for (const [x, z, rr] of [[-20, 20, 2.6], [30, -6, 2.4], [-66, 30, 2.6], [-8, -48, 2.5], [52, 34, 2.4], [-46, -46, 2.6]]) {
    g.strokeStyle = P2.rgba('#8a4a2a', 0.18); g.lineWidth = 0.28 * ppu; g.beginPath(); g.arc(X(x), Z(z), rr * ppu, 0.3, 5.9); g.stroke();
    g.strokeStyle = P2.rgba('#8a4a2a', 0.1); g.lineWidth = 0.12 * ppu; g.beginPath(); g.arc(X(x + 0.3), Z(z + 0.2), (rr - 0.25) * ppu, 1.5, 7.2); g.stroke();
  }
  // the gingham cloth strip: cream ground, red bands both ways (darker where they cross), a woven hatch, folds,
  // stitched hems, a soft shadow where it lies on the wood
  const clothPoly = (inset = 0) => { const L = [], Rr = []; for (let z = B.z0; z <= B.z1; z += 1) { L.push([clothEdge(z, -1) + inset, z]); Rr.push([clothEdge(z, 1) - inset, z]); } return [...L, ...Rr.reverse()]; };
  const path = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
  for (const [o, a] of [[0.55, 0.08], [0.38, 0.12], [0.2, 0.16]]) { g.save(); g.fillStyle = `rgba(70,38,16,${a})`; g.translate(o * ppu, o * 0.7 * ppu); path(clothPoly()); g.fill(); g.restore(); }
  path(clothPoly()); g.fillStyle = C.cloth; g.fill();
  g.save(); path(clothPoly()); g.clip();
  const SQ = 3.3;
  g.fillStyle = P2.rgba(C.check, 0.58);
  for (let x = CLOTH.x0 - SQ; x < CLOTH.x1 + SQ; x += SQ * 2) g.fillRect(X(x), 0, SQ * ppu, HH);
  for (let z = Math.floor(B.z0 / SQ) * SQ; z < B.z1; z += SQ * 2) g.fillRect(X(CLOTH.x0 - 2), Z(z), (CLOTH.x1 - CLOTH.x0 + 4) * ppu, SQ * ppu);
  g.strokeStyle = 'rgba(255,250,240,0.13)'; g.lineWidth = 0.05 * ppu;
  for (let z = B.z0; z < B.z1; z += 0.22) { g.beginPath(); g.moveTo(X(CLOTH.x0 - 2), Z(z)); g.lineTo(X(CLOTH.x1 + 2), Z(z)); g.stroke(); }
  g.strokeStyle = 'rgba(120,30,20,0.07)';
  for (let x = CLOTH.x0 - 2; x < CLOTH.x1 + 2; x += 0.22) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), HH); g.stroke(); }
  for (let k = 0; k < 9; k++) { const z0 = B.z0 + r() * (B.z1 - B.z0), w = 2 + r() * 3; const gr = g.createLinearGradient(0, Z(z0 - w), 0, Z(z0 + w)); gr.addColorStop(0, 'rgba(90,40,20,0)'); gr.addColorStop(0.5, 'rgba(90,40,20,0.09)'); gr.addColorStop(1, 'rgba(90,40,20,0)'); g.fillStyle = gr; g.fillRect(X(CLOTH.x0 - 2), Z(z0 - w), (CLOTH.x1 - CLOTH.x0 + 4) * ppu, 2 * w * ppu); }
  g.restore();
  for (const side of [-1, 1]) {   // hem fold + stitches
    const pts = []; for (let z = B.z0; z <= B.z1; z += 1) pts.push([clothEdge(z, side) - side * 0.9, z]);
    g.strokeStyle = 'rgba(110,40,24,0.25)'; g.lineWidth = 0.1 * ppu; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x - side * 0.25), Z(z)) : g.moveTo(X(x - side * 0.25), Z(z)))); g.stroke();
    g.setLineDash([0.55 * ppu, 0.45 * ppu]); g.strokeStyle = 'rgba(250,240,220,0.95)'; g.lineWidth = 0.14 * ppu; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); g.setLineDash([]);
  }
  // the road: a torn strip of warm grey card laid round the circuit, with a pale fibrous fringe and a soft shadow
  const ring = (side, extra, jit) => { const out = []; for (let i = 0; i < track.N; i += 2) { const j = jit ? (r() - 0.5) * 0.14 + Math.sin(i * 0.37) * 0.06 : 0, w = TRACK_HALF + extra + j; out.push([track.x[i] + track.nx(i) * side * w, track.z[i] + track.nz(i) * side * w]); } return out; };
  const ringPath = (a, b) => { g.beginPath(); a.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); b.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
  const outer = ring(1, 0.55, true), inner = ring(-1, 0.55, true);
  for (const [o, a] of [[0.6, 0.08], [0.4, 0.12], [0.22, 0.16]]) { g.save(); g.translate(o * ppu, o * 0.7 * ppu); ringPath(outer, inner); g.fillStyle = `rgba(60,32,14,${a})`; g.fill('evenodd'); g.restore(); }
  ringPath(outer, inner); g.fillStyle = C.road; g.fill('evenodd');
  g.save(); ringPath(outer, inner); g.clip('evenodd');
  // mottle + grit + worn lanes
  for (let k = 0; k < 900; k++) { const i = Math.floor(r() * track.N), l = (r() - 0.5) * 2 * TRACK_HALF, x = track.x[i] + track.nx(i) * l, z = track.z[i] + track.nz(i) * l; g.fillStyle = P2.rgba(r() < 0.5 ? C.roadDark : '#a8a296', 0.12); g.beginPath(); g.arc(X(x), Z(z), (0.6 + r() * 1.8) * ppu, 0, 7); g.fill(); }
  for (let k = 0; k < 5200; k++) { const i = Math.floor(r() * track.N), l = (r() - 0.5) * 2 * TRACK_HALF, x = track.x[i] + track.nx(i) * l, z = track.z[i] + track.nz(i) * l; g.fillStyle = r() < 0.6 ? P2.rgba('#5f5a52', 0.5) : P2.rgba('#d8d0c0', 0.55); g.beginPath(); g.arc(X(x), Z(z), (0.05 + r() * 0.06) * ppu, 0, 7); g.fill(); }
  for (const lane of [-2.4, 2.4]) { g.strokeStyle = P2.rgba(C.roadDark, 0.18); g.lineWidth = 1.6 * ppu; g.beginPath(); for (let i = 0; i <= track.N; i += 3) { const ii = i % track.N, x = track.x[ii] + track.nx(ii) * lane, z = track.z[ii] + track.nz(ii) * lane; i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)); } g.stroke(); }
  g.restore();
  g.strokeStyle = 'rgba(248,240,222,0.75)'; g.lineWidth = 0.16 * ppu; ringPath(outer, inner); g.stroke();
  // rumble strips where the road bends: red and cream blocks along both edges
  const iS = Math.round(24 / track.ds);
  for (let i = 0; i < track.N; i += 3) {
    if (Math.abs(track.curv[i]) < 0.028) continue;
    const blk = Math.floor(i / 3) % 2;
    for (const side of [-1, 1]) {
      const a = TRACK_HALF - 0.95, b = TRACK_HALF - 0.05, i2 = (i + 3) % track.N;
      const q = [[i, a], [i, b], [i2, b], [i2, a]].map(([ii, w]) => [track.x[ii] + track.nx(ii) * side * w, track.z[ii] + track.nz(ii) * side * w]);
      path(q); g.fillStyle = blk ? P2.rgba('#c43c30', 0.92) : P2.rgba('#f1e5cb', 0.95); g.fill();
    }
  }
  // dashed centre line (not on the start line), chevrons before the sharpest bends
  g.strokeStyle = P2.rgba(C.roadLine, 0.85); g.lineWidth = 0.32 * ppu; g.lineCap = 'round';
  for (let i = 0; i < track.N; i += 10) { if (Math.abs(((i - iS) % track.N + track.N) % track.N) < 12) continue; const i2 = (i + 5) % track.N; g.beginPath(); g.moveTo(X(track.x[i]), Z(track.z[i])); g.lineTo(X(track.x[i2]), Z(track.z[i2])); g.stroke(); }
  // the checker start line and the grid boxes
  for (let row = 0; row < 2; row++) for (let k = 0; k < 12; k++) {
    if ((k + row) % 2) continue;
    const w0 = -TRACK_HALF + k * (2 * TRACK_HALF / 12), w1 = w0 + 2 * TRACK_HALF / 12, s0 = iS + row * 2, s1 = s0 + 2;
    const q = [[s0, w0], [s0, w1], [s1, w1], [s1, w0]].map(([ii, w]) => [track.x[ii % track.N] + track.nx(ii % track.N) * w, track.z[ii % track.N] + track.nz(ii % track.N) * w]);
    path(q); g.fillStyle = '#2f2622'; g.fill();
  }
  { const q = [[iS, -TRACK_HALF], [iS, TRACK_HALF], [iS + 4, TRACK_HALF], [iS + 4, -TRACK_HALF]].map(([ii, w]) => [track.x[ii] + track.nx(ii) * w, track.z[ii] + track.nz(ii) * w]); g.save(); path(q); g.globalCompositeOperation = 'destination-over'; g.fillStyle = C.cream; g.fill(); g.restore(); }
  g.strokeStyle = P2.rgba(C.roadLine, 0.85); g.lineWidth = 0.22 * ppu;
  for (let slot = 0; slot < 4; slot++) {
    const s = iS - Math.round((7 + slot * 5) / track.ds) - 5, side = slot % 2 ? 2.4 : -2.4;
    const pt = (ds, dl) => { const ii = (s + ds + track.N) % track.N; return [X(track.x[ii] + track.nx(ii) * (side + dl)), Z(track.z[ii] + track.nz(ii) * (side + dl))]; };
    g.beginPath(); g.moveTo(...pt(0, -1.3)); g.lineTo(...pt(10, -1.3)); g.lineTo(...pt(10, 1.3)); g.lineTo(...pt(0, 1.3)); g.stroke();
  }
  // a fallen leaf or two and crumbs on the wood
  for (const [x, z, a, col] of [[-70, -30, 0.6, '#8aa53f'], [64, -40, 2.2, '#d9a23a'], [-14, 46, 1.2, '#9db04a'], [46, 46, 4.0, '#c98a32'], [-64, 44, 3.1, '#8aa53f']]) {
    g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.fillStyle = col; P2.fillLeaf(g, 0, 0, 3.2 * ppu, 0, 0.36); g.strokeStyle = P2.rgba('#4a3a18', 0.5); g.lineWidth = 0.1 * ppu; g.beginPath(); g.moveTo(-1.6 * ppu, 0); g.lineTo(1.6 * ppu, 0); g.stroke(); g.restore();
  }
  for (let k = 0; k < 140; k++) { const x = B.x0 + r() * (B.x1 - B.x0), z = B.z0 + r() * (B.z1 - B.z0); if (track.distTo(x, z) < TRACK_HALF + 1) continue; const cl = r() < 0.5; g.fillStyle = cl ? P2.rgba('#e6c48a', 0.9) : P2.rgba('#b7834a', 0.8); g.beginPath(); g.ellipse(X(x), Z(z), (0.12 + r() * 0.2) * ppu, (0.1 + r() * 0.12) * ppu, r() * 3, 0, 7); g.fill(); }
});

// ---- obstacles, keep-outs, placement helpers -----------------------------------------------------------------------
const game = createGame(track, {
  onBump: (c, s, x, z) => { burst.spawn([x, 0.8, z], { count: Math.min(14, 4 + Math.round(s)), speed: [0.6, 1.4], scale: 0.9 }); H.recordFlap({ size: Math.min(0.7, 0.15 + s * 0.03), up: false, pan: 0, distance: Math.hypot(x - game.state.player.x, z - game.state.player.z) * 0.3 }); },
});
const keep = [];
/** a free spot near (x, z) for a piece of radius r: nudged off the road and off other pieces */
function spot(x, z, r) {
  for (let it = 0; it < 40; it++) {
    const n = track.nearest(x, z, -1, 8), need = WALL + r + 1.2;
    if (n.d < need) { const s = Math.sign(n.lat) || 1; x += track.nx(n.i) * s * (need - n.d + 0.2); z += track.nz(n.i) * s * (need - n.d + 0.2); continue; }
    const hit = keep.find(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + r + 0.3);
    if (hit) { const dx = x - hit[0], dz = z - hit[1], d = Math.hypot(dx, dz) || 1; x += dx / d * 0.8; z += dz / d * 0.8; continue; }
    break;
  }
  keep.push([x, z, r]);
  return [x, z];
}
const solid = (x, z, r) => game.obstacles.push({ x, z, r });
function stand(kind, x, z, { r = 1.6, scale = 1, cross = true, seed = 1, yaw = null, materials = null } = {}) {
  [x, z] = spot(x, z, r * scale);
  const [pts, paint] = kind(seed);
  const h = H.popup(pts, materials ? null : paint, { x, z, cross, scale, yaw: yaw ?? faceYaw(cross), materials, sway: 0 });
  solid(x, z, r * scale * 0.9);
  return h;
}
const flat = (node, x, z, { r = 2, yaw = 0, obstacle = true, nudge = true } = {}) => {
  if (nudge) [x, z] = spot(x, z, r); else keep.push([x, z, r]);
  H.popup(null, null, { node, x, z, yaw, self: true, height: 1.2 });
  if (obstacle) solid(x, z, r);
  return [x, z];
};

const dome = (x, z) => { const p = spot(x, z, 2.1); solid(p[0], p[1], 1.9); return p; };

// ---- landmarks ---------------------------------------------------------------------------------------------------
{ const [bx, bz] = spot(-32, 10, 9.5); for (const c of PR.basket(H, bx, bz)) solid(c[0], c[1], c[2]); }
{ const [px, pz] = flat(PR.plate(H, 11), 10, 14, { r: 7.6 }); PR.sandwich(H, px - 0.5, pz + 0.6, 0.3); }
stand(PR.melonSlice, 45, -17, { r: 3.5, cross: 'half', seed: 8 });
PR.cheese(H, ...spot(30, 40, 2.6));

// ---- groups of different pieces ------------------------------------------------------------------------------------
const ketM = H.printed(PR.ketchup(1)[0], PR.ketchup(1)[1], { cross: true });
const musM = H.printed(PR.mustard(2)[0], PR.mustard(2)[1], { cross: true });
let cupSeed = 840;
const cupS = (x, z, s = 1) => { [x, z] = spot(x, z, 2.4 * s); PR.cupTube(H, x, z, { r: 2.3 * s, h: 6.2 * s, seed: cupSeed += 13 }); solid(x, z, 2.3 * s); };
const ket = (x, z, s = 1) => stand(PR.ketchup, x, z, { r: 1.5, scale: s, materials: ketM });
const mus = (x, z, s = 1) => stand(PR.mustard, x, z, { r: 1.5, scale: s, materials: musM });
// centre-left infield: the condiment corner
ket(-15, 2); mus(-10, -1, 0.95); stand((s) => PR.shaker(s, true), -18, 8, { r: 1.1, seed: 6 }); stand((s) => PR.shaker(s, false), -15, 9.5, { r: 1.1, seed: 16 });
cupS(-5, 1, 0.85); flat(PR.lemonSlice(H, 51), -9, 5, { r: 1.9 });
// basket corner
PR.appleDome(H, ...dome(-21, 18), 4); stand((s) => PR.grapes(s, C.grapeGreen), -42, -3, { r: 2, seed: 15 }); flat(PR.cookie(H, 42), -24, 0, { r: 2.2 });
// plate corner
flat(PR.cookie(H, 43), 21, 21, { r: 2.2 }); stand(PR.strawberry, 0, 19, { r: 1.1, seed: 7 }); stand(PR.strawberry, 2, 21.5, { r: 1.1, seed: 17 });
flat(PR.napkins(H, 31), -2, 10, { r: 3.6, yaw: 0.3 });
// right pocket: the fruit bowl corner
stand(PR.grapes, 39, -10, { r: 2, seed: 5 }); stand(PR.strawberry, 49, -10, { r: 1.1, seed: 27 }); PR.appleDome(H, ...dome(38, -21), 14);
flat(PR.lemonSlice(H, 52), 47, -5, { r: 1.9 });
// centre-right infield
mus(24, -4); stand(PR.strawberry, 29, 1, { r: 1.1, seed: 37 }); cupS(20, 2, 0.8); flat(PR.bottleCap(H, '#3d6fb0', 23), 27, 5, { r: 1.7 });
// outside: top
cupS(-22, -52, 1.05); cupS(12, -50); mus(32, -52); flat(PR.napkins(H, 33), -42, -50, { r: 3.6, yaw: -0.4 }); PR.appleDome(H, ...dome(-4, -50), 24);
ket(54, -50); stand(PR.grapes, -58, -48, { r: 2, seed: 25 }); flat(PR.cookie(H, 44), 0, -56, { r: 2.2 }); stand(PR.melonSlice, 70, -44, { r: 3.5, cross: 'half', seed: 18 });
// outside: bottom (the camera sees these when racing the bottom straight)
cupS(-32, 42); ket(4, 43); stand((s) => PR.grapes(s, C.grapeGreen), -12, 41, { r: 2, seed: 35 }); flat(PR.napkins(H, 34), 44, 40, { r: 3.6, yaw: 0.6 }); flat(PR.cookie(H, 45), 16, 45, { r: 2.2 });
mus(-50, 42); PR.appleDome(H, ...dome(58, 30), 34); flat(PR.lemonSlice(H, 53), -20, 48, { r: 1.9 }); stand((s) => PR.shaker(s, true), 26, 50, { r: 1.1, seed: 26 });
// outside: left and right
cupS(-72, -12); PR.appleDome(H, ...dome(-70, 12), 44); ket(-74, 28); flat(PR.bottleCap(H, '#2f7a52', 24), -68, -28, { r: 1.7 }); mus(-70, -40);
ket(72, -18); cupS(72, 6, 0.95); stand(PR.strawberry, 68, 18, { r: 1.1, seed: 47 }); flat(PR.napkins(H, 35), 74, -34, { r: 3.6, yaw: 0.2 });
// the fork lying across the bottom straight: a flat die-cut the cars drive over
{ const p = track.at(track.L * 0.83); const n = new T3.Group(); const f = PR.fork(H, 61); n.add(f); H.popup(null, null, { node: n, x: p.x - 4, z: p.z + 1, yaw: Math.atan2(p.tx, p.tz) + 1.75, self: true, height: 1 }); }
// ON the road: bottle caps to dodge, and stacks of caps as tyre walls on the outside of the sharpest bends
for (const [f, lat, col, seed] of [[0.34, 2.6, '#c8352c', 21], [0.6, -2.4, '#3d6fb0', 22], [0.9, 2.3, '#2f7a52', 25]]) {
  const p = track.at(track.L * f); const x = p.x + p.nx * lat, z = p.z + p.nz * lat;
  flat(PR.bottleCap(H, col, seed), x, z, { r: 1.7, nudge: false });
}
{
  const tops = []; for (let i = 0; i < track.N; i++) { const c = Math.abs(track.curv[i]); if (c > 0.075 && tops.every((t) => Math.abs(t - i) > 60 && Math.abs(t - i) < track.N - 60)) tops.push(i); }
  tops.slice(0, 5).forEach((i, k) => { const s = -Math.sign(track.curv[i]), d = WALL + 2.6, x = track.x[i] + track.nx(i) * s * d, z = track.z[i] + track.nz(i) * s * d; flat(PR.bottleCap(H, ['#c8352c', '#f0e3c6', '#2f2622'][k % 3], 70 + k, 1.6, 3), x, z, { r: 1.6, nudge: false }); });
}

// ---- verge fillers: clusters of small picnic bits along the outside of the kerbs (the sharp band reads full) ---------
{
  const kinds = Object.keys(PR.FILLERS), mats = {};
  for (const k of kinds) for (let v = 0; v < 2; v++) { const [pts, paint] = PR.FILLERS[k](); mats[k + v] = [pts, H.printed(pts, paint)]; }
  const fr = P2.rng(505);
  for (let s = 6; s < track.L; s += 7.5 + fr() * 6) {
    const side = fr() < 0.5 ? -1 : 1, p = track.at(s);
    const n = 2 + Math.floor(fr() * 3), set = kinds.slice().sort(() => fr() - 0.5).slice(0, n);
    set.forEach((k, j) => {
      const along = (j - (n - 1) / 2) * 1.5 + (fr() - 0.5), out = WALL + 1.3 + fr() * 2.2;
      const x = p.x + p.nx * side * out + p.tx * along, z = p.z + p.nz * side * out + p.tz * along;
      if (track.nearest(x, z, -1, 8).d < WALL + 0.9 || keep.some(([kx, kz, kr]) => Math.hypot(x - kx, z - kz) < kr + 0.6)) return;
      const [pts, m] = mats[k + Math.floor(fr() * 2)];
      H.popup(pts, null, { materials: m, x, z, scale: 0.8 + fr() * 0.45, yaw: faceYaw(false) });
    });
  }
}

// ---- kerb tabs: a fence of small printed tabs lining both edges, alternating red and cream ---------------------------
{
  const tab = [[-1.0, 0], [1.0, 0], [1.0, 0.75], [0.8, 1.05], [-0.8, 1.05], [-1.0, 0.75]];
  const tabPrint = (base, mark) => (P) => { P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.1), 0.5); P.felt(0.4); P.layer((g) => { g.beginPath(); g.arc(0, 0.55, 0.26, 0, 7); g.fill(); }, mark, { lip: 0.5, shadow: 0.6 }); };
  const mats = [H.printed(tab, tabPrint('#c8463a', C.cream), { cross: true }), H.printed(tab, tabPrint('#f0e4c9', '#c8463a'), { cross: true })];
  const pitch = 2.25;
  for (const side of [-1, 1]) {
    let k = 0;
    for (let s = 0; s < track.L; s += pitch, k++) {
      const p = track.at(s), x = p.x + p.nx * side * (WALL + 0.15), z = p.z + p.nz * side * (WALL + 0.15);
      // skip where a road-side neighbour on the tight inside would overlap
      const fx = -p.nx * side, fz = -p.nz * side;
      // each tab leans OUT from the road (~30 deg), so its printed face shows from above even where the road runs
      // along the view (a plumb tab there would be edge-on)
      const node = new T3.Group(), m = makeCard(tab, { materials: mats[k % 2] }); m.rotation.x = -0.52; node.add(m);
      H.popup(null, null, { node, x, z, yaw: Math.atan2(fx, fz), height: 1.05 });
    }
  }
}

// ---- the start gantry: one die-cut card arching over the road, popsicle-stick legs and a chequered banner -------------
{
  const span = WALL + 1.3, legW = 1.1, top = 8.6, bot = 6.0;
  const pts = [[-span - legW, 0], [-span, 0], [-span, bot], [span, bot], [span, 0], [span + legW, 0], [span + legW, top], [-span - legW, top]];
  const paint = (P) => {
    P.fill('#e0bd84'); P.felt(0.5);
    P.draw((g) => { g.strokeStyle = P2.rgba('#a47a46', 0.5); g.lineWidth = 0.06; for (const x0 of [-span - legW, span]) for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + 0.2 + k * 0.22, 0); g.lineTo(x0 + 0.25 + k * 0.2, bot); g.stroke(); } });
    P.layer((g) => { g.beginPath(); g.roundRect(-span - legW + 0.2, bot + 0.2, 2 * (span + legW) - 0.4, top - bot - 0.4, 0.3); g.fill(); }, C.cream, { lip: 0.7, shadow: 0.9 });
    P.layer((g) => { const n = 26, w = (2 * (span + legW) - 0.4) / n; for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) if ((k + r) % 2 === 0) g.fillRect(-span - legW + 0.2 + k * w, bot + 0.2 + r * 0.35, w, 0.35); }, '#2f2622', { lip: 0.2, shadow: 0.4 });
    P.layer((g) => { g.save(); g.translate(0, bot + 1.65); g.scale(1, -1); g.font = 'bold 1.25px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TABLETOP  GRAND  PRIX', 0, 0); g.restore(); }, '#c0392b', { lip: 0.5, shadow: 0.7 });
  };
  const p = track.at(24);
  H.popup(pts, paint, { x: p.x, z: p.z, yaw: Math.atan2(-p.tx, -p.tz) });
}

// ---- countdown flash cards: their own hinges, raised by the race clock ---------------------------------------------
const countCards = [];
{
  const p = track.at(24 - 8), base = [p.x + p.nx * (WALL + 3.6), p.z + p.nz * (WALL + 3.6)];
  [['3', '#c8463a'], ['2', '#d99a1e'], ['1', '#2e5fae'], ['GO', '#4f8a3c']].forEach(([t, col], i) => {
    const [pts, paint] = PR.flashCard(t, col);
    const card = makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.08, pxPerUnit: 40, seed: 900 + i });
    const h = hinge(card, { at: new T3.Vector3(base[0] + i * 5.9 + 3, 0.05, base[1] - 3 - i * 0.6), yaw: 0.12 - i * 0.05, open: 0, size: 0.6, rest: 0.03 });
    H.scene.add(h.group); countCards.push(h);
  });
}

// ---- the cars ------------------------------------------------------------------------------------------------------
const models = {};
ORDER.forEach((k, i) => { const m = buildCar(k, H.paper, 3 + i); H.scene.add(m.root); models[k] = m; });
const AI = { stripe: { skill: 0.955, lane: -1.1, seed: 0.3 }, pickup: { skill: 0.93, lane: 1.2, seed: 1.9 }, f1: { skill: 0.965, lane: 0.3, seed: 3.1 }, taxi: { skill: 0.945, lane: -0.4, seed: 4.4 } };
ORDER.forEach((k) => { const c = game.addCar(k, 0); c.ai = { ...AI[k] }; });
function assign(playerKey) {
  const cars = game.cars, pl = cars.find((c) => c.key === playerKey);
  game.state.player = pl; pl.slot = 3;
  let s = 0; for (const c of cars) if (c !== pl) c.slot = s++;
}
const params = new URLSearchParams(location.search);
assign(ORDER.includes(params.get('car')) ? params.get('car') : 'stripe');
game.reset();

// ---- pencil skid marks --------------------------------------------------------------------------------------------
const SKID_N = 900;
const skidMat = new T3.MeshLambertMaterial({ color: '#4a3a30', transparent: true, opacity: 0.38, depthWrite: false });
const skids = new T3.InstancedMesh(new T3.PlaneGeometry(0.3, 0.62), skidMat, SKID_N);
skids.count = 0; skids.renderOrder = 1; skids.frustumCulled = false; H.scene.add(skids);
let skidI = 0; const _o = new T3.Object3D();
function skid(x, z, h) { _o.position.set(x, 0.04, z); _o.rotation.set(-Math.PI / 2, 0, h); _o.updateMatrix(); skids.setMatrixAt(skidI % SKID_N, _o.matrix); skidI++; skids.count = Math.min(SKID_N, skidI); skids.instanceMatrix.needsUpdate = true; }

// ---- life ----------------------------------------------------------------------------------------------------------
const life = createLife({ scene: H.scene, camera: H.camera, heroHeight: 3.6, seed: 7, wind: [0.9, 0.4], box: { w: 40, d: 34, h: 9 } });
life.fallers({ count: 10, cut: 'leaf', colors: ['#8aa53f', '#a9b54d', '#d9a23a'], size: [0.38, 0.55], fall: [0.5, 0.8], land: 10 });
life.flyers({ count: 5, colors: ['#f2e6cc', '#e8b84a', '#d97a4a'], size: 0.42, roam: 3.2, height: [0.9, 2.0], anchors: [[45, -17], [10, 14], [-21, 18]] });
life.cloudShadows({ count: 3, size: [16, 26], alpha: 0.1, speed: 0.4, color: '#2a1a10' });
const burst = life.bursts({ capacity: 96, colors: ['#f2e6cc', '#c8463a', '#e3b12f', '#f7efe0'], size: [0.08, 0.14] });

// ants: little flat cut-outs marching round a loop between the plate and the cookie
const ants = [];
{
  const antPts = [[0, 0.62], [0.16, 0.46], [0.12, 0.3], [0.2, 0.12], [0.12, -0.1], [0.2, -0.4], [0, -0.62], [-0.2, -0.4], [-0.12, -0.1], [-0.2, 0.12], [-0.12, 0.3], [-0.16, 0.46]];
  const legs = [[0.5, 0.25], [0.55, -0.05], [0.5, -0.3]];
  const antDraw = P2.fromDrawing((g) => { g.translate(0, 0.72); P2.draw2.ell(g, 0, 0.4, 0.14, 0.15); P2.draw2.ell(g, 0, 0.1, 0.12, 0.16); P2.draw2.ell(g, 0, -0.32, 0.2, 0.28); g.lineWidth = 0.08; for (const [lx, ly] of legs) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0.1); g.lineTo(s * lx, ly); g.strokeStyle = '#000'; g.stroke(); } }, { w: 1.4, h: 1.5, name: 'ant' });
  void antPts;
  const ant = makeCard(antDraw, { paint: (P) => { P.fill('#3a2418'); P.felt(0.3); }, paper: H.paper, thickness: 0.05, edgeWidth: 0.03, pxPerUnit: 48, seed: 990, back: false, folds: [], contact: null });
  const [ax, az] = [22, 10];
  for (let i = 0; i < 18; i++) {
    const m = new T3.Mesh(ant.geometry, ant.material); m.castShadow = true; m.scale.setScalar(0.75);
    const holder = new T3.Group(); holder.add(m); m.rotation.x = -Math.PI / 2; m.position.y = 0.06;
    H.scene.add(holder); ants.push({ holder, ph: i / 18 + (i % 3) * 0.01, ax, az });
  }
}
function updateAnts(t) {
  for (const a of ants) {
    const u = (a.ph + t * 0.012) % 1, ang = u * Math.PI * 2, rx = 5.5, rz = 3.2;
    const x = a.ax + Math.cos(ang) * rx + Math.sin(ang * 5 + a.ph * 40) * 0.25, z = a.az + Math.sin(ang) * rz;
    const tx = -Math.sin(ang) * rx, tz = Math.cos(ang) * rz;
    a.holder.position.set(x, Math.abs(Math.sin(t * 14 + a.ph * 50)) * 0.03, z); a.holder.rotation.y = Math.atan2(tx, tz) + Math.PI;
  }
}

// ---- the camera: an opening overview of the whole table, then a chase lens on the player --------------------------
const WIDE = { t: new T3.Vector3(0, 0, -4), dist: 168, pitch: 56 };
const CHASE = { dist: 62, pitch: 50 }, FINISH = { dist: 96, pitch: 54 };
const camT = new T3.Vector3(), camGoal = new T3.Vector3(), focus = new T3.Vector3();
let camInit = false, lookAt = null, finK = 0;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
H.setCameraController((time, dt, ctx) => {
  const p = game.state.player;
  const lead = Math.min(1, Math.hypot(p.vx, p.vz) / 30);
  camGoal.set(p.x + p.vx * 0.36 + Math.sin(p.h) * 2 * lead, 1, p.z + p.vz * 0.36 + Math.cos(p.h) * 2 * lead);
  if (!camInit || dt === 0) { camT.copy(camGoal); camInit = true; } else camT.lerp(camGoal, 1 - Math.exp(-dt * 4.2));
  const k = lookAt ? 0 : 1 - sm(1.2, 4.6, time);   // the opening overview eases into the chase lens
  const e = k * k * (3 - 2 * k);
  finK += ((game.state.phase === 'finished' ? 1 : 0) - finK) * (1 - Math.exp(-dt * 1.2));   // after the flag the lens backs off
  const cd = CHASE.dist + (FINISH.dist - CHASE.dist) * finK, cp = CHASE.pitch + (FINISH.pitch - CHASE.pitch) * finK;
  const dist = lookAt ? lookAt.dist : cd + (WIDE.dist - cd) * e, pitch = (cp + (WIDE.pitch - cp) * e) * Math.PI / 180;
  ctx.target.copy(lookAt ? lookAt.t : camT).lerp(WIDE.t, lookAt ? 0 : e);
  ctx.camera.position.set(ctx.target.x, ctx.target.y + Math.sin(pitch) * dist, ctx.target.z + Math.cos(pitch) * dist);
  ctx.camera.lookAt(ctx.target);
  focus.set(p.x, 1.0, p.z).lerp(ctx.target, lookAt ? 1 : e);
  ctx.setFocus(focus.x, focus.y, focus.z);
  if (ctx.target.distanceTo(ctx.shadowAt) > 2) { ctx.shadowAt.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.shadowAt); }
});

// ---- input --------------------------------------------------------------------------------------------------------
const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']);
let muted = false;
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (GAME_KEYS.has(e.code)) { game.state.keys.add(e.code); e.preventDefault(); }
  if (e.code === 'KeyR') restartRace();
  if (e.code === 'KeyM') muted = !muted;
  const d = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[e.code];
  if (d !== undefined) selectCar(ORDER[d]);
});
addEventListener('keyup', (e) => game.state.keys.delete(e.code));
addEventListener('blur', () => game.state.keys.clear());
function restartRace() { lookAt = null; window.__papercraft.restart(); window.__papercraft.resume?.(); }
function selectCar(k) {
  const ph = game.state.phase;
  if (ph === 'finished') { assign(k); restartRace(); return; }
  if (ph === 'intro') { assign(k); const t = game.state.time; game.reset(); game.state.time = t; }
}

// ---- the step: race, visuals, countdown -----------------------------------------------------------------------------
let shown = [false, false, false, false], folded = false;
H.onRestart(() => {
  game.reset(); skidI = 0; skids.count = 0; camInit = false; finK = 0; shown = [false, false, false, false]; folded = false;
  for (const h of countCards) h.reset(0);
  life.reset(H.target);
});
const lastSkid = new Map();
H.onStep((t, dt) => {
  game.step(dt);
  // countdown cards flap up one by one, then fold away
  for (let i = 0; i < 4; i++) if (!shown[i] && game.state.time >= T_COUNT + i) { shown[i] = true; countCards[i].set(1, 0); H.recordFlap({ size: 0.6, up: true, pan: 0.3 }); }
  if (!folded && game.state.time >= T_GO + 2.2) { folded = true; countCards.forEach((h, i) => h.set(0, i * 0.12)); }
  for (const h of countCards) h.update(dt);
  for (const c of game.cars) {
    const m = models[c.key], vf = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
    m.root.position.set(c.x, 0, c.z); m.root.rotation.y = c.h;
    const roll = Math.max(-0.07, Math.min(0.07, -c.yawRate * vf * 0.0016 + c.slip * 0.006));
    m.body.rotation.z += (roll - m.body.rotation.z) * (1 - Math.exp(-dt * 8));
    const pitch = (c.throttle ? -0.018 : 0) + (game.state.keys.has('ArrowDown') && c === game.state.player ? 0.025 : 0);
    m.body.rotation.x += (pitch - m.body.rotation.x) * (1 - Math.exp(-dt * 6));
    for (const w of m.wheels) w.rotation.x += vf * dt / m.design.wheel;
    for (const s of m.steer) s.rotation.y = c.steer * 0.42;
    // pencil skid marks from the rear wheels while sliding
    const sp = Math.hypot(c.vx, c.vz);
    if (Math.abs(c.slip) > 3.0 && sp > 7) {
      const last = lastSkid.get(c) || [0, 0];
      if (Math.hypot(c.x - last[0], c.z - last[1]) > 0.45) {
        lastSkid.set(c, [c.x, c.z]);
        const D = m.design, wx = (D.track || D.W / 2 + 0.08), za = -D.axle;
        for (const s of [-1, 1]) skid(c.x + Math.cos(c.h) * s * wx + Math.sin(c.h) * za, c.z - Math.sin(c.h) * s * wx + Math.cos(c.h) * za, c.h);
      }
    }
  }
  updateAnts(t);
  life.update(dt, H.target);
  hud.update(game, game.state.phase === 'intro' && game.state.time < 1.5);
});

const hud = createHUD();
H.start();
{ const rec = H.recordFlap; H.recordFlap = (ev) => { if (!muted) rec(ev); }; }

// ---- the debug / test hook -----------------------------------------------------------------------------------------
window.__game = {
  get state() { const s = game.state, p = s.player; return { phase: s.phase, time: +s.time.toFixed(2), raceTime: +s.raceTime.toFixed(2), car: p.key, lap: p.lap, cp: p.cp, laps: p.laps.map((v) => +v.toFixed(2)), best: p.best, finished: p.finished, position: game.positions().indexOf(p) + 1, x: +p.x.toFixed(2), z: +p.z.toFixed(2), speed: +Math.hypot(p.vx, p.vz).toFixed(2), slip: +p.slip.toFixed(2), autopilot: s.autopilot }; },
  cars: () => game.cars.map((c) => ({ key: c.key, lap: c.lap, cp: c.cp, laps: c.laps.map((v) => +v.toFixed(2)), finished: c.finished, x: +c.x.toFixed(1), z: +c.z.toFixed(1) })),
  setAutopilot(on = true) { game.state.autopilot = !!on; },
  key(code, down = true) { if (down) game.state.keys.add(code); else game.state.keys.delete(code); },
  keys() { return [...game.state.keys]; },
  /** put the player at a fraction of the lap (0 = the start line), lat units right of the centre line, speed along */
  teleport(frac, lat = 0, speed = 0) {
    const p = game.state.player, s = (24 + frac * track.L) % track.L, q = track.at(s);
    p.x = q.x + q.nx * lat; p.z = q.z + q.nz * lat; p.h = Math.atan2(q.tx, q.tz); p.vx = q.tx * speed; p.vz = q.tz * speed; p.idx = q.i;
    const rel = ((q.i - game.iStart) % track.N + track.N) % track.N; p.prevRel = rel; p.cp = game.cps.filter((c) => rel > c).length; camInit = false;
  },
  suggest: () => game.suggest(),
  selectCar, restart: restartRace,
  look(x, z, dist = 20, y = 1) { lookAt = { t: new T3.Vector3(x, y, z), dist }; },
  lookOff() { lookAt = null; },
  track: { L: track.L, N: track.N }, LAPS, T_GO,
};
