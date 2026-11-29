import { TRACK_BOOST_MULTIPLIER } from './car'
import type { Car, Controls } from './car'
import { boxContact, circleContact } from './collision'
import type { Solid } from './collision'
import { clamp, delta, dot } from './geometry'
import type { Point } from './geometry'
import { defaultTrack } from './track'
import type { Shortcut } from './shortcut'
import type { GameTrack } from './track'

const personalities = [
  { lane: -23, pace: 251, lookahead: 0.24 },
  { lane: 24, pace: 263, lookahead: 0.28 },
  { lane: 1, pace: 257, lookahead: 0.26 },
] as const

function angleBetween(a: number, b: number) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b))
}

export function rubberBandScale(gap: number) {
  return 1 + (gap > 0 ? clamp((gap - 45) / 650, 0, 0.08) : clamp((gap + 80) / 850, -0.06, 0))
}

export class RivalController {
  private readonly style: typeof personalities[number]
  private lastDistance: number | undefined
  private stalled = 0
  private recovery = 0
  private recoverySteer = 1
  private lane: number
  private targetLane: number
  private planTimer = 0

  private branch?: Shortcut
  private plannedLap = 0
  private readonly choices = new Map<Shortcut, boolean>()
  private seed: number

  constructor(index: number, private readonly rubberBand = true, private readonly track: GameTrack = defaultTrack,
    private readonly forceShortcuts = false) {
    this.seed = (index + (rubberBand ? 7 : 11)) * 2654435761 + track.length
    this.style = personalities[index % personalities.length]
    this.lane = this.targetLane = this.style.lane
  }

  resetRecovery() {
    this.lastDistance = undefined
    this.stalled = this.recovery = this.planTimer = 0
    this.recoverySteer = 1
  }

  private sampleAhead(distance: number, ahead = 0, lane = 0) {
    const cut = this.branch
    if (cut && distance < cut.end && distance + ahead >= cut.start) {
      // Lookahead and obstacle probes are in physical pixels even on a shorter branch.
      const beforeFork = distance < cut.start
      const along = beforeFork ? distance + ahead - cut.start
        : cut.length * (distance - cut.start) / (cut.end - cut.start) + ahead
      if (along < cut.length) return cut.sample(along / cut.length, lane)
      return this.track.sampleRoute(cut.end + along - cut.length, lane)
    }
    return this.track.sampleRoute(distance + ahead, lane)
  }

  private planBranch(distance: number, lap: number, lead: number) {
    if (lap !== this.plannedLap) {
      this.plannedLap = lap
      this.choices.clear()
    }
    this.branch = undefined
    for (const cut of this.track.shortcuts) {
      if (distance < cut.start - 230 || distance > cut.end + 10) continue
      if (!this.choices.has(cut)) {
        this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
        this.choices.set(cut, this.forceShortcuts ||
          (this.rubberBand && lead <= 600 && this.seed / 4294967296 < cut.data.aiUse))
      }
      if (this.choices.get(cut)) this.branch = cut
    }
  }

