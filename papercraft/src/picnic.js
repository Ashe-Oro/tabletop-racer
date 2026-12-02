import { picnicLayout } from './tracks/picnic-layout.js';
import { paintPicnicGround, finishPicnicGround } from './tracks/picnic-ground.js';
import * as PR from './props.js';
import { gardenPrints, cottage } from './garden.js';

const prints = {
  ...gardenPrints, ...PR.FILLERS, ketchup: PR.ketchup, mustard: PR.mustard, melon: PR.melonSlice,
  grapes: PR.grapes, greenGrapes: seed => PR.grapes(seed, PR.C.grapeGreen),
  salt: seed => PR.shaker(seed, true), pepper: seed => PR.shaker(seed, false), strawberry: PR.strawberry,
};
const crossed = ['ketchup','mustard','salt','pepper','grapes','greenGrapes','strawberry','pine','orchard','mushroom','bush'];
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

function buildVolume(H, { kind, x, z }, seed, random) {
  if (flat[kind]) {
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
}

export const picnic = {
  ...picnicLayout, prints, crossed, buildVolume, paintGround: paintPicnicGround, finishGround: finishPicnicGround,
  palette: { ...PR.C, ground: PR.C.wood, kerb: '#c8463a', kerbLight: '#f0e4c9', rumble: '#c43c30',
    rumbleLight: '#f1e5cb', shadow: '#9a5a2c', haze: '#d9c6a4' },
};
