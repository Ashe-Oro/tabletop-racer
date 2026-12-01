import { WALL } from './track.js';

// Circumscribed footprints include offset layers and the space occupied while a card folds flat.
const radius = { basket: 18, plate: 8, melon: 7.7, cheese: 4.5, ketchup: 8.8, mustard: 8.8,
  salt: 4.6, pepper: 4.6, cup: 6.9, lemon: 2, apple: 3.6, greenGrapes: 5.2, grapes: 5.2,
  cookie: 2.4, strawberry: 3.1, napkins: 5.4, cap: 1.8 };
const groups = [
  ['basket', [-32, 7]], ['plate', [10, 14]], ['melon', [45, -17], [70, -44]], ['cheese', [30, 40]],
  ['ketchup', [-15, 2], [54, -50], [4, 43], [-74, 28], [72, -18]],
  ['mustard', [-10, -1, 0.95], [24, -4], [32, -52], [-50, 42], [-70, -40]],
  ['salt', [-18, 8], [26, 50]], ['pepper', [-15, 9.5]],
  ['cup', [-5, 1, 0.85], [20, 2, 0.8], [-22, -52, 1.05], [12, -50], [-32, 42], [-72, -12], [72, 6, 0.95]],
  ['lemon', [-9, 5], [47, -5], [-20, 48]], ['apple', [-21, 18], [38, -21], [-4, -50], [58, 30], [-70, 12]],
  ['greenGrapes', [-42, -3], [-12, 41]], ['grapes', [39, -10], [-58, -48]],
  ['cookie', [-24, 0], [21, 21], [0, -56], [16, 45]],
  ['strawberry', [0, 19], [2, 21.5], [49, -10], [29, 1], [68, 18]],
  ['napkins', [-2, 10], [-42, -50], [44, 40], [74, -34]], ['cap', [27, 5], [-68, -28]],
];

export function clearOfRoad(track, x, z, r) {
  return track.distTo(x, z) >= WALL + r + 1;
}

export function sceneryLayout(track) {
  const placed = [];
  for (const [kind, ...anchors] of groups) {
    for (const [cx, cz, scale = 1] of anchors) {
      const r = radius[kind] * scale;
      // Search outward only within the picnic grouping. Omit a piece if the pocket is full.
      let found = false;
      for (let ring = 0; ring <= 10 && !found; ring++) {
        const count = Math.max(1, ring * 6);
        for (let k = 0; k < count; k++) {
          const angle = k * Math.PI * 2 / count;
          const x = cx + 1.6 * ring * Math.cos(angle), z = cz + 1.6 * ring * Math.sin(angle);
          if (!clearOfRoad(track, x, z, r) || placed.some(p => Math.hypot(x - p.x, z - p.z) < p.r + r)) continue;
          placed.push({ kind, x, z, scale, r });
          found = true;
          break;
        }
      }
    }
  }
  return placed;
}