  /** `pickups` are item spots worth steering through; leave it empty when the car already holds an item. */
  controls(car: Car, distance: number, dt: number, solids: readonly Solid[], traffic: readonly Car[], gap = 0,
    pickups: readonly Point[] = [], lap = 1, lead = 0): Controls {
    this.planBranch(distance, lap, lead)
    const { length } = this.track
    const moved = this.lastDistance === undefined ? 0
      : distance - this.lastDistance - Math.round((distance - this.lastDistance) / length) * length
    this.lastDistance = distance
    const tangent = this.sampleAhead(distance)
    const side = dot(delta(car.position, tangent), { x: -tangent.forward.y, y: tangent.forward.x })
    const trackHeading = Math.atan2(tangent.forward.y, tangent.forward.x)

    if (this.recovery <= 0) {
      this.stalled = moved > 18 * dt ? Math.max(0, this.stalled - 3 * dt) : this.stalled + dt
      if (this.stalled >= 0.9) {
        this.recovery = 0.65
        this.stalled = 0
        // Reverse with the nose turning toward the clearer lane.
        this.recoverySteer = -Math.sign(this.targetLane - side || angleBetween(trackHeading, car.heading) || this.style.lane)
        this.planTimer = 0
      }
    }
    if (this.recovery > 0) {
      this.recovery -= dt
      return { throttle: -1, steer: this.recoverySteer, handbrake: false }
    }

    const paceScale = this.rubberBand ? rubberBandScale(gap) : 1
    car.speedScale = Math.min(1, paceScale)
    if (paceScale > 1) car.setBoost(paceScale, 0.1)

    const speed = car.speed
    const branch = this.branch
    const lookahead = 36 + speed * this.style.lookahead
    this.planTimer -= dt
    if (this.planTimer <= 0) {
      this.targetLane = this.chooseLane(car, distance, side, solids, traffic, pickups)
      this.planTimer = 0.09
    }
    this.lane += clamp(this.targetLane - this.lane, -175 * dt, 175 * dt)

    const road = this.sampleAhead(distance, lookahead)
    const margin = Math.max(0, road.halfWidth - car.radius - 10)
    const target = this.sampleAhead(distance, lookahead, clamp(this.lane, -margin, margin))
    const desired = Math.atan2(target.y - car.position.y, target.x - car.position.x)
    const error = angleBetween(desired, car.heading)
    let targetSpeed = this.style.pace * paceScale
    if (branch && distance >= branch.start && distance < branch.end) {
      targetSpeed *= branch.data.aiPace ?? (branch.data.hazard === 'slick' ? 0.8 : 0.7)
    }
    let previous = tangent.forward
    // Probe successive short arcs and leave braking distance for sharper turns.
    for (let ahead = 30; ahead <= 150; ahead += 30) {
      const { forward } = this.sampleAhead(distance, ahead, this.lane)
      const turn = Math.acos(clamp(dot(forward, previous), -1, 1))
      const cornerSpeed = clamp(300 - turn * 630, 92, 300)
      targetSpeed = Math.min(targetSpeed, Math.sqrt(cornerSpeed ** 2 + 2 * 350 * (ahead - 30)))
      previous = forward
    }
    targetSpeed = Math.min(targetSpeed, clamp(305 - Math.abs(error) * 190, 65, 305))
    if (car.trackBoostTimer > 0) targetSpeed *= TRACK_BOOST_MULTIPLIER

    const along = dot(car.velocity, { x: Math.cos(car.heading), y: Math.sin(car.heading) })
    return {
      throttle: clamp((targetSpeed - along) / 38 + 0.49, along > 45 ? -1 : 0, 1),
      steer: clamp(error * 3.1, -1, 1),
      handbrake: Math.abs(error) > 0.53 && along > 135,
    }
  }

  private chooseLane(car: Car, distance: number, side: number, solids: readonly Solid[], traffic: readonly Car[],
    pickups: readonly Point[]) {
    const horizon = 85 + car.speed * (this.branch ? 0.7 : 0.32)
    const nearbySolids = solids.filter(solid => {
      const reach = horizon + 95 + ('radius' in solid ? solid.radius : Math.hypot(solid.halfWidth, solid.halfLength))
      return Math.abs(solid.x - car.position.x) < reach && Math.abs(solid.y - car.position.y) < reach
    })
    const nearbyCars = traffic.filter(other => other !== car
      && Math.hypot(other.position.x - car.position.x, other.position.y - car.position.y) < horizon + 35)
    const nearbyPickups = pickups.filter(pickup =>
      Math.hypot(pickup.x - car.position.x, pickup.y - car.position.y) < horizon + 20)
    let bestLane = this.targetLane
    let bestCost = Infinity
    const preferred = this.branch ? 0 : this.style.lane
    const branchMargin = this.branch ? this.branch.data.halfWidth - car.radius - 10 : 0
    const lanes = this.branch ? [this.targetLane, 0, -branchMargin, branchMargin]
      : [this.targetLane, preferred, -79, -50, 0, 50, 79]
    for (const lane of lanes) {
      let cost = Math.abs(lane - preferred) * 0.12 + Math.abs(lane - this.targetLane) * 0.13
      for (let ahead = this.branch ? 0 : 18; ahead <= horizon; ahead += 14) {
        const blend = clamp(ahead / (43 + car.speed * 0.19), 0, 1)
        const offset = side + (lane - side) * blend
        const point = this.sampleAhead(distance, ahead, offset)
        const probe = { ...point, radius: car.radius + 8 }
        cost += Math.max(0, Math.abs(offset) - point.halfWidth + probe.radius) * 2
        for (const solid of nearbySolids) {
          const contact = 'radius' in solid ? circleContact(probe, solid) : boxContact(probe, solid)
          if (contact) cost += (16 + contact.depth * 3) * (1 - ahead / (2 * horizon))
        }
        for (const pickup of nearbyPickups) {
          if (Math.hypot(point.x - pickup.x, point.y - pickup.y) < 12) cost -= 9
        }
        const time = Math.min(0.5, ahead / Math.max(110, car.speed))
        for (const other of nearbyCars) {
          const x = other.position.x + other.velocity.x * time
          const y = other.position.y + other.velocity.y * time
          const clearance = Math.hypot(point.x - x, point.y - y)
          if (clearance < 28) cost += (28 - clearance) * 1.4
        }
      }
      if (cost >= bestCost) continue
      bestCost = cost
      bestLane = lane
    }
    return bestLane
  }
}

