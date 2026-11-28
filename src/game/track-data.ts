import { Shortcut } from './shortcut'
import { sampleCenterline } from './route-geometry'
import type { Point } from './geometry'
import { propIds } from './track-props'
import type { PropId } from './track-props'
import index from '../../tracks/index.json'

export const surfaces = ['tablecloth', 'wood', 'workbench', 'tile'] as const

export interface TrackPoint extends Point {
  halfWidth?: number
}

export interface TrackProp extends Point {
  type: PropId
  rotation: number
  scale: number
  solid: boolean
}

export interface TrackObstacle {
  type: 'ants'
  from: number
  to: number
  count: number
  lane?: number
  scale?: number
  walkDistance?: number
}

export type TrackGimmick =
  | { type: 'jump', at: number, length: number, lane?: number, halfWidth?: number }
  | { type: 'boost', at: number, length: number, lane?: number, halfWidth?: number }
  | { type: 'narrow', from: number, to: number, halfWidth: number }
  | { type: 'slick', polygon: Point[] }

export interface ShortcutDefinition {
  id: string
  name: string
  from: number
  to: number
  points: Point[]
  halfWidth: number
  gate: Point & { rotation: number, halfWidth: number }
  skipsCheckpoints: number[]
  hazard: 'chicane' | 'slick'
  aiUse: number
  aiPace?: number
  items: { t: number, lanes: number[] }[]
}

export interface TrackDefinition {
  id: string
  name: string
  blurb: string
  surface: typeof surfaces[number]
  table: { width: number, height: number }
  halfWidth: number
  centerline: TrackPoint[]
  startGrid: { distance: number, lane: number }[]
  checkpoints: number[]
  gateHalfWidth?: number
  respawnDistance?: number
  items: { at: number, lanes: number[] }[]
  props: TrackProp[]
  obstacles: TrackObstacle[]
  shortcuts?: ShortcutDefinition[]
  gimmicks?: TrackGimmick[]
}

const number = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const positive = (value: unknown): value is number => number(value) && value > 0
const fraction = (value: unknown): value is number => number(value) && value >= 0 && value < 1
const optional = (value: unknown, valid: (value: unknown) => boolean) => value === undefined || valid(value)
const object = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)
const label = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0
const ids = /^[a-z][a-z0-9-]*$/

