import { rng } from 'papercraft/lib/paperkit-2d.js';
import { firstApproach, sceneryLayout } from './scenery.js';

/** Build the book once. A race update can only queue existing hinges. */
export function createScenery(H, track, definition) {
  const { prints, crossed } = definition;
  const pieces = sceneryLayout(track, definition), shared = new Map(), random = rng(4242);
  pieces.forEach((piece, i) => {
    const {kind,x,z,scale} = piece, seed = i + 51;
    const firstHinge = H.hinges.length;
    if (prints[kind]) {
      const cross = kind === 'melon' ? 'half' : crossed.includes(kind);
      if (!shared.has(kind)) {
        const [pts, paint] = prints[kind](seed);
        shared.set(kind, {pts, materials: H.printed(pts, paint, {cross, res: 0.82})});
      }
      const {pts, materials} = shared.get(kind);
      const yaw = cross ? (random() < 0.5 ? -1 : 1) * (0.34 + 0.18 * random()) : (random() - 0.5) * 0.48;
      H.popup(pts, null, {materials, x, z, scale, yaw, cross});
    } else {
      definition.buildVolume(H, piece, seed, random);
    }
    piece.hinges = H.hinges.slice(firstHinge);
    for (const h of piece.hinges) h.group.userData.sceneryIndex = i;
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
