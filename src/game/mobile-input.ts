import type { Controls } from './car'
import { clamp } from './geometry'

export const tiltLocks = { low: 28, normal: 22, high: 16 } as const
export type Sensitivity = keyof typeof tiltLocks
export type Thumb = 'gas' | 'item' | 'left' | 'right'

export function landscapeRoll(angle: number, beta: number | null, gamma: number | null) {
  switch ((angle % 360 + 360) % 360) {
    case 90: return beta
    case 270: return beta === null ? null : -beta
    default: return gamma
  }
}

export function tiltTarget(roll: number, neutral: number, sensitivity: Sensitivity) {
  const d = roll - neutral
  const x = clamp((Math.abs(d) - 3) / (tiltLocks[sensitivity] - 3), 0, 1)
  return Math.sign(d) * x ** 1.4 || 0
}

export class MobileInput {
  private readonly pointers = new Map<number, Thumb>()
  private calibration: { time: number, roll: number }[] = []
  private driveSource?: 'keyboard' | 'gas'
  private itemPending = false
  roll = 0
  neutral = 0
  steer = 0
  sensitivity: Sensitivity = 'normal'
  fallback = false

  press(id: number, thumb: Thumb) {
    if (this.pointers.has(id)) return
    this.pointers.set(id, thumb)
    if (thumb === 'gas') this.driveSource = 'gas'
    if (thumb === 'item') this.itemPending = true
  }

  release(id: number) { this.pointers.delete(id) }
  clear() { this.pointers.clear(); this.itemPending = false; this.steer = 0 }
  held(thumb: Thumb) { return [...this.pointers.values()].includes(thumb) }

  takeItem() {
    const pending = this.itemPending
    this.itemPending = false
    return pending
  }

  sampleNeutral(time: number) {
    this.calibration = this.calibration.filter(entry => entry.time >= time - 0.3)
    this.calibration.push({ time, roll: this.roll })
  }

  center(useCountdown = false) {
    this.neutral = useCountdown && this.calibration.length
      ? this.calibration.reduce((sum, sample) => sum + sample.roll, 0) / this.calibration.length : this.roll
    this.calibration = []
    this.steer = 0
  }

  useKeyboard() { this.driveSource = 'keyboard' }
  resetDriveSource() { this.driveSource = undefined }

  controls(dt: number, keyboard: Controls = { steer: 0, throttle: 0, handbrake: false }, drivingKeyHeld = false): Controls {
    const target = this.fallback ? Number(this.held('right')) - Number(this.held('left'))
      : tiltTarget(this.roll, this.neutral, this.sensitivity)
    this.steer += (target - this.steer) * -Math.expm1(-dt / 0.06)
    const gas = this.held('gas')
    if (drivingKeyHeld) return keyboard
    if (gas) this.driveSource = 'gas'
    if (this.driveSource === 'keyboard') return keyboard
    return { steer: this.steer, throttle: Number(gas), regen: this.driveSource === 'gas' && !gas, handbrake: false }
  }
}
