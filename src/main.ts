import './style.css'
import type { aimSteering } from './game/aim'
import { RivalController } from './game/ai'
import { Car } from './game/car'
import type { Controls } from './game/car'
import { cars } from './game/cars'
import { resolveCarCollisions } from './game/collision'
import { bestLapKey, COUNTDOWN_BEAT, Race, parseLapsParam, parseSpeedParam, raceCountdown, raceProgress, rankRacers, readBestLap } from './game/race'
import type { Countdown, RaceMode } from './game/race'
import { ItemSystem, routeIsStraight, shouldUseItem } from './game/items'
import { Respawn } from './game/respawn'
import { GameTrack } from './game/track'
import type { PropId } from './game/track'
import { selectTrack, trackDefinitions } from './game/track-data'
import type { TrackDefinition } from './game/track-data'
import { TrackEffects } from './game/track-effects'
import { loadAssets } from './render/assets'
import { TireEffects } from './render/effects'
import { Hud, element } from './render/hud'
import { MobileUI, touchEnabled } from './render/mobile-ui'
import { Scene } from './render/scene'
import { loadTable } from './render/table'
import { selectTheme } from './render/theme'
import { buildVersion } from './version'

interface Racer {
  car: Car
  race: Race
  respawn: Respawn
  effects: TireEffects
  distance: number
  progress: number
  controller?: RivalController
}

function snapshot({ car, race, respawn }: Racer, items: ItemSystem | null) {
  return Object.freeze({
    item: items?.itemOf(car) ?? null, itemHits: items?.hits.get(car) ?? 0,
    shortcutsTaken: race.shortcutsTaken, spinning: car.spinTimer > 0, nitro: car.nitroTimer > 0, airHeight: car.airHeight,
    surfaceGrip: car.surfaceGrip, trackBoostTimer: car.trackBoostTimer, surfaceSpeedScale: car.surfaceSpeedScale,
    ...car.position, heading: car.heading, speed: car.speed, lap: race.lap,
    vx: car.velocity.x, vy: car.velocity.y, drifting: car.drifting,
    carId: car.spec.id, carName: car.spec.name, color: car.spec.color,
    totalLaps: race.totalLaps, checkpoint: race.checkpoint, finished: race.finished,
    respawning: car.respawnBlink > 0, respawns: respawn.count,
    collisions: car.collisions, lapTimesMs: Object.freeze([...race.lapTimesMs]),
    bestLapMs: race.bestLapMs, elapsedMs: race.elapsedMs, finishTimeMs: race.finishTimeMs,
  })
}

interface RacerState extends ReturnType<typeof snapshot> {
  readonly mobileAim: Readonly<ReturnType<typeof aimSteering>> | null
  readonly mobileSteer: number | null
  readonly trackId: string
  readonly routeLength: number
  readonly distance: number
  readonly itemsEnabled: boolean
  readonly pickups: number
  readonly bullets: number
  readonly hazards: readonly { kind: string, x: number, y: number }[]
  readonly scale: number
  readonly overview: boolean
  readonly mode: RaceMode
  readonly autopilot: boolean
  readonly playerSpeedScale: number
  readonly countdown: Countdown
  readonly position: number | null
  readonly rivals: readonly ReturnType<typeof snapshot>[]
  readonly standings: readonly ReturnType<typeof standing>[]
}

function standing(racer: Racer, index: number) {
  const { id, name, color } = racer.car.spec
  return Object.freeze({
    id, name, color,
    position: index + 1,
    finishTimeMs: racer.race.finishTimeMs,
  })
}

declare global {
  interface Window {
    readonly __RACER_STATE__: RacerState
  }
}

const drivingKeys = new Set(['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
  'KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space', 'ShiftLeft', 'ShiftRight'])
const itemKeys = new Set(['KeyE', 'Enter', 'NumpadEnter'])
const stepSeconds = 1 / 120

function addTrackPicker(track: TrackDefinition) {
  const masthead = document.querySelector('.track-name')
  const light = masthead?.querySelector('.status-light')
  const name = document.createElement('span')
  name.textContent = track.name
  if (masthead && light) masthead.replaceChildren(light, name)

  const picker = document.createElement('section')
  picker.id = 'track-picker'
  picker.className = 'pit-section track-picker'
  const heading = document.createElement('h2')
  const label = document.createElement('label')
  label.htmlFor = 'track-select'
  label.textContent = 'Track'
  heading.append(label)
  const select = document.createElement('select')
  select.id = 'track-select'
  select.setAttribute('aria-describedby', 'track-blurb')
  for (const { id, name } of trackDefinitions) select.add(new Option(name, id, false, id === track.id))
  select.addEventListener('change', () => {
    const url = new URL(location.href)
    url.searchParams.set('track', select.value)
    location.assign(url)
  })
  // Refresh the selection if the browser restores this page from its back/forward cache.
  window.addEventListener('pageshow', () => { select.value = track.id })
  const blurb = document.createElement('p')
  blurb.id = 'track-blurb'
  blurb.textContent = track.blurb
  picker.append(heading, select, blurb)
  element('mode-race').closest('.pit-section')?.before(picker)
}

