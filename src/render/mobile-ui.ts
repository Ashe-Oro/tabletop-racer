import { landscapeRoll, MobileInput, tiltLocks } from '../game/mobile-input'
import type { Sensitivity, Thumb } from '../game/mobile-input'
import { element } from './hud'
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

export class MobileUI {
  readonly input = new MobileInput()
  private readonly root = document.createElement('div')
  private readonly panel = document.createElement('section')
  private readonly start = button('Tap to start', () => this.begin())
  private readonly pause = button('Ⅱ', () => this.showMenu(true))
  private readonly menu = document.createElement('section')
  private readonly rotate = document.createElement('section')
  private readonly toast = document.createElement('output')
  private readonly arrows = document.createElement('div')
  private readonly item: HTMLButtonElement
  private started = false
  private portrait = false
  private hasRoll = false
  private menuOpen = false
  private lastAngle?: number

  constructor(trackName: string) {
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
    this.panel.append(name, hint, this.start)
    this.menu.className = 'mobile-overlay'
    this.menu.hidden = true
    const label = document.createElement('label')
    label.textContent = 'Tilt sensitivity '
    const select = document.createElement('select')
    select.setAttribute('aria-label', 'Tilt sensitivity')
    try {
      const saved = localStorage.getItem('racer_tilt_sensitivity')
      if (saved && Object.hasOwn(tiltLocks, saved)) this.input.sensitivity = saved as Sensitivity
    } catch { /* Storage is optional in an embed. */ }
    for (const key of Object.keys(tiltLocks))
      select.add(new Option(key, key, false, key === this.input.sensitivity))
    select.onchange = () => {
      this.input.sensitivity = select.value as Sensitivity
      try { localStorage.setItem('racer_tilt_sensitivity', select.value) } catch { /* session only */ }
    }
    label.append(select)
    const setup = document.createElement('details')
    setup.className = 'mobile-setup'
    const summary = document.createElement('summary')
    summary.textContent = 'Race setup'
    const garage = document.createElement('div')
    garage.append(element('track-picker'), element('mode-race').closest('.pit-section')!,
      element('car-select').closest('.pit-section')!, element('overview'))
    setup.append(summary, garage)
    this.menu.append(setup, label, button('Re-centre tilt', () => {
      this.input.center()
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
    document.body.append(element('map'), this.root)
    const resize = () => {
      const portrait = innerHeight > innerWidth
      if (this.portrait !== portrait) this.releaseAll()
      this.portrait = portrait
      this.rotate.hidden = !portrait
    }
    window.addEventListener('resize', resize)
    resize()
    document.addEventListener('visibilitychange', () => this.releaseAll())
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

  private async fullscreen() {
    try { if (document.fullscreenEnabled) await document.documentElement.requestFullscreen?.() } catch { /* Embed policy or iOS. */ }
    const orientation = screen.orientation as ScreenOrientation & { lock?(mode: string): Promise<void> }
    try { await orientation?.lock?.('landscape') } catch { /* The rotate overlay handles this. */ }
  }

  private async begin() {
    if (this.start.disabled) return
    this.start.disabled = true
    const sensor = window.DeviceOrientationEvent as typeof DeviceOrientationEvent &
      { requestPermission?: () => Promise<string> } | undefined
    // Request permission directly in the tap, before fullscreen can consume activation.
    let permission: Promise<string> | undefined
    try { permission = sensor?.requestPermission?.() } catch { permission = Promise.resolve('denied') }
    void this.fullscreen()
    const granted = !permission || await permission.catch(() => 'denied') === 'granted'
    if (granted) {
      window.addEventListener('deviceorientation', e => {
        const angle = screen.orientation?.angle ?? (window as Window & { orientation?: number }).orientation ?? 0
        const roll = landscapeRoll(angle, e.beta, e.gamma)
        if (roll === null || !Number.isFinite(roll)) return
        this.input.roll = roll
        if (!this.hasRoll || angle !== this.lastAngle) this.input.center()
        this.hasRoll = true
        this.lastAngle = angle
      })
    }
    const fallback = () => {
      if (this.hasRoll) return
      this.input.fallback = true
      this.arrows.hidden = false
      this.toast.textContent = 'Tilt unavailable: use the arrows'
      this.toast.hidden = false
      setTimeout(() => { this.toast.hidden = true }, 2600)
    }
    if (granted) setTimeout(fallback, 1000)
    else fallback()
    this.started = true
    this.panel.hidden = true
  }

  reset() { this.releaseAll(); this.input.resetDriveSource(); this.input.center() }

  draw(item: string | null, finished: boolean) {
    this.item.classList.toggle('empty', !item)
    this.item.setAttribute('aria-label', item ? 'Use ' + item : 'Item slot empty')
    this.root.classList.toggle('finished', finished)
  }
}
