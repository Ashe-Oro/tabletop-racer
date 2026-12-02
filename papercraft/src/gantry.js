import { Group, Vector3 } from 'three';
import * as P2 from 'papercraft/lib/paperkit-2d.js';
import { makeCard, hinge } from 'papercraft/lib/paperkit-3d.js';
import { WALL } from './track.js';

export function buildGantry(start, definition, cardOpts) {
  const span = WALL + 1.3, legW = 1.1, top = 8.6, bot = 6.0;
  const arch = height => [[-span - legW, 0], [-span, 0], [-span, bot], [span, bot], [span, 0],
    [span + legW, 0], [span + legW, height], [-span - legW, height]];
  const paint = (P) => {
    P.fill('#e0bd84'); P.felt(0.5);
    P.draw((g) => { g.strokeStyle = P2.rgba('#a47a46', 0.5); g.lineWidth = 0.06; for (const x0 of [-span - legW, span]) for (let k = 0; k < 4; k++) { g.beginPath(); g.moveTo(x0 + 0.2 + k * 0.22, 0); g.lineTo(x0 + 0.25 + k * 0.2, bot); g.stroke(); } });
    P.layer((g) => { g.beginPath(); g.roundRect(-span - legW + 0.2, bot + 0.2, 2 * (span + legW) - 0.4, top - bot - 0.4, 0.3); g.fill(); }, definition.palette.cream, { lip: 0.7, shadow: 0.9 });
    P.layer((g) => { const n = 26, w = (2 * (span + legW) - 0.4) / n; for (let k = 0; k < n; k++) for (let r = 0; r < 2; r++) if ((k + r) % 2 === 0) g.fillRect(-span - legW + 0.2 + k * w, bot + 0.2 + r * 0.35, w, 0.35); }, '#2f2622', { lip: 0.2, shadow: 0.4 });
    P.layer((g) => { g.save(); g.translate(0, bot + 1.65); g.scale(1, -1); g.font = 'bold 1.25px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(definition.id === 'picnic' ? 'TABLETOP  GRAND  PRIX' : definition.name.toUpperCase(), 0, 0); g.restore(); }, '#c0392b', { lip: 0.5, shadow: 0.7 });
  };

  const group = new Group();
  group.name = 'Start gantry';
  group.position.set(start.x, 0.03, start.z);
  group.rotation.y = Math.atan2(-start.tx, -start.tz);
  const outline = arch(top);
  if (definition.id !== 'picnic') {
    group.add(makeCard(outline, { ...cardOpts, paint }));
    return { group };
  }

  // Cut the original printed arch at its crossbar. The posts stay planted while the banner
  // folds about the elevated crease. Both cuts retain the UVs of the same printed sheet.
  const crease = bot + 0.18, edge = span + legW;
  const frame = makeCard(outline, { ...cardOpts, paint, geomPts: arch(crease) });
  const banner = makeCard([[-edge, crease], [edge, crease], [edge, top], [-edge, top]], { materials: frame.material });
  banner.geometry.translate(0, -crease, 0);
  const flap = hinge(banner, { at: new Vector3(0, crease, 0), open: 0, size: top / 12 });
  group.add(frame, flap.group);
  return { group, flap };
}
