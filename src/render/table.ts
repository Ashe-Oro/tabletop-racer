import type { Point } from '../game/geometry'
import type { GameTrack } from '../game/track'
import { groundUrl, loadManifest } from './asset-source'
import { makeCanvas } from './assets'
import { SQUASH } from './stack'
import type { GroundKey, SurfaceStyle, Theme } from './theme'

export const EDGE = 80

function grain(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}

function grassTile() {
  const { canvas, ctx } = makeCanvas(112, 96)
  const rand = grain(7)
  ctx.fillStyle = '#557849'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < 620; i++) {
    const x = Math.floor(rand() * canvas.width)
    const y = Math.floor(rand() * canvas.height)
    ctx.fillStyle = i % 4 === 0 ? '#779153' : i % 2 ? '#466943' : '#5c814d'
    ctx.fillRect(x, y, 1 + i % 4, 1 + i % 3)
  }
  return canvas
}

function tableclothTile() {
  const cell = 56
  const { canvas, ctx } = makeCanvas(cell * 2, cell * 2)
  const rand = grain(11)
  ctx.fillStyle = '#f2d8ad'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.fillStyle = '#b95147'
  ctx.fillRect(0, 0, cell, cell)
  ctx.fillRect(cell, cell, cell, cell)
  for (let y = 1; y < canvas.height; y += 3) {
    ctx.fillStyle = '#6e362118'
    ctx.fillRect(0, y, canvas.width, 1)
  }
  for (let x = 1; x < canvas.width; x += 3) {
    ctx.fillStyle = '#fff1d226'
    ctx.fillRect(x, 0, 1, canvas.height)
  }
  for (let i = 0; i < 300; i++) {
    ctx.fillStyle = i % 2 ? '#ffeac829' : '#6a3e2520'
    ctx.fillRect(Math.floor(rand() * canvas.width), Math.floor(rand() * canvas.height), 2, 1)
  }
  return canvas
}

function woodTile() {
  const { canvas, ctx } = makeCanvas(216, 96)
  const rand = grain(24)
  ctx.fillStyle = '#bd8950'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  for (let i = 0; i < 520; i++) {
    ctx.fillStyle = i % 3 ? '#7e502528' : '#f2b97038'
    ctx.fillRect(Math.floor(rand() * canvas.width), Math.floor(rand() * canvas.height), 2 + i % 18, 1)
  }
  return canvas
}

function routeMarks(track: GameTrack) {
  const scuffs = new Path2D()
  const crumbs = new Path2D()
  const arrows = new Path2D()
  const rand = grain(31)
  for (let distance = 90; distance < track.length - 90; distance += 32) {
    const { x, y, forward } = track.sampleRoute(distance)
    const side = (rand() - 0.5) * 62
    const trailX = Math.round(x - forward.y * side)
    const trailY = Math.round(y + forward.x * side)
    for (let j = 0; j < 5; j++) {
      const fx = Math.round(trailX + (rand() - 0.5) * 20)
      const fy = Math.round(trailY + (rand() - 0.5) * 16)
      const flecks = j % 2 ? crumbs : scuffs
      flecks.rect(fx, fy, 2 + j % 3, 2)
    }
    if (distance % 192 !== 90 || distance < 155) continue
    const arrowPoint = (dx: number, dy: number) => [
      x + dx * forward.x - dy * forward.y, y + dx * forward.y + dy * forward.x,
    ] as const
    for (const dx of [-13, 3]) {
      arrows.moveTo(...arrowPoint(dx, -11))
      arrows.lineTo(...arrowPoint(dx + 11, 0))
      arrows.lineTo(...arrowPoint(dx, 11))
    }
  }
  const forks = new Path2D()
  for (const cut of track.shortcuts) {
    const main = track.sampleRoute(cut.start)
    const forward = cut.segments[0].forward
    const side = Math.sign(main.forward.x * forward.y - main.forward.y * forward.x)
    const approach = track.sampleRoute(cut.start - 116, side * (main.halfWidth - 24))
    const entry = cut.sample(48 / cut.length, side * (cut.data.halfWidth - 24))
    for (const p of [approach, entry]) {
      const corner = (along: number, lane: number) => [
        p.x + along * forward.x - lane * forward.y,
        p.y + along * forward.y + lane * forward.x,
      ] as const
      forks.moveTo(...corner(-7, -15))
      forks.lineTo(...corner(6, 0))
      forks.lineTo(...corner(-7, 15))
    }
  }
  return { scuffs, crumbs, arrows, forks }
}

