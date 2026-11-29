import { sampleCenterline } from './route-geometry'
import { Shortcut } from './shortcut'
import { overlaps } from './collision'
import type { Circle, Solid } from './collision'
import { clamp, dot, delta } from './geometry'
import type { Footprint, Point } from './geometry'
import type { Gate } from './race'
import { selectTrack } from './track-data'
import type { TrackDefinition } from './track-data'
import type { PropId } from './track-props'

export { propIds } from './track-props'
export type { PropId } from './track-props'

interface RoutePoint extends Point {
  forward: Point
  halfWidth: number
}

interface Segment {
  index: number
  x: number
  y: number
  dx: number
  dy: number
  length: number
}

export interface Prop extends Point {
  asset: PropId
  angle: number
  scale: number
  solid: boolean
  walkDistance?: number
}

const CELL = 256
const PROJECT_RADIUS = 320
function cellKey(x: number, y: number) { return x + y * 65536 }

export class GameTrack {
  readonly route: readonly RoutePoint[]
  readonly length: number
  readonly shortcuts: readonly Shortcut[]
  readonly gates: readonly Gate[]
  readonly gateDistances: readonly number[]
  readonly spawn: Point & { heading: number }
  readonly pickupPositions: readonly Point[]
  private readonly segments: readonly Segment[]
  private readonly distances = [0]
  private readonly projectionCells = new Map<number, Segment[]>()

  constructor(readonly definition: TrackDefinition) {
    const { centerline, halfWidth, checkpoints, gateHalfWidth, items, gimmicks = [] } = definition
    const raw = sampleCenterline(centerline, halfWidth)
    this.segments = raw.map(({ x, y }, index) => {
      const next = raw[(index + 1) % raw.length]
      const dx = next.x - x
      const dy = next.y - y
      const length = Math.hypot(dx, dy)
      if (length === 0) throw new Error(`Zero-length segment in ${definition.id}`)
      this.distances.push(this.distances[index] + length)
      const segment = { index, x, y, dx, dy, length }
      for (let cy = Math.floor((Math.min(y, next.y) - PROJECT_RADIUS) / CELL);
        cy <= Math.floor((Math.max(y, next.y) + PROJECT_RADIUS) / CELL); cy++) {
        for (let cx = Math.floor((Math.min(x, next.x) - PROJECT_RADIUS) / CELL);
          cx <= Math.floor((Math.max(x, next.x) + PROJECT_RADIUS) / CELL); cx++) {
          const key = cellKey(cx, cy)
          const cell = this.projectionCells.get(key) ?? []
          cell.push(segment)
          this.projectionCells.set(key, cell)
        }
      }
      return segment
    })
    this.length = this.distances[raw.length]
    const narrows = gimmicks.filter(gimmick => gimmick.type === 'narrow')
    this.route = raw.map((p, i) => {
      const a = raw[(i + raw.length - 1) % raw.length]
      const b = raw[(i + 1) % raw.length]
      const length = Math.hypot(b.x - a.x, b.y - a.y)
      const forward = { x: (b.x - a.x) / length, y: (b.y - a.y) / length }
      const at = this.distances[i] / this.length
      const narrow = narrows.find(g => at >= g.from && at < g.to)
      return { ...p, forward, halfWidth: narrow?.halfWidth ?? p.halfWidth }
    })
    this.gateDistances = checkpoints.map(at => at * this.length)
    this.gates = this.gateDistances.map(distance => {
      const gate = this.sampleRoute(distance)
      return { ...gate, halfWidth: gateHalfWidth ?? gate.halfWidth + 136 }
    })
    const { x, y, forward } = this.sampleRoute(22)
    this.spawn = { x, y, heading: Math.atan2(forward.y, forward.x) }
    this.shortcuts = (definition.shortcuts ?? []).map(data => new Shortcut(data, this.length))
    this.pickupPositions = items.flatMap(({ at, lanes }) => lanes.map(lane => this.sampleRoute(at * this.length, lane)))
      .concat(this.shortcuts.flatMap(cut => cut.data.items.flatMap(row => row.lanes.map(lane => cut.sample(row.t, lane)))))
  }

