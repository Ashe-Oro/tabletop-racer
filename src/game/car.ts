import { boxContact, circleContact, resolveContact, tableContacts } from './collision'
import type { Solid } from './collision'
import { clamp, dot } from './geometry'
import type { Point } from './geometry'
import { defaultTrack } from './track'
import type { GameTrack } from './track'
import { CAR_AXLE, CAR_RADIUS, WHEEL_CENTERS, cars } from './cars'
import type { CarSpec } from './cars'

const TOP_SPEED = 270
const BRAKE_RATE = 685
const COAST_DRAG = 1
const STEERING_DEADBAND = 8
const FULL_STEERING_SPEED = 60
const LOW_SPEED_STEERING = 0.04
const CONTACT_STEERING = 1.7
const CONTACT_STEERING_GRACE = 0.06
export const NITRO_MULTIPLIER = 1.45
const NITRO_FADE = 0.45
export const TRACK_BOOST_MULTIPLIER = 1.18

export interface Controls {
  throttle: number
  steer: number
  regen?: boolean
  handbrake: boolean
}

export class Car {
  position: Point
  velocity: Point = { x: 0, y: 0 }
  heading: number
  bump = 0
  collisions = 0
  slip = 0
  drifting = false
  boostMultiplier = 1
  boostTimer = 0
  baseSpeedScale = 1
  speedScale = 1
  spinTimer = 0
  /** Seconds of item nitro left. Separate from the AI pace boost so the two do not overwrite each other. */
  nitroTimer = 0
  /** Seconds during which item hits are ignored, so one hazard cannot chain-stun a car. */
  hitGrace = 0
  respawnBlink = 0
  airHeight = 0
  surfaceGrip = 1
  surfaceSpeedScale = 1
  trackBoostTimer = 0
  private contactCooldown = 0
  private contactSteeringTime = 0
  readonly axle = CAR_AXLE
  readonly radius = CAR_RADIUS

  constructor(public spec: CarSpec = cars[0], private readonly track: GameTrack = defaultTrack) {
    const { x, y, heading } = track.spawn
    this.position = { x, y }
    this.heading = heading
  }

  get speed() { return Math.hypot(this.velocity.x, this.velocity.y) }
  get speedCap() {
    return TOP_SPEED * this.baseSpeedScale * this.speedScale * this.surfaceSpeedScale
      * (this.trackBoostTimer > 0 ? TRACK_BOOST_MULTIPLIER : 1) * (this.boostTimer > 0 ? this.boostMultiplier : 1)
      // The nitro cap fades out over its last moments so speed tapers instead of snapping back.
      * (1 + (NITRO_MULTIPLIER - 1) * clamp(this.nitroTimer / NITRO_FADE, 0, 1))
  }
  get mass() { return this.spec.mass }

  respawn(position: Point, heading: number) {
    this.position = { ...position }
    this.heading = heading
    this.velocity = { x: 0, y: 0 }
    this.drifting = false
    this.slip = this.bump = this.spinTimer = this.nitroTimer = this.hitGrace = 0
    this.contactCooldown = this.contactSteeringTime = 0
    this.airHeight = this.trackBoostTimer = 0
    this.surfaceGrip = this.surfaceSpeedScale = 1
    this.respawnBlink = 1
  }

  setBoost(multiplier: number, duration: number) {
    this.boostMultiplier = Math.max(1, multiplier)
    this.boostTimer = Math.max(0, duration)
  }

  spinOut(duration: number) {
    this.spinTimer = Math.max(this.spinTimer, duration)
  }

  /** Fire the nitro item: raise the cap for a moment and give an immediate shove forward. */
  nitro(duration: number, kick: number) {
    this.nitroTimer = Math.max(this.nitroTimer, duration)
    const forward = { x: Math.cos(this.heading), y: Math.sin(this.heading) }
    const along = dot(this.velocity, forward)
    const boosted = Math.min(Math.max(along, 0) + kick, this.speedCap)
    this.velocity.x += forward.x * (boosted - along)
    this.velocity.y += forward.y * (boosted - along)
  }

  registerImpact(impact: number) {
    // Keep pivot authority through the brief gaps between rebounds.
    if (impact > 0) this.contactSteeringTime = CONTACT_STEERING_GRACE
    if (impact > 12) {
      if (!this.contactCooldown) this.collisions++
      this.contactCooldown = 0.14
      this.bump = Math.max(this.bump, clamp(impact * 0.02, 1, 3))
    }
  }