function boardTile(color: string, shade: string, highlight: string, planks: boolean) {
  const { canvas, ctx } = makeCanvas(384, 192)
  ctx.fillStyle = color
  ctx.fillRect(0, 0, 384, 192)
  const rand = grain(250)
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = i % 4 ? shade : highlight
    ctx.fillRect(Math.floor(rand() * 384), Math.floor(rand() * 192), 2 + i % 22, 1)
  }
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 384, 3)
  if (planks) {
    ctx.fillRect(0, 95, 384, 2)
    ctx.fillRect(177, 0, 4, 95)
    ctx.fillRect(274, 96, 4, 96)
  }
  return canvas
}

function ceramicTile() {
  const { canvas, ctx } = makeCanvas(384, 384)
  ctx.fillStyle = '#7ca6a0'
  ctx.fillRect(0, 0, 384, 384)
  const rand = grain(65)
  for (const [x, y, shade] of [[0, 0, '#a9ccc0'], [192, 0, '#acd0c7'], [0, 192, '#a1c5bc'],
    [192, 192, '#afd1c4']] as const) {
    ctx.fillStyle = shade
    ctx.fillRect(x + 3, y + 3, 186, 186)
    ctx.strokeStyle = '#cbe2ce'
    ctx.strokeRect(x + 4.5, y + 4.5, 183, 183)
    ctx.strokeStyle = '#8bb5ab'
    ctx.strokeRect(x + 7.5, y + 7.5, 178, 178)
    for (let i = 0; i < 85; i++) {
      ctx.fillStyle = i % 2 ? '#e3edcc48' : '#78aaa737'
      ctx.fillRect(x + 9 + Math.floor(rand() * 171), y + 9 + Math.floor(rand() * 171), 3, 1)
    }
  }
  return canvas
}

function bathMatTile() {
  const { canvas, ctx } = makeCanvas(128, 128)
  ctx.fillStyle = '#4e7e88'
  ctx.fillRect(0, 0, 128, 128)
  ctx.fillStyle = '#71a0a1'
  ctx.fillRect(0, 6, 128, 16)
  ctx.fillStyle = '#649192'
  ctx.fillRect(0, 23, 128, 12)
  ctx.fillRect(0, 105, 128, 16)
  const rand = grain(23)
  for (let i = 0; i < 1300; i++) {
    ctx.fillStyle = i % 2 ? '#b2c5ac3b' : '#2047583b'
    ctx.fillRect(Math.floor(rand() * 128), Math.floor(rand() * 128), 2, 1)
  }
  return canvas
}

type Textures = Partial<Record<GroundKey, HTMLCanvasElement>>

async function loadTexture(url: string | undefined, fallback: () => HTMLCanvasElement) {
  if (!url) return fallback()
  const image = new Image()
  image.src = url
  return image.decode().then(() => image, fallback)
}

function squashTile(source: HTMLImageElement | HTMLCanvasElement) {
  const { width, height } = source
  const tileHeight = Math.round(height * SQUASH)
  const { canvas, ctx } = makeCanvas(width, tileHeight)
  // Bake the nearest-neighbor squash once so pattern rows stay on the pixel grid at integer zoom.
  ctx.drawImage(source, 0, 0, width, tileHeight)
  return canvas
}

