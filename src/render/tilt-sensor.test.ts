import { afterEach, describe, expect, it, vi } from 'vitest'
import { Car } from '../game/car'
import { MobileInput } from '../game/mobile-input'
import { MobileUI } from './mobile-ui'
import { TiltSensor } from './tilt-sensor'

const aligned = { heading: 0, trackHeading: 0 }

const android = 'Mozilla/5.0 (Linux; Android 16; Pixel 9a) AppleWebKit/537.36 Chrome/151.0.0.0 Mobile Safari/537.36'
const ios = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile/15E148 Safari/604.1'
type Vector = { x: number | null, y: number | null, z: number | null }

function phone(api?: { requestPermission?: () => Promise<string> }, options: {
  angle?: number, userAgent?: string, query?: (descriptor: { name: string }) => Promise<{ state: string }>,
} = {}) {
  vi.useFakeTimers()
  const angle = options.angle ?? 90
  const screen = { orientation: { angle, type: angle === 270 ? 'landscape-secondary' : 'landscape-primary' } }
  const document = Object.assign(new EventTarget(), { hasFocus: () => true, hidden: false, visibilityState: 'visible' })
  const navigator = {
    userAgent: options.userAgent ?? android,
    userActivation: { isActive: true },
    permissions: { query: options.query ?? (() => Promise.resolve(Object.assign(new EventTarget(), { state: 'granted' }))) },
  }
  const target = Object.assign(new EventTarget(), {
    DeviceOrientationEvent: api, screen, document, navigator, isSecureContext: true, orientation: angle,
    innerWidth: 844, innerHeight: 390, performance, setTimeout, clearTimeout, setInterval, clearInterval,
  })
  Object.assign(target, { top: target, self: target })
  for (const [name, value] of Object.entries({ window: target, screen, document, navigator, isSecureContext: true, innerWidth: 844, innerHeight: 390 })) {
    vi.stubGlobal(name, value)
  }
  const input = new MobileInput()
  const status = vi.fn<(message: string | null) => void>()
  const sensor = new TiltSensor(input, status)
  const emit = (beta: number | null, gamma: number | null, name = 'deviceorientation') => {
    target.dispatchEvent(Object.assign(new Event(name), { alpha: null, beta, gamma }))
  }
  const motion = (accelerationIncludingGravity: Vector | null) => {
    target.dispatchEvent(Object.assign(new Event('devicemotion'), { accelerationIncludingGravity }))
  }
  return { sensor, input, status, emit, motion, target }
}

// A resting Android phone reads +g along the raised axis. In landscape-primary
// raising its natural +Y edge lowers the right screen edge. iOS reverses this vector.
function deviceGravity(roll: number, angle: number, sign = 1): Vector {
  const radians = roll * Math.PI / 180
  return { x: 0, y: sign * (angle === 270 ? -1 : 1) * 9.81 * Math.sin(radians), z: sign * 9.81 * Math.cos(radians) }
}

