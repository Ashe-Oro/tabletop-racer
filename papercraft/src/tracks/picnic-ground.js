import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { C } from '../props.js';
import { CLOTH, TRACK_HALF } from '../track.js';

const clothEdge = (z, side) => (side < 0 ? CLOTH.x0 : CLOTH.x1) + Math.sin(z * 0.09 + side) * 0.5 + Math.sin(z * 0.23) * 0.2;
export function paintPicnicGround({ g, ppu, X, Z, W, H: HH, rnd: r }, B) {
  const range = (lo, hi) => lo + r() * (hi - lo);
  // planks: long boards along x, each with its own tone, grain flowing round knots, dark gaps and a pale bevel
  const PW = 8.6;
  for (let z = Math.floor(B.z0 / PW) * PW, row = 0; z < B.z1; z += PW, row++) {
    const tone = P2.mix(C.wood, row % 3 === 0 ? C.woodPale : C.woodDark, 0.12 + r() * 0.16);
    g.fillStyle = tone; g.fillRect(0, Z(z), W, PW * ppu);
    // joints
    const joints = []; for (let x = B.x0 + range(10, 60); x < B.x1; x += range(55, 90)) joints.push(x);
    const knots = []; for (let k = 0; k < 4; k++) knots.push([B.x0 + r() * (B.x1 - B.x0), z + 1.5 + r() * (PW - 3), 0.5 + r() * 0.6]);
    for (const [kx, kz, kr] of knots) {
      for (let q = 4; q >= 1; q--) { g.fillStyle = P2.rgba(C.woodDark, 0.12 + q * 0.03); g.beginPath(); g.ellipse(X(kx), Z(kz), kr * q * 0.55 * ppu * 2.2, kr * q * 0.55 * ppu, 0, 0, 7); g.fill(); }
      g.fillStyle = P2.rgba('#7a5232', 0.55); g.beginPath(); g.ellipse(X(kx), Z(kz), kr * 0.9 * ppu, kr * 0.45 * ppu, 0, 0, 7); g.fill();
    }
    for (let k = 0; k < 15; k++) {
      const z0 = z + 0.3 + (PW - 0.6) * (k + r() * 0.6) / 15, amp = 0.08 + r() * 0.18, f = 0.03 + r() * 0.05, ph = r() * 6;
      g.strokeStyle = P2.rgba(k % 3 ? C.woodDark : '#a77a4a', 0.22 + r() * 0.2); g.lineWidth = (0.05 + r() * 0.08) * ppu;
      g.beginPath();
      for (let x = B.x0; x <= B.x1; x += 1.2) {
        let dz = Math.sin(x * f + ph) * amp;
        for (const [kx, kz, kr] of knots) { const dx = (x - kx) / (kr * 6), dd = z0 - kz; if (Math.abs(dx) < 1 && Math.abs(dd) < kr * 3) dz += Math.sign(dd || 1) * (1 - dx * dx) * kr * 1.4 * Math.exp(-Math.abs(dd) / (kr * 2)); }
        x === B.x0 ? g.moveTo(X(x), Z(z0 + dz)) : g.lineTo(X(x), Z(z0 + dz));
      }
      g.stroke();
    }
    for (const jx of joints) { g.fillStyle = P2.rgba(C.woodGap, 0.75); g.fillRect(X(jx), Z(z), 0.22 * ppu, PW * ppu); g.fillStyle = P2.rgba(C.woodPale, 0.5); g.fillRect(X(jx + 0.22), Z(z), 0.12 * ppu, PW * ppu);
      g.fillStyle = P2.rgba('#5a3a22', 0.7); for (const dz of [1.4, PW - 1.4]) { g.beginPath(); g.arc(X(jx + 0.9), Z(z + dz), 0.16 * ppu, 0, 7); g.fill(); g.beginPath(); g.arc(X(jx - 0.7), Z(z + dz), 0.16 * ppu, 0, 7); g.fill(); } }
    // the gap to the next board: dark, with a pale bevel on the lit lower lip
    g.fillStyle = P2.rgba(C.woodGap, 0.85); g.fillRect(0, Z(z + PW - 0.32), W, 0.32 * ppu);
    g.fillStyle = P2.rgba('#4a2e1a', 0.25); g.fillRect(0, Z(z + PW - 0.6), W, 0.28 * ppu);
    g.fillStyle = P2.rgba(C.woodPale, 0.55); g.fillRect(0, Z(z + PW), W, 0.14 * ppu);
  }
  // cup-ring stains and crumbs (sparse, clustered)
  for (const [x, z, rr] of [[-40, 40, 2.6], [60, -12, 2.4], [-132, 60, 2.6], [-16, -96, 2.5], [104, 68, 2.4], [-92, -92, 2.6]]) {
    g.strokeStyle = P2.rgba('#8a4a2a', 0.18); g.lineWidth = 0.28 * ppu; g.beginPath(); g.arc(X(x), Z(z), rr * ppu, 0.3, 5.9); g.stroke();
    g.strokeStyle = P2.rgba('#8a4a2a', 0.1); g.lineWidth = 0.12 * ppu; g.beginPath(); g.arc(X(x + 0.3), Z(z + 0.2), (rr - 0.25) * ppu, 1.5, 7.2); g.stroke();
  }
  // the gingham cloth strip: cream ground, red bands both ways (darker where they cross), a woven hatch, folds,
  // stitched hems, a soft shadow where it lies on the wood
  const clothPoly = (inset = 0) => { const L = [], Rr = []; for (let z = B.z0; z <= B.z1; z += 1) { L.push([clothEdge(z, -1) + inset, z]); Rr.push([clothEdge(z, 1) - inset, z]); } return [...L, ...Rr.reverse()]; };
  const path = (pts) => { g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.closePath(); };
  for (const [o, a] of [[0.55, 0.08], [0.38, 0.12], [0.2, 0.16]]) { g.save(); g.fillStyle = `rgba(70,38,16,${a})`; g.translate(o * ppu, o * 0.7 * ppu); path(clothPoly()); g.fill(); g.restore(); }
  path(clothPoly()); g.fillStyle = C.cloth; g.fill();
  g.save(); path(clothPoly()); g.clip();
  const SQ = 3.3;
  g.fillStyle = P2.rgba(C.check, 0.58);
  for (let x = CLOTH.x0 - SQ; x < CLOTH.x1 + SQ; x += SQ * 2) g.fillRect(X(x), 0, SQ * ppu, HH);
  for (let z = Math.floor(B.z0 / SQ) * SQ; z < B.z1; z += SQ * 2) g.fillRect(X(CLOTH.x0 - 2), Z(z), (CLOTH.x1 - CLOTH.x0 + 4) * ppu, SQ * ppu);
  g.strokeStyle = 'rgba(255,250,240,0.13)'; g.lineWidth = 0.05 * ppu;
  for (let z = B.z0; z < B.z1; z += 0.22) { g.beginPath(); g.moveTo(X(CLOTH.x0 - 2), Z(z)); g.lineTo(X(CLOTH.x1 + 2), Z(z)); g.stroke(); }
  g.strokeStyle = 'rgba(120,30,20,0.07)';
  for (let x = CLOTH.x0 - 2; x < CLOTH.x1 + 2; x += 0.22) { g.beginPath(); g.moveTo(X(x), 0); g.lineTo(X(x), HH); g.stroke(); }
  for (let k = 0; k < 9; k++) { const z0 = B.z0 + r() * (B.z1 - B.z0), w = 2 + r() * 3; const gr = g.createLinearGradient(0, Z(z0 - w), 0, Z(z0 + w)); gr.addColorStop(0, 'rgba(90,40,20,0)'); gr.addColorStop(0.5, 'rgba(90,40,20,0.09)'); gr.addColorStop(1, 'rgba(90,40,20,0)'); g.fillStyle = gr; g.fillRect(X(CLOTH.x0 - 2), Z(z0 - w), (CLOTH.x1 - CLOTH.x0 + 4) * ppu, 2 * w * ppu); }
  g.restore();
  for (const side of [-1, 1]) {   // hem fold + stitches
    const pts = []; for (let z = B.z0; z <= B.z1; z += 1) pts.push([clothEdge(z, side) - side * 0.9, z]);
    g.strokeStyle = 'rgba(110,40,24,0.25)'; g.lineWidth = 0.1 * ppu; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x - side * 0.25), Z(z)) : g.moveTo(X(x - side * 0.25), Z(z)))); g.stroke();
    g.setLineDash([0.55 * ppu, 0.45 * ppu]); g.strokeStyle = 'rgba(250,240,220,0.95)'; g.lineWidth = 0.14 * ppu; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(X(x), Z(z)) : g.moveTo(X(x), Z(z)))); g.stroke(); g.setLineDash([]);
  }
}

