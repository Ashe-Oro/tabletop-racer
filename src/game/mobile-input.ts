import type { Controls } from './car'
import { clamp } from './geometry'

export const tiltLocks = { low: 28, normal: 22, high: 16 } as const
export type Sensitivity = keyof typeof tiltLocks
export type Thumb = 'gas' | 'reverse' | 'item' | 'left' | 'right'

export interface TiltScreen {
  angle?: number
  type?: string
  legacyAngle?: number
  landscape: boolean
}

function screenTurn(screen: TiltScreen) {
  const { angle, legacyAngle, type, landscape } = screen
  for (const value of [angle, legacyAngle]) {
    if (value === 90 || value === -270) return 90
    if (value === 270 || value === -90) return 270
  }
  if (type === 'landscape-primary') return 90
  if (type === 'landscape-secondary') return 270
  if (landscape) return 'landscape'
  return angle === 180 || legacyAngle === 180 || type === 'portrait-secondary' ? 180 : 0
}

export interface GravityVector {
  x: number | null
  y: number | null
  z: number | null
}

function edgeRoll(component: number) {
  return Math.asin(clamp(component, -1, 1)) * 180 / Math.PI
}

// Positive roll means the screen's right edge is lower. At rest proper
// acceleration points up, so project its opposite onto the screen-right axis.
export function gravityRoll(screen: TiltScreen, { x, y, z }: GravityVector, screenRelative: boolean, sign: number) {
  if (x == null || y == null || z == null) return null
  const length = Math.hypot(x, y, z)
  if (!Number.isFinite(length) || length === 0) return null
  const turn = screenTurn(screen)
  let axis = 'x'
  let horizontal = x
  let polarity = -sign
  if (!screenRelative) {
    if (turn === 90 || turn === 270 || turn === 'landscape') {
      axis = 'y'
      horizontal = y
      if (turn !== 270) polarity = sign
    } else if (turn === 180) polarity = sign
  }
  return { roll: edgeRoll(polarity * horizontal / length), axis: (polarity > 0 ? '+' : '-') + axis, turn }
}

type TiltAxis = '+beta' | '-beta' | '+gamma' | '-gamma'

export class TiltMapping {
  private turn?: ReturnType<typeof screenTurn>
  private axis: TiltAxis = '+gamma'
  private pitchCosine = 1

  constructor(private readonly detectScreenRelative = false) {}

  read(screen: TiltScreen, beta: number | null, gamma: number | null, calibrating = false) {
    if ((beta !== null && !Number.isFinite(beta)) || (gamma !== null && !Number.isFinite(gamma))) return null
    const turn = screenTurn(screen)
    const rotated = turn !== this.turn
    const rad = Math.PI / 180
    // Project gravity onto the device's right and bottom edges from the W3C Z-X-Y rotation.
    // Taking the elevation of the edge also handles Euler angles wrapping near vertical.
    const pitchCosine = beta !== null ? Math.cos(beta * rad) : rotated ? 1 : this.pitchCosine
    const right = gamma === null ? null : pitchCosine * Math.sin(gamma * rad)
    const bottom = beta === null ? null : Math.sin(beta * rad)
    let axis = this.axis
    if (rotated) {
      if (turn === 0 || turn === 180) axis = turn === 0 ? '+gamma' : '-gamma'
      else axis = turn === 270 ? '-beta' : '+beta'
    }
    if ((rotated || calibrating) && turn !== 0 && turn !== 180 && bottom !== null && right !== null) {
      // At neutral the left and right screen edges are level. The downhill
      // component identifies the coordinate convention when the phone is pitched.
      const margin = Math.sin(12 * rad)
      if (this.detectScreenRelative && Math.abs(bottom) > Math.abs(right) + margin) axis = '+gamma'
      else if (Math.abs(right) > Math.abs(bottom) + margin) {
        // Without orientation metadata, the raised top edge identifies the turn.
        axis = turn === 270 || (turn === 'landscape' && right > 0) ? '-beta' : '+beta'
      }
      // A flat pose offers no new evidence. Keep the last choice through sensor noise.
    }
    const component = axis.endsWith('beta') ? bottom : right
    if (component === null) return null
    const changed = rotated || axis !== this.axis
    this.axis = axis
    this.turn = turn
    this.pitchCosine = pitchCosine
    const roll = edgeRoll(component)
    return { roll: axis.startsWith('-') ? -roll : roll, axis, changed, turn }
  }
}

export function tiltTarget(roll: number, neutral: number, sensitivity: Sensitivity) {
  const d = roll - neutral
  const x = clamp((Math.abs(d) - 3) / (tiltLocks[sensitivity] - 3), 0, 1)
  return Math.sign(d) * x ** 1.4 || 0
}

export class MobileInput {
  private readonly pointers = new Map<number, Thumb>()
  private driveSource?: 'keyboard' | 'touch'
  private itemPending = false
  roll = 0
  neutral = 0
  steer = 0
  target = 0
  lastControls: Controls = { steer: 0, throttle: 0, handbrake: false }
  sensitivity: Sensitivity = 'normal'
  fallback = false

  press(id: number, thumb: Thumb) {
    if (this.pointers.has(id)) return
    this.pointers.set(id, thumb)
    if (thumb === 'gas' || thumb === 'reverse') this.driveSource = 'touch'
    if (thumb === 'item') this.itemPending = true
  }

  release(id: number) { this.pointers.delete(id) }
  clear() {
    this.pointers.clear()
    this.itemPending = false
    this.target = this.steer = 0
    this.lastControls = { steer: 0, throttle: 0, handbrake: false }
  }
  held(thumb: Thumb) { return [...this.pointers.values()].includes(thumb) }

  takeItem() {
    const pending = this.itemPending
    this.itemPending = false
    return pending
  }

  center(useCountdown = false) {
    if (useCountdown) return
    this.neutral = this.roll
    this.target = this.steer = 0
  }

  useKeyboard() { this.driveSource = 'keyboard' }
  resetDriveSource() { this.driveSource = undefined }

  // Steering comes only from the player: device tilt relative to the calibrated
  // neutral, or the on-screen arrows when tilt is unavailable. A level phone
  // (within the dead zone) is zero steer. Nothing here reads the car or track.
  controls(keyboard: Controls = { steer: 0, throttle: 0, handbrake: false }, drivingKeyHeld = false): Controls {
    this.target = this.fallback ? Number(this.held('right')) - Number(this.held('left'))
      : tiltTarget(this.roll, this.neutral, this.sensitivity)
    this.steer = this.target
    const throttle = this.held('gas') ? 1 : this.held('reverse') ? -1 : 0
    if (throttle !== 0 && !drivingKeyHeld) this.driveSource = 'touch'
    this.lastControls = drivingKeyHeld || this.driveSource === 'keyboard' ? keyboard
      : { steer: this.steer, throttle, regen: this.driveSource === 'touch' && throttle === 0, handbrake: false }
    return this.lastControls
  }
}

export function touchEnabled(override: string | null) {
  if (override === '0' || override === '1') return override === '1'
  return matchMedia('(pointer: coarse) and (hover: none)').matches
}
