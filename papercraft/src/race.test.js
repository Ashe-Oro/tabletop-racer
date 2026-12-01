import { describe, expect, it } from 'vitest';
import { MobileInput } from '../../src/game/mobile-input';
import { buildTrack, TRACK_HALF, WALL } from './track.js';
import { createGame, LAPS } from './game.js';
import { sceneryLayout, clearOfRoad } from './scenery.js';
import { driveControls } from './drive.js';
import { ITEMS, createItems, resetLoadout, wantsItem } from './items.js';

const track = buildTrack();
const dt = 1 / 60;

describe('paper car controls', () => {
  it('maps rightward tilt to negative yaw, with zero steer at neutral', () => {
    const input = new MobileInput(), keys = new Set();
    input.press(1, 'gas');
    input.neutral = 9;
    for (const roll of [6, 9, 12]) {
      input.roll = roll;
      expect(driveControls(keys, input)).toMatchObject({ steer: 0, throttle: 1 });
    }
    input.roll = 31;
    expect(driveControls(keys, input).steer).toBe(-1);
    input.release(1);
    expect(driveControls(keys, input)).toMatchObject({ throttle: 0, brake: 0, coast: true });
  });
  it('keeps independent keyboard throttle, reverse and handbrake until gas takes over', () => {
    const input = new MobileInput(), keys = new Set(['KeyW', 'KeyS', 'KeyA', 'Space']);
    input.roll = 22; input.useKeyboard();
    expect(driveControls(keys, input)).toEqual(driveControls(keys));
    expect(driveControls(keys, input)).toEqual({ throttle: 1, brake: 1, steer: 1, hand: true });
    keys.clear();
    expect(driveControls(keys, input).steer).toBe(0);
    input.press(1, 'gas');
    expect(driveControls(keys, input).steer).toBe(-1);
  });
  it('lets a driving key take over from Reverse, then restores the held thumb and tilt', () => {
    const input = new MobileInput(), keys = new Set();
    input.roll = 22;
    input.press(1, 'reverse');
    expect(driveControls(keys, input)).toMatchObject({ throttle: 0, brake: 1, steer: -1, coast: false });
    input.useKeyboard();
    keys.add('ArrowUp');
    expect(driveControls(keys, input)).toEqual({ throttle: 1, brake: 0, steer: 0, hand: false });
    keys.clear();
    expect(driveControls(keys, input)).toMatchObject({ throttle: 0, brake: 1, steer: -1 });
    input.press(2, 'gas');
    expect(driveControls(keys, input)).toMatchObject({ throttle: 1, brake: 0, coast: false });
    input.release(2);
    expect(driveControls(keys, input).brake).toBe(1);
  });
  it('brakes forward motion into capped reverse and coasts to rest when the thumb lifts', () => {
    const mobile = new MobileInput(), game = createGame(track, { mobile, itemsEnabled: false });
    const player = game.addCar('stripe', 0);
    game.state.player = player;
    game.reset(); game.state.phase = 'race';
    const p = track.at(20);
    Object.assign(player, { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), vx: 12 * p.tx, vz: 12 * p.tz, idx: p.i });
    const speed = () => player.vx * Math.sin(player.h) + player.vz * Math.cos(player.h);
    mobile.press(1, 'reverse');
    for (let i = 0; i < 12; i++) game.step(dt);
    expect(speed()).toBeGreaterThan(0);
    expect(speed()).toBeLessThan(4);
    for (let i = 0; i < 60; i++) game.step(dt);
    expect(speed()).toBeCloseTo(-game.P.reverse, 5);
    mobile.release(1);
    for (let i = 0; i < 30; i++) {
      const before = speed();
      game.step(0.05);
      expect(speed()).toBeGreaterThanOrEqual(before - 1e-8);
      expect(speed()).toBeLessThan(1e-8);
    }
    expect(speed()).toBeCloseTo(0, 8);
  });
  it.each([['KeyS', -1], ['ArrowDown', 1], ['reverse thumb', 1]])(
    'clears a head-on kerb monotonically with %s and steers while backing away', (control, side) => {
      const mobile = control === 'reverse thumb' ? new MobileInput() : undefined;
      const game = createGame(track, { mobile, itemsEnabled: false });
      const player = game.addCar('stripe', 0);
      game.state.player = player;
      game.reset(); game.state.phase = 'race';
      const p = track.at(24), nx = side * p.nx, nz = side * p.nz;
      const clearance = () => WALL - (player.x - p.x) * nx - (player.z - p.z) * nz;
      Object.assign(player, {
        x: p.x + nx * (WALL - 2), z: p.z + nz * (WALL - 2), h: Math.atan2(nx, nz), idx: p.i,
      });
      game.state.keys.add('ArrowUp');
      for (let i = 0; i < 45; i++) game.step(dt);
      const contact = clearance();
      expect(contact).toBeLessThan(1.2);
      expect(Math.hypot(player.vx, player.vz)).toBeLessThan(1);
      game.state.keys.clear();
      if (mobile) mobile.press(1, 'reverse');
      else game.state.keys.add(control);
      for (let i = 0; i < 45; i++) {
        const previous = clearance();
        game.step(dt);
        expect(clearance()).toBeGreaterThan(previous);
      }
      expect(clearance() - contact).toBeGreaterThan(3);
      expect(player.vx * nx + player.vz * nz).toBeLessThan(-8);
      const heading = player.h;
      if (mobile) { mobile.fallback = true; mobile.press(2, 'left'); }
      else game.state.keys.add('ArrowLeft');
      for (let i = 0; i < 18; i++) game.step(dt);
      expect(player.h).toBeLessThan(heading - 0.3);
      expect(clearance() - contact).toBeGreaterThan(5);
    },
  );
  it('coasts to rest without reversing on low frame rates after releasing Gas', () => {
    const mobile = new MobileInput(), game = createGame(track, { mobile, itemsEnabled: false });
    const player = game.addCar('stripe', 3);
    game.state.player = player;
    game.reset(); game.state.phase = 'race';
    mobile.press(1, 'gas');
    for (let i = 0; i < 12; i++) game.step(0.05);
    expect(Math.hypot(player.vx, player.vz)).toBeGreaterThan(10);
    mobile.release(1);
    for (let i = 0; i < 50; i++) {
      game.step(0.05);
      expect(player.vx * Math.sin(player.h) + player.vz * Math.cos(player.h)).toBeGreaterThan(-1e-10);
    }
    expect(Math.hypot(player.vx, player.vz)).toBeCloseTo(0, 10);
  });
  it('routes fallback arrows through the same physics and consumes one use per press', () => {
    const input = new MobileInput();
    input.fallback = true;
    input.press(1, 'left'); input.press(2, 'item');
    expect(driveControls(new Set(), input).steer).toBe(1);
    expect(input.takeItem()).toBe(true);
    expect(input.takeItem()).toBe(false);
  });
});

