import { describe, expect, it } from 'vitest'
import { Car } from './car'
import { Race } from './race'
import type { Gate } from './race'
import { Respawn } from './respawn'
import { GameTrack } from './track'
import { selectTrack, trackDefinitions, validateTrack } from './track-data'
import { TrackEffects } from './track-effects'

describe.each(trackDefinitions)('$name shortcut', definition => {
  const track = new GameTrack(definition)
  const [cut] = track.shortcuts
  const skipped = cut.data.skipsCheckpoints
  const { points, from, to, gate } = cut.data
  const gatePass = (race: Race, gate: Gate, dir = 1, side = 0) => {
    const x = gate.x - gate.forward.y * side, y = gate.y + gate.forward.x * side
    race.step({ x: x - dir * gate.forward.x, y: y - dir * gate.forward.y },
      { x: x + dir * gate.forward.x, y: y + dir * gate.forward.y }, 9)
  }

  it('fits the table, connects to the main line, and saves real driving distance', () => {
    const length = points.slice(1).reduce((n, p, i) => n + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0)
    expect(length / ((to - from) * track.length)).toBeLessThan(0.75)
    for (const [p, f] of [[points[0], from], [points.at(-1)!, to]] as const) {
      const sample = track.sampleRoute(f * track.length)
      expect(Math.hypot(p.x - sample.x, p.y - sample.y)).toBeLessThan(2)
    }
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(definition.table.width)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(definition.table.height)
    }
    const mid = cut.sample(0.5)
    expect(Math.hypot(mid.x - gate.x, mid.y - gate.y)).toBeLessThan(2)
    expect(track.project(mid).distance).toBeCloseTo((cut.start + cut.end) / 2)
    expect(skipped).toEqual(definition.checkpoints.flatMap((cp, i) => from < cp && cp < to ? [i] : []))
    if (cut.data.hazard === 'slick') {
      const car = new Car(undefined, track)
      car.position = mid
      new TrackEffects(track).step(car, mid, track.projectRoute(mid), 0, track.project(mid).edgeDistance)
      expect(car.surfaceGrip).toBeLessThan(1)
      expect(car.surfaceSpeedScale).toBe(1)
    }
  })

  it('places a guard within 1.5 percent of a lap on each side of the fork', () => {
    expect(from - definition.checkpoints[skipped[0] - 1]).toBeLessThanOrEqual(0.015001)
    expect(definition.checkpoints[skipped.at(-1)! + 1] - to).toBeLessThanOrEqual(0.015001)
  })

  it('credits one local forward crossing after the pre-fork checkpoint', () => {
    const race = new Race(track.gates, null, 1, track.shortcuts)
    gatePass(race, cut.gate)
    expect(race.checkpoint).toBe(0)
    for (const g of track.gates.slice(1, skipped[0])) gatePass(race, g)
    gatePass(race, cut.gate, -1)
    gatePass(race, cut.gate, 1, cut.gate.halfWidth + 3)
    expect(race.checkpoint).toBe(skipped[0] - 1)
    gatePass(race, cut.gate)
    gatePass(race, cut.gate)
    expect(race.shortcutsTaken).toBe(1)
    expect(race.checkpoint).toBe(skipped.at(-1))
    for (const g of track.gates.slice(race.checkpoint + 1)) gatePass(race, g)
    gatePass(race, track.gates[0])
    expect(race.finished).toBe(true)
  })

  it('withholds the lap when a car teleports from entry to exit and continues racing', () => {
    const race = new Race(track.gates, null, 1, track.shortcuts)
    for (const g of track.gates.slice(1, skipped[0])) gatePass(race, g)
    race.step(points[0], points.at(-1)!, 8)
    for (const g of track.gates.slice(skipped.at(-1)! + 1)) gatePass(race, g)
    gatePass(race, track.gates[0])
    expect(race.shortcutsTaken).toBe(0)
    expect(race.lapTimesMs).toHaveLength(0)
  })

  it('returns a car that leaves the credited branch to its entrance even if the main road is now closer', () => {
    const car = new Car(undefined, track)
    const race = new Race(track.gates, null, 1, track.shortcuts)
    for (const g of track.gates.slice(1, skipped[0])) gatePass(race, g)
    gatePass(race, cut.gate)
    car.position = track.sampleRoute((cut.start + cut.end) / 2, track.definition.halfWidth + 50)
    expect(track.project(car.position).shortcut).toBeUndefined()
    new Respawn(car, race, track).toGate([])
    expect(track.projectRoute(car.position)).toBeCloseTo(cut.start - (definition.respawnDistance ?? 280))
    expect(race.checkpoint).toBeLessThan(skipped[0])
  })

  it('keeps a main-road driver at the last gate when resetting beside the rejoin', () => {
    const car = new Car(undefined, track)
    const race = new Race(track.gates, null, 1, track.shortcuts)
    const last = skipped.at(-1)!
    race.checkpoint = last
    car.position = cut.sample(0.99)
    expect(track.projectMain(car.position).error).toBeLessThan(definition.halfWidth ** 2)
    expect(track.project(car.position).shortcut).toBe(cut)
    new Respawn(car, race, track).toGate([])
    expect(race.checkpoint).toBe(last)
    expect(car.position).toEqual({ x: track.gates[last].x, y: track.gates[last].y })
  })

  it('keeps the last gate when an uncredited car is outside the branch corridor', () => {
    const car = new Car(undefined, track)
    const race = new Race(track.gates, null, 1, track.shortcuts)
    race.checkpoint = skipped[0]
    car.position = cut.sample(0.5, cut.data.halfWidth + 8)
    const projection = track.project(car.position)
    expect(projection.shortcut).toBe(cut)
    expect(projection.error).toBeGreaterThan(cut.data.halfWidth ** 2)
    new Respawn(car, race, track).toGate([])
    expect(race.checkpoint).toBe(skipped[0])
  })

  it('ramps the off-road speed cap down across 48 px and restores it on either road', () => {
    const car = new Car(undefined, track)
    const effects = new TrackEffects(track)
    const check = (position: typeof car.position, expected: number) => {
      car.position = position
      const p = track.project(position)
      effects.step(car, position, p.distance, p.error, p.edgeDistance)
      expect(car.surfaceSpeedScale).toBeCloseTo(expected, 2)
    }
    for (const [over, scale] of [[0, 1], [24, 0.75], [48, 0.5], [65, 0.5], [-12, 1]]) {
      check(cut.sample(0.5, cut.data.halfWidth + over), scale)
    }
    check(track.sampleRoute(0), 1)
  })

  it('recovers a failed shortcut before entry with matching checkpoint progress', () => {
    const car = new Car(undefined, track)
    const race = new Race(track.gates, null, 1, track.shortcuts)
    race.checkpoint = skipped.at(-1)!
    car.position = cut.sample(0.55)
    const recovery = new Respawn(car, race, track)
    expect(recovery.shouldRespawn(5, false)).toBe(false)
    expect(recovery.shouldRespawn(3, true)).toBe(true)
    recovery.toGate([])
    expect(track.projectRoute(car.position)).toBeCloseTo(cut.start - (definition.respawnDistance ?? 280))
    expect(race.checkpoint).toBeLessThan(skipped[0])
  })
})

it('loads legacy tracks and rejects invalid branches', () => {
  const track = selectTrack('breakfast')
  const cut = track.shortcuts![0]
  expect(validateTrack(track.id, { ...track, shortcuts: undefined }).id).toBe(track.id)
  for (const change of [{ to: cut.from }, { to: cut.from + 0.3 }, { halfWidth: 0 }, { aiUse: 1.1 },
    { aiPace: 0 }, { aiPace: 1.1 }, { points: [cut.points[0]] }, { skipsCheckpoints: [] }, { gate: { ...cut.gate, x: 100 } },
    { points: [cut.points[0], { x: 0, y: 0 }, cut.points.at(-1)] }]) {
    expect(() => validateTrack(track.id, { ...track, shortcuts: [{ ...cut, ...change }] })).toThrow(/shortcut/)
  }
})
