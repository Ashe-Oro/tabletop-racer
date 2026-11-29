import type { FlatAsset } from './assets'
import { makeCanvas } from './assets'

function paintSoap(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#4f8a82'
  ctx.beginPath()
  ctx.roundRect(1, 1, 98, 53, 17)
  ctx.fill()
  ctx.fillStyle = '#8fdcc4'
  ctx.beginPath()
  ctx.roundRect(3, 2, 94, 45, 15)
  ctx.fill()
  ctx.strokeStyle = '#bdf0d6'
  ctx.lineWidth = 3
  ctx.beginPath()
  ctx.roundRect(12, 9, 76, 30, 12)
  ctx.stroke()
  ctx.fillStyle = '#71b49f'
  ctx.fillRect(37, 22, 26, 4)
  ctx.fillRect(41, 29, 18, 2)
}

function paintDrain(ctx: CanvasRenderingContext2D) {
  for (const [radius, color, x, y] of [
    [64, '#41676d', 65, 65], [60, '#a8bdbc', 65, 64], [54, '#f0f5e2', 65, 61],
    [45, '#658386', 65, 65], [40, '#87a6a5', 64, 63],
  ] as const) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(x, y, radius, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = '#314b53'
  for (let i = 0; i < 8; i++) {
    const angle = i * Math.PI / 4
    ctx.beginPath()
    ctx.arc(65 + Math.cos(angle) * 27, 65 + Math.sin(angle) * 27, 6, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillRect(57, 62, 16, 5)
}

function paintSponge(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#786634'
  ctx.beginPath()
  ctx.roundRect(1, 1, 118, 73, 7)
  ctx.fill()
  ctx.fillStyle = '#496e52'
  ctx.fillRect(3, 56, 114, 16)
  ctx.fillStyle = '#edc45d'
  ctx.beginPath()
  ctx.roundRect(3, 2, 114, 62, 6)
  ctx.fill()
  for (let i = 0; i < 145; i++) {
    const x = 8 + (i * 83) % 102
    const y = 8 + (i * i * 31 + i * 7) % 50
    ctx.fillStyle = ['#d19b44', '#f7d878', '#ecc065'][i % 3]
    ctx.fillRect(x, y, i % 4 + 2, i % 3 + 1)
  }
}

function paintSoapDish(ctx: CanvasRenderingContext2D) {
  for (const [x, y, width, height, color] of [
    [1, 1, 133, 82, '#577879'], [3, 2, 129, 75, '#dfefdc'], [13, 11, 109, 55, '#a7c6b6'],
    [17, 14, 101, 47, '#c9e0cd'],
  ] as const) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, 15)
    ctx.fill()
  }
  ctx.fillStyle = '#afd0bd'
  for (let x = 27; x < 110; x += 12) ctx.fillRect(x, 22, 4, 30)
}

function paintToothbrush(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#416471'
  ctx.beginPath()
  ctx.roundRect(1, 11, 154, 21, 8)
  ctx.fill()
  ctx.fillStyle = '#695bb3'
  ctx.beginPath()
  ctx.roundRect(2, 12, 151, 17, 7)
  ctx.fill()
  ctx.fillStyle = '#a89cdb'
  ctx.fillRect(8, 15, 103, 4)
  ctx.fillStyle = '#594e98'
  for (let x = 15; x < 80; x += 7) ctx.fillRect(x, 20, 4, 5)
  ctx.fillStyle = '#719373'
  ctx.fillRect(118, 2, 35, 25)
  ctx.fillStyle = '#e7ecd6'
  for (let x = 120; x < 151; x += 5) ctx.fillRect(x, 2, 3, 24)
}

function paintScrew(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#5c6262'
  ctx.fillRect(1, 4, 9, 16)
  ctx.beginPath()
  ctx.moveTo(8, 7)
  ctx.lineTo(30, 7)
  ctx.lineTo(37, 12)
  ctx.lineTo(30, 18)
  ctx.lineTo(8, 18)
  ctx.fill()
  ctx.fillStyle = '#a6aca5'
  ctx.fillRect(2, 4, 4, 15)
  ctx.fillRect(10, 9, 21, 3)
  for (let x = 12; x < 31; x += 5) {
    ctx.fillStyle = '#474e50'
    ctx.fillRect(x, 13, 4, 5)
    ctx.fillStyle = '#c1c3ac'
    ctx.fillRect(x + 3, 8, 2, 7)
  }
}

function wrenchShape(ctx: CanvasRenderingContext2D, x: number, y: number, color: string) {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(x, y)
  for (const [dx, dy] of [[63, 2], [73, -11], [86, -20], [101, -23], [115, -14], [99, -5],
    [99, 5], [115, 14], [101, 23], [86, 20], [73, 11], [63, 8], [-24, 10], [-37, 19],
    [-50, 16], [-55, 7], [-55, -5], [-48, -15], [-36, -16], [-24, -7]]) {
    ctx.lineTo(x + dx, y + dy)
  }
  ctx.closePath()
  ctx.fill()
}

function paintWrench(ctx: CanvasRenderingContext2D) {
  wrenchShape(ctx, 57, 26, '#494c48')
  wrenchShape(ctx, 57, 23, '#9fa29a')
  ctx.fillStyle = '#d3d1b9'
  ctx.fillRect(39, 18, 85, 3)
  ctx.fillStyle = '#654d3d'
  ctx.fillRect(43, 24, 72, 3)
  ctx.beginPath()
  ctx.arc(16, 25, 6, 0, Math.PI * 2)
  ctx.fill()
}

function paintTray(ctx: CanvasRenderingContext2D) {
  for (const [x, y, width, height, color] of [
    [1, 1, 158, 100, '#403c35'], [3, 3, 154, 91, '#bc683c'], [13, 13, 134, 70, '#d88c54'],
    [16, 16, 128, 63, '#6c4834'],
  ] as const) {
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.roundRect(x, y, width, height, 6)
    ctx.fill()
  }
  for (let i = 0; i < 7; i++) {
    ctx.save()
    ctx.translate(29 + i * 15, 23 + i * 17 % 30)
    ctx.rotate(i * 2)
    ctx.scale(0.75, 0.75)
    paintScrew(ctx)
    ctx.restore()
  }
}

function paintSawdust(ctx: CanvasRenderingContext2D) {
  for (let i = 0; i < 145; i++) {
    const angle = i * 2.39996
    const radius = Math.sqrt(i / 145) * 44
    ctx.fillStyle = ['#d7a168a8', '#e8b982d0', '#ac79519e', '#ecd2a78a'][i % 4]
    ctx.fillRect(47 + Math.cos(angle) * radius, 38 + Math.sin(angle) * radius * 0.8, 2 + i % 7, 1 + i % 3)
  }
}

type PropDrawing = readonly [number, number, (ctx: CanvasRenderingContext2D) => void]

const artwork = {
  soap: [100, 55, paintSoap], drain: [130, 130, paintDrain], sponge: [120, 75, paintSponge],
  soap_dish: [135, 84, paintSoapDish], toothbrush: [156, 34, paintToothbrush], screw: [38, 24, paintScrew],
  wrench: [175, 50, paintWrench], screw_tray: [160, 102, paintTray], sawdust: [96, 76, paintSawdust],
} satisfies Record<string, PropDrawing>

export function hasPropArt(id: string): id is keyof typeof artwork {
  return Object.hasOwn(artwork, id)
}

export function drawProp(id: string): FlatAsset | undefined {
  if (!hasPropArt(id)) return
  const [width, height, paint] = artwork[id]
  const { canvas, ctx } = makeCanvas(width, height)
  paint(ctx)
  return { type: 'sprite', source: id, width, height, alphaBounds: [1, 1, width - 1, height - 1], image: canvas }
}
