import { gravityRoll, type GravityVector, type MobileInput, TiltMapping } from '../game/mobile-input'
import { errorText, GravitySource } from './gravity-sensor'

const priority = ['GravitySensor', 'Accelerometer', 'devicemotion', 'deviceorientation', 'deviceorientationabsolute'] as const
type Source = typeof priority[number]
type Orientation = 'deviceorientation' | 'deviceorientationabsolute'
type Roll = NonNullable<ReturnType<typeof gravityRoll>>
type Raw = GravityVector | { beta: number | null, gamma: number | null }
interface Stream {
  events: number
  nulls: number
  sample?: Roll & { time: number, raw: Raw }
}

const startupMs = 1000
const staleMs = 700

function readScreen() {
  return {
    angle: screen.orientation?.angle,
    type: screen.orientation?.type,
    legacyAngle: window.orientation,
    landscape: innerWidth > innerHeight,
  }
}

function ios() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
}

export class TiltSensor {
  private readonly mapping = { deviceorientation: new TiltMapping(), deviceorientationabsolute: new TiltMapping() }
  private readonly streams: Record<Source, Stream> = {
    deviceorientation: { events: 0, nulls: 0 }, deviceorientationabsolute: { events: 0, nulls: 0 },
    devicemotion: { events: 0, nulls: 0 }, GravitySensor: { events: 0, nulls: 0 }, Accelerometer: { events: 0, nulls: 0 },
  }
  private readonly generic = new GravitySource((name, vector) => this.vector(name, vector), newGrant => {
    if (newGrant) {
      this.requestDenied = false
      this.subscribe(true)
    }
    this.status()
  }, name => {
    this.streams[name].sample = undefined
    this.select(performance.now())
  })
  private readonly listeners = {
    deviceorientation: (e: DeviceOrientationEvent) => this.orientation('deviceorientation', e),
    deviceorientationabsolute: (e: DeviceOrientationEvent) => this.orientation('deviceorientationabsolute', e),
    devicemotion: (e: DeviceMotionEvent) => this.vector('devicemotion', e.accelerationIncludingGravity),
  }
  private motionSign?: number
  private active?: Source
  private previous?: { source: Source, turn: Roll['turn'], axis: string }
  private startedAt?: number
  private wakeAt = Infinity
  private timer?: number
  private permission = 'idle'
  private requestDenied = false
  private requestedApi = ''
  private activation?: boolean
  private needsTap = false
  private message?: string | null
  private reason = 'waiting for start'
  calibrating = true

  constructor(private readonly input: MobileInput, private readonly showStatus: (message: string | null) => void,
    private readonly debug = false) {}

  start() {
    if (this.startedAt !== undefined) return
    this.startedAt = performance.now()
    this.request() // First in the trusted gesture, before any implicit sensor requests.
    this.subscribe()
    this.generic.start(this.debug)
    this.status()
    this.wake(this.startedAt + startupMs)
  }

  private subscribe(rearm = false) {
    for (const name of ['deviceorientation', 'deviceorientationabsolute', 'devicemotion'] as const) {
      const listener = this.listeners[name] as EventListener
      // Chromium can stop the event pump after one all-null event. Restart
      // stalled pumps when permission changes while the race is already open.
      const sample = this.streams[name].sample
      if (rearm && sample && performance.now() - sample.time < staleMs) continue
      if (rearm) window.removeEventListener(name, listener)
      window.addEventListener(name, listener)
    }
  }