export function finishPicnicGround({ g, ppu, X, Z, rnd: r }, B, track) {
  // a fallen leaf or two and crumbs on the wood
  for (const [x, z, a, col] of [[-140, -60, 0.6, '#8aa53f'], [128, -80, 2.2, '#d9a23a'], [-28, 92, 1.2, '#9db04a'], [92, 92, 4.0, '#c98a32'], [-128, 88, 3.1, '#8aa53f']]) {
    g.save(); g.translate(X(x), Z(z)); g.rotate(a); g.fillStyle = col; P2.fillLeaf(g, 0, 0, 3.2 * ppu, 0, 0.36); g.strokeStyle = P2.rgba('#4a3a18', 0.5); g.lineWidth = 0.1 * ppu; g.beginPath(); g.moveTo(-1.6 * ppu, 0); g.lineTo(1.6 * ppu, 0); g.stroke(); g.restore();
  }
  for (let k = 0; k < 560; k++) { const x = B.x0 + r() * (B.x1 - B.x0), z = B.z0 + r() * (B.z1 - B.z0); if (track.distTo(x, z) < TRACK_HALF + 1) continue; const cl = r() < 0.5; g.fillStyle = cl ? P2.rgba('#e6c48a', 0.9) : P2.rgba('#b7834a', 0.8); g.beginPath(); g.ellipse(X(x), Z(z), (0.12 + r() * 0.2) * ppu, (0.1 + r() * 0.12) * ppu, r() * 3, 0, 7); g.fill(); }
}
