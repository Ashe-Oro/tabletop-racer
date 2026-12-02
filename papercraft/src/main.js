/* Tabletop Racer, papercraft edition: the scene, the world build and the wiring.
 *
 * PAPER SPEC
 * The original picnic spread is described below. Each additional circuit supplies its own
 * spline, ground engraving, colours and folding scenery in tracks/.
 * BRIEF    a Micro Machines-style toy race on a wooden picnic table, summer afternoon in the open air; a gingham cloth
 *          strip, picnic scenery (ketchup, mustard, plate, red cups, bottle caps, napkins,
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
 * LENS     fov 26, pitch 50 (chase) / 56 (opening overview), crisp printed detail across the frame.
 * FORMAT   16:9 browser game; review stills 1600x900, gameplay video 1280x720 @30.
 * GROUND   plank table: long boards with grain, knots, dark gaps; a gingham strip with stitched hems; a torn grey road
 *          with rumble strips, a dashed centre line, a checker start line, cup-ring stains, crumbs, a fallen leaf.
 * LAYOUT   a closed circuit (21 control points, ~680 units) with the start straight on the left running up-screen;
 *          a wicker basket, orchard, cottages, windmills and sandwich plates in 16 groups along both banks.
 *          Alternating printed kerb tabs follow the edges of the road.
 * MOTION   the gantry opens at the grid; the first drive past each picnic cluster unfolds its cutouts; flat stacks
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
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge } from 'papercraft/lib/paperkit-3d.js';
import { createLife } from 'papercraft/lib/paper-life.js';
import { createHarness } from './harness.js';
import { buildTrack, WALL, START_DISTANCE } from './track.js';
import { buildCar, ORDER } from './cars.js';
import { createGame, T_COUNT, T_GO, LAPS } from './game.js';
import { createHUD } from './hud.js';
import { createScenery } from './track-scenery.js';
import { selectPaperTrack, paperLens } from './tracks.js';
import { printCircuit } from './road-print.js';
import { trackPicker } from './track-picker.js';
import { countdownPositions } from './scenery.js';
import { createMobile } from './mobile.js';
import { itemArt } from './item-art.js';
import { ITEMS } from './items.js';
import * as PR from './props.js';

const params = new URLSearchParams(location.search);
const definition = selectPaperTrack(params);
const C = definition.palette;
const picnic = definition.id === 'picnic';
document.title = definition.name + ' · Papercraft Grand Prix';
const itemsEnabled = params.get('items') !== '0';
// Big print canvases (the ground sheet) draw thousands of small marks: keep them on the CPU raster path. Accelerated 2D
// canvases are several times slower for this on software GL and many integrated GPUs (measured: 48 s vs 6 s build).
{ const gc = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function (type, opts) { return type === '2d' && this.width * this.height > 2e6 ? gc.call(this, type, { willReadFrequently: true, ...(opts || {}) }) : gc.call(this, type, opts); }; }
const track = buildTrack(0.5, definition);
const START = track.at(START_DISTANCE);

const H = createHarness({
  ground: C.ground, stock: picnic ? '#f7efe0' : '#f6f3e9',
  bounds: { x0: -240, x1: 240, z0: -240, z1: 156 },
  view: { pitch: 50, dist: 64, fov: 26, target: [START.x + 6, 1, START.z - 8] },
  roam: true, autoOpen: false, crossTurn: 26,
  light: {
    leak: C.shadow, shadowExtent: 64, distance: 215, fillIntensity: 0.68, skyIntensity: 0.36,
    ...definition.light,
  },
  lens: paperLens(definition),
});
const { THREE: T3 } = H;
// ---- the printed ground -------------------------------------------------------------------------------------------
const detail = picnic ? { x0: -150, x1: 150, z0: -104, z1: 92 } : {
  x0: Math.floor(Math.min(...track.x)) - 26, x1: Math.ceil(Math.max(...track.x)) + 26,
  z0: Math.floor(Math.min(...track.z)) - 26, z1: Math.ceil(Math.max(...track.z)) + 26,
};
H.printGround(tools => printCircuit(tools, H.bounds, track, definition), { detailArea: detail });

const picker = trackPicker(definition);
const mobile = createMobile(params, itemsEnabled, () => game.state.keys.clear(), restartRace, picker, definition.name);
if (!mobile) document.querySelector('.skins').after(picker);
const game = createGame(track, {
  itemsEnabled, mobile: mobile?.input,
  onEffect: (kind, p) => burst.spawn([p.x, 1.2, p.z], {
    count: kind === 'blast' ? 38 : 20, speed: kind === 'blast' ? [3, 7] : [1.8, 4.2], scale: 2.8,
  }),
  onBump: (c, s, x, z) => { burst.spawn([x, 0.8, z], { count: Math.min(14, 4 + Math.round(s)), speed: [0.6, 1.4], scale: 0.9 }); H.recordFlap({ size: Math.min(0.7, 0.15 + s * 0.03), up: false, pan: 0, distance: Math.hypot(x - game.state.player.x, z - game.state.player.z) * 0.3 }); },
});
const scenery = createScenery(H, track, definition);

// ---- kerb tabs: a fence of small printed tabs lining both edges, alternating red and cream ---------------------------
{
  const tab = [[-1.0, 0], [1.0, 0], [1.0, 0.75], [0.8, 1.05], [-0.8, 1.05], [-1.0, 0.75]];
  const tabPrint = (base, mark) => (P) => { P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.1), 0.5); P.felt(0.4); P.layer((g) => { g.beginPath(); g.arc(0, 0.55, 0.26, 0, 7); g.fill(); }, mark, { lip: 0.5, shadow: 0.6 }); };
  const mats = [H.printed(tab, tabPrint(C.kerb, C.cream), { cross: true }), H.printed(tab, tabPrint(C.kerbLight ?? C.cream, C.kerb), { cross: true })];
  // Every tab has the same cut and lean. Stamp each ink colour in a single instanced mesh.
  const tabsPerSide = Math.ceil(track.L / 2.25);
  const groups = mats.map((materials, ink) => {
    const count = 2 * Math.floor((tabsPerSide + 1 - ink) / 2);
    const batch = new T3.InstancedMesh(makeCard(tab, { materials }).geometry, materials, count);
    batch.castShadow = batch.receiveShadow = true;
    H.scene.add(batch);
    return batch;
  });
  const stamp = new T3.Object3D(), counts = [0, 0];
  stamp.rotation.order = 'YXZ';
  stamp.rotation.x = -0.52;
  for (const side of [-1, 1]) {
    for (let k = 0; k < tabsPerSide; k++) {
      const p = track.at(k * track.L / tabsPerSide);
      stamp.position.set(p.x + p.nx * side * (WALL + 0.15), 0.035, p.z + p.nz * side * (WALL + 0.15));
      stamp.rotation.y = Math.atan2(-p.nx * side, -p.nz * side);
      stamp.updateMatrix();
      groups[k % 2].setMatrixAt(counts[k % 2]++, stamp.matrix);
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
    P.layer((g) => { g.save(); g.translate(0, bot + 1.65); g.scale(1, -1); g.font = 'bold 1.25px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(picnic ? 'TABLETOP  GRAND  PRIX' : definition.name.toUpperCase(), 0, 0); g.restore(); }, '#c0392b', { lip: 0.5, shadow: 0.7 });
  };
  const yaw = Math.atan2(-START.tx, -START.tz);
  if (picnic) {
    const gate = H.popup(pts, paint, { x: START.x, z: START.z, yaw });
    H.cue(0.05, () => H.fold(gate));
  } else {
    const gate = makeCard(pts, { paint, ...H.cardOpts(START.x, START.z) });
    gate.position.set(START.x, 0.03, START.z);
    gate.rotation.y = yaw;
    H.scene.add(gate);
  }
}

// ---- countdown flash cards: their own hinges, raised by the race clock ---------------------------------------------
const countCards = [];
{
  const positions = countdownPositions(track);
  [['3', '#c8463a'], ['2', '#d99a1e'], ['1', '#2e5fae'], ['GO', '#4f8a3c']].forEach(([t, col], i) => {
    const [pts, paint] = PR.flashCard(t, col);
    const card = makeCard(pts, { paint, paper: H.paper, thickness: 0.08, edgeWidth: 0.08, pxPerUnit: 40, seed: 900 + i });
    const h = hinge(card, { at: new T3.Vector3(positions[i].x, 0.05, positions[i].z), yaw: 0.12 - i * 0.05, open: 0, size: 0.6, rest: 0.03 });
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
if (picnic) life.fallers({ count: 10, cut: 'leaf', colors: ['#8aa53f', '#a9b54d', '#d9a23a'], size: [0.38, 0.55], fall: [0.5, 0.8], land: 10 });
const pieces = scenery.snapshot();
const fruit = pieces.filter(p => p.kind === 'melon').map(p => [p.x, p.z]);
if (fruit.length) life.flyers({ count: 5, colors: ['#f2e6cc', '#e8b84a', '#d97a4a'], size: 0.42, roam: 3.2, height: [0.9, 2.0], anchors: fruit });
life.cloudShadows({ count: 3, size: [16, 26], alpha: 0.1, speed: 0.4, color: '#2a1a10' });
const burst = life.bursts({ capacity: 96, colors: ['#f2e6cc', '#c8463a', '#e3b12f', '#f7efe0'], size: [0.08, 0.14] });

// ants: little flat cut-outs marching round a loop between a sandwich plate
const ants = [];
if (picnic) {
  const antPts = [[0, 0.62], [0.16, 0.46], [0.12, 0.3], [0.2, 0.12], [0.12, -0.1], [0.2, -0.4], [0, -0.62], [-0.2, -0.4], [-0.12, -0.1], [-0.2, 0.12], [-0.12, 0.3], [-0.16, 0.46]];
  const legs = [[0.5, 0.25], [0.55, -0.05], [0.5, -0.3]];
  const antDraw = P2.fromDrawing((g) => { g.translate(0, 0.72); P2.draw2.ell(g, 0, 0.4, 0.14, 0.15); P2.draw2.ell(g, 0, 0.1, 0.12, 0.16); P2.draw2.ell(g, 0, -0.32, 0.2, 0.28); g.lineWidth = 0.08; for (const [lx, ly] of legs) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, 0.1); g.lineTo(s * lx, ly); g.strokeStyle = '#000'; g.stroke(); } }, { w: 1.4, h: 1.5, name: 'ant' });
  void antPts;
  const ant = makeCard(antDraw, { paint: (P) => { P.fill('#3a2418'); P.felt(0.3); }, paper: H.paper, thickness: 0.05, edgeWidth: 0.03, pxPerUnit: 48, seed: 990, back: false, folds: [], contact: null });
  const { x: ax, z: az } = pieces.find(p => p.kind === 'plate');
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
const WIDE = { t: new T3.Vector3(-6, 0, 0), dist: 422, pitch: 56 };
if (!picnic) {
  WIDE.t.set((detail.x0 + detail.x1) / 2, 0, (detail.z0 + detail.z1) / 2 + 5);
  WIDE.dist = Math.max((detail.x1 - detail.x0) * 1.5, (detail.z1 - detail.z0) * 2.1);
}
const CHASE = picnic ? { dist: 66, pitch: 50 } : { dist: 81, pitch: 40 };
const FINISH = { dist: 110, pitch: 54 };
// Leave the gate to the left of the results sheet while the other cars finish.
const finishTarget = new T3.Vector3(START.x + 21, 1, START.z + 2);
const camT = new T3.Vector3(), camGoal = new T3.Vector3(), focus = new T3.Vector3();
let camInit = false, lookAt = null, finK = 0;
const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
H.setCameraController((time, dt, ctx) => {
  const p = game.state.player;
  const lead = Math.min(1, Math.hypot(p.vx, p.vz) / game.P.vmax);
  camGoal.set(p.x + p.vx * 0.36 + Math.sin(p.h) * 2 * lead, 1, p.z + p.vz * 0.36 + Math.cos(p.h) * 2 * lead);
  if (!camInit || dt === 0) { camT.copy(camGoal); camInit = true; } else camT.lerp(camGoal, 1 - Math.exp(-dt * 4.2));
  const k = lookAt ? 0 : 1 - sm(1.2, 4.6, time);   // the opening overview eases into the chase lens
  const e = k * k * (3 - 2 * k);
  finK += ((game.state.phase === 'finished' ? 1 : 0) - finK) * (1 - Math.exp(-dt * 1.2));   // after the flag the lens backs off
  const cd = CHASE.dist + (FINISH.dist - CHASE.dist) * finK, cp = CHASE.pitch + (FINISH.pitch - CHASE.pitch) * finK;
  // frame.wide = 0.9 on the 16:10 desktop. Extra-wide phones still need room for the north and south verges.
  const overviewDist = Math.max(386, WIDE.dist * 0.9 / ctx.frame.wide);
  const dist = lookAt ? lookAt.dist : cd + (overviewDist - cd) * e, pitch = (cp + (WIDE.pitch - cp) * e) * Math.PI / 180;
  if (lookAt) ctx.target.copy(lookAt.t);
  else ctx.target.copy(camT).lerp(finishTarget, finK).lerp(WIDE.t, e);
  ctx.camera.position.set(ctx.target.x, ctx.target.y + Math.sin(pitch) * dist, ctx.target.z + Math.cos(pitch) * dist);
  const far = Math.max(600, Math.ceil(dist + 200));
  if (ctx.camera.far !== far) { ctx.camera.far = far; ctx.camera.updateProjectionMatrix(); }
  ctx.camera.lookAt(ctx.target);
  focus.set(p.x, 1.0, p.z).lerp(ctx.target, lookAt ? 1 : e);
  ctx.setFocus(focus.x, focus.y, focus.z);
  const shadow = ctx.lights.key.shadow.camera;
  const extent = 64 + Math.round(e * 80);
  if (shadow.right !== extent) {
    shadow.left = shadow.bottom = -extent;
    shadow.right = shadow.top = extent;
    shadow.updateProjectionMatrix();
  }
  if (ctx.target.distanceTo(ctx.shadowAt) > 2) { ctx.shadowAt.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.shadowAt); }
});

// ---- input --------------------------------------------------------------------------------------------------------
const GAME_KEYS = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space']);
let muted = false;
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey || mobile?.paused || e.target instanceof HTMLSelectElement) return;
  if ((e.code === 'KeyE' || e.code === 'Enter') && !(e.code === 'Enter' && e.target.closest?.('button, a'))) {
    e.preventDefault();
    if (!e.repeat) usePlayerItem();
    return;
  }
  if (GAME_KEYS.has(e.code)) { mobile?.input.useKeyboard(); game.state.keys.add(e.code); e.preventDefault(); }
  if ((e.code === 'KeyR' || e.code === 'KeyH') && !e.repeat) restartRace();
  if (e.code === 'KeyM') muted = !muted;
  const d = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3, Numpad1: 0, Numpad2: 1, Numpad3: 2, Numpad4: 3 }[e.code];
  if (d !== undefined) selectCar(ORDER[d]);
});
addEventListener('keyup', (e) => game.state.keys.delete(e.code));
addEventListener('blur', () => game.state.keys.clear());
function usePlayerItem() {
  if (game.state.phase === 'race' && !game.state.autopilot) game.items?.use(game.state.player);
}
function restartRace() { lookAt = null; window.__papercraft.restart(); window.__papercraft.resume?.(); }
function selectCar(k) {
  const ph = game.state.phase;
  if (ph === 'finished') { assign(k); restartRace(); return; }
  if (ph === 'intro') { assign(k); const t = game.state.time; game.reset(); game.state.time = t; }
}

// ---- the step: race, visuals, countdown -----------------------------------------------------------------------------
let leftGrid = false;
let shown = [false, false, false, false], folded = false;
H.onRestart(() => {
  scenery.reset(); lookAt = null; leftGrid = false;
  mobile?.reset(); game.reset(); skidI = 0; skids.count = 0; camInit = false; finK = 0; shown = [false, false, false, false]; folded = false;
  for (const h of countCards) h.reset(0);
  life.reset(H.target);
});
const lastSkid = new Map();
H.onStep((t, dt) => {
  if (mobile?.input.takeItem()) usePlayerItem();
  game.step(dt);
  if (game.state.phase === 'race') {
    const player = game.state.player;
    if (!leftGrid) {
      const grid = game.gridPose(player.slot);
      leftGrid = Math.hypot(player.x - grid.x, player.z - grid.z) > 2;
    }
    if (leftGrid) scenery.update(player.x, player.z);
  }
  mobile?.draw(game.state);
  drawItems?.(t);
  // countdown cards flap up one by one, then fold away
  for (let i = 0; i < 4; i++) if (!shown[i] && game.state.time >= T_COUNT + i) { shown[i] = true; countCards[i].set(1, 0); H.recordFlap({ size: 0.6, up: true, pan: 0.3 }); }
  if (!folded && game.state.time >= T_GO + 2.2) { folded = true; countCards.forEach((h, i) => h.set(0, i * 0.12)); }
  for (const h of countCards) h.update(dt);
  for (const c of game.cars) {
    const m = models[c.key], vf = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
    m.root.position.set(c.x, 0, c.z); m.root.rotation.y = c.h + (c.spin > 0 ? Math.PI * 2 * c.spin / c.spinDuration : 0);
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

const hud = createHUD(itemsEnabled, !!mobile);
const drawItems = game.items && itemArt(H, game);
H.paused = () => mobile?.paused;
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
    const p = game.state.player, s = START_DISTANCE + frac * track.L, q = track.at(s);
    p.x = q.x + q.nx * lat; p.z = q.z + q.nz * lat; p.h = Math.atan2(q.tx, q.tz); p.vx = q.tx * speed; p.vz = q.tz * speed; p.idx = q.i;
    const rel = ((q.i - game.iStart) % track.N + track.N) % track.N; p.prevRel = rel; p.cp = game.cps.filter((c) => rel > c).length; camInit = false;
  },
  giveItem(id) {
    if (game.items && Object.hasOwn(ITEMS, id)) game.state.player.item = id;
  },
  get loadout() {
    const { item, spin, shield, boost, steer } = game.state.player;
    return { item, spin, shield, boost, steer };
  },
  suggest: () => game.suggest(),
  selectCar, restart: restartRace,
  look(x, z, dist = 20, y = 1) { lookAt = { t: new T3.Vector3(x, y, z), dist }; },
  lookOff() { lookAt = null; },
  popups: () => scenery.snapshot(),
  track: { id: definition.id, L: track.L, N: track.N, atFraction: f => track.at(START_DISTANCE + f * track.L) }, LAPS, T_GO,
};