  step(dt: number, controls: Controls, solids: readonly Solid[]) {
    this.bump = Math.max(0, this.bump - 14 * dt)
    this.contactCooldown = Math.max(0, this.contactCooldown - dt)
    this.contactSteeringTime = Math.max(0, this.contactSteeringTime - dt)
    const speedCap = this.speedCap
    this.trackBoostTimer = Math.max(0, this.trackBoostTimer - dt)
    this.nitroTimer = Math.max(0, this.nitroTimer - dt)
    this.hitGrace = Math.max(0, this.hitGrace - dt)
    this.boostTimer = Math.max(0, this.boostTimer - dt)
    if (this.boostTimer === 0) this.boostMultiplier = 1
    const spinning = this.spinTimer > 0
    if (spinning) {
      this.heading += 9 * Math.min(dt, this.spinTimer)
      this.spinTimer = Math.max(0, this.spinTimer - dt)
      controls = { throttle: controls.throttle * 0.2, steer: 0, handbrake: true }
    }
    const forward = { x: Math.cos(this.heading), y: Math.sin(this.heading) }
    const along = dot(this.velocity, forward)
    const speedRatio = clamp(Math.abs(along) / TOP_SPEED, 0, 1)
    // Use the requested direction when low-speed rebounds make velocity unreliable.
    const steerSpeed = along - clamp(along, -STEERING_DEADBAND, STEERING_DEADBAND)
    const steering = (steerSpeed === 0
      ? Math.sign(controls.throttle) * (this.contactSteeringTime > 0 ? CONTACT_STEERING : LOW_SPEED_STEERING)
      : clamp(steerSpeed / (FULL_STEERING_SPEED - STEERING_DEADBAND), -1, 1)) * (1 - 0.31 * speedRatio)
    const steeringRate = (controls.handbrake ? 4.8 : 3.6) * (this.airHeight > 0 ? 0.42 : 1)
    this.heading += controls.steer * steering * steeringRate * this.spec.handling * dt

    forward.x = Math.cos(this.heading)
    forward.y = Math.sin(this.heading)
    const right = { x: -forward.y, y: forward.x }
    let longitudinal = dot(this.velocity, forward)
    let lateral = dot(this.velocity, right)
    const { throttle, handbrake } = controls
    if (throttle > 0 && longitudinal >= 0) {
      const { accelerationTime, launchBias } = this.spec
      // Integrate an exponential ramp, normalized to hit the cap at accelerationTime.
      const target = speedCap / -Math.expm1(-launchBias)
      const gain = -Math.expm1(-launchBias * throttle * dt / accelerationTime)
      longitudinal += Math.max(0, target - longitudinal) * gain
      const drag = COAST_DRAG * (1 - throttle) + (handbrake ? 0.6 : 0)
      longitudinal *= Math.exp(-drag * dt)
    } else if (controls.regen && throttle === 0) {
      longitudinal = Math.sign(longitudinal) * Math.max(0, Math.abs(longitudinal) - BRAKE_RATE * 0.55 * dt)
    } else {
      const braking = throttle * longitudinal < 0
      longitudinal += throttle * (braking ? BRAKE_RATE : 255) * dt
      longitudinal *= Math.exp(-(handbrake ? 1.6 : COAST_DRAG) * dt)
    }
    longitudinal = clamp(longitudinal, -95, speedCap)
    const cornering = Math.abs(controls.steer) * speedRatio
    const grip = controls.handbrake ? 1.8 : 16 - 3 * cornering
    lateral *= Math.exp(-grip * this.surfaceGrip * dt)
    this.slip = lateral
    this.drifting = Math.abs(lateral) > 21 && Math.abs(longitudinal) > 38
    this.velocity.x = forward.x * longitudinal + right.x * lateral
    this.velocity.y = forward.y * longitudinal + right.y * lateral
    this.position.x += this.velocity.x * dt
    this.position.y += this.velocity.y * dt

    const { width, height } = this.track.definition.table
    let impact = 0
    for (let pass = 0; pass < 2; pass++) {
      for (const offset of WHEEL_CENTERS) {
        const body = {
          x: this.position.x + offset * forward.x,
          y: this.position.y + offset * forward.y,
          radius: this.radius,
        }
        for (const solid of solids) {
          const circle = 'radius' in solid
          const reach = body.radius + (circle ? solid.radius : solid.halfWidth + solid.halfLength)
          if (Math.abs(body.x - solid.x) > reach || Math.abs(body.y - solid.y) > reach) continue
          const contact = circle ? circleContact(body, solid) : boxContact(body, solid)
          if (!contact) continue
          impact = Math.max(impact, resolveContact(this.position, this.velocity, contact))
          body.x = this.position.x + offset * forward.x
          body.y = this.position.y + offset * forward.y
        }
        for (const contact of tableContacts(body, width, height)) {
          impact = Math.max(impact, resolveContact(this.position, this.velocity, contact))
        }
      }
    }
    this.registerImpact(impact)
  }
}