export async function loadTable(track: GameTrack, theme: Theme) {
  const surface = theme.surfaces[track.definition.surface]
  const manifest = await loadManifest() as { ground?: Partial<Record<GroundKey, string>> }
  const fallback = {
    wood: woodTile, tablecloth: tableclothTile, grass: grassTile,
    workbench: () => boardTile('#956d4e', '#60422d2d', '#e0a47742', true),
    room: () => boardTile('#785240', '#4c352a51', '#926c4548', true),
    shop: () => boardTile('#43494a', '#272f3248', '#74827e40', false),
    bath: () => boardTile('#5b818b', '#42647144', '#87bbc230', false),
    tile: ceramicTile, bathMat: bathMatTile,
  }
  const keys: GroundKey[] = [surface.ground, surface.surround]
  if (track.definition.surface === 'tablecloth') keys.push('tablecloth')
  if (track.definition.surface === 'tile') keys.push('bathMat')
  const textures = Object.fromEntries(await Promise.all(keys.map(async key => {
    const filename = manifest.ground?.[key]
    const url = filename ? groundUrl(filename) : undefined
    return [key, squashTile(await loadTexture(url, fallback[key]))]
  }))) as Textures
  return new Table(track, surface, textures)
}

function polygon(points: readonly Point[]) {
  const path = new Path2D()
  path.moveTo(points[0].x, points[0].y)
  for (const point of points.slice(1)) path.lineTo(point.x, point.y)
  path.closePath()
  return path
}

function courseOutline(track: GameTrack, widthOffset: number) {
  const edges = [1, -1].map(side => track.route.map(({ x, y, forward, halfWidth }) => ({
    x: x - (halfWidth + widthOffset) * forward.y * side,
    y: y + (halfWidth + widthOffset) * forward.x * side,
  })))
  const area = (points: Point[]) => points.reduce((sum, p, i) => {
    const q = points[(i + 1) % points.length]
    return sum + p.x * q.y - p.y * q.x
  }, 0)
  edges.sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)))
  if (area(edges[0]) < 0) edges[0].reverse()
  if (area(edges[1]) > 0) edges[1].reverse()
  const path = polygon(edges[0])
  path.addPath(polygon(edges[1]))
  // Same winding as the outer road edge unions the round-ended segments at the fork.
  for (const cut of track.shortcuts) {
    const r = cut.data.halfWidth + widthOffset
    for (const { point, length, forward } of cut.segments) {
      const angle = Math.atan2(forward.y, forward.x)
      path.moveTo(point.x - forward.y * r, point.y + forward.x * r)
      path.arc(point.x, point.y, r, angle + Math.PI / 2, angle + 3 * Math.PI / 2)
      path.arc(point.x + length * forward.x, point.y + length * forward.y, r,
        angle - Math.PI / 2, angle + Math.PI / 2)
      path.closePath()
    }
  }
  return path
}

function laneStrip(track: GameTrack, distance: number, length: number, lane: number, halfWidth: number) {
  const sections = Math.ceil(length / 18)
  const edges = [lane - halfWidth, lane + halfWidth].map(offset =>
    Array.from({ length: sections + 1 }, (_, i) =>
      track.sampleRoute(distance + i / sections * length, offset)))
  return polygon([...edges[0], ...edges[1].reverse()])
}

type SurfaceMark = { path: Path2D; fill: string; edge: string; decoration?: Path2D; ink?: string }

