import { describe, expect, it } from 'vitest';
import { Box3, Matrix4, MeshBasicMaterial, Triangle, Vector3 } from 'three';
import { paperLens, paperTracks, selectPaperTrack } from './tracks.js';
import { buildGantry } from './gantry.js';
import { buildTrack, START_DISTANCE, TRACK_HALF, WALL } from './track.js';
import { countdownPositions, firstApproach, sceneryLayout } from './scenery.js';
import { createGame, LAPS } from './game.js';
import { rng } from './papercraft/lib/paperkit-2d.js';

describe('Papercraft track selection', () => {
  it.each(['', '?car=f1', '?track=', '?track=unknown', '?track=constructor'])('defaults to picnic for %j', search => {
    expect(selectPaperTrack(new URLSearchParams(search)).id).toBe('picnic');
  });
});

describe.each(paperTracks)('$name', definition => {
  const track = buildTrack(0.5, definition);
  it('loads from its direct link with the full frame in focus', () => {
    expect(selectPaperTrack(new URLSearchParams({ track: definition.id }))).toBe(definition);
    expect(paperLens(definition).maxBlur).toBe(0);
  });

  it('has a continuous, closed toy-scale circuit and a staggered grid', () => {
    expect(track.L).toBeGreaterThan(600);
    expect(track.L).toBeLessThan(800);
    expect(track.at(track.L)).toEqual(track.at(0));
    // Include the segment from the final sample back to the first.
    let longest = 0;
    for (let i = 0; i < track.N; i++) {
      const j = track.wrap(i + 1);
      longest = Math.max(longest, Math.hypot(track.x[i] - track.x[j], track.z[i] - track.z[j]));
    }
    expect(longest).toBeLessThan(track.ds + 0.01);
    const game = createGame(track);
    for (let slot = 0; slot < 4; slot++) {
      const p = game.gridPose(slot);
      expect(track.nearest(p.x, p.z).i * track.ds).toBeCloseTo(START_DISTANCE - 7 - slot * 5, 0);
    }
  });

  it('keeps the complete countdown card sweep outside the kerbs', () => {
    countdownPositions(track).forEach(({ x, z }, index) => {
      const yaw = 0.12 - index * 0.05;
      // Sweep the two top corners of the 5.2 by 6.4 flash card from flat to standing.
      for (let depth = 0; depth <= 6.5; depth += 0.25) {
        for (const side of [-2.64, 2.64]) {
          const px = x + side * Math.cos(yaw) - depth * Math.sin(yaw);
          const pz = z - side * Math.sin(yaw) - depth * Math.cos(yaw);
          expect(track.distTo(px, pz)).toBeGreaterThan(WALL + 1);
        }
      }
    });
  });

  it('keeps every gantry triangle clear of the start straight throughout the intro', () => {
    const start = track.at(START_DISTANCE);
    const { group, flap } = buildGantry(start, definition, { materials: [new MeshBasicMaterial()] });
    // Put the production meshes in the track's coordinate frame, including any hinge rotation.
    const toRoad = new Matrix4().makeRotationY(Math.atan2(start.tx, start.tz))
      .setPosition(start.x, 0, start.z).invert();
    const corridor = new Box3(new Vector3(-WALL - 1, -0.1, -10), new Vector3(WALL + 1, 5.9, 10));
    const face = new Triangle();
    function checkClearance() {
      group.updateMatrixWorld(true);
      group.traverse(mesh => {
        if (!mesh.isMesh) return;
        const transform = new Matrix4().multiplyMatrices(toRoad, mesh.matrixWorld);
        const vertices = mesh.geometry.getAttribute('position');
        for (let i = 0; i < vertices.count; i += 3) {
          face.setFromAttributeAndIndices(vertices, i, i + 1, i + 2);
          for (const vertex of [face.a, face.b, face.c]) vertex.applyMatrix4(transform);
          if (corridor.intersectsTriangle(face)) throw new Error('Gantry triangle crosses the start straight');
        }
      });
    }
    checkClearance();
    if (definition.id === 'picnic') {
      expect(flap.p).toBe(0);
      flap.set(1);
      let maxOpen = 0;
      for (let frame = 0; frame < 240; frame++) {
        maxOpen = Math.max(maxOpen, flap.update(1 / 120));
        checkClearance();
      }
      expect(maxOpen).toBeGreaterThan(1);
      expect(flap.p).toBeCloseTo(1, 2);
      flap.reset(0);
      checkClearance();
    }
  });

  it('fits ten item rows and three checkpoints to this centreline', () => {
    const game = createGame(track);
    expect(game.items.spots).toHaveLength(30);
    for (const card of game.items.spots) expect(track.distTo(card.x, card.z)).toBeLessThan(TRACK_HALF - 1);
    expect(game.cps).toEqual([0.25, 0.5, 0.75].map(f => Math.round(f * track.N)));
  });

  it('keeps all folded footprints beyond the kerbs and opens every group within a lap', () => {
    const pieces = sceneryLayout(track, definition);
    expect(createGame(track).obstacles).toEqual([]);
    expect(new Set(pieces.map(p => p.kind))).toEqual(new Set(Object.keys(definition.footprint)));
    for (const piece of pieces) expect(track.distTo(piece.x, piece.z) - piece.r).toBeGreaterThanOrEqual(WALL + 1);
    const settled = new Set();
    const visits = firstApproach(pieces, p => settled.add(p), p => settled.delete(p));
    expect(settled.size).toBe(0);
    for (let i = 0; i < track.N; i++) {
      const q = track.at(START_DISTANCE + i * track.ds);
      visits.update(q.x, q.z);
      if (i === Math.floor(track.N / 2)) {
        expect(settled.size).toBeGreaterThan(pieces.length * 0.35);
        expect(settled.size).toBeLessThan(pieces.length * 0.8);
      }
    }
    expect(settled.size).toBe(pieces.length);
    visits.reset();
    expect(settled.size).toBe(0);
  });
});

it.each(paperTracks.filter(course => course.id !== 'picnic'))('all four racers finish $name with items', definition => {
  const track = buildTrack(0.5, definition);
  const game = createGame(track, { random: rng(371) });
  for (let slot = 0; slot < 4; slot++) {
    const car = game.addCar(['stripe', 'pickup', 'f1', 'taxi'][slot], slot);
    car.ai = { skill: 0.93 + slot * 0.01, lane: slot - 1.5, seed: slot };
  }
  game.state.player = game.cars[3];
  game.state.autopilot = true;
  game.reset();
  for (let tick = 0; tick < 120 * 60 && game.state.finishOrder.length < 4; tick++) game.step(1 / 60);
  expect(game.state.finishOrder).toHaveLength(4);
  for (const car of game.cars) expect(car.laps).toHaveLength(LAPS);
});
