import { MobileInput, tiltLocks } from '../game/mobile-input'
import type { Sensitivity, Thumb } from '../game/mobile-input'
import { element } from './hud'
import { TiltSensor } from './tilt-sensor'
import './mobile.css'

export function touchEnabled(override: string | null) {
  if (override === '0' || override === '1') return override === '1'
  return matchMedia('(pointer: coarse) and (hover: none)').matches
}

function button(label: string, run?: () => void) {
  const el = document.createElement('button')
  el.type = 'button'
  el.textContent = label
  if (run) el.addEventListener('click', run)
  return el
}

function tiltSetting<Value extends string>(caption: string, storageKey: string, initial: Value,
  options: [Value, string][], apply: (value: Value) => void) {
  const label = document.createElement('label')
  label.textContent = caption + ' '
  const select = document.createElement('select')
  select.setAttribute('aria-label', caption)
  let selected = initial
  try {
    const saved = localStorage.getItem(storageKey)
    selected = options.find(([value]) => value === saved)?.[0] ?? initial
  } catch { /* Storage is optional in an embed. */ }
  apply(selected)
  for (const [value, text] of options)
    select.add(new Option(text, value, false, value === selected))
  select.onchange = () => {
    apply(select.value as Value)
    try { localStorage.setItem(storageKey, select.value) } catch { /* session only */ }
  }
  label.append(select)
  return label
}

export class MobileUI {
  readonly input = new MobileInput()
  private readonly root = document.createElement('div')
  private readonly panel = document.createElement('section')
  private readonly start = button('Tap to start')
  private readonly pause = button('Ⅱ', () => this.showMenu(true))
  private readonly menu = document.createElement('section')
  private readonly rotate = document.createElement('section')
  private readonly toast = document.createElement('output')
  private readonly arrows = document.createElement('div')
  private readonly item: HTMLButtonElement
  private started = false
  private portrait = false
  private menuOpen = false
  private readonly sensor: TiltSensor
  private readonly debug?: HTMLPreElement