  private request() {
    type PermissionAPI = { requestPermission?: () => Promise<string> }
    // Both default requests cover accelerometer and gyroscope. Ask once on
    // platforms exposing both; some only expose the motion entry point.
    const orientation = window.DeviceOrientationEvent as PermissionAPI | undefined
    const motion = window.DeviceMotionEvent as PermissionAPI | undefined
    const api = orientation?.requestPermission ? orientation : motion
    if (!api?.requestPermission) {
      this.permission = 'absent'
      return
    }
    this.requestedApi = api === orientation ? 'orientation' : 'motion'
    this.activation = navigator.userActivation?.isActive
    this.needsTap = false
    this.permission = 'pending'
    const timer = window.setTimeout(() => {
      this.permission = 'timed out'
      this.status()
    }, startupMs)
    const failed = (error: unknown) => {
      window.clearTimeout(timer)
      const text = errorText(error)
      this.permission = 'threw ' + text
      this.needsTap = text.startsWith('NotAllowedError:')
      this.status()
    }
    try {
      api.requestPermission().then(result => {
        window.clearTimeout(timer)
        this.requestDenied = result === 'denied'
        this.permission = result === 'denied' || result === 'granted' ? result : 'returned ' + String(result)
        if (result === 'granted') this.subscribe(true)
        this.status()
      }, failed)
    } catch (error) { failed(error) }
  }

  private orientation(name: Orientation, { beta, gamma }: { beta: number | null, gamma: number | null }) {
    const raw = { beta, gamma }
    const roll = this.mapping[name].read(readScreen(), beta, gamma, this.calibrating)
    this.record(name, roll, raw)
  }

  private vector(name: 'devicemotion' | 'GravitySensor' | 'Accelerometer', vector: GravityVector | null) {
    const raw = { x: vector?.x ?? null, y: vector?.y ?? null, z: vector?.z ?? null }
    let sign = 1
    if (name === 'devicemotion') {
      // A phone held face-up at calibration has positive z on Android and
      // negative z on WebKit. Near vertical, the platform is the only clue.
      const { x, y, z } = raw
      if (this.motionSign === undefined && x !== null && y !== null && z !== null) {
        const length = Math.hypot(x, y, z)
        if (Number.isFinite(length) && length > 0)
          this.motionSign = Math.abs(z) > length * 0.25 ? Math.sign(z) : ios() ? -1 : 1
      }
      sign = this.motionSign ?? 1
    }
    const roll = gravityRoll(readScreen(), raw, name === 'Accelerometer', sign)
    this.record(name, roll, raw)
    return !!roll
  }

  private record(source: Source, roll: Roll | null, raw: Raw) {
    const stream = this.streams[source]
    stream.events++
    if (!roll) {
      stream.nulls++
      return
    }
    const time = performance.now()
    stream.sample = { ...roll, time, raw }
    this.select(time)
  }

  private select(now: number) {
    // Keep the best still-flowing source. Null events never renew its lease.
    this.active = priority.find(name => {
      const sample = this.streams[name].sample
      return sample && now - sample.time < staleMs
    })
    if (this.active) {
      const { roll, axis, turn, time } = this.streams[this.active].sample!
      this.input.roll = roll
      // All sources report the same physical roll. Preserve a driver's tilt
      // through handoff; recenter only on initial acquisition or axis change.
      if (!this.previous || this.previous.turn !== turn ||
          (this.previous.source === this.active && this.previous.axis !== axis)) this.input.center()
      this.previous = { source: this.active, turn, axis }
      this.wake(time + staleMs)
    }
    this.status()
  }

  private wake(at: number) {
    if (this.wakeAt <= at) return
    window.clearTimeout(this.timer)
    this.wakeAt = at
    this.timer = window.setTimeout(() => {
      this.wakeAt = Infinity
      this.select(performance.now())
    }, Math.max(1, Math.ceil(at - performance.now())))
  }

