import { START_DISTANCE, WALL } from './track.js';

// Radii enclose the sweep down to the page, including the unrolled walls and lids of the folded volumes.
const footprint = {
  basket: 24, plate: 12.8, melon: 7.7, cheese: 7.4, ketchup: 8.8, mustard: 8.8,
  salt: 4.6, pepper: 4.6, cup: 10.6, lemon: 3.3, apple: 5.1, greenGrapes: 5.2, grapes: 5.2,
  cookie: 3.6, strawberry: 3.1, napkins: 5.8, cap: 2.9, fork: 13.2,
  pine: 8.6, orchard: 8.9, bush: 4.6, mushroom: 4.5, flowers: 5.5, cottage: 10.4,
  tent: 6.8, teacup: 5.8, windmill: 9.2, bunting: 8.0, lantern: 6.5, signpost: 6.3,
  blueberry: 1.4, cherry: 2.3, peanut: 1.4, chip: 1.2, tomato: 1.6,
};

// Each row dresses one section of the lap: a landmark and its companions on one bank,
// another small grouping across the road. Changing the cast along the route gives each bend its own identity.
const spreads = [
  ['bunting', 'signpost', 'flowers', 'lantern', 'cup', 'cap'],
  ['basket', 'apple', 'cookie', 'teacup', 'napkins', 'lemon'],
  ['tent', 'pine', 'mushroom', 'pine', 'lantern', 'bush'],
  ['cottage', 'flowers', 'orchard', 'orchard', 'apple', 'bush'],
  ['windmill', 'bunting', 'flowers', 'cottage', 'bush', 'mushroom'],
  ['orchard', 'orchard', 'apple', 'greenGrapes', 'melon', 'strawberry'],
  ['ketchup', 'mustard', 'salt', 'plate', 'fork', 'pepper'],
  ['teacup', 'napkins', 'cookie', 'fork', 'lantern', 'flowers'],
  ['melon', 'grapes', 'strawberry', 'windmill', 'flowers', 'signpost'],
  ['pine', 'pine', 'mushroom', 'tent', 'lantern', 'pine'],
  ['bunting', 'signpost', 'teacup', 'ketchup', 'mustard', 'cup'],
  ['cottage', 'orchard', 'flowers', 'orchard', 'mushroom', 'bush'],
  ['plate', 'cup', 'cheese', 'teacup', 'lemon', 'napkins'],
  ['windmill', 'flowers', 'bush', 'bunting', 'mushroom', 'flowers'],
  ['tent', 'lantern', 'pine', 'melon', 'apple', 'grapes'],
  ['bunting', 'cup', 'cap', 'mustard', 'ketchup', 'cookie'],
];
const crumbs = ['cherry', 'chip', 'peanut', 'blueberry', 'tomato'];

export function clearOfRoad(track, x, z, r) {
  return track.distTo(x, z) >= WALL + r + 1;
}

/** The countdown is part of the starting grid illustration. Its four cards need room to swing flat too. */
export function countdownPositions(track) {
  const p = track.at(START_DISTANCE - 8);
  return Array.from({ length: 4 }, (_, i) => ({
    x: p.x + p.nx * (WALL + 3.6) + i * 5.9 + 3,
    z: p.z + p.nz * (WALL + 3.6) - 3 - i * 0.6,
  }));
}

export function sceneryLayout(track) {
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
  for (let i = 0; i < 48; i++) {
    place(crumbs[i % crumbs.length], start + (i + 0.3) * track.L / 48, i % 2 ? -1 : 1, 1.3, 0.85 + (i % 4) * 0.1);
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