function car(distance = 0) {
  const p = track.at(24 + distance);
  const c = { x: p.x, z: p.z, h: Math.atan2(p.tx, p.tz), idx: p.i, vx: 0, vz: 0 };
  resetLoadout(c);
  return c;
}
function openTable(effect) {
  const items = createItems(track, () => 0, effect);
  for (const s of items.spots) s.cooldown = 200;
  return items;
}
function moveAhead(c, other, ahead, side = 0) {
  const x = Math.sin(c.h), z = Math.cos(c.h);
  other.x = c.x + x * ahead + z * side;
  other.z = c.z + z * ahead - x * side;
}
function advance(items, cars, frames) {
  for (let i = 0; i < frames; i++) items.step(dt, cars);
}
describe('paper items', () => {
  it('places five collectible rows inside the kerbs and rolls every item', () => {
    const seen = new Set(), count = Object.keys(ITEMS).length;
    for (let i = 0; i < count; i++) {
      const items = createItems(track, () => (i + 0.5) / count);
      expect(items.spots).toHaveLength(15);
      for (const p of items.spots) expect(track.distTo(p.x, p.z)).toBeLessThan(TRACK_HALF - 1);
      const c = Object.assign(car(), items.spots[0]);
      items.step(dt, [c]); seen.add(c.item);
    }
    expect(seen.size).toBe(count);
  });
  it('leaves occupied slots alone, spends once and respawns after four seconds', () => {
    const items = createItems(track, () => 0), [first, second] = items.spots;
    const c = Object.assign(car(), first);
    items.step(dt, [c]); expect(first.cooldown).toBe(4);
    Object.assign(c, { x: second.x, z: second.z });
    items.step(dt, [c]); expect(second.cooldown).toBe(0);
    expect(items.use(c)).toBe('bullet'); expect(items.use(c)).toBeUndefined();
    advance(items, [], 237); expect(first.cooldown).toBeGreaterThan(0);
    advance(items, [], 4); expect(first.cooldown).toBe(0);
  });
  it.each(['bullet', 'shotgun'])('%s spins a target, reduces speed and respects recovery', kind => {
    const items = openTable(), a = car(), b = car();
    moveAhead(a, b, 8, kind === 'shotgun' ? 2.2 : 0);
    b.vz = 20; a.item = kind; items.use(a);
    expect(items.darts).toHaveLength(kind === 'shotgun' ? 3 : 1);
    advance(items, [a, b], 10);
    expect(b.spin).toBeGreaterThan(0); expect(b.vz).toBe(8); expect(a.spin).toBe(0);
    a.item = kind; items.use(a); advance(items, [a, b], 10); expect(b.vz).toBe(8);
  });
  it('arms a dropped bomb before proximity detonation and bursts on its fuse alone', () => {
    const events = [], items = openTable(type => events.push(type)), a = car(), b = car();
    a.item = 'bomb'; items.use(a); moveAhead(a, b, -3.2);
    advance(items, [a, b], 20); expect(items.hazards).toHaveLength(1); expect(b.spin).toBe(0);
    advance(items, [a, b], 10); expect(items.hazards).toHaveLength(0); expect(b.spin).toBeGreaterThan(0);
    const c = car(); c.item = 'bomb'; items.use(c); advance(items, [], 160);
    expect(events.filter(e => e === 'blast')).toHaveLength(2);
  });
  it('drops a slick behind the car, protects its owner briefly and expires', () => {
    const items = openTable(), a = car(), b = car(); a.item = 'oil'; items.use(a);
    moveAhead(a, b, -3.2); Object.assign(a, { x: b.x, z: b.z });
    items.step(dt, [a, b]); expect(a.spin).toBe(0); expect(b.spin).toBeGreaterThan(0);
    advance(items, [], 850); expect(items.hazards).toHaveLength(0);
  });
  it('absorbs one incoming volley, then allows another hit after grace', () => {
    const items = openTable(), a = car(), b = car(); moveAhead(a, b, 6);
    b.item = 'shield'; items.use(b); a.item = 'shotgun'; items.use(a);
    advance(items, [a, b], 12); expect(b.shield).toBe(0); expect(b.spin).toBe(0);
    advance(items, [a, b], 40); a.item = 'bullet'; items.use(a);
    advance(items, [a, b], 12); expect(b.spin).toBeGreaterThan(0);
  });
  it('expires an unused shield at six seconds and gives nitro an immediate kick', () => {
    const items = openTable(), c = car();
    c.item = 'shield'; items.use(c); advance(items, [c], 350); expect(c.shield).toBeGreaterThan(0);
    advance(items, [c], 11); expect(c.shield).toBe(0);
    c.item = 'nitro'; items.use(c); expect(c.boost).toBe(1.6); expect(Math.hypot(c.vx, c.vz)).toBeCloseTo(12);
    advance(items, [c], 100); expect(c.boost).toBe(0);
  });
  it.each([
    ['bullet', 15, 0, true], ['bullet', 15, 5, false], ['shotgun', 10, 3, true],
    ['oil', -9, 0, true], ['bomb', 9, 0, false], ['shield', -10, 0, true], ['shield', -30, 0, false],
  ])('rival decision for %s with traffic at (%i, %i)', (kind, ahead, side, use) => {
    const a = car(), b = car(); moveAhead(a, b, ahead, side);
    Object.assign(a, { item: kind, heldTime: 1 });
    expect(wantsItem(a, [a, b], false, [], [])).toBe(use);
  });
  it('saves nitro for a straight and waits after collecting it', () => {
    const a = car(); a.item = 'nitro'; a.vx = 28;
    expect(wantsItem(a, [], true, [], [])).toBe(false);
    a.heldTime = 1;
    expect(wantsItem(a, [], false, [], [])).toBe(false);
    expect(wantsItem(a, [], true, [], [])).toBe(true);
  });
});