function mockSensor() {
  const start = vi.fn()
  const instances: Instance[] = []
  class Instance extends EventTarget {
    x: number | null = null
    y: number | null = null
    z: number | null = null
    start = start
    stop = vi.fn()

    constructor(readonly options: { frequency: number, referenceFrame?: string }) {
      super()
      instances.push(this)
    }

    read(vector: Vector) {
      Object.assign(this, vector)
      this.dispatchEvent(new Event('reading'))
    }

    fail(name: string, message: string) {
      this.dispatchEvent(Object.assign(new Event('error'), { error: new DOMException(message, name) }))
    }
  }
  return { Constructor: Instance, instances, start }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('phone tilt startup', () => {
  it('subscribes immediately and requests permission during the gesture even with a delayed response', async () => {
    let grant!: (value: string) => void
    const requestPermission = vi.fn(() => new Promise<string>(resolve => { grant = resolve }))
    const { sensor, input, emit } = phone({ requestPermission }, { userAgent: ios })
    sensor.start()
    expect(requestPermission).toHaveBeenCalledOnce()
    emit(0, -35)
    emit(18, -35)
    expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
    grant('granted')
    await vi.advanceTimersByTimeAsync(0)
    expect(sensor.debugText()).toMatch(/requestPermission: granted/i)
    expect(input.fallback).toBe(false)
  })

  it.each(['delayed request grant', 'site setting change'] as const)(
    'resubscribes after a first-null event when access opens via a %s', async trigger => {
      let grant!: (value: string) => void
      const setting = Object.assign(new EventTarget(), { state: trigger === 'site setting change' ? 'denied' : 'prompt' })
      const requestPermission = () => new Promise<string>(resolve => { grant = resolve })
      const api = trigger === 'delayed request grant' ? { requestPermission } : undefined
      const { sensor, input, emit, target } = phone(api, { query: async () => setting })
      const listen = vi.spyOn(target, 'addEventListener')
      const remove = vi.spyOn(target, 'removeEventListener')
      sensor.start()
      await vi.advanceTimersByTimeAsync(0)
      const original = listen.mock.calls.find(([name]) => name === 'deviceorientation')!
      emit(null, null)
      listen.mockClear()
      remove.mockClear()

      if (trigger === 'delayed request grant') grant('granted')
      else {
        setting.state = 'granted'
        setting.dispatchEvent(new Event('change'))
      }
      await vi.advanceTimersByTimeAsync(0)
      // Blink stops this event pump on its initial null reading. A grant needs
      // to remove the old listener before registering a fresh subscription.
      const removed = remove.mock.calls.findIndex(([name, fn]) => name === 'deviceorientation' && fn === original[1])
      const added = listen.mock.calls.findIndex(([name]) => name === 'deviceorientation')
      expect(removed).toBeGreaterThanOrEqual(0)
      expect(added).toBeGreaterThanOrEqual(0)
      expect(remove.mock.invocationCallOrder[removed]).toBeLessThan(listen.mock.invocationCallOrder[added])
      emit(0, -35)
      emit(18, -35)
      expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
      expect(sensor.debugText()).toContain('deviceorientation 3 (null 1)')
    },
  )

  it('uses a motion-only permission method when the orientation method is missing', async () => {
    const requestPermission = vi.fn(async () => 'granted')
    const { sensor, target } = phone({})
    Object.assign(target, { DeviceMotionEvent: { requestPermission } })
    sensor.start()
    expect(requestPermission).toHaveBeenCalledOnce()
    await vi.advanceTimersByTimeAsync(0)
    expect(sensor.debugText()).toMatch(/requestPermission: granted/i)
  })

  it('shows silent-device instructions with the permission API absent and restores tilt on a late sample', async () => {
    const { sensor, input, status, emit } = phone()
    sensor.start()
    emit(null, null)
    await vi.advanceTimersByTimeAsync(1100)
    expect(input.fallback).toBe(true)
    expect(status).toHaveBeenLastCalledWith(expect.stringMatching(/No motion readings.*Chrome.*Brave.*Motion sensors.*Allow.*reload.*arrows/i))
    expect(sensor.debugText()).toMatch(/requestPermission: absent/i)
    emit(6, -35)
    expect(status).toHaveBeenLastCalledWith(null)
    expect(input.fallback).toBe(false)
    expect(input.controls(aligned).steer).toBeGreaterThan(0)
    emit(-18, -35)
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    expect(sensor.debugText()).toMatch(/deviceorientation 3 \(null 1\)/i)
  })

  it.each([
    [android, /Motion sensors are blocked.*Chrome.*Brave.*Motion sensors.*Allow.*reload/i],
    [ios, /blocked.*(Safari|reload).*Allow/i],
  ] as const)('explains an explicit denial and keeps listening (%s)', async (userAgent, message) => {
    const { sensor, status, emit, input } = phone({ requestPermission: async () => 'denied' }, { userAgent })
    sensor.start()
    await vi.advanceTimersByTimeAsync(1100)
    expect(status).toHaveBeenLastCalledWith(expect.stringMatching(message))
    expect(sensor.debugText()).toMatch(/requestPermission: denied/i)
    expect(input.fallback).toBe(true)
    emit(0, -35)
    expect(input.fallback).toBe(false)
    expect(status).toHaveBeenLastCalledWith(null)
    expect(sensor.debugText()).toMatch(/requestPermission: denied/i)
  })

  it.each([
    ['NotAllowedError', 'User activation required', true],
    ['TypeError', 'Mock platform failure', false],
  ] as const)('preserves a requestPermission %s without misreporting a site block', async (name, message, throws) => {
    const requestPermission = () => {
      const error = new DOMException(message, name)
      if (throws) throw error
      return Promise.reject(error)
    }
    const { sensor, input, status } = phone({ requestPermission })
    sensor.start()
    await vi.advanceTimersByTimeAsync(1100)
    expect(sensor.debugText()).toContain(name + ': ' + message)
    expect(status.mock.lastCall?.[0]).not.toMatch(/blocked|denied/i)
    if (name === 'NotAllowedError') expect(status.mock.lastCall?.[0]).toMatch(/tap/i)
    expect(input.fallback).toBe(true)
  })

  it('does not turn an unexpected permission result into a site denial', async () => {
    const { sensor, input, status, emit } = phone({ requestPermission: async () => 'default' })
    sensor.start()
    await vi.advanceTimersByTimeAsync(1100)
    expect(status.mock.lastCall?.[0]).toMatch(/No motion readings/i)
    expect(sensor.debugText()).not.toMatch(/requestPermission: denied/i)
    emit(0, -35)
    emit(18, -35)
    expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
  })

  it('keeps racing, accepts readings and expires a permission request that never settles', async () => {
    const { sensor, input, emit } = phone({ requestPermission: () => new Promise(() => {}) })
    expect(sensor.start()).toBeUndefined()
    input.press(7, 'gas')
    emit(0, -35)
    emit(18, -35)
    expect(input.controls(aligned)).toMatchObject({ throttle: 1, regen: false })
    expect(input.steer).toBeGreaterThan(0.5)
    await vi.advanceTimersByTimeAsync(1100)
    expect(sensor.debugText()).toMatch(/requestPermission: (timed out|timeout)/i)
    expect(input.fallback).toBe(true)
  })
})

it.each([
  ['explicit denial', () => Promise.resolve('denied')],
  ['activation error', () => Promise.reject(new DOMException('Tap required', 'NotAllowedError'))],
] as const)('accepts usable Android events after %s on the start tap', async (_, requestPermission) => {
  const { sensor, emit, input } = phone({ requestPermission })
  await sensor.start()
  emit(0, -35)
  emit(18, -35)
  expect(input.fallback).toBe(false)
  expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
})

describe('steering sources', () => {
  it('uses device axes on Android even when the countdown starts with roll and no pitch', () => {
    const { sensor, input, emit } = phone()
    sensor.start()
    emit(-18, 0)
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    sensor.calibrating = false
    for (const pitch of [-35, 0, 35]) {
      emit(0, pitch)
      expect(input.controls(aligned).steer).toBe(0)
    }
  })

  it('keeps true level when an iOS orientation stream switches to screen axes', () => {
    const { sensor, input, emit } = phone(undefined, { userAgent: ios })
    sensor.start()
    emit(0, 0)
    emit(40, -22)
    expect(input.neutral).toBe(0)
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    sensor.calibrating = false
    emit(40, 0)
    expect(input.controls(aligned).steer).toBe(0)
  })

  it('keeps true level through first acquisition, a source handoff and a landscape flip', () => {
    const { sensor, input, emit, motion, target } = phone()
    sensor.start()
    emit(-18, -35)
    expect(input.neutral).toBe(0)
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    motion(deviceGravity(18, 90))
    expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
    target.screen.orientation.angle = 270
    motion(deviceGravity(-18, 270))
    expect(input.neutral).toBe(0)
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    motion(deviceGravity(0, 270))
    expect(input.controls(aligned).steer).toBe(0)
  })

  it.each([0, 8])('preserves a neutral of %i° through GO while the phone is tilted', neutral => {
    const { sensor, input, motion } = phone()
    sensor.start()
    motion(deviceGravity(neutral, 90))
    if (neutral) sensor.recenter()
    motion(deviceGravity(-18, 90))
    MobileUI.prototype.finishCalibration.call({ input, sensor })
    expect(input.neutral).toBeCloseTo(neutral)
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    motion(deviceGravity(neutral, 90))
    expect(input.controls(aligned).steer).toBe(0)
  })

  it('immediately steers straight at the custom neutral set from the pause menu', () => {
    const { sensor, input, emit } = phone()
    sensor.start()
    emit(0, -35)
    sensor.calibrating = false
    emit(10, -35)
    sensor.recenter()
    expect(input.neutral).toBeCloseTo(10)
    emit(-12, -35)
    expect(input.controls(aligned).steer).toBeLessThan(-0.9)
    emit(10, -35)
    expect(input.controls(aligned).steer).toBe(0)
  })

  it.each([
    ['Android', 90, android, 1], ['Android', 270, android, 1],
    ['iOS', 90, ios, -1], ['iOS', 270, ios, -1],
  ] as const)('steers toward the lowered screen edge with only %s devicemotion at %i°', (_, angle, userAgent, sign) => {
    const { sensor, input, motion } = phone(undefined, { angle, userAgent })
    sensor.start()
    motion(deviceGravity(0, angle, sign))
    sensor.calibrating = false
    for (const side of [-1, 1]) {
      motion(deviceGravity(side * 18, angle, sign))
      expect(input.roll).toBeCloseTo(side * 18)
      expect(input.controls(aligned).steer * side).toBeGreaterThan(0.5)
    }
    expect(input.fallback).toBe(false)
    expect(sensor.debugText()).toMatch(/ACTIVE devicemotion/i)
  })

  it('counts null samples per source and lets usable devicemotion recover steering', async () => {
    const { sensor, input, emit, motion } = phone()
    sensor.start()
    emit(null, null)
    emit(null, null, 'deviceorientationabsolute')
    motion(null)
    motion({ x: 7, y: null, z: 5 })
    await vi.advanceTimersByTimeAsync(1100)
    expect(input.fallback).toBe(true)
    motion(deviceGravity(0, 90))
    motion(deviceGravity(-18, 90))
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    expect(sensor.debugText()).toContain('deviceorientation 1 (null 1)')
    expect(sensor.debugText()).toContain('deviceorientationabsolute 1 (null 1)')
    expect(sensor.debugText()).toContain('devicemotion 4 (null 2)')
  })

  it('uses absolute orientation when it is the only working source', () => {
    const { sensor, input, emit } = phone()
    sensor.start()
    emit(0, -35, 'deviceorientationabsolute')
    emit(18, -35, 'deviceorientationabsolute')
    expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
    expect(sensor.debugText()).toMatch(/ACTIVE deviceorientationabsolute/i)
  })

  it('falls back from a stale gravity vector to live orientation, then to arrows if all sources stop', async () => {
    const { sensor, input, emit, motion, status } = phone()
    sensor.start()
    motion(deviceGravity(0, 90))
    emit(0, -35)
    sensor.calibrating = false
    motion(deviceGravity(18, 90))
    emit(-18, -35)
    expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
    for (let tick = 0; tick < 9; tick++) {
      await vi.advanceTimersByTimeAsync(100)
      emit(-18, -35)
    }
    expect(sensor.debugText()).toMatch(/ACTIVE deviceorientation\b/i)
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    await vi.advanceTimersByTimeAsync(1100)
    expect(input.fallback).toBe(true)
    expect(status).toHaveBeenLastCalledWith(expect.stringMatching(/arrows/i))
  })

  it.each([-1, 1])('in Classic mode changes real car heading toward the lowered edge (%i) with gas held', side => {
    const { sensor, input, emit } = phone()
    const car = new Car()
    input.mode = 'classic'
    const initialHeading = car.heading
    sensor.start()
    emit(0, -35)
    sensor.calibrating = false
    input.press(7, 'gas')
    for (let step = 0; step < 60; step++) {
      emit(side * 18, -35)
      const controls = input.controls({ heading: car.heading, trackHeading: initialHeading })
      expect(controls).toMatchObject({ throttle: 1, regen: false })
      car.step(1 / 120, controls, [])
    }
    expect(input.steer * side).toBeGreaterThan(0.5)
    expect((car.heading - initialHeading) * side).toBeGreaterThan(0.1)
    const heading = car.heading
    emit(0, -35)
    for (let step = 0; step < 30; step++) {
      const controls = input.controls({ heading: car.heading, trackHeading: initialHeading })
      car.step(1 / 120, controls, [])
      expect(car.heading).toBe(heading)
      expect(controls).toMatchObject({ steer: 0, throttle: 1 })
    }
  })
})

describe('Generic Sensor API', () => {
  it('queries accelerometer permission, prefers GravitySensor, and uses its device-relative Y', async () => {
    const query = vi.fn(async () => Object.assign(new EventTarget(), { state: 'granted' }))
    const { sensor, input, target, emit } = phone(undefined, { angle: 270, query })
    const gravity = mockSensor()
    const accel = mockSensor()
    Object.assign(target, { GravitySensor: gravity.Constructor, Accelerometer: accel.Constructor })
    sensor.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(query).toHaveBeenCalledWith({ name: 'accelerometer' })
    expect(gravity.start).toHaveBeenCalledOnce()
    expect(accel.start).not.toHaveBeenCalled()
    expect(gravity.instances[0].options.frequency).toBe(60)
    gravity.instances[0].read({ x: null, y: null, z: null })
    gravity.instances[0].read(deviceGravity(0, 270))
    sensor.calibrating = false
    gravity.instances[0].read(deviceGravity(-18, 270))
    emit(-18, 35)
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    expect(sensor.debugText()).toMatch(/ACTIVE GravitySensor/i)
    expect(sensor.debugText()).toContain('sensor GravitySensor 3 (null 1)')
  })

  it.each([90, 270])('reads screen-referenced Accelerometer without rotating twice at %i°', async angle => {
    const query = vi.fn(async () => { throw new TypeError('Unknown permission name') })
    const { sensor, input, target } = phone(undefined, { angle, query })
    const accel = mockSensor()
    Object.assign(target, { Accelerometer: accel.Constructor })
    sensor.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(accel.start).toHaveBeenCalledOnce()
    const [reader] = accel.instances
    expect(reader.options).toMatchObject({ frequency: 60, referenceFrame: 'screen' })
    reader.read({ x: 0, y: 0, z: 9.81 })
    sensor.calibrating = false
    // Screen +X points to the right. Negative support acceleration X lowers that edge.
    reader.read({ x: -3, y: 0, z: 9 })
    expect(input.roll).toBeCloseTo(Math.atan2(3, 9) * 180 / Math.PI)
    expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
    expect(sensor.debugText()).toMatch(/unsupported/i)
  })

  it('shows a site block for a denied accelerometer query while preserving orientation recovery', async () => {
    const { sensor, input, target, emit, status } = phone(undefined, { query: async () => ({ state: 'denied' }) })
    const gravity = mockSensor()
    Object.assign(target, { GravitySensor: gravity.Constructor })
    sensor.start()
    await vi.advanceTimersByTimeAsync(1100)
    expect(status).toHaveBeenLastCalledWith(expect.stringMatching(/blocked.*Motion sensors.*Allow/i))
    expect(input.fallback).toBe(true)
    emit(0, -35)
    emit(18, -35)
    expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
    expect(status).toHaveBeenLastCalledWith(null)
  })

  it('starts the screen-frame Accelerometer if a GravitySensor cannot read the device', async () => {
    const { sensor, input, target } = phone()
    const gravity = mockSensor()
    const accel = mockSensor()
    Object.assign(target, { GravitySensor: gravity.Constructor, Accelerometer: accel.Constructor })
    sensor.start()
    await vi.advanceTimersByTimeAsync(0)
    expect(accel.start).not.toHaveBeenCalled()
    gravity.instances[0].fail('NotReadableError', 'No gravity sensor')
    await vi.advanceTimersByTimeAsync(0)
    expect(accel.start).toHaveBeenCalledOnce()
    const [reader] = accel.instances
    expect(reader.options.referenceFrame).toBe('screen')
    reader.read({ x: 0, y: 0, z: 9.81 })
    reader.read({ x: -3, y: 0, z: 9 })
    // A late reading queued by the failed sensor must not preempt its replacement.
    gravity.instances[0].read(deviceGravity(-18, 90))
    expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
    expect(sensor.debugText()).toMatch(/ACTIVE Accelerometer/i)
  })

  it('tries a working Accelerometer if gravity stays silent and accepts gravity when it resumes', async () => {
    const { sensor, input, target } = phone()
    const gravity = mockSensor()
    const accel = mockSensor()
    Object.assign(target, { GravitySensor: gravity.Constructor, Accelerometer: accel.Constructor })
    sensor.start()
    await vi.advanceTimersByTimeAsync(750)
    const [reader] = accel.instances
    reader.read({ x: 0, y: 0, z: 9.81 })
    reader.read({ x: -3, y: 0, z: 9 })
    expect(input.controls(aligned).steer).toBeGreaterThan(0.5)
    expect(sensor.debugText()).toContain('ACTIVE Accelerometer')
    gravity.instances[0].read(deviceGravity(-18, 90))
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
    expect(sensor.debugText()).toContain('ACTIVE GravitySensor')
  })

  it.each(['NotAllowedError', 'NotReadableError', 'SecurityError'])('surfaces the sensor error %s', async name => {
    const { sensor, status, target } = phone()
    const gravity = mockSensor()
    Object.assign(target, { GravitySensor: gravity.Constructor })
    sensor.start()
    await vi.advanceTimersByTimeAsync(0)
    gravity.instances[0].fail(name, 'platform detail')
    await vi.advanceTimersByTimeAsync(1100)
    expect(sensor.debugText()).toContain(name + ': platform detail')
    if (name === 'NotAllowedError') expect(status).toHaveBeenLastCalledWith(expect.stringMatching(/Motion sensors are blocked/i))
  })
})
