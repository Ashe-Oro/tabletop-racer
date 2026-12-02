import { START_DISTANCE, WALL } from './track.js';

import { picnicLayout } from './tracks/picnic-layout.js';

export function clearOfRoad(track, x, z, r) {
  return track.distTo(x, z) >= WALL + r + 1;
}

/** The countdown is part of the starting grid illustration. Its four cards need room to swing flat too. */
export function countdownPositions(track) {
  const p = track.at(START_DISTANCE - 8);
  if (track.id !== 'picnic') {
    // A row that fits beside the grid can still meet a returning hairpin. Allow for the
    // complete diagonal of a flat card and choose a bank for the entire countdown.
    for (const side of [1, -1]) {
      const row = Array.from({ length: 4 }, (_, i) => {
        const offset = side * (WALL + 9 + i * 6.2);
        return { x: p.x + p.nx * offset, z: p.z + p.nz * offset };
      });
      if (row.every(q => clearOfRoad(track, q.x, q.z, 7.1))) return row;
    }
    throw new Error('No clear bank for the countdown on ' + track.id);
  }
  return Array.from({ length: 4 }, (_, i) => ({
    x: p.x + p.nx * (WALL + 3.6) + i * 5.9 + 3,
    z: p.z + p.nz * (WALL + 3.6) - 3 - i * 0.6,
  }));
}

export function sceneryLayout(track, { spreads, footprint, crumbs = [], crumbCount = 48, canPlace } = picnicLayout) {
  const placed = [];
  const start = START_DISTANCE;
  const countdown = countdownPositions(track);
  function place(kind, distance, side, depth, scale = 1) {
    const r = footprint[kind] * scale;
    // Check both banks on pinched bends, but keep neighbours in their own illustration.
    for (const bank of [side, -side]) {
      for (const ds of [0, -2, 2, -5, 5, -9, 9, -13, 13]) {
        const p = track.at(distance + ds);
        for (const extra of [0, 3, 6, 9, 12]) {
          const out = WALL + r + depth + extra;
          const x = p.x + p.nx * bank * out, z = p.z + p.nz * bank * out;
          if (canPlace && !canPlace(kind, x, z)) continue;
          if (!clearOfRoad(track, x, z, r)) continue;
          if (countdown.some(q => Math.hypot(x - q.x, z - q.z) < r + 7.2)) continue;
          if (placed.some(q => Math.hypot(x - q.x, z - q.z) < r + q.r + 0.6)) continue;
          // Even a car on the far side of the road can open the piece. Lead by about half a second.
          const triggerRadius = Math.ceil(Math.hypot(track.distTo(x, z) + 4.2, 15));
          placed.push({ kind, x, z, scale, r, triggerRadius });
          return;
        }
      }
    }
  }

  for (let i = 0; i < spreads.length; i++) {
    const s = start + (i + 0.48) * track.L / spreads.length, side = i % 2 ? 1 : -1;
    const [landmark, left, right, other, before, after] = spreads[i];
    place(landmark, s, side, 2.2);
    place(other, s - 4, -side, 2.7);
    place(left, s - 13, side, 1.8);
    place(right, s + 12, side, 2.5);
    place(before, s - 17, -side, 1.7);
    place(after, s + 10, -side, 2.2);
  }
  // Low die-cut snacks tuck into the open verge pockets, sharing the same clearance and approach rules.
  for (let i = 0; crumbs.length && i < crumbCount; i++) {
    place(crumbs[i % crumbs.length], start + (i + 0.3) * track.L / crumbCount, i % 2 ? -1 : 1, 1.3, 0.85 + (i % 4) * 0.1);
  }
  return placed;
}

/** A piece and all its component flaps remember the first visit together. */
export function firstApproach(pieces, open, foldFlat) {
  const fired = new Set();
  function reset() {
    fired.clear();
    pieces.forEach(foldFlat);
  }
  function update(x, z) {
    if (fired.size === pieces.length) return;
    let simultaneous = 0;
    for (const piece of pieces) {
      if (fired.has(piece)) continue;
      if ((x - piece.x) ** 2 + (z - piece.z) ** 2 > piece.triggerRadius ** 2) continue;
      fired.add(piece);
      open(piece, Math.min(simultaneous++, 4) * 0.045);
    }
  }
  reset();
  return { update, reset, hasFired: piece => fired.has(piece) };
}
