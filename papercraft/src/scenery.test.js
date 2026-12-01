import { describe, expect, it } from 'vitest';
import { Group } from 'three';
import { hinge } from './papercraft/lib/paperkit-3d.js';
import { buildTrack, START_DISTANCE } from './track.js';
import { clearOfRoad, countdownPositions, firstApproach, sceneryLayout } from './scenery.js';

describe('first approach', () => {
  it('queues a real paper hinge once on entry, overshoots, settles and rearms on restart', () => {
    const pieces = [{x: 5, z: 3, triggerRadius: 20}, {x: 9, z: 3, triggerRadius: 20}];
    const flaps = pieces.map(() => hinge(new Group()));
    const delays = [];
    const visits = firstApproach(pieces, (piece, delay) => {
      delays.push(delay);
      flaps[pieces.indexOf(piece)].set(1, delay);
    }, piece => flaps[pieces.indexOf(piece)].reset(0));
    expect(flaps.map(h => h.p)).toEqual([0, 0]);
    visits.update(4.99, 23.001);
    expect(delays).toEqual([]);
    visits.update(7, 22);
    expect(delays).toHaveLength(2);
    expect(delays[1]).toBeGreaterThan(delays[0]);
    let max = 0;
    for (let i = 0; i < 180; i++) {
      visits.update(7, 22);
      for (const h of flaps) max = Math.max(max, h.update(1 / 60));
    }
    expect(max).toBeGreaterThan(1.02);
    expect(flaps.map(h => h.p)).toEqual([1, 1]);
    visits.update(100, 100);
    visits.update(7, 22);
    expect(delays).toHaveLength(2);
    visits.reset();
    expect(flaps.map(h => h.p)).toEqual([0, 0]);
    expect(pieces.some(visits.hasFired)).toBe(false);
    visits.update(7, 22);
    expect(delays).toHaveLength(4);
    // A restart midway through a stagger also cancels every pending flap.
    visits.reset();
    flaps.forEach(h => h.update(1));
    expect(flaps.map(h => h.p)).toEqual([0, 0]);
  });

  it('keeps the full swept footprint of every popup clear of road, countdown and neighbours', () => {
    const track = buildTrack(), pieces = sceneryLayout(track);
    expect(pieces.length).toBeGreaterThan(120);
    expect(new Set(pieces.map(p => p.kind)).size).toBeGreaterThan(30);
    expect(pieces.some(p => p.kind === 'fork')).toBe(true);
    const cards = countdownPositions(track);
    pieces.forEach(({x,z,r}, i) => {
      expect(clearOfRoad(track,x,z,r)).toBe(true);
      expect(cards.every(q => Math.hypot(x - q.x, z - q.z) > r + 7)).toBe(true);
      expect(pieces.slice(i + 1).every(q => Math.hypot(x - q.x, z - q.z) > r + q.r)).toBe(true);
    });
  });

  it('reveals scenery progressively all around a lap and preserves the spread on lap two', () => {
    const track = buildTrack(), pieces = sceneryLayout(track);
    let count = 0;
    const visits = firstApproach(pieces, () => count++, () => {});
    const grid = START_DISTANCE - 22;
    for (let sample = 0; sample < 2 * track.N; sample++) {
      const p = track.at(grid + sample * track.ds);
      visits.update(p.x, p.z);
      if (sample === 0) expect(count).toBeLessThan(pieces.length / 10);
      if (sample === Math.round(track.N / 2)) {
        expect(count).toBeGreaterThan(pieces.length * 0.43);
        expect(count).toBeLessThan(pieces.length * 0.65);
      }
      if (sample === track.N) expect(count).toBe(pieces.length);
    }
    expect(count).toBe(pieces.length);
  });
});