async function start() {
  const params = new URLSearchParams(location.search)
  const definition = selectTrack(params.get('track'))
  const track = new GameTrack(definition)
  const trackEffects = new TrackEffects(track)
  const theme = selectTheme(params.get('style'))
  const propTypes = new Set<PropId>(definition.props.map(prop => prop.type))
  if (definition.obstacles.length) {
    propTypes.add('ant')
    propTypes.add('ant_walk')
  }
  const [assets, table] = await Promise.all([loadAssets([...propTypes], theme), loadTable(track, theme)])
  const { props, solids } = track.build(assets)
  const scene = new Scene(element<HTMLCanvasElement>('race'), table, assets, props, track)
  addTrackPicker(definition)
  const totalLaps = parseLapsParam(params.get('laps'))
  const autopilot = params.get('autopilot') === '1'
  const forceShortcuts = params.get('shortcuts') === '1'
  const playerSpeedScale = parseSpeedParam(params.get('speed'))
  const itemsParam = params.get('items') !== '0'
  const hud = new Hud(totalLaps, autopilot, track)
  const mobile = touchEnabled(params.get('mobile')) ? new MobileUI(definition.name, params.get('debug') === 'tilt') : null
  element('version').textContent = buildVersion
  const recordKey = bestLapKey(definition.id)
  let bestLap: number | null = null
  try { bestLap = readBestLap(localStorage, recordKey) } catch { /* Storage can be disabled. */ }

  const keys = new Set<string>()
  let carIndex = 0
  let mode: RaceMode = 'race'
  let player: Racer
  let racers: Racer[]
  let ranks: Racer[]
  let active = false
  let countdownElapsed = 0
  let items: ItemSystem | null = null
  let useItem = false
  let overview = params.get('overview') === '1'

  const overviewButton = element<HTMLButtonElement>('overview')
  const modeButtons = { race: element('mode-race'), 'time-trial': element('mode-time-trial') }
  const carName = element('car-name')
  const carAccel = element('car-accel')
  const carWeight = element('car-weight')
  const carHandling = element('car-handling')
  const carButtons = cars.map(({ name, color }, index) => {
    const button = document.createElement('button')
    button.type = 'button'
    button.textContent = String(index + 1)
    button.setAttribute('aria-label', name)
    button.title = name
    button.style.setProperty('--car-color', color)
    button.addEventListener('click', () => selectCar(index))
    element('car-select').append(button)
    return button
  })

  function selectCar(index: number) {
    if (index === carIndex) return
    carIndex = index
    updateGarage()
    if (mode === 'race') {
      if (active) restart()
      else assignCars()
    } else {
      player.car.spec = cars[carIndex]
    }
  }

  function updateGarage() {
    const { name, accelerationTime, mass, handling } = cars[carIndex]
    carName.textContent = name
    carAccel.textContent = `${accelerationTime.toFixed(2)} s`
    carWeight.textContent = `${mass.toFixed(2)}×`
    carHandling.textContent = `${handling.toFixed(2)}×`
    carButtons.forEach((button, i) => button.setAttribute('aria-pressed', String(carIndex === i)))
  }

  function setOverview(enabled: boolean) {
    overview = enabled
    overviewButton.setAttribute('aria-pressed', String(enabled))
  }

  function updateProgress(racer: Racer, projection = track.project(racer.car.position)) {
    const { distance, shortcut, error } = projection
    racer.distance = distance
    if (shortcut && error <= shortcut.data.halfWidth ** 2) {
      const skipped = shortcut.data.skipsCheckpoints
      if (racer.race.checkpoint >= skipped[0] - 1 && racer.race.checkpoint <= skipped[skipped.length - 1]) {
        const midpoint = (shortcut.start + shortcut.end) / 2
        racer.progress = racer.race.checkpoint < skipped[skipped.length - 1] ? Math.min(midpoint, distance) : distance
        return
      }
    }
    racer.progress = track.progressWithinCheckpoint(racer.car.position, racer.race.checkpoint, distance)
  }

  function createRacer(slot: number, isPlayer: boolean, controller?: RivalController): Racer {
    const car = new Car(cars[0], track)
    if (isPlayer) car.baseSpeedScale = playerSpeedScale
    if (mode === 'race') {
      const { heading, ...position } = track.gridSlot(slot)
      car.position = position
      car.heading = heading
    }
    const race = new Race(track.gates, isPlayer ? bestLap : null, totalLaps, track.shortcuts)
    const racer = {
      car, controller, race, respawn: new Respawn(car, race, track),
      effects: new TireEffects(), distance: 0, progress: 0,
    }
    updateProgress(racer)
    return racer
  }

  function assignCars() {
    player.car.spec = cars[carIndex]
    const rivalSpecs = cars.filter((_, index) => index !== carIndex)
    racers.slice(1).forEach(({ car }, i) => { car.spec = rivalSpecs[i] })
  }

  function respawnRacer(racer: Racer) {
    racer.respawn.toGate(racers.map(({ car }) => car))
    racer.controller?.resetRecovery()
    trackEffects.reset(racer.car)
    updateProgress(racer)
    if (racer === player) scene.resetCamera(player.car)
  }

  function restart() {
    mobile?.reset()
    player = createRacer(2, true, autopilot ? new RivalController(2, false, track, forceShortcuts) : undefined)
    racers = [player]
    if (mode === 'race') {
      for (const [index, slot] of [0, 1, 3].entries()) {
        racers.push(createRacer(slot, false, new RivalController(index, true, track, forceShortcuts)))
      }
    }
    assignCars()
    ranks = rankRacers(racers)
    // Items need rivals to matter, so Time Trial stays a clean run against the clock.
    items = mode === 'race' && itemsParam ? new ItemSystem(Math.random, track) : null
    useItem = false
    active = false
    countdownElapsed = 0
    keys.clear()
    scene.resetCamera(player.car)
  }

  updateGarage()
  restart()
  setOverview(overview)
  overviewButton.addEventListener('click', () => setOverview(!overview))
  for (const entry of ['race', 'time-trial'] as const) {
    modeButtons[entry].addEventListener('click', () => {
      if (mode === entry) return
      mode = entry
      for (const [choice, button] of Object.entries(modeButtons)) {
        button.setAttribute('aria-pressed', String(mode === choice))
      }
      restart()
    })
  }

  window.addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.target instanceof HTMLSelectElement) return
    if (event.code === 'KeyT' || event.code === 'Backspace') {
      event.preventDefault()
      if (!event.repeat && active && !player.race.finished) {
        respawnRacer(player)
        ranks = rankRacers(racers)
      }
      return
    }
    if (!event.repeat) {
      const selected = /^Digit([1-4])$/.exec(event.code)
      if (selected) selectCar(Number(selected[1]) - 1)
      if (event.code === 'KeyC') selectCar((carIndex + 1) % cars.length)
      if (event.code === 'KeyR') restart()
    }
    if (itemKeys.has(event.code)) {
      if (event.code !== 'KeyE' && event.target instanceof HTMLButtonElement) return
      event.preventDefault()
      if (!event.repeat && active && !autopilot) useItem = true
      return
    }
    if (!drivingKeys.has(event.code)) return
    if (event.code === 'Space' && !active && event.target instanceof HTMLButtonElement) return
    event.preventDefault()
    mobile?.input.useKeyboard()
    keys.add(event.code)
  })
  window.addEventListener('keyup', event => keys.delete(event.code))
  window.addEventListener('blur', () => keys.clear())
  document.addEventListener('visibilitychange', () => { if (document.hidden) keys.clear() })
  element('restart').addEventListener('click', restart)
  element('race-again').addEventListener('click', restart)

  const countdown = () => mode === 'race' ? raceCountdown(countdownElapsed) : null
  const position = () => mode === 'race' ? ranks.indexOf(player) + 1 : null

  Object.defineProperty(window, '__RACER_STATE__', {
    enumerable: true,
    get: (): RacerState => Object.freeze({
      mobileAim: mobile?.input.aim ? Object.freeze({ ...mobile.input.aim }) : null,
      mobileSteer: mobile?.input.lastControls.steer ?? null, ...snapshot(player, items), trackId: definition.id, routeLength: track.length, distance: player.distance, scale: scene.scale, itemsEnabled: items !== null,
      pickups: items?.availableSpots().length ?? 0, bullets: items?.bullets.length ?? 0,
      hazards: Object.freeze(items?.hazards.map(({ kind, x, y }) => ({ kind, x, y })) ?? []), overview, mode, autopilot, playerSpeedScale,
      countdown: countdown(), position: position(),
      rivals: Object.freeze(racers.slice(1).map(racer => snapshot(racer, items))),
      standings: Object.freeze(mode === 'race' ? ranks.map(standing) : []),
    }),
  })

  const pressed = (...codes: string[]) => Number(codes.some(code => keys.has(code)))
  function step(keyboard: Controls) {
    const controls = mobile && !mobile.paused
      ? mobile.input.controls({ heading: player.car.heading, trackHeading: track.forwardHeading(player.car.position) },
        keyboard, keys.size > 0)
      : keyboard
    for (const { car } of racers) car.respawnBlink = Math.max(0, car.respawnBlink - stepSeconds)
    const wasActive = active
    if (mode === 'race') {
      countdownElapsed = Math.min(4 * COUNTDOWN_BEAT, countdownElapsed + stepSeconds)
      active = countdownElapsed >= 3 * COUNTDOWN_BEAT
    } else {
      active ||= autopilot || controls.throttle !== 0
    }
    if (active && !wasActive) mobile?.finishCalibration()
    if (!active) return

    const running = racers.filter(racer => !racer.race.finished)
    const traffic = running.map(racer => racer.car)
    const playerProgress = raceProgress(player, track.length)
    if (items) {
      for (const racer of running) {
        const item = items.itemOf(racer.car)
        if (!item) continue
        const wants = racer.controller
          ? shouldUseItem({ item, car: racer.car, traffic, heldTime: items.heldFor(racer.car),
            straight: item === 'nitro' && routeIsStraight(racer.distance, undefined, track) })
          : useItem
        if (wants) items.use(racer.car)
      }
      useItem = false
    }
    // AI drivers plan around dropped hazards and aim for pickups while empty-handed.
    const planSolids = items?.hazards.length ? [...solids, ...items.hazardSolids()] : solids
    const pickups = items?.availableSpots() ?? []
    // Plan from the same snapshot before moving any cars.
    const inputs = running.map(racer => racer.controller
      ? racer.controller.controls(racer.car, racer.distance, stepSeconds, planSolids, traffic,
        playerProgress - raceProgress(racer, track.length), items?.itemOf(racer.car) ? [] : pickups, racer.race.lap,
        racer === ranks[0] && ranks[1] ? raceProgress(racer, track.length) - raceProgress(ranks[1], track.length) : 0)
      : controls)
    const previous = traffic.map(car => ({ ...car.position }))
    running.forEach(({ car }, i) => car.step(stepSeconds, inputs[i], solids))
    resolveCarCollisions(traffic)
    items?.step(stepSeconds, traffic, solids)
    running.forEach((racer, i) => {
      const { car, race } = racer
      race.step(previous[i], car.position, stepSeconds * 1000)
      const projection = track.project(car.position)
      const { distance, error, edgeDistance } = projection
      if (!race.finished && racer.respawn.shouldRespawn(stepSeconds,
          Boolean(racer.controller) || controls.throttle !== 0, error)) {
        respawnRacer(racer)
      } else {
        trackEffects.step(car, previous[i], distance, error, edgeDistance)
        updateProgress(racer, projection)
      }
      if (race.finished) {
        car.velocity = { x: 0, y: 0 }
        car.drifting = false
        car.bump = 0
      }
    })
    for (const { car, effects } of racers) effects.step(car, stepSeconds)
    ranks = rankRacers(racers)

    if (player.race.bestLapMs !== bestLap) {
      bestLap = player.race.bestLapMs
      try { localStorage.setItem(recordKey, String(bestLap)) } catch { /* Keep the session record. */ }
    }
  }

  let previous = performance.now()
  let accumulator = 0
  function frame(now: number) {
    const dt = Math.min(0.1, Math.max(0, (now - previous) / 1000))
    previous = now
    if (!mobile?.paused) accumulator += dt
    const keyboard: Controls = {
      throttle: pressed('ArrowUp', 'KeyW') - pressed('ArrowDown', 'KeyS'),
      steer: pressed('ArrowRight', 'KeyD') - pressed('ArrowLeft', 'KeyA'),
      handbrake: Boolean(pressed('Space', 'ShiftLeft', 'ShiftRight')),
    }
    if (mobile && !mobile.paused && mobile.input.takeItem() && active && !autopilot) useItem = true
    while (accumulator >= stepSeconds) {
      step(keyboard)
      accumulator -= stepSeconds
    }
    scene.draw(racers, dt, overview, items)
    hud.draw(racers, ranks, countdown(), position(), items ? items.itemOf(player.car) : undefined)
    mobile?.draw(items?.itemOf(player.car) ?? null, player.race.finished)
    requestAnimationFrame(frame)
  }

  element('load').hidden = true
  requestAnimationFrame(frame)
}

start().catch(error => {
  element('load').textContent = `Could not load the circuit. ${error instanceof Error ? error.message : String(error)}`
  console.error(error)
})