  constructor(trackName: string, debugTilt: boolean) {
    this.sensor = new TiltSensor(this.input, message => {
      this.arrows.hidden = !this.input.fallback
      this.toast.hidden = message === null
      this.toast.textContent = message
    }, debugTilt)
    document.body.classList.add('mobile-race')
    const meta = document.querySelector('meta[name=viewport]')
    meta?.setAttribute('content', 'width=device-width, initial-scale=1, viewport-fit=cover')
    this.root.id = 'mobile-ui'
    this.root.addEventListener('contextmenu', e => e.preventDefault())
    const thumb = (key: Thumb, text: string) => {
      const el = button('')
      el.className = 'thumb ' + key
      el.setAttribute('aria-label', text)
      const face = document.createElement('span')
      face.textContent = text
      el.append(face)
      el.addEventListener('pointerdown', e => {
        if (this.paused) return
        e.preventDefault()
        el.setPointerCapture(e.pointerId)
        this.input.press(e.pointerId, key)
        el.classList.add('held')
      })
      const release = (e: PointerEvent) => {
        this.input.release(e.pointerId)
        el.classList.toggle('held', this.input.held(key))
      }
      for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const)
        el.addEventListener(event, release)
      return el
    }
    this.item = thumb('item', 'Item')
    this.item.firstElementChild!.prepend(element('item-icon'))
    this.arrows.className = 'steer-arrows'
    this.arrows.hidden = true
    this.arrows.append(thumb('left', '◀'), thumb('right', '▶'))
    this.pause.id = 'mobile-pause'
    this.pause.setAttribute('aria-label', 'Pause race')
    const name = document.createElement('h2')
    name.textContent = trackName
    const hint = document.createElement('p')
    hint.textContent = 'Tilt to steer · Hold gas to drive'
    this.panel.className = 'mobile-overlay'
    this.start.id = 'mobile-start'
    const begin = () => this.begin()
    this.start.addEventListener(window.PointerEvent ? 'pointerup' : 'touchend', begin)
    this.start.addEventListener('click', begin) // Keyboard and assistive activation.
    this.panel.append(name, hint, this.start)
    this.menu.className = 'mobile-overlay mobile-menu'
    this.menu.hidden = true
    const steering = tiltSetting('Tilt steering', 'racer_tilt_mode', this.input.mode,
      [['aim', 'Aim (default)'], ['classic', 'Classic']], value => { this.input.mode = value })
    const sensitivity = tiltSetting('Tilt sensitivity', 'racer_tilt_sensitivity', this.input.sensitivity,
      (Object.keys(tiltLocks) as Sensitivity[]).map(value => [value, value]),
      value => { this.input.sensitivity = value })
    const setup = document.createElement('details')
    setup.className = 'mobile-setup'
    const summary = document.createElement('summary')
    summary.textContent = 'Race setup'
    const garage = document.createElement('div')
    garage.append(element('track-picker'), element('mode-race').closest('.pit-section')!,
      element('car-select').closest('.pit-section')!, element('overview'))
    setup.append(summary, garage)
    if (document.fullscreenEnabled) {
      const fullscreen = button('Full screen', async () => {
        try {
          if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
          await screen.orientation?.lock?.('landscape')
        } catch { /* The rotate overlay also works in windowed and embedded contexts. */ }
      })
      garage.append(fullscreen)
    }
    this.menu.append(setup, steering, sensitivity, button('Re-centre tilt', () => {
      this.sensor.recenter()
      this.showMenu(false)
    }), button('Resume race', () => this.showMenu(false)))
    this.rotate.id = 'rotate-phone'
    this.rotate.className = 'mobile-overlay'
    const phone = document.createElement('i')
    phone.setAttribute('aria-hidden', 'true')
    const prompt = document.createElement('h2')
    prompt.textContent = 'Rotate your phone'
    this.rotate.append(phone, prompt)
    this.toast.className = 'mobile-toast'
    this.toast.hidden = true
    this.root.append(thumb('gas', 'Gas'), this.item, this.arrows, this.toast, this.pause,
      this.panel, this.menu, this.rotate)
    if (debugTilt) {
      this.debug = document.createElement('pre')
      this.debug.id = 'tilt-debug'
      this.root.append(this.debug)
    }
    document.body.append(element('map'), this.root)
    const resize = () => {
      const portrait = innerHeight > innerWidth
      if (this.portrait !== portrait) this.releaseAll()
      this.portrait = portrait
      this.rotate.hidden = !portrait
    }
    window.addEventListener('resize', resize)
    resize()
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.releaseAll() })
    window.addEventListener('blur', () => this.releaseAll())
  }

  get paused() { return !this.started || this.portrait || this.menuOpen || document.hidden }

  private releaseAll() {
    this.input.clear()
    this.root.querySelectorAll('.held').forEach(el => el.classList.remove('held'))
  }

  private showMenu(open: boolean) {
    this.releaseAll()
    this.menuOpen = open
    this.menu.hidden = !open
    if (open) (this.menu.lastElementChild as HTMLButtonElement).focus()
    else this.pause.focus()
  }

  private begin() {
    if (this.start.disabled) return
    this.start.disabled = true
    this.started = true
    this.panel.hidden = true
    this.sensor.start()
  }

  reset() {
    this.releaseAll()
    this.input.resetDriveSource()
    this.sensor.calibrating = true
  }

  finishCalibration() {
    this.sensor.calibrating = false
  }

  draw(item: string | null, finished: boolean) {
    this.item.classList.toggle('empty', !item)
    this.item.setAttribute('aria-label', item ? 'Use ' + item : 'Item slot empty')
    this.root.classList.toggle('finished', finished)
    if (this.debug) {
      const text = this.sensor.debugText()
      if (this.debug.textContent !== text) this.debug.textContent = text
    }
  }
}