export function validateTrack(id: string, value: unknown): TrackDefinition {
  function assert(valid: unknown, field: string): asserts valid {
    if (!valid) throw new Error(`Invalid track "${id}" (${field})`)
  }
  assert(object(value), 'definition')
  const { name, blurb, surface, table, halfWidth, centerline, startGrid, checkpoints,
    gateHalfWidth, respawnDistance, items, props, obstacles, gimmicks } = value
  assert(ids.test(id) && value.id === id && label(name) && label(blurb), 'metadata')
  assert(surfaces.some(key => key === surface), 'surface')
  assert(object(table) && positive(table.width) && positive(table.height) && positive(halfWidth), 'table')
  const { width, height } = table
  const point = (p: unknown): p is Record<string, unknown> & Point =>
    object(p) && number(p.x) && number(p.y) && p.x >= 0 && p.x <= width && p.y >= 0 && p.y <= height
  assert(Array.isArray(centerline) && centerline.length >= 4 &&
    centerline.every(p => point(p) && optional(p.halfWidth, positive)), 'centerline')
  assert(centerline.every((p, i) => {
    const next = centerline[(i + 1) % centerline.length]
    return p.x !== next.x || p.y !== next.y
  }), 'centerline neighbors')
  assert(Array.isArray(startGrid) && startGrid.length === 4 &&
    startGrid.every(slot => object(slot) && number(slot.distance) && number(slot.lane)), 'startGrid')
  assert(Array.isArray(checkpoints) && checkpoints.length > 1 && checkpoints[0] === 0 &&
    checkpoints.every((at, i) => fraction(at) && (i === 0 || at > checkpoints[i - 1])), 'checkpoints')
  assert(optional(gateHalfWidth, positive) && optional(respawnDistance, positive), 'gate or respawn width')
  assert(Array.isArray(items) && items.every(row => object(row) && fraction(row.at) &&
    Array.isArray(row.lanes) && row.lanes.length > 0 && row.lanes.every(number)), 'items')
  assert(Array.isArray(props) && props.every(p => point(p) && propIds.some(type => type === p.type) &&
    number(p.rotation) && positive(p.scale) && typeof p.solid === 'boolean'), 'props')
  assert(Array.isArray(obstacles) && obstacles.every(group => object(group) && group.type === 'ants' &&
    fraction(group.from) && fraction(group.to) && group.from < group.to &&
    positive(group.count) && Number.isSafeInteger(group.count) && optional(group.lane, number) &&
    optional(group.scale, positive) && optional(group.walkDistance, positive)), 'obstacles')
  assert(gimmicks === undefined || Array.isArray(gimmicks) && gimmicks.every(gimmick => {
    if (!object(gimmick)) return false
    switch (gimmick.type) {
      case 'slick':
        return Array.isArray(gimmick.polygon) && gimmick.polygon.length >= 3 && gimmick.polygon.every(point)
      case 'narrow':
        return fraction(gimmick.from) && fraction(gimmick.to) && gimmick.from < gimmick.to && positive(gimmick.halfWidth)
      case 'jump':
      case 'boost':
        return fraction(gimmick.at) && positive(gimmick.length) &&
          optional(gimmick.lane, number) && optional(gimmick.halfWidth, positive)
      default:
        return false
    }
  }), 'gimmicks')
  if (value.shortcuts !== undefined) {
    assert(Array.isArray(value.shortcuts), 'shortcuts')
    const route = sampleCenterline(centerline, halfWidth)
    const lengths = route.map((p, i) => {
      const next = route[(i + 1) % route.length]
      return Math.hypot(next.x - p.x, next.y - p.y)
    })
    const lap = lengths.reduce((sum, n) => sum + n, 0)
    const at = (fraction: number) => {
      let d = fraction * lap
      let i = 0
      while (i < lengths.length - 1 && d > lengths[i]) d -= lengths[i++]
      const a = route[i], b = route[(i + 1) % route.length]
      return { x: a.x + (b.x - a.x) * d / lengths[i], y: a.y + (b.y - a.y) * d / lengths[i] }
    }
    const near = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y) <= 2
    const seen = new Set<string>()
    for (const cut of value.shortcuts) {
      assert(object(cut) && label(cut.id) && ids.test(cut.id) && !seen.has(cut.id) && label(cut.name), 'shortcut id')
      seen.add(cut.id)
      const { from, to, points, gate, skipsCheckpoints, aiUse } = cut
      assert(fraction(from) && fraction(to) && from > 0 && to > from && to - from <= 0.25, 'shortcut range')
      assert(positive(cut.halfWidth) && cut.halfWidth < halfWidth && point(gate) &&
        number(gate.rotation) && positive(gate.halfWidth), 'shortcut widths or gate')
      assert(Array.isArray(points) && points.length >= 2 && points.every(point) &&
        points.every((p, i) => !i || p.x !== points[i-1].x || p.y !== points[i-1].y), 'shortcut points')
      assert(near(points[0], at(from)) && near(points[points.length - 1], at(to)), 'shortcut endpoints')
      const skipped = checkpoints.flatMap((f, i) => f > from && f < to ? [i] : [])
      assert(skipped.length && Array.isArray(skipsCheckpoints) && skipped.length === skipsCheckpoints.length &&
        skipped.every((n, i) => n === skipsCheckpoints[i]), 'shortcut checkpoints')
      assert(number(aiUse) && aiUse >= 0 && aiUse <= 1 && ['slick', 'chicane'].some(h => h === cut.hazard), 'shortcut hazard or AI')
      assert(cut.aiPace === undefined || (positive(cut.aiPace) && cut.aiPace <= 1), 'shortcut AI pace')
      assert(Array.isArray(cut.items) && cut.items.every(r => object(r) && number(r.t) && r.t >= 0 && r.t <= 1 &&
        Array.isArray(r.lanes) && r.lanes.length && r.lanes.every(number)), 'shortcut pickups')
      const branch = new Shortcut(cut as unknown as ShortcutDefinition, lap)
      assert(branch.length < branch.end - branch.start && near(branch.sample(0.5), gate), 'shortcut length or midpoint')
    }
  }
  return value as unknown as TrackDefinition
}

const files = import.meta.glob('../../tracks/*.json', { eager: true, import: 'default' })
if (!Array.isArray(index) || index.length === 0 || new Set(index).size !== index.length || !index.includes('picnic')) {
  throw new Error('Invalid track index')
}

export const trackDefinitions = index.map(id => validateTrack(id, files[`../../tracks/${id}.json`]))
export const selectTrack = (id: string | null) =>
  trackDefinitions.find(track => track.id === id) ?? trackDefinitions.find(track => track.id === 'picnic')!
