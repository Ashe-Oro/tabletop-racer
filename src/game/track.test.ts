import { describe, expect, it } from 'vitest'
import footprints from '../../public/assets/manifest.json'
import { Car } from './car'
import { overlaps } from './collision'
import { Race } from './race'
import { GameTrack, antPlacementBounds, defaultTrack } from './track'
import { selectTrack, trackDefinitions, validateTrack } from './track-data'
import { TrackEffects } from './track-effects'

describe('shared tracks', () => {
  it('loads four tracks in menu order and falls back to Picnic', () => {
    expect(trackDefinitions.map(({ id }) => id)).toEqual(['picnic', 'breakfast', 'workbench', 'bathroom'])
    expect(selectTrack(null)).toBe(trackDefinitions[0])
    expect(selectTrack('unknown')).toBe(trackDefinitions[0])
    expect(() => validateTrack('picnic', { ...selectTrack(null), checkpoints: [0, 0.5, 0.45] }))
      .toThrow(/checkpoints/)
  })

  it.each(trackDefinitions)('keeps $name within its size target and inside its table', definition => {
    const track = new GameTrack(definition)
    const { width, height } = definition.table
    const ratio = track.length / 8465.48
    if (definition.id === 'picnic') {
      expect(ratio).toBeGreaterThan(2.85)
      expect(ratio).toBeLessThan(3.15)
      expect(definition.items.length).toBeGreaterThanOrEqual(10)
      expect(definition.items.length).toBeLessThanOrEqual(12)
    } else {
      expect(ratio).toBeGreaterThanOrEqual(1.5)
      expect(ratio).toBeLessThanOrEqual(3)
    }
    for (const { x, y, halfWidth } of track.route) {
      expect(x - halfWidth).toBeGreaterThanOrEqual(0)
      expect(y - halfWidth).toBeGreaterThanOrEqual(0)
      expect(x + halfWidth).toBeLessThanOrEqual(width)
      expect(y + halfWidth).toBeLessThanOrEqual(height)
    }
    for (const pickup of track.pickupPositions) {
      expect(track.project(pickup).error).toBeLessThan(definition.halfWidth ** 2)
    }
  })

  it.each(trackDefinitions)('aligns with the grid and interpolates the main tangent through corners on $name', definition => {
    const track = new GameTrack(definition)
    for (const [slot] of definition.startGrid.entries()) {
      const start = track.gridSlot(slot)
      expect(Math.abs(track.forwardHeading(start) - start.heading)).toBeLessThan(0.001)
    }
    // Sample between route vertices, including through hairpins and across the lap seam.
    for (let distance = -3; distance < track.length; distance += 47) {
      const point = track.sampleRoute(distance)
      const expected = Math.atan2(point.forward.y, point.forward.x)
      expect(track.forwardHeading(point)).toBeCloseTo(expected, 8)
    }
  })

  it.each(trackDefinitions)('uses each shortcut segment on $name and switches to the nearest main tangent outside', definition => {
    const track = new GameTrack(definition)
    const [cut] = track.shortcuts
    for (const segment of cut.segments) {
      const t = (segment.start + segment.length / 2) / cut.length
      expect(track.forwardHeading(cut.sample(t))).toBeCloseTo(Math.atan2(segment.forward.y, segment.forward.x), 8)
    }
    const inside = cut.sample(0.5, cut.data.halfWidth - 1)
    expect(track.forwardHeading(inside)).toBeCloseTo(Math.atan2(inside.forward.y, inside.forward.x), 8)
    const outside = cut.sample(0.5, cut.data.halfWidth + 8)
    expect(track.project(outside).shortcut).toBe(cut)
    const { forward } = track.sampleRoute(track.projectMain(outside).distance)
    expect(track.forwardHeading(outside)).toBeCloseTo(Math.atan2(forward.y, forward.x), 8)
  })

  it.each(trackDefinitions)('crosses every gate on $name and finishes three laps', definition => {
    const track = new GameTrack(definition)
    const race = new Race(track.gates, null)
    let previous = track.spawn
    for (let lap = 0; lap < 3; lap++) {
      const passed: number[] = []
      for (let at = lap === 0 ? 28 : 7; at < track.length + 8; at += 7) {
        const point = track.sampleRoute(at)
        const before = race.checkpoint
        race.step(previous, point, 16)
        if (race.checkpoint > before) passed.push(race.checkpoint)
        previous = { ...point, heading: 0 }
      }
      expect(passed).toEqual(track.gates.slice(1).map((_, i) => i + 1))
      expect(race.lapTimesMs).toHaveLength(lap + 1)
      expect(race.checkpoint).toBe(0)
      expect(race.lap).toBe(Math.min(lap + 2, 3))
    }
    expect(race.finished).toBe(true)
  })

  it('uses the scaled visible bounds of rotated solid props and skips scenery collisions', () => {
    const definition = selectTrack('picnic')
    const track = new GameTrack({ ...definition, obstacles: [], props: [
      { type: 'ketchup', x: 400, y: 400, rotation: Math.PI / 2, scale: 2, solid: true },
      { type: 'plate', x: 600, y: 400, rotation: 0, scale: 2, solid: false },
    ] })
    const { ketchup } = footprints
    const { props, solids } = track.build({ ...footprints, ketchup: { ...ketchup, width: ketchup.width + 4 } })
    expect(props).toHaveLength(2)
    expect(solids).toEqual([{ x: 400, y: 396, angle: Math.PI / 2, halfWidth: 22, halfLength: 66 }])
  })

  it('trims transparent margins from a stacked prop’s footprint bitmap', () => {
    const { coin } = footprints
    const footprint = new Uint8Array(coin.sliceWidth * coin.sliceHeight)
    footprint.fill(1, coin.sliceWidth, footprint.length - coin.sliceWidth)
    const track = new GameTrack({ ...defaultTrack.definition, obstacles: [],
      props: [{ type: 'coin', x: 400, y: 400, rotation: 0, scale: 1, solid: true }] })
    const { props: [{ x, y, scale }], solids } = track.build({ coin: { ...coin, footprint } })
    expect(solids).toContainEqual({ x, y, radius: 8 * scale })
  })

  it('generates animated Picnic ants clear of props and the road', () => {
    const { props, solids } = defaultTrack.build(footprints)
    const ants = props.filter(({ asset }) => asset === 'ant' || asset === 'ant_walk')
    expect(ants.length).toBeGreaterThan(20)
    const bounds = ants.map(ant => antPlacementBounds(ant, footprints[ant.asset as 'ant' | 'ant_walk']))
    for (const [i, bound] of bounds.entries()) {
      expect(solids.some(solid => overlaps(bound, solid, 0))).toBe(false)
      expect(bounds.slice(0, i).some(other => overlaps(bound, other, 0))).toBe(false)
      expect(defaultTrack.project(bound).error).toBeGreaterThan((bound.radius + defaultTrack.definition.halfWidth) ** 2)
    }
  })

  it('launches and lands a fast car crossing the Breakfast ramp', () => {
    const track = new GameTrack(selectTrack('breakfast'))
    const jump = track.definition.gimmicks?.find(g => g.type === 'jump')
    if (!jump || jump.type !== 'jump') throw new Error('Missing ramp')
    const start = jump.at * track.length
    const effects = new TrackEffects(track)
    const car = new Car(undefined, track)
    car.velocity.x = 200
    const move = (distance: number, previous: number) => {
      car.position = track.sampleRoute(distance)
      effects.step(car, track.sampleRoute(previous), distance, 0)
    }
    move(start + 1, start - 1)
    move(start + jump.length / 2, start + 1)
    expect(car.airHeight).toBeCloseTo(28)
    move(start + jump.length + 1, start + jump.length / 2)
    expect(car.airHeight).toBe(0)
    expect(car.surfaceGrip).toBe(1)
  })

  it('gives the Picnic boost only to a car crossing its marked lane', () => {
    const track = defaultTrack
    const boost = track.definition.gimmicks?.find(g => g.type === 'boost')
    if (!boost) throw new Error('Missing boost pad')
    const effects = new TrackEffects(track)
    const car = new Car()
    const start = boost.at * track.length
    car.position = track.sampleRoute(start + 1, 40)
    effects.step(car, track.sampleRoute(start - 1, 40), start + 1, 40 ** 2)
    expect(car.trackBoostTimer).toBe(0)
    const regularCap = car.speedCap
    car.position = track.sampleRoute(start + 1, boost.lane)
    effects.step(car, track.sampleRoute(start - 1, boost.lane), start + 1, (boost.lane ?? 0) ** 2)
    expect(car.trackBoostTimer).toBeGreaterThan(0)
    expect(car.speedCap).toBeGreaterThan(regularCap)
  })

  it('slows cars overhanging the ruler bridge and restores speed back on the road', () => {
    const track = new GameTrack(selectTrack('workbench'))
    const bridge = track.definition.gimmicks?.find(g => g.type === 'narrow')
    if (!bridge) throw new Error('Missing bridge')
    const effects = new TrackEffects(track)
    const car = new Car(undefined, track)
    const distance = track.length * (bridge.from + bridge.to) / 2
    const offset = bridge.halfWidth + 15
    car.position = track.sampleRoute(distance, offset)
    effects.step(car, car.position, distance, offset ** 2)
    expect(car.surfaceSpeedScale).toBeLessThan(1)
    car.position = track.sampleRoute(distance)
    effects.step(car, car.position, distance, 0)
    expect(car.surfaceSpeedScale).toBe(1)
  })

  it('applies low grip inside the Bathroom soap spill and restores grip when leaving', () => {
    const track = new GameTrack(selectTrack('bathroom'))
    const slick = track.definition.gimmicks?.find(g => g.type === 'slick')
    if (!slick) throw new Error('Missing soap spill')
    const effects = new TrackEffects(track)
    const car = new Car(undefined, track)
    // Halfway between the inner and outer edges of the curved ribbon.
    const a = slick.polygon[3]
    const b = slick.polygon[slick.polygon.length - 4]
    const center = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }
    car.position = center
    effects.step(car, center, 0, 0)
    expect(car.surfaceGrip).toBeLessThan(1)
    car.position = track.spawn
    effects.step(car, center, 0, 0)
    expect(car.surfaceGrip).toBe(1)
  })
})
