// Fixed-clock item simulation. Distances are in the paper table's world units.
import { BOMB_ARM, BOMB_FUSE, NITRO_DURATION, OIL_LIFE, PICKUP_RESPAWN, SHOTGUN_SPREAD, rivalWantsItem } from '../../src/game/item-rules';
import { START_DISTANCE, WALL } from './track.js';

export const ITEMS = {
  bullet:  { name: 'Paper Dart', icon: '➤', role: 'Offensive' },
  shotgun: { name: 'Dart Spread', icon: '⋙', role: 'Offensive' },
  bomb:    { name: 'Pop Bomb', icon: '✹', role: 'Offensive' },
  oil:     { name: 'Ink Slick', icon: '●', role: 'Defensive' },
  shield:  { name: 'Folded Shield', icon: '⬡', role: 'Defensive' },
  nitro:   { name: 'Nitro', icon: 'ϟ', role: 'Defensive' },
};
const ids = Object.keys(ITEMS);
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const decay = (value, dt) => Math.max(0, value - dt);

export function resetLoadout(car) {
  Object.assign(car, { item: null, heldTime: 0, shield: 0, boost: 0, spin: 0, grace: 0, lastUsed: null, useFlash: 0 });
}

export function wantsItem(car, traffic, straight, hazards, darts) {
  if (!car.item || car.heldTime < 0.4 || car.spin > 0) return false;
  if (car.item === 'shield') {
    return car.shield === 0 && (traffic.some(other => other !== car && dist(car, other) < 14)
      || hazards.some(h => dist(car, h) < 10) || darts.some(d => d.owner !== car && dist(car, d) < 22));
  }
  const x = Math.sin(car.h), z = Math.cos(car.h);
  const others = traffic.filter(other => other !== car).map(other => {
    // A model car is about 1/10 the size of its Classic counterpart.
    const dx = (other.x - car.x) * 10, dz = (other.z - car.z) * 10;
    return { along: dx * x + dz * z, side: Math.abs(dx * z - dz * x) };
  });
  return rivalWantsItem(car.item, others, car.heldTime, straight, Math.hypot(car.vx, car.vz) > 24);
}

export function createItems(track, random = Math.random, effect = () => {}) {
  const spots = [], darts = [], hazards = [];
  const rowCount = 10;
  for (let row = 0; row < rowCount; row++) {
    const p = track.at(START_DISTANCE + (row + 0.4) * track.L / rowCount);
    for (const lane of [-3.4, 0, 3.4]) {
      spots.push({ x: p.x + p.nx * lane, z: p.z + p.nz * lane, cooldown: 0 });
    }
  }

  function hit(c, duration, keepSpeed) {
    if (c.grace > 0) return;
    if (c.shield > 0) {
      c.shield = 0;
      c.grace = 0.6; // one spread or blast counts as one impact
      effect('block', c);
      return;
    }
    c.spin = c.spinDuration = duration;
    c.grace = duration + 0.55;
    c.vx *= keepSpeed;
    c.vz *= keepSpeed;
    c.boost = 0;
    effect('hit', c);
  }

  function use(c) {
    const kind = c.item;
    if (!kind || c.spin > 0 || c.finished) return;
    c.lastUsed = kind;
    c.useFlash = 1.1;
    c.item = null;
    c.heldTime = 0;
    const x = Math.sin(c.h), z = Math.cos(c.h);
    if (kind === 'shield') c.shield = 6;
    else if (kind === 'nitro') {
      c.boost = NITRO_DURATION;
      c.vx += x * 12;
      c.vz += z * 12;
    } else if (kind === 'oil' || kind === 'bomb') {
      hazards.push({ kind, x: c.x - x * 3.2, z: c.z - z * 3.2, owner: c, age: 0 });
      if (hazards.length > 12) hazards.shift();
    } else {
      const speed = 52 + Math.max(0, c.vx * x + c.vz * z);
      const spread = kind === 'shotgun';
      for (const offset of spread ? [-SHOTGUN_SPREAD, 0, SHOTGUN_SPREAD] : [0]) {
        const h = c.h + offset;
        darts.push({ x: c.x + x * 2.2, z: c.z + z * 2.2, vx: speed * Math.sin(h), vz: speed * Math.cos(h),
          h, idx: c.idx, owner: c, life: spread ? 0.55 : 1.25 });
      }
    }
    return kind;
  }

  function step(dt, cars) {
    for (const c of cars) {
      c.useFlash = decay(c.useFlash, dt);
      c.grace = decay(c.grace, dt);
      c.spin = decay(c.spin, dt);
      c.shield = decay(c.shield, dt);
      c.boost = decay(c.boost, dt);
      if (c.item) c.heldTime += dt;
    }
    for (const s of spots) {
      s.cooldown = decay(s.cooldown, dt);
      if (s.cooldown) continue;
      const c = cars.find(c => !c.item && dist(c, s) < 1.95);
      if (c) {
        c.item = ids[Math.floor(random() * ids.length)];
        c.heldTime = 0;
        s.cooldown = PICKUP_RESPAWN;
      }
    }
    for (let i = darts.length - 1; i >= 0; i--) {
      const d = darts[i], dx = d.vx * dt, dz = d.vz * dt;
      // Sweep the segment so a fast dart cannot skip a car on a slow frame.
      let first = null, nearest = Infinity;
      for (const c of cars) {
        if (c === d.owner) continue;
        const t = Math.max(0, Math.min(1, ((c.x - d.x) * dx + (c.z - d.z) * dz) / (dx * dx + dz * dz || 1)));
        if (t < nearest && Math.hypot(d.x + dx * t - c.x, d.z + dz * t - c.z) < 1.65) {
          first = c; nearest = t;
        }
      }
      d.x += dx; d.z += dz; d.life -= dt;
      const road = track.nearest(d.x, d.z, d.idx, 14);
      d.idx = road.i;
      if (first) hit(first, 0.85, 0.4);
      if (first || d.life <= 0 || road.d > WALL) darts.splice(i, 1);
    }
    for (let i = hazards.length - 1; i >= 0; i--) {
      const h = hazards[i];
      h.age += dt;
      if (h.kind === 'oil') {
        for (const c of cars) if ((c !== h.owner || h.age > 1) && dist(h, c) < 2.2) hit(c, 0.8, 0.55);
        if (h.age >= OIL_LIFE) hazards.splice(i, 1);
      } else if (h.age >= BOMB_FUSE || (h.age >= BOMB_ARM && cars.some(c => dist(h, c) < 2.1))) {
        effect('blast', h);
        for (const c of cars) if (dist(h, c) < 6.5) hit(c, 1.1, 0.3);
        hazards.splice(i, 1);
      }
    }
  }

  function reset() {
    hazards.length = darts.length = 0;
    for (const s of spots) s.cooldown = 0;
  }
  return { spots, darts, hazards, use, step, reset };
}
