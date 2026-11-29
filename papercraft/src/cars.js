// The four racers as folded cardstock models, built the way a paper car kit is: two printed PROFILE sides, a strip of
// printed panels folded over the top between them (nose, bonnet, windscreen, roof, rear screen, boot, tail), printed
// disc wheels outside the sides, and a few extra cards per design (the F1's wings and helmet, the taxi's roof sign, the
// pickup's open wooden bed). Car local frame: +z forward, +y up, length 3.6 (the scene's scale figure).
import * as THREE from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard } from 'papercraft/lib/paperkit-3d.js';

const INK = '#35221a', CREAM = '#f2e6cc', GLASS = '#3d5661', GLASS_HI = '#a9c3c4', TYRE = '#3a2f2a', HUB = '#d8cdb8';

export const DESIGNS = {
  stripe: {
    name: 'Striped Racer', body: '#cc3a2e', accent: CREAM, trim: '#7e1f1a', number: '7', W: 1.8,
    top: [[1.86, 0.3, 'nose'], [1.9, 0.62, 'hood'], [0.95, 0.78, 'glass'], [0.35, 1.18, 'roof'], [-0.6, 1.22, 'glass'], [-1.3, 0.86, 'deck'], [-1.86, 0.78, 'tail'], [-1.86, 0.3]],
    wheel: 0.44, axle: 1.15,
  },
  pickup: {
    name: 'Pickup', body: '#a9412c', accent: '#e9d9b8', trim: '#5f2518', number: '3', W: 1.9,
    top: [[1.88, 0.32, 'nose'], [1.9, 0.86, 'hood'], [1.0, 0.96, 'glass'], [0.68, 1.5, 'roof'], [0.02, 1.52, 'cabback'], [0.0, 0.62, 'bed'], [-1.78, 0.62, 'gate'], [-1.78, 0.98, 'lip'], [-1.9, 0.98, 'tail'], [-1.9, 0.32]],
    side: [[1.88, 0.32], [1.9, 0.86], [1.0, 0.96], [0.68, 1.5], [0.02, 1.52], [0.0, 0.98], [-1.9, 0.98], [-1.9, 0.32]],
    wheel: 0.46, axle: 1.18,
  },
  f1: {
    name: 'F1', body: '#2e5fae', accent: '#f0c23a', trim: '#1b3566', number: '1', W: 0.95,
    top: [[2.0, 0.3, 'nose'], [2.02, 0.44, 'hood'], [0.55, 0.74, 'hood'], [0.15, 0.78, 'cockpit'], [-0.55, 0.78, 'airbox'], [-0.62, 1.08, 'cover'], [-1.55, 0.72, 'tail'], [-1.7, 0.3]],
    wheel: 0.5, axle: 1.25, track: 0.98,
  },
  taxi: {
    name: 'Taxi', body: '#eeb02a', accent: '#2f2620', trim: '#a7701a', number: '9', W: 1.86,
    top: [[1.86, 0.3, 'nose'], [1.9, 0.7, 'hood'], [1.05, 0.82, 'glass'], [0.55, 1.3, 'roof'], [-0.6, 1.33, 'glass'], [-1.15, 0.88, 'deck'], [-1.86, 0.82, 'tail'], [-1.86, 0.3]],
    wheel: 0.44, axle: 1.15,
  },
};
export const ORDER = ['stripe', 'pickup', 'f1', 'taxi'];

const sh = P2.shade, mix = P2.mix;
const arc = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => [cx + Math.cos(a0 + (a1 - a0) * i / n) * r, cy + Math.sin(a0 + (a1 - a0) * i / n) * r]);
const circle = (r, n = 22) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * Math.PI * 2) * r, Math.sin(i / n * Math.PI * 2) * r + r]);
const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
// clip a polygon to y >= v (Sutherland-Hodgman)
function clipAbove(pts, v) {
  const out = [];
  pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length], ia = a[1] >= v, ib = b[1] >= v; if (ia) out.push(a); if (ia !== ib) { const t = (v - a[1]) / (b[1] - a[1]); out.push([a[0] + (b[0] - a[0]) * t, v]); } });
  return out;
}
const shrink = (pts, k, dy = 0) => { let cx = 0, cy = 0; for (const [x, y] of pts) { cx += x / pts.length; cy += y / pts.length; } return pts.map(([x, y]) => [cx + (x - cx) * k, cy + (y - cy) * k + dy]); };

// ---- prints -----------------------------------------------------------------------------------------------------
function baseTone(P, c) { P.gradient(sh(c, 0.1), sh(c, -0.1), 0.5); P.felt(0.45); }