  sampleRoute(distance: number, laneOffset = 0): RoutePoint {
    distance = ((distance % this.length) + this.length) % this.length
    let low = 0
    let high = this.route.length
    while (low + 1 < high) {
      const mid = (low + high) >>> 1
      if (this.distances[mid] <= distance) low = mid
      else high = mid
    }
    const a = this.route[low]
    const b = this.route[(low + 1) % this.route.length]
    const t = (distance - this.distances[low]) / this.segments[low].length
    const forward = {
      x: a.forward.x + (b.forward.x - a.forward.x) * t,
      y: a.forward.y + (b.forward.y - a.forward.y) * t,
    }
    return {
      x: a.x + (b.x - a.x) * t - forward.y * laneOffset,
      y: a.y + (b.y - a.y) * t + forward.x * laneOffset,
      forward, halfWidth: a.halfWidth + (b.halfWidth - a.halfWidth) * t,
    }
  }

  projectMain(point: Point) {
    let error = Infinity
    let distance = 0
    const search = (segments: readonly Segment[]) => {
      for (const { index, x, y, dx, dy, length } of segments) {
        const px = point.x - x
        const py = point.y - y
        const t = clamp((px * dx + py * dy) / (length * length), 0, 1)
        const squared = (px - dx * t) ** 2 + (py - dy * t) ** 2
        if (squared >= error) continue
        error = squared
        distance = this.distances[index] + length * t
      }
    }
    const cell = this.projectionCells.get(cellKey(Math.floor(point.x / CELL), Math.floor(point.y / CELL)))
    if (cell) search(cell)
    if (error > PROJECT_RADIUS ** 2) search(this.segments)
    return { distance, error }
  }

  project(point: Point) {
    const main = this.projectMain(point)
    const road = this.sampleRoute(main.distance)
    let edgeDistance = Math.sqrt(main.error) - road.halfWidth
    let best = { ...main, shortcut: undefined as Shortcut | undefined, forward: road.forward }
    for (const shortcut of this.shortcuts) {
      const branch = shortcut.project(point)
      edgeDistance = Math.min(edgeDistance, Math.sqrt(branch.error) - shortcut.data.halfWidth)
      if (branch.error < best.error) {
        // A nearer branch still counts for progress off-road, but only guides steering inside its ribbon.
        const forward = branch.error <= shortcut.data.halfWidth ** 2 ? branch.forward : road.forward
        best = { ...branch, shortcut, forward }
      }
    }
    return { ...best, edgeDistance }
  }

  projectRoute(point: Point) { return this.project(point).distance }

  forwardHeading(point: Point) {
    const { forward } = this.project(point)
    return Math.atan2(forward.y, forward.x)
  }

  gridSlot(index: number) {
    const { distance, lane } = this.definition.startGrid[index]
    const { x, y, forward } = this.sampleRoute(distance, lane)
    return { x, y, heading: Math.atan2(forward.y, forward.x) }
  }

  progressWithinCheckpoint(position: Point, checkpoint: number, projected = this.projectRoute(position)): number {
    const start = this.gateDistances[checkpoint]
    const end = this.gateDistances[checkpoint + 1] ?? this.length
    const middle = (start + end) / 2
    // Choose the wrapped copy closest to the validated checkpoint interval.
    const distance = projected + Math.round((middle - projected) / this.length) * this.length
    if (checkpoint === 0 && distance < 0) {
      return Math.min(0, dot(delta(position, this.gates[0]), this.gates[0].forward))
    }
    return clamp(distance, start, end)
  }

