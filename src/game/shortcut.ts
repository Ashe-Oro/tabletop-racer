import { clamp, delta, dot } from './geometry'
import type { Point } from './geometry'
import type { ShortcutDefinition } from './track-data'

/** Physical arc length on the branch maps linearly to distance around the main lap. */
export class Shortcut {
  readonly segments
  readonly length: number
  readonly start: number
  readonly end: number
  readonly gate

  constructor(readonly data: ShortcutDefinition, lapLength: number) {
    this.start = data.from * lapLength
    this.end = data.to * lapLength
    let accumulated = 0
    this.segments = data.points.slice(0, -1).map((point, index) => {
      const v = delta(data.points[index + 1], point)
      const length = Math.hypot(v.x, v.y)
      const start = accumulated
      accumulated += length
      return { point, length, start, forward: { x: v.x / length, y: v.y / length } }
    })
    this.length = accumulated
    const { rotation } = data.gate
    this.gate = { ...data.gate, forward: { x: Math.cos(rotation), y: Math.sin(rotation) } }
  }

  sample(t: number, lane = 0) {
    const distance = clamp(t, 0, 1) * this.length
    const seg = this.segments.find(s => distance <= s.start + s.length) ?? this.segments[this.segments.length - 1]
    const { forward, point } = seg
    return { x: point.x + forward.x * (distance - seg.start) - forward.y * lane,
      y: point.y + forward.y * (distance - seg.start) + forward.x * lane,
      forward, halfWidth: this.data.halfWidth }
  }

  project(point: Point) {
    let error = Infinity
    let t = 0
    let forward = this.segments[0].forward
    for (const seg of this.segments) {
      const v = delta(point, seg.point)
      const along = clamp(dot(v, seg.forward), 0, seg.length)
      const squared = (v.x - along * seg.forward.x) ** 2 + (v.y - along * seg.forward.y) ** 2
      if (squared >= error) continue
      error = squared
      t = (seg.start + along) / this.length
      forward = seg.forward
    }
    return { distance: this.start + t * (this.end - this.start), error, forward }
  }
}
