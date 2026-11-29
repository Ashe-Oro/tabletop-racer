import type { GravityVector } from '../game/mobile-input'

export type SensorName = 'GravitySensor' | 'Accelerometer'
type SensorPermission = 'accelerometer' | 'gyroscope' | 'magnetometer'

interface MotionSensor extends EventTarget, GravityVector {
  start(): void
  stop(): void
}

type SensorConstructor = new (options: { frequency: number, referenceFrame: 'device' | 'screen' }) => MotionSensor

export function errorText(error: unknown) {
  if (typeof error === 'object' && error !== null && 'name' in error && 'message' in error)
    return String(error.name) + ': ' + String(error.message)
  return String(error)
}

// Both constructors use the accelerometer permission. The ordinary
// Accelerometer includes gravity by definition (unlike LinearAccelerationSensor).
export class GravitySource {
  readonly permissions: Record<SensorPermission, string> = {
    accelerometer: 'not queried', gyroscope: 'not queried', magnetometer: 'not queried',
  }
  readonly errors: Partial<Record<SensorName, string>> = {}
  private readonly running: Partial<Record<SensorName, MotionSensor>> = {}
  private timeout?: number
  private gravitySeenAt = 0

  constructor(private readonly reading: (name: SensorName, vector: GravityVector) => boolean,
    private readonly changed: (newGrant?: boolean) => void,
    private readonly stopped: (name: SensorName) => void) {}

  start(debug: boolean) {
    void this.query('accelerometer')
    if (debug) {
      void this.query('gyroscope')
      void this.query('magnetometer')
    }
  }

  private async query(name: SensorPermission) {
    let status: PermissionStatus | undefined
    try {
      status = await navigator.permissions.query({ name: name as PermissionName })
    } catch { /* Older browsers do not recognize these permission names. */ }
    const update = () => {
      const previous = this.permissions[name]
      this.permissions[name] = status?.state ?? 'unsupported'
      if (name === 'accelerometer') {
        if (status?.state === 'denied') {
          this.stop('GravitySensor')
          this.stop('Accelerometer')
        } else if (!this.running.GravitySensor && !this.running.Accelerometer) {
          this.open('GravitySensor')
        }
      }
      this.changed(name === 'accelerometer' && previous !== 'not queried' && status?.state === 'granted')
    }
    status?.addEventListener?.('change', update)
    update()
  }

  private stop(name: SensorName) {
    if (name === 'GravitySensor') window.clearTimeout(this.timeout)
    const sensor = this.running[name]
    delete this.running[name]
    sensor?.stop()
    this.stopped(name)
  }

  private open(name: SensorName) {
    if (this.running[name]) return
    const constructors = window as Window & Partial<Record<SensorName, SensorConstructor>>
    const Sensor = constructors[name]
    const fail = (error: unknown) => {
      this.errors[name] = errorText(error)
      this.stop(name)
      if (name === 'GravitySensor') this.open('Accelerometer')
    }
    if (!Sensor) {
      if (name === 'GravitySensor') this.open('Accelerometer')
      return
    }
    try {
      const sensor = new Sensor({ frequency: 60, referenceFrame: name === 'GravitySensor' ? 'device' : 'screen' })
      this.running[name] = sensor
      delete this.errors[name]
      sensor.addEventListener('reading', () => {
        if (this.running[name] !== sensor) return
        const usable = this.reading(name, sensor)
        if (usable && name === 'GravitySensor') this.gravitySeenAt = performance.now()
      })
      sensor.addEventListener('error', event => {
        if (this.running[name] === sensor) fail((event as Event & { error: DOMException }).error)
      })
      if (name === 'GravitySensor' && constructors.Accelerometer) {
        // Some implementations start successfully and never produce a usable
        // vector. Keep listening to gravity even after starting the backup.
        this.gravitySeenAt = performance.now()
        this.timeout = window.setTimeout(() => this.checkGravity(), 700)
      }
      sensor.start()
    } catch (error) { fail(error) }
  }

  private checkGravity() {
    const remaining = this.gravitySeenAt + 700 - performance.now()
    if (remaining > 0) this.timeout = window.setTimeout(() => this.checkGravity(), Math.ceil(remaining))
    else this.open('Accelerometer')
  }
}
