import type { Car } from './car'
import { clamp } from './geometry'
import type { Point } from './geometry'
import { gateCrossing } from './race'
import type { Gate } from './race'
import type { GameTrack } from './track'

interface Pad {
  type: 'jump' | 'boost'
  gate: Gate
  start: number
  length: number
}

function insidePolygon({ x, y }: Point, polygon: readonly Point[]) {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]
    const b = polygon[j]
    if ((a.y > y) !== (b.y > y) && x < a.x + (b.x - a.x) * (y - a.y) / (b.y - a.y)) inside = !inside
  }
  return inside
}

export class TrackEffects {
  private readonly pads: Pad[] = []
  private readonly slicks: Point[][] = []
  private readonly narrow: { from: number, to: number }[] = []
  private readonly jumping = new WeakMap<Car, Pad>()

  constructor(private readonly track: GameTrack) {
    for (const gimmick of track.definition.gimmicks ?? []) {
      if (gimmick.type === 'slick') this.slicks.push(gimmick.polygon)
      else if (gimmick.type === 'narrow') this.narrow.push(gimmick)
      else {
        const start = gimmick.at * track.length
        const point = track.sampleRoute(start, gimmick.lane)
        this.pads.push({ type: gimmick.type, gate: { ...point, halfWidth: gimmick.halfWidth ?? point.halfWidth },
          start, length: gimmick.length })
      }
    }
  }

  step(car: Car, previous: Point, distance: number, routeError: number,
    edgeDistance = Math.sqrt(routeError) - this.track.sampleRoute(distance).halfWidth) {
    car.surfaceGrip = this.slicks.some(polygon => insidePolygon(car.position, polygon)) ? 0.3 : 1
    const fraction = distance / this.track.length
    car.surfaceSpeedScale = 1 - 0.5 * clamp(edgeDistance / 48, 0, 1)
    if (this.narrow.some(({ from, to }) => fraction >= from && fraction < to)) {
      const { halfWidth } = this.track.sampleRoute(distance)
      const overhang = Math.sqrt(routeError) + car.radius - halfWidth
      car.surfaceSpeedScale = Math.min(car.surfaceSpeedScale, 1 - 0.55 * clamp(overhang / 35, 0, 1))
    }

    for (const pad of this.pads) {
      if (gateCrossing(previous, car.position, pad.gate) !== 1) continue
      if (pad.type === 'boost') car.trackBoostTimer = pad.length / 220
      else if (car.speed > 155) this.jumping.set(car, pad)
    }
    const jump = this.jumping.get(car)
    if (!jump) return
    const travelled = (distance - jump.start + this.track.length) % this.track.length
    if (travelled >= jump.length || car.speed < 45) {
      this.jumping.delete(car)
      car.airHeight = 0
      return
    }
    car.airHeight = 28 * Math.sin(Math.PI * travelled / jump.length)
    car.surfaceGrip *= 0.22
  }

  reset(car: Car) { this.jumping.delete(car) }
}