function spillMark(polygon: readonly Point[], milk: boolean): SurfaceMark {
  // Let a thin irregular lip follow the physical spill, including the bends in the soap ribbon.
  const rand = grain(71)
  const points = polygon.flatMap((a, i) => {
    const b = polygon[(i + 1) % polygon.length]
    const dx = b.x - a.x, dy = b.y - a.y
    const length = Math.hypot(dx, dy)
    const steps = Math.max(1, Math.round(length / 54))
    return Array.from({ length: steps }, (_, j) => {
      const ripple = j ? (rand() - 0.45) * 11 : 0
      return { x: a.x + dx * j / steps - dy / (length || 1) * ripple,
        y: a.y + dy * j / steps + dx / (length || 1) * ripple }
    })
  })
  const path = new Path2D()
  const decoration = new Path2D()
  for (let i = 0; i < points.length; i++) {
    const point = points[i]
    const previous = points[(i + points.length - 1) % points.length]
    const next = points[(i + 1) % points.length]
    const ax = point.x * 0.78 + previous.x * 0.22
    const ay = point.y * 0.78 + previous.y * 0.22
    const bx = point.x * 0.78 + next.x * 0.22
    const by = point.y * 0.78 + next.y * 0.22
    if (i === 0) path.moveTo(ax, ay)
    else path.lineTo(ax, ay)
    path.quadraticCurveTo(point.x, point.y, bx, by)
    if (i % 3 === 1) {
      const x = (ax + bx + point.x) / 3
      const y = (ay + by + point.y) / 3
      decoration.moveTo(x - 5, y + 4)
      decoration.quadraticCurveTo(x, y + 6, x + 9, y + 5)
    }
  }
  path.closePath()
  return {
    path, decoration, fill: milk ? '#f4f0e6ef' : '#a8e4f0c9',
    edge: milk ? '#c9c2b4' : '#4a5058', ink: milk ? '#fffff0' : '#b5e3d6',
  }
}

function surfaceMarks(track: GameTrack) {
  const result: SurfaceMark[] = []
  for (const gimmick of track.definition.gimmicks ?? []) {
    if (gimmick.type === 'slick') {
      result.push(spillMark(gimmick.polygon, track.definition.surface === 'wood'))
    } else if (gimmick.type === 'boost' || gimmick.type === 'jump' || gimmick.type === 'narrow') {
      const narrow = gimmick.type === 'narrow'
      const jump = gimmick.type === 'jump'
      const start = (narrow ? gimmick.from : gimmick.at) * track.length
      const length = narrow ? (gimmick.to - gimmick.from) * track.length : gimmick.length
      const lane = narrow ? 0 : gimmick.lane ?? 0
      const halfWidth = gimmick.halfWidth ?? track.sampleRoute(start).halfWidth
      const bathCurb = narrow && track.definition.surface === 'tile'
      const spacing = bathCurb ? 44 : narrow ? 10 : jump ? 24 : 42
      const decoration = new Path2D()
      for (let offset = spacing / 2; offset < length; offset += spacing) {
        if (narrow) {
          const tick = Math.round(offset / spacing - 0.5)
          for (const side of [-1, 1]) {
            const a = track.sampleRoute(start + offset, side * (halfWidth - 3))
            const b = track.sampleRoute(start + offset, side * (halfWidth - (tick % 5 ? 12 : 24)))
            decoration.moveTo(a.x, a.y)
            decoration.lineTo(b.x, b.y)
          }
        } else {
          const a = track.sampleRoute(start + offset - 8, lane - halfWidth + 8)
          const b = track.sampleRoute(start + offset + 8, lane)
          const c = track.sampleRoute(start + offset - 8, lane + halfWidth - 8)
          decoration.moveTo(a.x, a.y)
          decoration.lineTo(b.x, b.y)
          decoration.lineTo(c.x, c.y)
        }
      }
      result.push({
        path: laneStrip(track, start, length, lane, halfWidth),
        fill: bathCurb ? '#bbcec2' : narrow ? '#d6a55e' : jump ? '#7caaa1' : '#597c63',
        edge: bathCurb ? '#598480' : narrow ? '#875f36' : jump ? '#426c70' : '#3f5846',
        decoration, ink: bathCurb ? '#f4f0e6' : narrow ? '#775839' : jump ? '#bde3cc' : '#f0c53a',
      })
    }
  }
  return result
}

export class Table {
  private readonly marks
  private readonly outline
  private readonly shoulder
  private readonly gimmicks
  private readonly gap?: { left: number; right: number }
  private readonly patterns: Partial<Record<GroundKey, CanvasPattern | null>> = {}