  build(footprints: Partial<Record<PropId, Footprint>>) {
    const props: Prop[] = this.definition.props.map(({ type, rotation, ...placement }) =>
      ({ ...placement, asset: type, angle: rotation }))
    const solids = props.flatMap(prop => {
      if (!prop.solid) return []
      const footprint = footprints[prop.asset]
      if (!footprint) throw new Error(`Missing footprint for "${prop.asset}" on "${this.definition.id}"`)
      return colliders(prop, footprint)
    })
    const antBounds: Circle[] = []
    const { width, height } = this.definition.table
    for (const { from, to, count, lane = 150, scale = 2, walkDistance = 16 } of this.definition.obstacles) {
      for (let i = 0; i < count; i++) {
        const { x, y, forward } = this.sampleRoute(this.length * (from + (to - from) * (i + 0.5) / count), lane)
        const asset = i % 3 === 0 ? 'ant' : 'ant_walk'
        const ant: Prop = { x, y, asset, angle: Math.atan2(forward.y, forward.x), scale, solid: false,
          walkDistance: asset === 'ant_walk' ? walkDistance : undefined }
        const footprint = footprints[asset]
        if (!footprint) continue
        const bounds = antPlacementBounds(ant, footprint)
        if (bounds.x < bounds.radius || bounds.x > width - bounds.radius
          || bounds.y < bounds.radius || bounds.y > height - bounds.radius
          || solids.some(solid => overlaps(bounds, solid, 0))
          || antBounds.some(other => overlaps(bounds, other, 0))) continue
        antBounds.push(bounds)
        props.push(ant)
      }
    }
    return { props, solids }
  }
}

export function antPlacementBounds(prop: Prop, footprint: Footprint): Circle {
  const { width, height, bounds: [left, top, right, bottom] } = visibleFootprint(footprint)
  const halfWidth = Math.max(width / 2 - left, right - width / 2)
  const halfHeight = Math.max(height / 2 - top, bottom - height / 2)
  const halfWalk = prop.asset === 'ant_walk' ? (prop.walkDistance ?? 0) / 2 : 0
  return {
    x: prop.x + Math.cos(prop.angle) * halfWalk,
    y: prop.y + Math.sin(prop.angle) * halfWalk,
    radius: Math.hypot(halfWidth, halfHeight) * prop.scale + halfWalk,
  }
}

function visibleFootprint(asset: Footprint) {
  if ('alphaBounds' in asset) {
    return { width: asset.width, height: asset.height, bounds: asset.alphaBounds }
  }
  const { sliceWidth: width, sliceHeight: height, footprint } = asset
  let left = width
  let top = height
  let right = 0
  let bottom = 0
  if (footprint) {
    for (let i = 0; i < footprint.length; i++) {
      if (!footprint[i]) continue
      const x = i % width
      const y = Math.floor(i / width)
      left = Math.min(left, x)
      top = Math.min(top, y)
      right = Math.max(right, x + 1)
      bottom = Math.max(bottom, y + 1)
    }
  }
  const bounds = left < right && top < bottom ? [left, top, right, bottom] : [0, 0, width, height]
  return { width, height, bounds }
}

function colliders(prop: Prop, footprint: Footprint): Solid[] {
  const { angle, asset, scale } = prop
  if (asset === 'ant' || asset === 'ant_walk') return []
  const { width: frameWidth, height: frameHeight, bounds: [left, top, right, bottom] } = visibleFootprint(footprint)
  const width = (right - left) * scale
  const length = (bottom - top) * scale
  // Rotate the visible center around the sprite's canvas-center pivot.
  const dx = (left + right - frameWidth) * scale / 2
  const dy = (top + bottom - frameHeight) * scale / 2
  const x = prop.x + Math.cos(angle) * dx - Math.sin(angle) * dy
  const y = prop.y + Math.sin(angle) * dx + Math.cos(angle) * dy
  if (asset === 'mug') {
    const bowlWidth = Math.min(width, length)
    const handleLength = Math.abs(width - length)
    // The handoff mug handle extends toward local −X. The placeholder extends toward −Y.
    const axis = width >= length ? angle : angle + Math.PI / 2
    const along = (offset: number) => ({
      x: x + Math.cos(axis) * offset,
      y: y + Math.sin(axis) * offset,
    })
    const bowl = { ...along(handleLength / 2), radius: bowlWidth / 2 }
    return handleLength === 0 ? [bowl] : [bowl, {
      ...along((2 - bowlWidth) / 2), angle: axis,
      halfWidth: (handleLength + 2) / 2, halfLength: bowlWidth * (width >= length ? 0.16 : 0.1),
    }]
  }
  if (asset === 'plate' || asset === 'cup' || asset === 'bottle_cap' || asset === 'coin' || asset === 'salt_shaker' || asset === 'drain') {
    return [{ x, y, radius: Math.max(width, length) / 2 }]
  }
  return [{ x, y, angle, halfWidth: width / 2, halfLength: length / 2 }]
}

export const defaultTrack = new GameTrack(selectTrack(null))
