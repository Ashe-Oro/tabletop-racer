import { describe, expect, it } from 'vitest'
import { Car } from './car'
import { MobileInput, TiltMapping, tiltTarget } from './mobile-input'
import type { TiltScreen } from './mobile-input'

const aligned = { heading: 0, trackHeading: 0 }

describe('landscape steering', () => {
  const landscapeCases: [string, Partial<TiltScreen>, number][] = [
    ['screen angle 90', { angle: 90 }, 1],
    ['screen angle 270', { angle: 270 }, -1],
    ['legacy angle 90', { legacyAngle: 90 }, 1],
    ['legacy angle -90', { legacyAngle: -90 }, -1],
    ['legacy angle overriding a zero angle', { angle: 0, legacyAngle: -90 }, -1],
    ['primary type with zero angle', { angle: 0, type: 'landscape-primary' }, 1],
    ['secondary type with zero angle', { angle: 0, type: 'landscape-secondary' }, -1],
    ['viewport with device top on the left', { angle: 0 }, 1],
    ['viewport with device top on the right', { angle: 0 }, -1],
  ]

  it.each(landscapeCases)('steers toward the lowered edge using %s', (_, orientation, side) => {
    const mapping = new TiltMapping()
    const screen = { landscape: true, ...orientation }
    // The top of the screen is raised 35°. With the device top on the left,
    // raising the device top (positive beta) lowers the right of the screen.
    const gamma = -35 * side
    const neutral = mapping.read(screen, 0, gamma)!
    for (const edge of [-1, 1]) {
      const sample = mapping.read(screen, edge * 18 * side, gamma)!
      expect(sample.changed).toBe(false)
      expect(sample.roll).toBeCloseTo(edge * 18)
      expect(Math.sign(tiltTarget(sample.roll, neutral.roll, 'normal'))).toBe(edge)
    }
  })

  it.each([90, 270])('uses screen-relative readings at angle %i and keeps the axis locked while driving', angle => {
    const mapping = new TiltMapping(true)
    const screen = { landscape: true, angle }
    const neutral = mapping.read(screen, 35, 0)!
    for (const edge of [-1, 1]) {
      const sample = mapping.read(screen, 12, edge * 30)!
      expect(sample).toMatchObject({ axis: '+gamma', changed: false })
      expect(Math.sign(tiltTarget(sample.roll, neutral.roll, 'normal'))).toBe(edge)
    }
  })

  it.each([[0, 1], [180, -1]])('steers toward the lowered edge in portrait at %i°', (angle, side) => {
    const mapping = new TiltMapping()
    const screen = { landscape: false, angle }
    const neutral = mapping.read(screen, side * 30, 0)!
    for (const edge of [-1, 1]) {
      const sample = mapping.read(screen, side * 30, side * edge * 20)!
      expect(Math.sign(tiltTarget(sample.roll, neutral.roll, 'normal'))).toBe(edge)
    }
  })

  it('keeps a calibrated axis through ambiguous near-flat countdown readings', () => {
    const mapping = new TiltMapping(true)
    const screen = { landscape: true, angle: 0 }
    expect(mapping.read(screen, 0, 0.1, true)?.axis).toBe('+beta')
    expect(mapping.read(screen, 0, 35, true)?.axis).toBe('-beta')
    expect(mapping.read(screen, 0, -0.1, true)?.changed).toBe(false)
    expect(mapping.read(screen, 35, 0, true)?.axis).toBe('+gamma')
    expect(mapping.read(screen, 0, 0.1, true)?.changed).toBe(false)
  })

  it('uses partial samples when the selected steering component is available', () => {
    const mapping = new TiltMapping(true)
    const landscape = { landscape: true, angle: 270 }
    expect(mapping.read(landscape, null, null)).toBeNull()
    expect(mapping.read(landscape, 18, null)!.roll).toBeCloseTo(-18)
    expect(mapping.read(landscape, null, 18)).toBeNull()
    const portrait = { landscape: false, angle: 0 }
    expect(mapping.read(portrait, 18, null)).toBeNull()
    expect(mapping.read(portrait, null, -18)!.roll).toBeCloseTo(-18)
    mapping.read(landscape, 35, 0)
    const withPitch = mapping.read(landscape, 35, 20)!
    expect(mapping.read(landscape, null, 20, true)).toEqual(withPitch)
  })

  it('reselects at calibration or rotation and ignores unusable samples', () => {
    const mapping = new TiltMapping(true)
    const primary = { landscape: true, angle: 90 }
    expect(mapping.read(primary, null, 25)).toBeNull()
    expect(mapping.read(primary, 20, NaN)).toBeNull()
    expect(mapping.read(primary, 0, 0)).toMatchObject({ axis: '+beta', changed: true })
    expect(mapping.read(primary, 35, 0, true)).toMatchObject({ axis: '+gamma', changed: true })
    expect(mapping.read({ ...primary, angle: 270 }, 0, 35)).toMatchObject({ axis: '-beta', changed: true })
  })

  it('uses a symmetric 3° dead zone, calibrated neutral and a gentle curve up to full lock', () => {
    for (const sign of [-1, 1]) {
      expect(tiltTarget(7 + sign * 3, 7, 'normal')).toBe(0)
      expect(tiltTarget(7 + sign * 12.5, 7, 'normal')).toBeCloseTo(sign * 0.5 ** 1.4)
      for (const d of [22, 80]) expect(tiltTarget(7 + sign * d, 7, 'normal')).toBe(sign)
    }
    expect(tiltTarget(16, 0, 'high')).toBe(1)
    expect(tiltTarget(22, 0, 'low')).toBeLessThan(1)
  })

  it.each([0, -3, -1, 2, 3])('in Classic mode stops steering immediately on returning to %i°', roll => {
    const input = new MobileInput()
    input.mode = 'classic'
    expect(input.neutral).toBe(0)
    for (const side of [-1, 1]) {
      input.roll = side * 18
      const target = tiltTarget(input.roll, 0, 'normal')
      expect(target * side).toBeGreaterThan(0.5)
      for (let frame = 0; frame < 120; frame++) {
        expect(input.controls(aligned).steer).toBe(target)
      }
      input.roll = roll
      expect(input.controls(aligned).steer).toBe(0)
    }
  })

  it('ignores countdown requests to center at the current roll', () => {
    const input = new MobileInput()
    input.roll = -18
    input.center(true)
    expect(input.neutral).toBe(0)
    expect(input.controls(aligned).steer).toBeLessThan(-0.5)
  })

  it('isolates gas, fallback steering and one-shot item pointers', () => {
    const input = new MobileInput()
    input.fallback = true
    input.press(7, 'gas')
    input.press(8, 'left')
    input.press(9, 'item')
    expect(input.takeItem()).toBe(true)
    expect(input.takeItem()).toBe(false)
    input.release(9)
    expect(input.controls(aligned)).toMatchObject({ throttle: 1, regen: false })
    expect(input.steer).toBeCloseTo(-1)
    input.release(7)
    expect(input.controls(aligned)).toMatchObject({ throttle: 0, regen: true })
    expect(input.held('left')).toBe(true)
    input.press(12, 'gas')
    input.clear()
    expect(input.controls(aligned)).toMatchObject({ throttle: 0, steer: 0, regen: true })
  })

  it('only corrects heading while tilt is driving in Aim mode', () => {
    const input = new MobileInput()
    const leftOfStraight = { heading: -Math.PI / 3, trackHeading: 0 }
    expect(input.controls(leftOfStraight).steer).toBeGreaterThan(0.5)
    input.mode = 'classic'
    expect(input.controls(leftOfStraight).steer).toBe(0)
    input.mode = 'aim'
    input.fallback = true
    expect(input.controls(leftOfStraight).steer).toBe(0)
    input.press(2, 'left')
    expect(input.controls(leftOfStraight).steer).toBe(-1)
    input.fallback = false
    input.useKeyboard()
    const keyboard = { steer: -1, throttle: -1, handbrake: true }
    expect(input.controls(leftOfStraight, keyboard, true)).toBe(keyboard)
    expect(input.aim).toBeUndefined()
    input.press(1, 'gas')
    expect(input.controls(leftOfStraight).steer).toBeGreaterThan(0.5)
  })

  it('preserves keyboard throttle, steering and coast until gas takes over', () => {
    const input = new MobileInput()
    const coast = { steer: 0, throttle: 0, handbrake: false }
    const drive = { ...coast, throttle: 1 }
    input.roll = 22
    expect(input.controls(aligned).regen).toBeFalsy()
    input.useKeyboard()
    expect(input.controls(aligned, drive, true)).toEqual(drive)
    expect(input.controls(aligned, coast)).toEqual(coast)
    input.press(4, 'gas')
    expect(input.controls(aligned).throttle).toBe(1)
    input.release(4)
    expect(input.controls(aligned).regen).toBe(true)
    input.useKeyboard()
    expect(input.controls(aligned, coast, true)).toEqual(coast) // Opposing drive keys cancel.
    expect(input.controls(aligned, coast)).toEqual(coast)
    input.press(5, 'gas')
    input.release(5)
    input.resetDriveSource()
    expect(input.controls(aligned).regen).toBeFalsy()
  })

  it('brings a moving car to rest under regen without crossing into reverse', () => {
    const car = new Car()
    car.heading = 0
    car.velocity = { x: 200, y: 0 }
    const input = new MobileInput()
    input.press(7, 'gas')
    input.release(7)
    for (let i = 0; i < 30; i++) car.step(1 / 120, input.controls(aligned), [])
    expect(car.speed).toBeCloseTo(200 - 685 * 0.55 / 4)
    for (let i = 0; i < 120; i++) car.step(1 / 120, input.controls(aligned), [])
    expect(car.speed).toBe(0)
  })
})