  constructor(private readonly track: GameTrack, private readonly surface: SurfaceStyle,
    private readonly textures: Textures) {
    this.marks = routeMarks(track)
    this.outline = courseOutline(track, 0)
    this.shoulder = courseOutline(track, 8)
    this.gimmicks = surfaceMarks(track)
    if (track.definition.surface === 'workbench') {
      const spans = (track.definition.gimmicks ?? []).flatMap(gimmick => {
        if (gimmick.type !== 'narrow') return []
        const { x: a } = track.sampleRoute(track.length * gimmick.from)
        const { x: b } = track.sampleRoute(track.length * gimmick.to)
        return [{ left: Math.min(a, b) + 20, right: Math.max(a, b) - 20 }]
      })
      if (spans.length > 0) {
        const left = Math.max(...spans.map(span => span.left))
        const right = Math.min(...spans.map(span => span.right))
        if (right > left) this.gap = { left, right }
      }
    }
  }

  private pattern(ctx: CanvasRenderingContext2D, key: GroundKey, fallback: string) {
    const texture = this.textures[key]
    if (this.patterns[key] === undefined && texture) {
      this.patterns[key] = ctx.createPattern(texture, 'repeat')
    }
    return this.patterns[key] ?? fallback
  }

  draw(ctx: CanvasRenderingContext2D, left: number, top: number, scale: number, width: number, height: number) {
    ctx.save()
    ctx.imageSmoothingEnabled = false
    const panorama = scale < 1
    // Align the base and props to whole screen pixels at normal gameplay zoom.
    left = panorama ? left : Math.round(left)
    top = panorama ? top : Math.round(top)
    ctx.translate(left, top)
    ctx.scale(scale, scale)
    ctx.fillStyle = this.pattern(ctx, this.surface.surround, '#557849')
    ctx.fillRect(-left / scale, -top / scale, width / scale, height / scale)

    const table = this.track.definition.table
    const depth = table.height * SQUASH
    if (this.gap) {
      this.drawBoard(ctx, 0, this.gap.left, depth)
      this.drawBoard(ctx, this.gap.right, table.width - this.gap.right, depth)
    } else {
      this.drawBoard(ctx, 0, table.width, depth)
    }

    if (this.track.definition.surface === 'tablecloth') this.drawCloth(ctx, table.width, depth)
    if (this.track.definition.surface === 'tile') this.drawBathMat(ctx, table.width, depth)
    this.drawCues(ctx)
    ctx.restore()
  }

  private drawBoard(ctx: CanvasRenderingContext2D, left: number, width: number, depth: number) {
    ctx.fillStyle = '#30291e55'
    ctx.fillRect(left + 12, 11, width + 8, depth + 27)
    ctx.fillStyle = this.surface.edge
    ctx.fillRect(left - 4, -3, width + 8, depth + 27)
    ctx.fillStyle = this.surface.border
    ctx.fillRect(left - 2, 0, width + 4, depth + 20)
    ctx.fillStyle = this.pattern(ctx, this.surface.ground, this.surface.border)
    ctx.fillRect(left, 0, width, depth)
    ctx.strokeStyle = '#f5e4b08c'
    ctx.lineWidth = 2
    ctx.strokeRect(left + 2, 2, width - 4, depth - 4)
    ctx.strokeStyle = this.surface.edge
    ctx.lineWidth = 1
    ctx.strokeRect(left + 7, 7, width - 14, depth - 14)
  }