function paintSide(D, mirror) {
  const m = mirror ? -1 : 1, Z = (z) => z * m;
  const top = D.side || D.top.map(([z, y]) => [z, y]);
  const belt = D === DESIGNS.f1 ? 0.62 : D === DESIGNS.pickup ? 0.98 : (D.top[2][1] + 0.02);
  return (P) => {
    baseTone(P, D.body);
    // lower sill band in the trim colour
    P.layer(rect(-3, 0.2, 3, 0.42), sh(D.body, -0.22), { lip: 0.6, shadow: 0.6 });
    if (D === DESIGNS.f1) {
      P.layer(rect(Z(-1.4), 0.42, Z(0.4), 0.6).map(([x, y]) => [x, y]), D.accent, { lip: 0.6 });                       // sidepod flash
      P.layer((g) => { g.beginPath(); g.ellipse(Z(-0.5), 0.52, 0.22, 0.13, 0, 0, 7); g.fill(); }, CREAM, { lip: 0.5 });
      P.draw((g) => { g.save(); g.translate(Z(-0.5), 0.52); g.scale(1, -1); g.fillStyle = INK; g.font = 'bold 0.2px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(D.number, 0, 0.01); g.restore(); });
      return;
    }
    // the glasshouse: windows clipped from the profile above the belt line
    const win = shrink(clipAbove(top.map(([z, y]) => [Z(z), y]), belt + 0.05), 0.86, -0.02);
    if (win.length > 2) {
      P.layer(win, GLASS, { lip: 0.7, shadow: 0.8 });
      P.draw((g) => { const xs = win.map((p) => p[0]); const x0 = Math.min(...xs), x1 = Math.max(...xs); g.fillStyle = P2.rgba(GLASS_HI, 0.55);
        g.save(); g.beginPath(); P2.tracePath(g, win); g.clip(); g.beginPath(); g.moveTo(x0 + 0.2 * m, 0.7); g.lineTo(x0 + 0.42 * m, 0.7); g.lineTo(x0 + 0.72 * m, 1.6); g.lineTo(x0 + 0.5 * m, 1.6); g.fill(); g.restore();
        g.fillStyle = sh(D.body, -0.05); g.fillRect((x0 + x1) / 2 - 0.035, belt, 0.07, 0.6); });   // B-pillar
    }
    if (D === DESIGNS.pickup) {   // the bed side: wooden boards layered on the rear
      P.layer(rect(Z(-1.84), 0.46, Z(-0.08), 0.92).map(([x, y]) => [x, y]), '#8a5a36', { lip: 0.7, shadow: 0.8 });
      P.draw((g) => { g.strokeStyle = P2.rgba('#4a2c18', 0.6); g.lineWidth = 0.025; for (const y of [0.61, 0.77]) { g.beginPath(); g.moveTo(Z(-1.84), y); g.lineTo(Z(-0.08), y); g.stroke(); } });
    }
    if (D === DESIGNS.taxi) {     // the checker band
      P.layer((g) => { for (let i = 0; i < 16; i++) for (let r = 0; r < 2; r++) if ((i + r) % 2 === 0) g.fillRect(Z(-1.7 + i * 0.21) - (m < 0 ? 0.21 : 0), 0.52 + r * 0.1, 0.21, 0.1); }, D.accent, { lip: 0.4, shadow: 0.5 });
      P.layer(rect(-3, 0.5, 3, 0.52), CREAM, { lip: 0, shadow: 0.3 });
    }
    if (D === DESIGNS.stripe) {   // the racing roundel with its number, and a cream flash
      P.layer(rect(-3, 0.46, 3, 0.53), D.accent, { lip: 0.5, shadow: 0.5 });
      P.layer((g) => { g.beginPath(); g.arc(Z(0.05), 0.62, 0.17, 0, 7); g.fill(); }, CREAM, { lip: 0.6 });
      P.draw((g) => { g.save(); g.translate(Z(0.05), 0.61); g.scale(1, -1); g.fillStyle = INK; g.font = 'bold 0.24px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(D.number, 0, 0.01); g.restore(); });
    }
    // door seam, handle, arch shading
    P.draw((g) => { g.strokeStyle = P2.rgba(INK, 0.55); g.lineWidth = 0.022; const dz = D === DESIGNS.pickup ? 0.55 : 0.2; g.beginPath(); g.moveTo(Z(dz), 0.3); g.lineTo(Z(dz), belt); g.stroke();
      g.fillStyle = P2.rgba(INK, 0.7); g.fillRect(Z(dz - 0.28) - 0.07, belt - 0.12, 0.14, 0.035);
      g.fillStyle = P2.rgba('#ffe3a0', 0.9); g.beginPath(); g.ellipse(Z(1.78), 0.5, 0.05, 0.07, 0, 0, 7); g.fill();
      g.fillStyle = P2.rgba('#e2513a', 0.9); g.beginPath(); g.ellipse(Z(-1.78), 0.52, 0.05, 0.07, 0, 0, 7); g.fill(); });
    P.innerShade(sh(D.body, -0.6), { alpha: 0.35, blurPx: 6 });
  };
}

function paintSeg(D, kind, len) {
  const W = D.W;
  return (P) => {
    const glass = kind === 'glass';
    const base = glass ? GLASS : kind === 'bed' ? '#8a5a36' : kind === 'cockpit' ? '#2b2320' : D.body;
    baseTone(P, base);
    if (glass) {
      P.layer(rect(-W / 2 + 0.12, 0.06, W / 2 - 0.12, len - 0.06), sh(GLASS, 0.08), { lip: 0.5, shadow: 0.5 });
      P.draw((g) => { g.fillStyle = P2.rgba(GLASS_HI, 0.5); g.beginPath(); g.moveTo(-W / 2 + 0.3, 0.1); g.lineTo(-W / 2 + 0.55, 0.1); g.lineTo(-W / 2 + 0.85, len - 0.1); g.lineTo(-W / 2 + 0.6, len - 0.1); g.fill(); });
      return;
    }
    if (kind === 'bed') { P.draw((g) => { g.strokeStyle = P2.rgba('#4a2c18', 0.6); g.lineWidth = 0.03; for (let x = -W / 2 + 0.32; x < W / 2; x += 0.32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, len); g.stroke(); } }); P.marks('dot', { color: '#3a2212', alpha: 0.4, size: 0.05, density: 0.5 }); return; }
    if (kind === 'nose' || kind === 'tail') {
      const front = kind === 'nose';
      if (D === DESIGNS.f1) { P.layer(rect(-W / 2 + 0.1, 0.02, W / 2 - 0.1, len - 0.02), front ? D.accent : '#d44a32', { lip: 0.5 }); return; }
      P.layer(rect(-W / 2 + 0.05, 0.0, W / 2 - 0.05, Math.min(0.14, len * 0.3)), D === DESIGNS.pickup ? '#d8d2c4' : sh(D.body, -0.3), { lip: 0.6, shadow: 0.6 });   // bumper
      if (front) {
        P.layer(rect(-0.42, len * 0.35, 0.42, len * 0.8), INK, { lip: 0.4, shadow: 0.5 });   // grille
        P.layer((g) => { for (const x of [-W / 2 + 0.28, W / 2 - 0.28]) { g.beginPath(); g.ellipse(x, len * 0.6, 0.15, 0.12, 0, 0, 7); g.fill(); } }, '#fbe7a6', { lip: 0.6 });
      } else {
        P.layer((g) => { for (const x of [-W / 2 + 0.25, W / 2 - 0.25]) g.fillRect(x - 0.17, len * 0.45, 0.34, len * 0.3); }, '#d8402c', { lip: 0.6 });
        if (D === DESIGNS.pickup) P.layer(rect(-0.5, len * 0.35, 0.5, len * 0.85), '#8a5a36', { lip: 0.5 });
      }
      return;
    }
    if (kind === 'cockpit') { return; }
    // body panels: livery
    if (D === DESIGNS.stripe) P.layer((g) => { g.fillRect(-0.34, -0.1, 0.22, len + 0.2); g.fillRect(0.12, -0.1, 0.22, len + 0.2); }, D.accent, { lip: 0.6, shadow: 0.6 });
    if (D === DESIGNS.f1) P.layer((g) => { g.fillRect(-0.1, -0.1, 0.2, len + 0.2); }, D.accent, { lip: 0.5, shadow: 0.5 });
    if (D === DESIGNS.taxi && kind === 'hood') P.layer((g) => { g.beginPath(); g.ellipse(0, len / 2, 0.3, 0.16, 0, 0, 7); g.fill(); }, D.accent, { lip: 0.4 });
    if (D === DESIGNS.pickup && kind === 'hood') P.layer((g) => { g.fillRect(-0.5, 0.15, 0.08, len - 0.3); g.fillRect(0.42, 0.15, 0.08, len - 0.3); }, sh(D.body, -0.25), { lip: 0.5 });
    if (kind === 'roof' && D === DESIGNS.stripe) P.layer((g) => { g.beginPath(); g.arc(0, len / 2, 0.24, 0, 7); g.fill(); }, CREAM, { lip: 0.5 });
    if (kind === 'roof' && D === DESIGNS.stripe) P.draw((g) => { g.save(); g.translate(0, len / 2); g.scale(-1, 1); g.fillStyle = INK; g.font = 'bold 0.34px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(D.number, 0, 0.02); g.restore(); });
    P.innerShade(sh(base, -0.6), { alpha: 0.25, blurPx: 5 });
  };
}

const paintWheel = (r) => (P) => {
  P.fill(TYRE); P.felt(0.3);
  P.draw((g) => { g.strokeStyle = P2.rgba('#6b5a4c', 0.8); g.lineWidth = 0.05; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.moveTo(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82); g.lineTo(Math.cos(a) * r * 0.97, Math.sin(a) * r * 0.97); g.stroke(); } });
  P.layer((g) => { g.beginPath(); g.arc(0, 0, r * 0.55, 0, 7); g.fill(); }, HUB, { lip: 0.6, shadow: 0.7 });
  P.layer((g) => { for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, r * 0.08, 0, 7); g.fill(); } g.beginPath(); g.arc(0, 0, r * 0.12, 0, 7); g.fill(); }, '#8b7a66', { lip: 0.3, shadow: 0.3 });
};

// ---- assembly ---------------------------------------------------------------------------------------------------
export function buildCar(key, paper, seed = 1) {
  const D = DESIGNS[key], W = D.W, T = 0.05, ppu = 96;
  const root = new THREE.Group(), body = new THREE.Group();
  root.add(body); root.name = 'car-' + key;
  const card = (pts, paint, s, opts = {}) => makeCard(pts, { paint, paper, thickness: T, edgeWidth: 0.035, pxPerUnit: ppu, seed: seed * 100 + s, back: false, folds: [], contact: null, ...opts });
  // sides
  const top = D.side || D.top.map(([z, y]) => [z, y]);
  const za = D.axle, ar = D.wheel + 0.07;
  const zFront = top[0][0], zBack = top[top.length - 1][0];
  const bottom = D === DESIGNS.f1 ? [[zBack, 0.3], [zFront, 0.3]] : [[zBack, 0.3], [-za - ar, 0.3], ...arc(-za, 0.3, ar, Math.PI, 0, 8).slice(1, -1), [-za + ar, 0.3], [za - ar, 0.3], ...arc(za, 0.3, ar, Math.PI, 0, 8).slice(1, -1), [za + ar, 0.3], [zFront, 0.3]];
  const prof = [...top.slice(0, -1).map((p) => [p[0], p[1]]), ...bottom].filter((p, i, a) => i === 0 || Math.hypot(p[0] - a[i - 1][0], p[1] - a[i - 1][1]) > 1e-4);
  // the outline must run counter-clockwise in card space for THREE.Shape: fine either way (ShapeGeometry handles both)
  for (const side of [-1, 1]) {
    const mirror = side > 0, pts = prof.map(([z, y]) => [mirror ? -z : z, y]);
    const m = card(pts, paintSide(D, mirror), side > 0 ? 1 : 2);
    m.rotation.y = side < 0 ? -Math.PI / 2 : Math.PI / 2; m.position.x = side * (W / 2); m.name = 'side';
    body.add(m);
  }
  // the folded top strip
  const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(), N = new THREE.Vector3(), M = new THREE.Matrix4();
  D.top.forEach((a, i) => {
    const b = D.top[i + 1]; if (!b || !a[2]) return;
    const dz = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dz, dy);
    if (len < 0.02) return;
    Y.set(0, dy / len, dz / len); N.set(0, -dz / len, dy / len);
    const w = W - 0.02;
    const m = card(rect(-w / 2, 0, w / 2, len), paintSeg(D, a[2], len), 10 + i);
    M.makeBasis(X, Y, N); m.quaternion.setFromRotationMatrix(M); m.position.set(0, a[1], a[0]); m.name = 'top-' + a[2];
    body.add(m);
  });
  // design extras
  if (key === 'f1') {
    const wing = (w, d, col, s) => { const m = card(rect(-w / 2, -d / 2, w / 2, d / 2), (P) => { baseTone(P, col); P.layer(rect(-w / 2, -d / 2, w / 2, -d / 2 + 0.12), sh(col, -0.25), { lip: 0.5 }); P.layer(rect(-w / 2 + 0.15, -0.06, w / 2 - 0.15, 0.06), CREAM, { lip: 0.3 }); }, s); m.rotation.x = -Math.PI / 2; return m; };
    const fw = wing(2.3, 0.5, D.body, 40); fw.position.set(0, 0.3, 1.78); body.add(fw);
    const rw = wing(2.0, 0.55, D.body, 41); rw.position.set(0, 1.18, -1.62); body.add(rw);
    for (const s of [-1, 1]) {   // rear wing end plates + pylons
      const ep = card(rect(-0.35, 0, 0.35, 0.55), (P) => { baseTone(P, D.accent); }, 42 + (s > 0 ? 1 : 0)); ep.rotation.y = s * Math.PI / 2; ep.position.set(s * 1.0, 0.7, -1.62); body.add(ep);
      const fe = card(rect(-0.3, 0, 0.3, 0.3), (P) => { baseTone(P, D.accent); }, 44 + (s > 0 ? 1 : 0)); fe.rotation.y = s * Math.PI / 2; fe.position.set(s * 1.15, 0.22, 1.78); body.add(fe);
    }
    // the driver's helmet: two crossed discs
    for (const ry of [0, Math.PI / 2]) {
      const h = card(circle(0.24, 16), (P) => { baseTone(P, '#f0c23a'); P.layer(rect(-0.3, 0.22, 0.3, 0.32), GLASS, { lip: 0.4 }); P.layer(rect(-0.05, 0, 0.05, 0.5), '#d0402e', { lip: 0.3 }); }, 46 + ry);
      h.rotation.y = ry; h.position.set(0, 0.68, -0.15); body.add(h);
    }
  }
  if (key === 'taxi') {   // the roof sign: a little folded box
    const sw = 0.8, shh = 0.32, sd = 0.32, by = 1.33;
    const signPrint = (P) => { baseTone(P, CREAM); P.draw((g) => { g.save(); g.translate(0, shh / 2); g.scale(1, -1); g.fillStyle = '#c0392b'; g.font = 'bold 0.22px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('TAXI', 0, 0.01); g.restore(); }); };
    for (const s of [1, -1]) { const m = card(rect(-sw / 2, 0, sw / 2, shh), signPrint, 50 + (s > 0 ? 0 : 1)); m.rotation.y = s > 0 ? 0 : Math.PI; m.position.set(0, by, -0.05 + s * sd / 2); body.add(m); }
    for (const s of [1, -1]) { const m = card(rect(-sd / 2, 0, sd / 2, shh), (P) => baseTone(P, CREAM), 52 + (s > 0 ? 0 : 1)); m.rotation.y = s * Math.PI / 2; m.position.set(s * sw / 2, by, -0.05); body.add(m); }
    const lid = card(rect(-sw / 2, -sd / 2, sw / 2, sd / 2), (P) => { baseTone(P, CREAM); P.layer(rect(-sw / 2 + 0.08, -0.05, sw / 2 - 0.08, 0.05), '#d9443a', { lip: 0.3 }); }, 54); lid.rotation.x = -Math.PI / 2; lid.position.set(0, by + shh, -0.05); body.add(lid);
  }
  // wheels: printed discs outside the sides, on spin pivots; the front pair on steer pivots
  const wheels = [], steer = [];
  const wr = D.wheel, wx = (D.track || W / 2 + 0.08);
  for (const zs of [1, -1]) for (const s of [-1, 1]) {
    const st = new THREE.Group(); st.position.set(s * wx, wr, zs * za); root.add(st);
    const spin = new THREE.Group(); st.add(spin);
    const r = key === 'f1' && zs < 0 ? wr * 1.08 : wr;
    const m = card(circle(r, 22).map(([x, y]) => [x, y - r]), paintWheel(r), 60 + wheels.length, { thickness: 0.09 });
    m.rotation.y = s < 0 ? -Math.PI / 2 : Math.PI / 2; spin.add(m);
    wheels.push(spin); if (zs > 0) steer.push(st);
  }
  // a soft contact smear under the car (the slim wheels alone cast thin shadows)
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(W + 1.1, 4.6), new THREE.MeshBasicMaterial({ map: blobTexture(), color: '#4a2a12', transparent: true, opacity: 0.42, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.03; blob.renderOrder = -1; root.add(blob);
  root.traverse((o) => { if (o.isMesh && o !== blob) { o.castShadow = true; o.receiveShadow = true; } });
  body.position.y = 0.0;
  return { root, body, wheels, steer, design: D, key };
}

let _blob = null;
function blobTexture() {
  if (_blob) return _blob;
  const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 64, 4, 32, 64, 60); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.save(); g.scale(1, 1); g.fillStyle = gr; g.fillRect(0, 0, 64, 128); g.restore();
  _blob = new THREE.CanvasTexture(c); return _blob;
}
