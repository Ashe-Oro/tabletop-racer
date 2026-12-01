// Race logic: arcade car physics with drift, wall and car collisions, the AI's racing line, checkpoints, laps,
// positions and the race states (intro -> countdown -> race -> finished). Pure simulation on the harness's fixed clock.
import { TRACK_HALF, WALL } from './track.js';
import { createItems, resetLoadout, wantsItem } from './items.js';
import { driveControls } from './drive.js';

export const LAPS = 3;
export const T_COUNT = 2.4;        // the countdown's "3" pops up at this time (the world has risen by then)
export const T_GO = T_COUNT + 3;   // GO

const BOOST_MULTIPLIER = 1.48;
const P = {   // the handling (units / s): ~8 car lengths a second flat out
  vmax: 31, accel: 24, brake: 46, reverse: 10, drag: 0.32, roll: 2.4,
  turn: 2.55, gripRoad: 7.5, gripDrift: 1.55, gripSlide: 3.2, radius: 1.35,
};

export function createGame(track, { onBump = () => {}, onLap = () => {}, itemsEnabled = true, random, onEffect, mobile } = {}) {
  const N = track.N, ds = track.ds;
  const iStart = Math.round(24 / ds);                 // the start line, 24 units along from the first control point
  const cps = [0.25, 0.5, 0.75].map((f) => Math.round(f * N));
  const rel = (i) => ((i - iStart) % N + N) % N;
  // the racing line: toward the inside of each bend (n is the driver's RIGHT; a left bend has curv > 0)
  const line = new Float32Array(N);
  {
    const raw = new Float32Array(N), W = Math.round(9 / ds);
    for (let i = 0; i < N; i++) raw[i] = Math.max(-3.4, Math.min(3.4, -track.curv[i] * 55));
    for (let i = 0; i < N; i++) { let s = 0; for (let k = -W; k <= W; k++) s += raw[track.wrap(i + k)]; line[i] = s / (2 * W + 1); }
  }
  const items = itemsEnabled ? createItems(track, random, onEffect) : null;
  const cars = [];
  const state = { phase: 'intro', time: 0, raceTime: 0, finishOrder: [], player: null, autopilot: false, keys: new Set() };

  function addCar(key, slot) {
    const c = { key, x: 0, z: 0, h: 0, vx: 0, vz: 0, steer: 0, yawRate: 0, idx: 0, lat: 0, prevRel: 0, lap: 0, cp: 0, lapStart: 0, laps: [], best: null,
      finished: false, finishTime: null, ai: null, slip: 0, throttle: 0, bumpT: 0, onCloth: false, slot };
    cars.push(c); return c;
  }
  function gridPose(slot) {   // 2 x 2 grid behind the line, staggered
    const s = iStart - Math.round((7 + slot * 5) / ds), p = track.at(s * ds);
    const side = slot % 2 ? 2.4 : -2.4;
    return { x: p.x + p.nx * side, z: p.z + p.nz * side, h: Math.atan2(p.tx, p.tz), i: p.i };
  }
  function reset() {
    items?.reset();
    state.phase = 'intro'; state.time = 0; state.raceTime = 0; state.finishOrder = [];
    for (const c of cars) {
      const g = gridPose(c.slot);
      Object.assign(c, { x: g.x, z: g.z, h: g.h, vx: 0, vz: 0, steer: 0, yawRate: 0, idx: g.i, lat: 0, lap: 0, cp: 0, lapStart: 0, laps: [], best: null, finished: false, finishTime: null, slip: 0, throttle: 0, bumpT: 0, stuckT: 0, reverseT: 0 });
      resetLoadout(c);
      c.prevRel = rel(g.i);
      if (c.ai) Object.assign(c.ai, { wob: c.ai.seed * 1.7 });
    }
  }

  function inputFor(c, dt, force = false) {
    if (c === state.player && !state.autopilot && !force) {
      return driveControls(state.keys, mobile);
    }
    // AI (and the player's autopilot): aim at a point ahead on the racing line, ease off for the bend coming
    const sp = Math.hypot(c.vx, c.vz), ai = c === state.player ? (c.pilot ||= { skill: 1, lane: 0, seed: 0.5, wob: 0 }) : c.ai;
    const look = Math.round((6.5 + sp * 0.42) / ds), ti = track.wrap(c.idx + look);
    if (!force) ai.wob = (ai.wob || 0) + dt * 0.35;
    const lane = ai.lane + Math.sin(ai.wob + ai.seed) * 0.9;
    const tl = Math.max(-TRACK_HALF + 1.6, Math.min(TRACK_HALF - 1.6, line[ti] + lane));
    const tx = track.x[ti] + track.nx(ti) * tl, tz = track.z[ti] + track.nz(ti) * tl;
    const want = Math.atan2(tx - c.x, tz - c.z), d = Math.atan2(Math.sin(want - c.h), Math.cos(want - c.h));
    let kmax = 0; for (let k = 4; k < Math.round(34 / ds); k += 3) kmax = Math.max(kmax, Math.abs(track.curv[track.wrap(c.idx + k)]));
    const vt = P.vmax * (c.boost > 0 ? BOOST_MULTIPLIER : 1) * ai.skill * Math.max(0.42, 1 - kmax * 4.2);
    // avoid the car just ahead (a little)
    let steerAdj = 0;
    for (const o of cars) { if (o === c) continue; const dx = o.x - c.x, dz = o.z - c.z, fwd = dx * Math.sin(c.h) + dz * Math.cos(c.h), side = dx * Math.cos(c.h) - dz * Math.sin(c.h); if (fwd > 0 && fwd < 7 && Math.abs(side) < 2.2) steerAdj += (side > 0 ? -0.35 : 0.35); }
    for (const hazard of items?.hazards ?? []) {
      const dx = hazard.x - c.x, dz = hazard.z - c.z;
      const ahead = dx * Math.sin(c.h) + dz * Math.cos(c.h);
      const side = dx * Math.cos(c.h) - dz * Math.sin(c.h);
      if (ahead > 0 && ahead < 11 && Math.abs(side) < 3) steerAdj += side > 0 ? -0.8 : 0.8;
    }
    if (!force && c.item && !c.finished && wantsItem(c, cars.filter(o => !o.finished), kmax < 0.04, items.hazards, items.darts)) items.use(c);
    const out = { throttle: sp < vt ? 1 : 0, brake: sp > vt + 3 ? 1 : 0, steer: Math.max(-1, Math.min(1, d * 2.4 + steerAdj)), hand: c === state.player && state.keys.has('Space') };
    // stuck against a wall or facing the wrong way: back out with the wheel turned the other way
    const fwd = c.vx * Math.sin(c.h) + c.vz * Math.cos(c.h);
    if (c.reverseT > 0) { c.reverseT -= dt; return { throttle: 0, brake: 1, steer: -Math.sign(d || 1), hand: false }; }
    if (dt > 0 && (fwd < 2 && Math.abs(d) > 0.25 || Math.abs(d) > 1.9)) c.stuckT = (c.stuckT || 0) + dt; else c.stuckT = 0;
    if (c.stuckT > 0.7) { c.stuckT = 0; c.reverseT = 0.8; }
    return out;
  }

  function physics(c, inp, dt) {
    const fx = Math.sin(c.h), fz = Math.cos(c.h), rx = Math.cos(c.h), rz = -Math.sin(c.h);   // forward, LEFT
    let vf = c.vx * fx + c.vz * fz, vl = c.vx * rx + c.vz * rz;
    const cloth = c.onCloth ? 0.93 : 1;
    // engine, brakes, drag
    if (inp.throttle) vf += P.accel * dt * (vf < 0 ? 2 : 1);
    if (inp.brake) vf -= (vf > 0.5 ? P.brake : P.accel * 0.7) * dt;
    if (inp.coast) vf = Math.sign(vf) * Math.max(0, Math.abs(vf) * (1 - P.drag * dt) - 11 * dt);
    else vf -= (P.drag * vf + (inp.throttle ? 0 : P.roll * Math.sign(vf))) * dt;
    if (!inp.throttle && !inp.brake && Math.abs(vf) < 0.3) vf = 0;
    vf = Math.max(-P.reverse, Math.min(P.vmax * (c.boost > 0 ? BOOST_MULTIPLIER : 1) * cloth * (c === state.player ? 1 : (c.ai ? c.ai.skill : 1)), vf));
    // steering: rate grows with speed, softens at the top; handbrake swings the tail
    c.steer += (inp.steer - c.steer) * (1 - Math.exp(-dt * 10));
    const sp = Math.abs(vf), turnK = Math.min(1, sp / 7) * (1 - 0.3 * Math.min(1, sp / P.vmax));
    const yaw = c.steer * P.turn * turnK * Math.sign(vf || 1) * (inp.hand ? 1.4 : 1);
    c.h += yaw * dt; c.yawRate = yaw;
    // grip: lateral slip decays; a handbrake or a hard turn at speed lets it slide (the drift)
    const hardTurn = Math.abs(c.steer) > 0.7 && sp > 0.72 * P.vmax;
    const grip = (inp.hand ? P.gripDrift : hardTurn ? P.gripSlide : P.gripRoad) * cloth;
    // the heading turned, so the old velocity now has a lateral part: re-project in the new frame
    const nfx = Math.sin(c.h), nfz = Math.cos(c.h), nrx = Math.cos(c.h), nrz = -Math.sin(c.h);
    const vx0 = fx * vf + rx * vl, vz0 = fz * vf + rz * vl;
    vf = vx0 * nfx + vz0 * nfz; vl = vx0 * nrx + vz0 * nrz;
    vl *= Math.exp(-grip * dt);
    if (inp.hand) vf -= vf * 0.6 * dt;
    c.slip = vl;
    c.vx = nfx * vf + nrx * vl; c.vz = nfz * vf + nrz * vl;
    c.x += c.vx * dt; c.z += c.vz * dt;
    c.throttle = inp.throttle;
  }

  function collide(c, dt) {
    // track walls: the kerb tabs stand at |lat| = WALL
    const n = track.nearest(c.x, c.z, c.idx, 40); c.idx = n.i; c.lat = n.lat;
    const lim = WALL - P.radius * 0.8;
    if (Math.abs(n.lat) > lim) {
      const s = Math.sign(n.lat), nx = track.nx(n.i) * s, nz = track.nz(n.i) * s;   // outward
      const push = Math.abs(n.lat) - lim; c.x -= nx * push; c.z -= nz * push;
      const vn = c.vx * nx + c.vz * nz;
      if (vn > 0) { c.vx -= nx * vn * 1.35; c.vz -= nz * vn * 1.35; c.vx *= 0.92; c.vz *= 0.92; bump(c, vn, c.x + nx * 1.2, c.z + nz * 1.2); }
    }
  }
  function carPairs() {
    for (let i = 0; i < cars.length; i++) for (let j = i + 1; j < cars.length; j++) {
      const a = cars[i], b = cars[j], dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), m = P.radius * 2;
      if (d < m && d > 1e-4) {
        const ux = dx / d, uz = dz / d, push = (m - d) / 2;
        a.x -= ux * push; a.z -= uz * push; b.x += ux * push; b.z += uz * push;
        const rv = (b.vx - a.vx) * ux + (b.vz - a.vz) * uz;
        if (rv < 0) { const imp = -rv * 0.7; a.vx -= ux * imp; a.vz -= uz * imp; b.vx += ux * imp; b.vz += uz * imp; bump(a, imp * 0.7, (a.x + b.x) / 2, (a.z + b.z) / 2); }
      }
    }
  }
  function bump(c, strength, x, z) { if (strength > 3 && state.time - c.bumpT > 0.45) { c.bumpT = state.time; onBump(c, strength, x, z); } }

  function laps(c) {
    if (c.finished) return;
    const r = rel(c.idx);
    if (c.cp < 3 && r >= cps[c.cp] && r < cps[c.cp] + Math.round(30 / ds)) c.cp++;
    if (c.prevRel > N * 0.8 && r < N * 0.2) {     // crossed the line going forward
      if (c.cp === 3) {
        const t = state.raceTime - c.lapStart; c.laps.push(t); if (c.best === null || t < c.best) c.best = t;
        c.lapStart = state.raceTime; c.cp = 0; c.lap++;
        if (c.lap > LAPS) { c.finished = true; c.finishTime = state.raceTime; state.finishOrder.push(c); }
        onLap(c, t);
      }
    }
    c.prevRel = r;
  }
  function score(c) {
    if (c.finished) return 1e9 - state.finishOrder.indexOf(c);
    const r = rel(c.idx), adj = c.cp === 0 && r > N / 2 ? r - N : r;
    return (c.lap - 1) * N + adj;
  }
  function positions() { return cars.slice().sort((a, b) => score(b) - score(a)); }

  function step(dt) {
    state.time += dt;
    if (state.phase === 'intro' && state.time >= T_GO) {
      state.phase = 'race'; state.raceTime = 0;
      for (const c of cars) { c.lap = 1; c.cp = 0; c.lapStart = 0; }
    }
    const racing = state.phase === 'race' || state.phase === 'finished';
    if (racing) state.raceTime += dt;
    for (const c of cars) {
      let inp = racing ? inputFor(c, dt) : { throttle: 0, brake: 0, steer: 0, hand: false };
      if (c.finished && c === state.player && !state.autopilot) inp = { ...inputFor(c, dt), throttle: 0, brake: 0.3 };   // coast after the flag
      else if (c.finished) inp = { ...inp, throttle: inp.throttle * 0.6 };
      c.onCloth = c.x > 12 && c.x < 40;
      if (c.spin > 0) inp = { throttle: 0, brake: 0, steer: 0, hand: false };
      physics(c, inp, dt);
    }
    carPairs();
    for (const c of cars) { collide(c, dt); if (racing) laps(c); }
    if (racing) items?.step(dt, cars.filter(c => !c.finished));
    if (state.phase === 'race' && state.player && state.player.finished) state.phase = 'finished';
  }
  const suggest = (dt = 1 / 30) => inputFor(state.player, dt, true);
  return { suggest, cars, obstacles: Object.freeze([]), items, state, addCar, reset, step, positions, line, iStart, cps, gridPose, P };
}