  private drawCloth(ctx: CanvasRenderingContext2D, width: number, depth: number) {
    const cloth = { x: Math.round(width * 0.36), y: Math.round(depth * 0.08),
      width: Math.round(width * 0.57), height: Math.round(depth * 0.84) }
    ctx.save()
    ctx.translate(cloth.x, cloth.y)
    ctx.fillStyle = '#6b3a2a55'
    ctx.fillRect(6, 6, cloth.width + 2, cloth.height + 3)
    ctx.fillStyle = '#9d4138'
    ctx.fillRect(0, 0, cloth.width, cloth.height)
    ctx.fillStyle = this.pattern(ctx, 'tablecloth', '#b95147')
    ctx.fillRect(8, 8, cloth.width - 16, cloth.height - 16)
    ctx.strokeStyle = '#fae3be'
    ctx.lineWidth = 2
    ctx.setLineDash([6, 6])
    ctx.strokeRect(4, 4, cloth.width - 8, cloth.height - 8)
    ctx.restore()
  }

  private drawBathMat(ctx: CanvasRenderingContext2D, width: number, depth: number) {
    const start = this.track.gates[0]
    const mat = { x: Math.round(start.x - width * 0.21), y: Math.round(start.y * SQUASH - depth * 0.043),
      width: Math.round(width * 0.38), height: Math.round(depth * 0.12) }
    ctx.save()
    ctx.translate(mat.x, mat.y)
    ctx.fillStyle = '#32525477'
    ctx.beginPath()
    ctx.roundRect(4, 5, mat.width, mat.height, 14)
    ctx.fill()
    ctx.fillStyle = this.pattern(ctx, 'bathMat', '#4e7e88')
    ctx.beginPath()
    ctx.roundRect(0, 0, mat.width, mat.height, 14)
    ctx.fill()
    ctx.strokeStyle = '#9bb9ad'
    ctx.lineWidth = 3
    ctx.setLineDash([6, 6])
    ctx.beginPath()
    ctx.roundRect(7, 7, mat.width - 14, mat.height - 14, 10)
    ctx.stroke()
    ctx.restore()
  }

  private drawCues(ctx: CanvasRenderingContext2D) {
    ctx.save()
    ctx.scale(1, SQUASH)
    ctx.fillStyle = this.surface.curb
    ctx.globalAlpha = 0.64
    ctx.fill(this.shoulder)
    ctx.globalAlpha = 1
    ctx.fillStyle = this.surface.raceway
    ctx.fill(this.outline)
    for (const mark of this.gimmicks) {
      ctx.fillStyle = mark.fill
      ctx.fill(mark.path)
      ctx.strokeStyle = mark.edge
      ctx.lineWidth = 3
      ctx.stroke(mark.path)
      if (mark.decoration && mark.ink) {
        ctx.strokeStyle = mark.ink
        ctx.lineWidth = 4
        ctx.stroke(mark.decoration)
      }
    }
    ctx.fillStyle = '#66372029'
    ctx.fill(this.marks.scuffs)
    ctx.fillStyle = '#fff0c768'
    ctx.fill(this.marks.crumbs)
    ctx.lineWidth = 6
    ctx.lineJoin = 'miter'
    ctx.strokeStyle = this.surface.cueShade + '85'
    ctx.save()
    ctx.translate(0, 1)
    ctx.stroke(this.marks.arrows)
    ctx.restore()
    ctx.lineWidth = 4
    ctx.strokeStyle = this.surface.cue + 'd8'
    ctx.stroke(this.marks.arrows)

    ctx.lineWidth = 9
    ctx.strokeStyle = '#1a1210'
    ctx.stroke(this.marks.forks)
    ctx.lineWidth = 5
    ctx.strokeStyle = '#f4f0e6'
    ctx.stroke(this.marks.forks)

    const start = this.track.gates[0]
    ctx.translate(start.x, start.y)
    ctx.rotate(Math.atan2(start.forward.y, start.forward.x))
    const square = 14
    const rows = Math.floor(this.track.route[0].halfWidth * 2 / square)
    ctx.fillStyle = '#5c3a286f'
    ctx.fillRect(-23, -rows * square / 2 - 2, 46, rows * square + 4)
    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillStyle = (row + col) % 2 ? '#59433a' : '#fae2b6'
        ctx.fillRect((col - 1.5) * square, (row - rows / 2) * square, square, square)
      }
    }
    ctx.restore()
  }
}
