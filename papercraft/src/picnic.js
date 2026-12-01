import { rng } from 'papercraft/lib/paperkit-2d.js';
import { firstApproach, sceneryLayout } from './scenery.js';
import * as PR from './props.js';
import { gardenPrints, cottage } from './garden.js';

const prints = {
  ...gardenPrints, ...PR.FILLERS, ketchup: PR.ketchup, mustard: PR.mustard, melon: PR.melonSlice,
  grapes: PR.grapes, greenGrapes: seed => PR.grapes(seed, PR.C.grapeGreen),
  salt: seed => PR.shaker(seed, true), pepper: seed => PR.shaker(seed, false), strawberry: PR.strawberry,
};
const crossed = new Set(['ketchup','mustard','salt','pepper','grapes','greenGrapes','strawberry','pine','orchard','mushroom','bush']);
// Flat snacks read as little shop-window displays when propped on their gingham easels.
const rests = {
  fork: { foot: 0, ridge: -8.0, width: 2.65, angle: 0.30 },
  cookie: { foot: 2.25, ridge: -0.6, width: 1.35, angle: 0.90 },
  cap: { foot: 1.7, ridge: -0.45, width: 1, angle: 0.96 },
  lemon: { foot: 1.9, ridge: -0.52, width: 1.20, angle: 0.90 },
  napkins: { foot: 4.4, ridge: -1.8, width: 2.8, angle: 0.30 },
};
const flat = {
  lemon: PR.lemonSlice, cookie: PR.cookie, fork: PR.fork, napkins: PR.napkins, plate: PR.plate,
  cap: (H, seed) => PR.bottleCap(H, '#3d6fb0', seed),
};

/** Build the book once. A race update can only queue existing hinges. */
export function createScenery(H, track) {
  const pieces = sceneryLayout(track), shared = new Map(), random = rng(4242);
  pieces.forEach((piece, i) => {
    const {kind,x,z,scale} = piece, seed = i + 51;
    const firstHinge = H.hinges.length;
    if (prints[kind]) {
      const cross = kind === 'melon' ? 'half' : crossed.has(kind);
      if (!shared.has(kind)) {
        const [pts, paint] = prints[kind](seed);
        shared.set(kind, {pts, materials: H.printed(pts, paint, {cross, res: 0.82})});
      }
      const {pts, materials} = shared.get(kind);
      const yaw = cross ? (random() < 0.5 ? -1 : 1) * (0.34 + 0.18 * random()) : (random() - 0.5) * 0.48;
      H.popup(pts, null, {materials, x, z, scale, yaw, cross});
    } else if (flat[kind]) {
      const art = flat[kind](H, seed);
      const node = rests[kind] ? PR.paperRest(H, art, {...rests[kind], seed}) : art;
      H.popup(null, null, {node, x, z, self: true, height: 1.2, yaw: (random() - 0.5) * 0.48});
      if (kind === 'plate') PR.sandwich(H, x - 0.5, z + 0.6, 0.3);
    } else if (kind === 'cup') {
      PR.cupTube(H,x,z,{seed});
    } else if (kind === 'apple') {
      PR.appleDome(H,x,z,seed);
    } else if (kind === 'cottage') {
      cottage(H,x,z,seed);
    } else {
      PR[kind](H,x,z);
    }
    piece.hinges = H.hinges.slice(firstHinge);
    for (const h of piece.hinges) h.group.userData.picnicIndex = i;
  });

  const visits = firstApproach(pieces,
    (piece, delay) => piece.hinges.forEach((h, i) => H.fold(h, true, delay + i * 0.025)),
    piece => piece.hinges.forEach(h => h.reset(0)));
  return {
    update: visits.update, reset: visits.reset,
    snapshot: () => pieces.map(({kind,x,z,r,triggerRadius,hinges},i) => ({
      kind, x, z, r, radius: triggerRadius, fired: visits.hasFired(pieces[i]), open: hinges[0].p,
    })),
  };
}
