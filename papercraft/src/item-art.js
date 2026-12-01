// Shared cut-card models. The scene allocates a mesh on first use and reuses it on later laps.
import * as T from 'three';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';
import { flatCard } from './props.js';

const group = (...pieces) => { const node = new T.Group(); node.add(...pieces); return node; };
function facets(points, colors) {
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(points.flat(2), 3));
  geo.setAttribute('color', new T.Float32BufferAttribute(colors.flatMap(color => {
    const c = new T.Color(color);
    return [...c, ...c, ...c];
  }), 3));
  geo.computeVertexNormals();
  const mesh = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }));
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

function dart() {
  const tip = [0, 0, 1.75], spine = [0, -0.28, -0.9], left = [-0.27, 0.18, -0.85], right = [0.27, 0.18, -0.85];
  return facets([[tip, [-0.88, 0.05, -0.98], left], [tip, left, spine], [tip, spine, right], [tip, right, [0.88, 0.05, -0.98]]],
    ['#fff2cc', '#b74632', '#efe2b5', '#d0664f']);
}

function shield() {
  const pts = [], colors = [], n = 10;
  // Fold an annular strip back and forth. The opening keeps the car visible.
  const at = (i, radius, y) => [Math.sin(i * 2 * Math.PI / n) * radius, y, Math.cos(i * 2 * Math.PI / n) * radius];
  for (let i = 0; i < n; i++) {
    const a = at(i, 2.8, 0.35), b = at(i + 1, 2.8, 0.35), peak = at(i + 0.5, 2.95, 1.35);
    const top = at(i, 2.45, 1.1), end = at(i + 1, 2.45, 1.1);
    pts.push([a, b, peak], [a, peak, top], [peak, end, b]);
    colors.push('#508875', '#c1ddbc', '#82b7a3');
  }
  return facets(pts, colors);
}

function bomb(H) {
  const body = new T.Mesh(new T.OctahedronGeometry(1.35),
    new T.MeshLambertMaterial({ color: '#b4452e', flatShading: true }));
  body.scale.y = 0.86; body.position.y = 1.1; body.castShadow = true;
  const band = new T.Mesh(new T.CylinderGeometry(1.12, 1.24, 0.26, 4),
    new T.MeshLambertMaterial({ color: '#ead49e' }));
  band.position.y = 1.26;
  const fuse = makeCard([[-0.08, 0], [0.1, 0], [0.25, 0.55], [0.65, 0.66], [0.62, 0.85], [0.12, 0.72]],
    { paper: H.paper, paint: P => P.fill('#503a29') });
  fuse.position.y = 2.05;
  const spark = makeCard([[-0.3, 0], [-0.1, 0.12], [0, 0.42], [0.12, 0.15], [0.38, 0.1], [0.12, -0.03], [0.02, -0.3], [-0.09, -0.05]],
    { paper: H.paper, paint: P => P.fill('#ffcb59') });
  spark.position.set(0.66, 2.83, 0);
  return group(body, band, fuse, spark);
}

function ink(H) {
  const pts = Array.from({ length: 52 }, (_, i) => {
    const a = i / 52 * Math.PI * 2, r = 1.45 + 0.24 * Math.sin(5 * a) + 0.2 * Math.cos(8 * a);
    return [1.24 * r * Math.cos(a), r * Math.sin(a)];
  });
  const blot = flatCard(H, pts, P => {
    P.fill('#302641'); P.felt(0.75);
    P.draw(g => {
      g.strokeStyle = '#71627d'; g.lineWidth = 0.1; g.beginPath(); g.ellipse(-0.25, 0.1, 0.95, 0.65, -0.25, 0.2, 2.7); g.stroke();
    });
  });
  const drop = blot.clone(); drop.scale.setScalar(0.22); drop.position.set(1.9, 0.01, 0.9);
  return group(blot, drop);
}