describe('picnic circuit', () => {
  it('keeps the footprint of every picnic group beyond the road and kerbs', () => {
    const scenery = sceneryLayout(track);
    expect(scenery.length).toBeGreaterThan(30);
    expect(scenery.some(p => p.kind === 'basket')).toBe(true);
    for (const { x, z, r } of scenery) expect(clearOfRoad(track, x, z, r)).toBe(true);
    expect(createGame(track).obstacles).toEqual([]);
  });
  it('steers away from a deployed hazard just ahead on the racing line', () => {
    const game = createGame(track);
    const player = game.addCar('stripe', 1);
    game.state.player = player; game.reset();
    const onLine = game.suggest(0).steer;
    const h = { kind: 'oil' };
    moveAhead(player, h, 6, 0.5);
    game.items.hazards.push(h);
    expect(game.suggest(0).steer).toBeLessThan(onLine);
    moveAhead(player, h, -6, 0.5);
    expect(game.suggest(0).steer).toBe(onLine);
  });
  it.each([true, false])('finishes three checked laps with items enabled = %s', enabled => {
    let seed = 501;
    const game = createGame(track, { itemsEnabled: enabled, random: () => ((seed = seed * 16807 % 2147483647) / 2147483647) });
    for (let i = 0; i < 4; i++) game.addCar('car' + i, i).ai = { skill: 0.95, lane: i - 1.5, seed: i, wob: 0 };
    game.state.player = game.cars[3]; game.state.autopilot = true; game.reset();
    const checkpoints = [], player = game.state.player;
    let last = 0, sawItem = false;
    for (let i = 0; i < 180 * 60 && game.cars.some(c => !c.finished); i++) {
      game.step(dt);
      sawItem ||= game.cars.some(c => c.item);
      if (player.cp !== last) checkpoints.push(player.cp);
      last = player.cp;
    }
    expect(checkpoints).toEqual(Array(LAPS).fill([1, 2, 3, 0]).flat());
    expect(game.state.phase).toBe('finished');
    expect(game.state.finishOrder).toHaveLength(4);
    for (const c of game.cars) expect(c.laps).toHaveLength(LAPS);
    expect(sawItem).toBe(enabled);
    game.reset(); expect(player.item).toBeNull(); expect(player.laps).toHaveLength(0);
    if (enabled) expect(game.items.hazards).toHaveLength(0);
  });
});
