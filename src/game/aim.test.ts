import { describe, expect, it } from 'vitest'
import { Car } from './car'
import { cars } from './cars'
import { MobileInput, tiltTarget } from './mobile-input'
import { GameTrack } from './track'
import { selectTrack, trackDefinitions } from './track-data'

const dt = 1 / 120
const degree = Math.PI / 180
const wrapped = (angle: number) => Math.atan2(Math.sin(angle), Math.cos(angle))

// Hold Gas at the requested speed cap so the low-speed trials stay at low speed.
function drive(heading: number, speed = 160, spec: typeof cars[number] = cars[0]) {
  const car = new Car(spec)
  car.baseSpeedScale = speed / car.speedCap
  car.heading = heading
  car.velocity = { x: speed * Math.cos(heading), y: speed * Math.sin(heading) }
  const input = new MobileInput()
  input.press(1, 'gas')
  return { car, input }
}

function tick(car: Car, input: MobileInput, trackHeading = 0) {
  const controls = input.controls({ heading: car.heading, trackHeading })
  car.step(dt, controls, [])
  return controls.steer
}

describe('track-relative Aim steering', () => {
  it.each([-1, 1])('returns from a 45° heading on side %i when the phone is level', side => {
    const { car, input } = drive(side * 45 * degree)
    for (let i = 0; i < 120; i++) {
      tick(car, input)
      expect(car.heading * side).toBeGreaterThanOrEqual(-2 * degree)
    }
    expect(Math.abs(car.heading)).toBeLessThan(3 * degree)
    expect(Math.abs(input.steer)).toBeLessThan(0.05)
  })

  it.each([-1, 1])('reaches the tilted heading on side %i, holds it and returns to level', side => {
    const { car, input } = drive(0)
    input.roll = side * 18
    const offset = tiltTarget(input.roll, 0, 'normal') * 75 * degree
    for (let i = 0; i < 240; i++) {
      tick(car, input)
      expect((car.heading - offset) * side).toBeLessThan(2 * degree)
    }
    expect(car.heading).toBeCloseTo(offset, 2)
    expect(Math.abs(input.steer)).toBeLessThan(0.05)
    input.roll = 0
    for (let i = 0; i < 120; i++) tick(car, input)
    expect(Math.abs(car.heading)).toBeLessThan(3 * degree)
    expect(Math.abs(input.steer)).toBeLessThan(0.05)
  })

  it('uses the existing dead zone and caps full lock at 75° on both sides', () => {
    const input = new MobileInput()
    const trackHeading = 0.1
    for (const roll of [-85, -22, -3, 0, 3, 22, 85]) {
      input.roll = roll
      const offset = Math.abs(roll) <= 3 ? 0 : Math.sign(roll) * 75 * degree
      const heading = trackHeading + offset
      expect(input.controls({ heading, trackHeading }).steer).toBeCloseTo(0, 10)
      expect(input.aim?.targetHeading).toBeCloseTo(heading, 10)
    }
    input.clear()
    expect(input.aim).toBeUndefined()
    expect(input.lastControls.steer).toBe(0)
    expect(input.target).toBe(0)
  })

  it.each(cars)('settles with $name at low and top speed, including four physics ticks per render', spec => {
    for (const speed of [25, 270]) {
      for (const ticksPerFrame of [1, 4]) {
        const { car, input } = drive(-45 * degree, speed, spec)
        for (let frame = 0; frame < 360 / ticksPerFrame; frame++) {
          for (let step = 0; step < ticksPerFrame; step++) {
            const steer = tick(car, input)
            // A static target has a monotone response, including the settled tail.
            expect(steer).toBeGreaterThanOrEqual(-1e-9)
            expect(car.heading).toBeLessThan(0.5 * degree)
          }
        }
        expect(car.speed).toBeCloseTo(speed, 0)
        expect(Math.abs(car.heading)).toBeLessThan(degree)
        expect(Math.abs(input.steer)).toBeLessThan(0.05)
      }
    }
  })

  it.each(trackDefinitions)('launches from the $name grid on a level phone without a steering twitch', definition => {
    const track = new GameTrack(definition)
    const car = new Car(cars[0], track)
    const slot = track.gridSlot(2)
    car.respawn(slot, slot.heading)
    const input = new MobileInput()
    const tangent = track.forwardHeading(car.position)
    const gridSteer = tick(car, input, tangent)
    expect(Math.abs(gridSteer)).toBeLessThan(0.005)
    for (const noise of [-2.9, 2.9, 0]) {
      input.roll = noise
      expect(tick(car, input, tangent)).toBe(gridSteer)
      expect(car.heading).toBe(slot.heading)
    }
    input.press(1, 'gas')
    for (let step = 0; step < 30; step++) {
      expect(Math.abs(tick(car, input, track.forwardHeading(car.position)))).toBeLessThan(0.05)
    }
    expect(car.speed).toBeGreaterThan(0)
    expect(Math.abs(wrapped(car.heading - slot.heading))).toBeLessThan(degree)
  })

  it('takes the short rotation across the angle seam even when rolling backward', () => {
    const { car, input } = drive(175 * degree)
    const target = -165 * degree
    car.velocity = { x: -40 * Math.cos(car.heading), y: -40 * Math.sin(car.heading) }
    expect(tick(car, input, target)).toBeGreaterThan(0)
    for (let step = 0; step < 180; step++) tick(car, input, target)
    expect(Math.abs(wrapped(car.heading - target))).toBeLessThan(degree)
    expect(car.heading).toBeGreaterThan(Math.PI)
  })

  it.each([-Math.PI, Math.PI, 3 * Math.PI])('takes the same right turn from a level wrong-way heading of %f', heading => {
    const { input, car } = drive(heading)
    expect(tick(car, input)).toBeGreaterThan(0)
    for (let i = 0; i < 300; i++) expect(tick(car, input)).toBeGreaterThanOrEqual(-1e-9)
    expect(Math.abs(wrapped(car.heading))).toBeLessThan(degree)
  })

  it('uses the new heading immediately after respawn, including while stopped and spinning', () => {
    const { car, input } = drive(0)
    input.roll = -20
    tick(car, input)
    car.respawn(car.position, -45 * degree)
    input.roll = 0
    input.release(1)
    expect(tick(car, input)).toBeGreaterThan(0)
    expect(car.heading).toBe(-45 * degree)
    car.spinOut(dt)
    const before = car.heading
    tick(car, input)
    expect(car.heading - before).toBeCloseTo(9 * dt, 10)
    input.press(1, 'gas')
    for (let i = 0; i < 180; i++) tick(car, input)
    expect(Math.abs(car.heading)).toBeLessThan(degree)
  })

  it('follows a Bathroom Tiles corner for eight seconds at moderate speed with the phone level', () => {
    const track = new GameTrack(selectTrack('bathroom'))
    const start = track.sampleRoute(3370)
    const car = new Car(cars[0], track)
    const heading = Math.atan2(start.forward.y, start.forward.x)
    car.respawn(start, heading)
    car.baseSpeedScale = 160 / car.speedCap
    const input = new MobileInput()
    input.press(1, 'gas')
    for (let i = 0; i < 8 * 120; i++) {
      tick(car, input, track.forwardHeading(car.position))
      const p = track.projectMain(car.position)
      expect(Math.sqrt(p.error)).toBeLessThan(track.sampleRoute(p.distance).halfWidth)
    }
    expect(track.projectMain(car.position).distance - 3370).toBeGreaterThan(1000)
    expect(wrapped(car.heading - heading)).toBeGreaterThan(55 * degree)
  })
})