function ribbons(H) {
  const cut = [[-0.22, 0], [0.43, 0], [0, 1.1], [0.38, 1.05], [-0.36, 2.8], [-0.14, 1.52], [-0.48, 1.6]];
  const bright = flatCard(H, cut, P => { P.gradient('#ffdf73', '#dc7433', 0.4); P.felt(0.6); });
  bright.position.set(-0.62, 0.33, -1.8);
  // Card-local positive y points behind the car (-z).
  bright.rotation.x = -Math.PI / 2;
  const other = bright.clone(); other.position.x = 0.62;
  return group(bright, other);
}

function ticket(H) {
  const pts = [[-1.13,-0.82], [-0.9,-1.08], [0.91,-1.08], [1.13,-0.84], [1.13,0.66], [0.7,1.08], [-0.91,1.08], [-1.13,0.86]];
  const paint = P => {
    P.gradient('#fbe099', '#dea447', 0.5); P.felt(0.35);
    P.draw(g => {
      g.strokeStyle = '#a06a2d'; g.lineWidth = 0.045;
      g.strokeRect(-0.92, -0.88, 1.84, 1.76);
      g.fillStyle = '#fff0bb'; g.beginPath(); g.arc(0, 0, 0.76, 0, Math.PI * 2); g.fill();
      g.save(); g.scale(1, -1); g.fillStyle = '#42251d'; g.font = 'bold 1.72px Georgia';
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('?', 0, 0.11); g.restore();
      // Turned foil corner, with the crease printed on the reverse.
      g.fillStyle = '#ac753c'; g.beginPath(); g.moveTo(0.7,1.08); g.lineTo(0.68,0.6);
      g.lineTo(1.13,0.66); g.closePath(); g.fill();
    });
  };
  const face = makeCard(pts, { paper: H.paper, paint, back: paint, thickness: 0.13, folds: [], contact: null });
  face.rotation.x = -0.76;
  return group(face);
}

export function itemArt(H, game) {
  const { items } = game;
  const shapes = { pickup: ticket(H), dart: dart(), bomb: bomb(H), oil: ink(H), shield: shield(), nitro: ribbons(H) };
  const pools = new Map();
  return time => {
    const counts = {};
    function put(kind, x, y, z, yaw = 0, scale = 1) {
      const pool = pools.get(kind) ?? [];
      const i = counts[kind] ?? 0;
      if (!pool[i]) {
        pool[i] = shapes[kind].clone();
        H.scene.add(pool[i]);
        pools.set(kind, pool);
      }
      const node = pool[i];
      node.position.set(x, y, z); node.rotation.y = yaw; node.scale.setScalar(scale); node.visible = true;
      counts[kind] = i + 1;
    }
    for (const [i, s] of items.spots.entries()) if (!s.cooldown) {
      // Hold the printed face toward the chase camera between full turns.
      const phase = (time * 0.32 + i * 0.05) % 1;
      const turn = Math.max(0, (phase - 0.65) / 0.35);
      const yaw = 0.18 * Math.sin(time + i) + 2 * Math.PI * turn * turn * (3 - 2 * turn);
      put('pickup', s.x, 1.45 + 0.2 * Math.sin(time * 3 + i), s.z, yaw);
    }
    for (const d of items.darts) put('dart', d.x, 1, d.z, d.h);
    for (const h of items.hazards) {
      const pulse = h.kind === 'bomb' && h.age > 0.45 ? 1 + 0.09 * Math.sin(time * 18) : 1;
      put(h.kind, h.x, 0.08, h.z, 0, pulse);
    }
    for (const c of game.cars) {
      if (c.shield > 0 && !c.finished) put('shield', c.x, 0.18, c.z, time * 1.6);
      if (c.boost > 0 && !c.finished) put('nitro', c.x, 0.2, c.z, c.h, 1 + 0.09 * Math.sin(time * 28));
    }
    for (const [kind, pool] of pools) for (let i = counts[kind] ?? 0; i < pool.length; i++) pool[i].visible = false;
  };
}
