import type { Point } from './geometry'
import type { TrackPoint } from './track-data'

function spline(corners: readonly TrackPoint[], i: number, t: number): Point {
  const vertex = (offset: number) => corners[(i + offset + corners.length) % corners.length]
  const sample = (axis: keyof Point) => {
    const [a, b, c, d] = [-1, 0, 1, 2].map(offset => vertex(offset)[axis])
    return (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t
      + (-a + 3 * b - 3 * c + d) * t * t * t) / 2
  }
  return { x: sample('x'), y: sample('y') }
}

const SUBDIVISIONS = 36

export function sampleCenterline(corners: TrackPoint[], halfWidth: number) {
  return corners.flatMap((corner, i) => {
    const from = corner.halfWidth ?? halfWidth
    const to = corners[(i + 1) % corners.length].halfWidth ?? halfWidth
    return Array.from({ length: SUBDIVISIONS }, (_, j) => {
      const t = j / SUBDIVISIONS
      return { ...spline(corners, i, t), halfWidth: from + (to - from) * t }
    })
  })
}
