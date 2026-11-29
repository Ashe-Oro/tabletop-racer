import type { Car } from './car'
import { CAR_LENGTH } from './cars'
import type { Race } from './race'
import { defaultTrack } from './track'
import type { GameTrack } from './track'

const EDGE = 80
const MAX_ROUTE_DISTANCE = 280
const CLEARANCE = CAR_LENGTH + 2
const TIMER_EPSILON = 1e-9

export class Respawn {
  count = 0
  private offTrackTime = 0
  private stalledTime = 0

  constructor(private readonly car: Car, private readonly race: Race,
    private readonly track: GameTrack = defaultTrack) {}

  shouldRespawn(dt: number, throttleApplied: boolean, routeError = this.track.project(this.car.position).error) {
    const { x, y } = this.car.position
    const { table: { width, height }, respawnDistance = MAX_ROUTE_DISTANCE } = this.track.definition
    const offTrack = x < EDGE || x > width - EDGE || y < EDGE || y > height - EDGE
      || routeError > respawnDistance ** 2
    this.offTrackTime = offTrack ? this.offTrackTime + dt : 0
    this.stalledTime = throttleApplied && this.car.speed < 18 ? this.stalledTime + dt : 0
    return this.offTrackTime >= 2 - TIMER_EPSILON || this.stalledTime >= 2.5 - TIMER_EPSILON
  }

  toGate(traffic: readonly Car[]) {
    let gate = this.race.gates[this.race.checkpoint]
    const projection = this.track.project(this.car.position)
    const credited = this.race.creditedShortcut
    const beforeRejoin = credited && (projection.distance < credited.end ||
      projection.error > this.track.definition.halfWidth ** 2)
    const branch = projection.shortcut
    const t = branch ? (projection.distance - branch.start) / (branch.end - branch.start) : 0
    let shortcut = beforeRejoin ? credited : undefined
    if (!shortcut && branch && t > 0.05 && t < 0.95 && projection.error <= branch.data.halfWidth ** 2) {
      // Where the ribbons overlap, proximity alone cannot identify a main-road driver's route.
      const main = this.track.projectMain(this.car.position)
      if (main.error > this.track.sampleRoute(main.distance).halfWidth ** 2) shortcut = branch
    }
    if (shortcut && this.race.checkpoint >= shortcut.data.skipsCheckpoints[0] - 1 &&
        this.race.checkpoint <= shortcut.data.skipsCheckpoints.at(-1)!) {
      const resetDistance = Math.max(0, shortcut.start - (this.track.definition.respawnDistance ?? MAX_ROUTE_DISTANCE))
      this.race.checkpoint = this.track.gateDistances.filter(d => d <= resetDistance).length - 1
      gate = this.track.sampleRoute(resetDistance)
    }
    const { x, y, forward } = gate
    let position = { x, y }
    const occupied = () => traffic.some(other => other !== this.car
      && Math.hypot(other.position.x - position.x, other.position.y - position.y) < CLEARANCE)
    // Try the gate center first, then alternating lanes on either side.
    for (let lane = 1; occupied(); lane++) {
      const offset = Math.ceil(lane / 2) * (CLEARANCE + 1) * (lane % 2 ? 1 : -1)
      position = { x: x - forward.y * offset, y: y + forward.x * offset }
    }
    this.race.creditedShortcut = undefined
    this.car.respawn(position, Math.atan2(forward.y, forward.x))
    this.offTrackTime = this.stalledTime = 0
    this.count++
  }
}