  private status() {
    const wasFallback = this.input.fallback
    this.input.fallback = !this.active
    let message: string | null = null
    if (this.active) {
      this.reason = 'receiving readings'
    } else {
      const sensorDenial = Object.entries(this.generic.errors).find(([, error]) => error.startsWith('NotAllowedError:'))
      const denied = this.requestDenied ? 'permission API said denied'
        : this.generic.permissions.accelerometer === 'denied' ? 'permissions.query(accelerometer)=denied'
        : sensorDenial?.join(' ') ?? ''
      const silent = performance.now() - (this.startedAt ?? Infinity) >= startupMs || !!this.previous
      if (denied) {
        this.reason = denied
        message = ios()
          ? 'Motion sensors are blocked for this site. Check Settings > Safari > Motion & Orientation Access, then reload and tap Allow. Use the arrows for now.'
          : 'Motion sensors are blocked for this site. In Chrome: tap the lock/tune icon next to the address bar > Permissions (or Site settings) > Motion sensors > Allow, then reload.'
      } else if (this.needsTap) {
        this.reason = 'requestPermission ' + this.permission
        message = 'Motion access needs a tap. Open Pause and tap Re-centre tilt to retry. Use the arrows for now.'
      } else {
        this.reason = this.permission.startsWith('threw') ? 'requestPermission ' + this.permission
          : this.previous ? 'no fresh readings for 700 ms' : silent ? 'no events 1s after start' : 'waiting for readings'
        if (silent) message = ios()
          ? 'No motion readings from this device. Reload Safari and tap Allow if asked. Use the arrows for now.'
          : 'No motion readings from this device. Check Chrome > Site settings > Motion sensors is Allowed, then reload. Use the arrows for now.'
      }
    }
    if (this.message !== message || wasFallback !== this.input.fallback) {
      this.message = message
      this.showStatus(message)
    }
  }

  recenter() {
    if (this.needsTap && !this.active) this.request()
    if (this.active === 'deviceorientation' || this.active === 'deviceorientationabsolute') {
      const raw = this.streams[this.active].sample?.raw
      if (raw && 'beta' in raw) {
        const roll = this.mapping[this.active].read(readScreen(), raw.beta, raw.gamma, true)
        if (roll) {
          Object.assign(this.streams[this.active].sample!, roll)
          this.select(performance.now())
        }
      }
    }
    this.input.center()
  }

  debugText() {
    const { angle, type, legacyAngle } = readScreen()
    const count = (name: Source) => {
      const stream = this.streams[name]
      return name + ' ' + stream.events + ' (null ' + stream.nulls + ')'
    }
    const sample = this.active && this.streams[this.active].sample
    const raw = sample ? Object.entries(sample.raw).map(([k, v]) => k + ' ' + (v?.toFixed(1) ?? '—')).join(' · ') : '—'
    const input = this.input
    const controls = input.lastControls
    const ua = navigator.userAgent.match(/Android [^;)]+|(?:Chrome|CriOS|Version)\/[\d.]+|iPhone OS [\d_]+/g)?.join(' ') || navigator.userAgent.slice(0, 48)
    return [
      'requestPermission: ' + this.permission + (this.requestedApi ? ' (' + this.requestedApi + ')' : '') +
        (this.activation === undefined ? '' : ' · tap active ' + this.activation),
      'permissions.query ' + Object.entries(this.generic.permissions).map(([k, v]) => k + '=' + v).join(' '),
      'secure ' + window.isSecureContext + ' · top===window ' + (window.top === window) +
        ' · focus ' + document.hasFocus() + ' · ' + document.visibilityState,
      ua + ' · angle ' + (angle ?? '—') + ' · window ' + (legacyAngle ?? '—') + ' · ' + (type ?? 'unknown'),
      count('deviceorientation') + ' · ' + count('deviceorientationabsolute'),
      count('devicemotion') + ' · sensor ' + count('GravitySensor') + ' / ' + count('Accelerometer'),
      ...Object.entries(this.generic.errors).map(([name, error]) => name + ' ' + error),
      'ACTIVE ' + (this.active ?? '—') + ' · ' + raw,
      'axis ' + (sample?.axis ?? '—') + ' · roll ' + (sample?.roll.toFixed(1) ?? '—') + ' · neutral ' + input.neutral.toFixed(1),
      'steer ' + input.steer.toFixed(2) + ' · target ' + input.target.toFixed(2),
      'controls steer ' + controls.steer.toFixed(2) + ' · throttle ' + controls.throttle + ' · regen ' + !!controls.regen,
      'fallback ' + input.fallback + ' · ' + this.reason,
    ].join('\n')
  }
}
