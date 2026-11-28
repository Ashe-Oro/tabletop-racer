import { afterEach, describe, expect, it, vi } from 'vitest'
import { MobileInput } from '../game/mobile-input'
import { TiltSensor } from './tilt-sensor'

function phone(api?: { requestPermission?: () => Promise<string> }) {
  vi.useFakeTimers()
  const target = Object.assign(new EventTarget(), {
    DeviceOrientationEvent: api, setTimeout, clearTimeout,
  })
  vi.stubGlobal('window', target)
  vi.stubGlobal('screen', { orientation: { angle: 90, type: 'landscape-primary' } })
  vi.stubGlobal('innerWidth', 844)
  vi.stubGlobal('innerHeight', 390)
  const listen = vi.spyOn(target, 'addEventListener')
  const input = new MobileInput()
  const status = vi.fn()
  const sensor = new TiltSensor(input, status)
  const emit = (beta: number | null, gamma: number | null) => {
    target.dispatchEvent(Object.assign(new Event('deviceorientation'), { beta, gamma }))
  }
  return { sensor, input, status, listen, emit }
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('phone tilt startup', () => {
  it('requests iOS permission in the gesture turn and waits for the grant before subscribing', async () => {
    let grant!: (value: string) => void
    const requestPermission = vi.fn(() => new Promise<string>(resolve => { grant = resolve }))
    const { sensor, listen, emit, status, input } = phone({ requestPermission })
    const started = sensor.start()
    expect(requestPermission).toHaveBeenCalledTimes(1)
    expect(listen).not.toHaveBeenCalled()
    vi.advanceTimersByTime(2000)
    expect(status).not.toHaveBeenCalled()
    grant('granted')
    await started
    expect(listen).toHaveBeenCalledOnce()
    emit(0, -35)
    vi.advanceTimersByTime(2000)
    expect(input.fallback).toBe(false)
    expect(status).toHaveBeenLastCalledWith(null)
    expect(sensor.debugText()).toContain('permission granted · events 1')
  })

  it('subscribes immediately without a permission API and restores steering after a late reading', async () => {
    const { sensor, input, status, listen, emit } = phone({})
    const started = sensor.start()
    expect(listen).toHaveBeenCalledWith('deviceorientation', expect.any(Function))
    emit(null, null)
    vi.advanceTimersByTime(1100)
    expect(input.fallback).toBe(true)
    expect(status).toHaveBeenLastCalledWith(expect.stringMatching(/arrows/))
    emit(6, -35)
    expect(input.fallback).toBe(false)
    expect(status).toHaveBeenLastCalledWith(null)
    expect(input.controls(1).steer).toBe(0)
    emit(-12, -35)
    expect(input.controls(1).steer).toBeLessThan(-0.5)
    expect(sensor.debugText()).toContain('permission not required · events 3')
    await started
  })

  it.each([
    ['denial', () => Promise.resolve('denied')],
    ['rejection', () => Promise.reject(new Error())],
    ['exception', () => { throw new Error() }],
  ] as const)('keeps arrows available after a permission %s', async (_, requestPermission) => {
    const { sensor, input, status, listen } = phone({ requestPermission })
    await sensor.start()
    expect(listen).not.toHaveBeenCalled()
    expect(input.fallback).toBe(true)
    expect(status).toHaveBeenCalledWith(expect.stringMatching(/denied.*arrows/i))
  })

  it('offers arrows immediately when the sensor API is unavailable', async () => {
    const { sensor, input, status, listen } = phone()
    await sensor.start()
    expect(listen).not.toHaveBeenCalled()
    expect(input.fallback).toBe(true)
    expect(status).toHaveBeenCalledWith(expect.stringMatching(/unavailable.*arrows/i))
  })
})
