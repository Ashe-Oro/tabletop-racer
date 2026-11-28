import { describe, expect, it } from 'vitest'
import { Car } from './car'
import { landscapeRoll, MobileInput, tiltTarget } from './mobile-input'

describe('landscape steering', () => {
  it.each([[90, 12], [270, -12], [-90, -12], [0, 8]])('maps screen angle %i to roll %i', (angle, roll) => {
    expect(landscapeRoll(angle, 12, 8)).toBe(roll)
    expect(landscapeRoll(angle, null, null)).toBeNull()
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

  it('averages the last 300 ms at GO and smooths the calibrated target over 60 ms', () => {
    const input = new MobileInput()
    for (const [time, roll] of [[0, 70], [1.7, 4], [1.8, 8], [1.95, 6]]) {
      input.roll = roll
      input.sampleNeutral(time)
    }
    input.center(true)
    expect(input.neutral).toBe(6)
    input.roll += 22
    expect(input.controls(0.06).steer).toBeCloseTo(1 - Math.exp(-1))
    input.center()
    expect(input.controls(0.06).steer).toBe(0)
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
    expect(input.controls(1)).toMatchObject({ throttle: 1, regen: false })
    expect(input.steer).toBeCloseTo(-1)
    input.release(7)
    expect(input.controls(1)).toMatchObject({ throttle: 0, regen: true })
    expect(input.held('left')).toBe(true)
    input.press(12, 'gas')
    input.clear()
    expect(input.controls(1)).toMatchObject({ throttle: 0, steer: 0, regen: true })
  })

  it('preserves keyboard throttle, steering and coast until gas takes over', () => {
    const input = new MobileInput()
    const coast = { steer: 0, throttle: 0, handbrake: false }
    const drive = { ...coast, throttle: 1 }
    input.roll = 22
    expect(input.controls(1).regen).toBeFalsy()
    input.useKeyboard()
    expect(input.controls(1, drive, true)).toEqual(drive)
    expect(input.controls(1, coast)).toEqual(coast)
    input.press(4, 'gas')
    expect(input.controls(1).throttle).toBe(1)
    input.release(4)
    expect(input.controls(1).regen).toBe(true)
    input.useKeyboard()
    expect(input.controls(1, coast, true)).toEqual(coast) // Opposing drive keys cancel.
    expect(input.controls(1, coast)).toEqual(coast)
    input.press(5, 'gas')
    input.release(5)
    input.resetDriveSource()
    expect(input.controls(1).regen).toBeFalsy()
  })

  it('brings a moving car to rest under regen without crossing into reverse', () => {
    const car = new Car()
    car.heading = 0
    car.velocity = { x: 200, y: 0 }
    const input = new MobileInput()
    input.press(7, 'gas')
    input.release(7)
    for (let i = 0; i < 30; i++) car.step(1 / 120, input.controls(1 / 120), [])
    expect(car.speed).toBeCloseTo(200 - 685 * 0.55 / 4)
    for (let i = 0; i < 120; i++) car.step(1 / 120, input.controls(1 / 120), [])
    expect(car.speed).toBe(0)
  })
})
