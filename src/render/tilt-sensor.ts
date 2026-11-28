import { type MobileInput, TiltMapping } from '../game/mobile-input'

type Permission = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable' | 'not required'

function readScreen() {
  return {
    angle: screen.orientation?.angle,
    type: screen.orientation?.type,
    legacyAngle: window.orientation,
    landscape: innerWidth > innerHeight,
  }
}

export class TiltSensor {
  private readonly mapping = new TiltMapping()
  private hasRoll = false
  private permission: Permission = 'idle'
  private events = 0
  private beta: number | null = null
  private gamma: number | null = null
  private axis = '—'
  calibrating = true

  constructor(private readonly input: MobileInput, private readonly showStatus: (message: string | null) => void) {}

  private fallback(message: string) {
    this.input.fallback = true
    this.showStatus(message)
  }

  // Called directly from the start gesture. Safari requires user activation at the call to requestPermission.
  async start() {
    const api = window.DeviceOrientationEvent as (typeof DeviceOrientationEvent & {
      requestPermission?: () => Promise<string>
    }) | undefined
    if (!api) {
      this.permission = 'unavailable'
      this.fallback('Tilt unavailable. Use the arrows.')
      return
    }
    if (api.requestPermission) {
      this.permission = 'requesting'
      try {
        this.permission = await api.requestPermission() === 'granted' ? 'granted' : 'denied'
      } catch {
        this.permission = 'denied'
      }
      if (this.permission === 'denied') {
        this.fallback('Motion access denied. Use the arrows.')
        return
      }
    } else {
      this.permission = 'not required'
    }

    const timeout = window.setTimeout(() => this.fallback('No tilt readings. Use the arrows.'), 1000)
    window.addEventListener('deviceorientation', event => {
      this.events++
      this.beta = event.beta
      this.gamma = event.gamma
      if (!this.updateRoll(this.calibrating)) return
      if (!this.hasRoll) {
        this.hasRoll = true
        window.clearTimeout(timeout)
        this.input.fallback = false
        this.showStatus(null)
      }
    })
  }

  private updateRoll(calibrating: boolean) {
    const reading = this.mapping.read(readScreen(), this.beta, this.gamma, calibrating)
    if (!reading) return false
    this.axis = reading.axis
    this.input.roll = reading.roll
    if (reading.changed) this.input.center()
    return true
  }

  recenter() {
    this.updateRoll(true)
    this.input.center()
  }

  debugText() {
    const display = (value: number | null | undefined) => value != null && Number.isFinite(value) ? value.toFixed(1) : '—'
    const { angle, type, legacyAngle } = readScreen()
    return [
      `permission ${this.permission} · events ${this.events}`,
      `angle ${angle ?? '—'} · window ${legacyAngle ?? '—'} · ${type ?? 'type unknown'}`,
      `beta ${display(this.beta)} · gamma ${display(this.gamma)}`,
      `axis ${this.axis}`,
      `roll ${display(this.hasRoll ? this.input.roll : null)} · neutral ${display(this.hasRoll ? this.input.neutral : null)}`,
      `steer ${this.input.steer.toFixed(2)} · fallback ${this.input.fallback}`,
    ].join('\n')
  }
}
