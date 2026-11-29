import { clamp, delta, dot } from './geometry'
import type { Shortcut } from './shortcut'
import type { Point } from './geometry'

export const TOTAL_LAPS = 3
const MAX_LAPS = 9
export const BEST_LAP_KEY = 'tabletop_racer_picnic_best_lap_ms'

export function parseLapsParam(value: string | null): number {
  if (value === null || !/^\d+$/.test(value)) return TOTAL_LAPS
  const laps = Number(value)
  return laps >= 1 && laps <= MAX_LAPS ? laps : TOTAL_LAPS
}

export function parseSpeedParam(value: string | null): number {
  const scale = Number(value)
  return Number.isFinite(scale) && scale > 0 ? clamp(scale, 0.25, 1) : 1
}

export interface Gate extends Point {
  forward: Point
  halfWidth: number
}

export function gateCrossing(from: Point, to: Point, gate: Gate): -1 | 0 | 1 {
  const before = dot(delta(from, gate), gate.forward)
  const after = dot(delta(to, gate), gate.forward)
  const forward = before < 0 && after >= 0
  const backward = before >= 0 && after < 0
  if (!forward && !backward) return 0
  const t = before / (before - after)
  const x = from.x + (to.x - from.x) * t - gate.x
  const y = from.y + (to.y - from.y) * t - gate.y
  const offset = -x * gate.forward.y + y * gate.forward.x
  return Math.abs(offset) <= gate.halfWidth ? (forward ? 1 : -1) : 0
}

export class Race {
  readonly lapTimesMs: number[] = []
  readonly totalLaps: number
  bestLapMs: number | null
  creditedShortcut?: Shortcut
  shortcutsTaken = 0
  checkpoint = 0
  elapsedMs = 0
  finishTimeMs: number | null = null
  private lapStartMs = 0

  constructor(readonly gates: readonly Gate[], bestLapMs: number | null, totalLaps = TOTAL_LAPS,
    private readonly shortcuts: readonly Shortcut[] = []) {
    this.bestLapMs = bestLapMs
    this.totalLaps = Number.isFinite(totalLaps) ? clamp(Math.trunc(totalLaps), 1, MAX_LAPS) : TOTAL_LAPS
  }

  get lap() { return Math.min(this.lapTimesMs.length + 1, this.totalLaps) }
  get finished() { return this.lapTimesMs.length === this.totalLaps }
  get lapElapsedMs() {
    return this.finished ? this.lapTimesMs[this.totalLaps - 1] : Math.round(this.elapsedMs - this.lapStartMs)
  }

  step(from: Point, to: Point, dtMs: number) {
    if (this.finished) return
    this.elapsedMs += dtMs
    const finish = gateCrossing(from, to, this.gates[0])
    if (finish) {
      if (finish === 1 && this.checkpoint === this.gates.length - 1) {
        const time = this.lapElapsedMs
        this.lapTimesMs.push(time)
        this.bestLapMs = Math.min(this.bestLapMs ?? Infinity, time)
        this.lapStartMs = this.elapsedMs
        if (this.finished) {
          const gate = this.gates[0]
          const before = dot(delta(from, gate), gate.forward)
          const after = dot(delta(to, gate), gate.forward)
          // Resolve finishes within the same physics tick in crossing order.
          this.finishTimeMs = this.elapsedMs - dtMs * after / (after - before)
        }
      }
      this.creditedShortcut = undefined
      this.checkpoint = 0
      return
    }
    for (const cut of this.shortcuts) {
      const skipped = cut.data.skipsCheckpoints
      if (!skipped.includes(this.checkpoint + 1)) continue
      // Require a local movement through the checkpoint. A teleport chord across the fork is not a pass.
      if (Math.hypot(from.x - cut.gate.x, from.y - cut.gate.y) > cut.gate.halfWidth + 24) continue
      if (gateCrossing(from, to, cut.gate) === 1) {
        this.checkpoint = skipped[skipped.length - 1]
        this.creditedShortcut = cut
        this.shortcutsTaken++
        return
      }
    }
    if (this.checkpoint > 0 && gateCrossing(from, to, this.gates[this.checkpoint]) === -1) {
      this.checkpoint--
    } else if (this.checkpoint + 1 < this.gates.length &&
               gateCrossing(from, to, this.gates[this.checkpoint + 1]) === 1) {
      this.checkpoint++
      this.creditedShortcut = undefined
    }
  }
}

export function bestLapKey(trackId: string) {
  return trackId === 'picnic' ? BEST_LAP_KEY : `tabletop_racer_${trackId}_best_lap_ms`
}

export function readBestLap(storage: Pick<Storage, 'getItem'>, key = BEST_LAP_KEY): number | null {
  const ms = Number(storage.getItem(key))
  return Number.isSafeInteger(ms) && ms > 0 ? ms : null
}

export type RaceMode = 'race' | 'time-trial'
export type Countdown = 3 | 2 | 1 | 'GO!' | null
export const COUNTDOWN_BEAT = 0.65

export function raceCountdown(elapsed: number): Countdown {
  return ([3, 2, 1, 'GO!'] as const)[Math.floor(elapsed / COUNTDOWN_BEAT)] ?? null
}

export interface RaceEntry {
  race: Race
  progress: number
}

export function raceProgress(entry: RaceEntry, lapLength: number): number {
  return entry.race.lapTimesMs.length * lapLength + entry.progress
}

export function rankRacers<T extends RaceEntry>(racers: readonly T[]): T[] {
  return [...racers].sort((a, b) => {
    const aFinish = a.race.finishTimeMs
    const bFinish = b.race.finishTimeMs
    if (aFinish !== null && bFinish !== null) return aFinish - bFinish
    if (aFinish !== null) return -1
    if (bFinish !== null) return 1
    return b.race.lapTimesMs.length - a.race.lapTimesMs.length
      || b.progress - a.progress || b.race.checkpoint - a.race.checkpoint
  })
}
