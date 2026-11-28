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
  return value as unknown as TrackDefinition
}

const files = import.meta.glob('../../tracks/*.json', { eager: true, import: 'default' })
if (!Array.isArray(index) || index.length === 0 || new Set(index).size !== index.length || !index.includes('picnic')) {
  throw new Error('Invalid track index')
}

export const trackDefinitions = index.map(id => validateTrack(id, files[`../../tracks/${id}.json`]))
export const selectTrack = (id: string | null) =>
  trackDefinitions.find(track => track.id === id) ?? trackDefinitions.find(track => track.id === 'picnic')!
