import { type Centre, type KolamData, type Point, type Stroke } from './geometry'

// A six-fold kolam built from geometry rather than traced from a photo
// (option "geometry-mandala"). Exact rotational symmetry: one arm is designed
// in polar coordinates and copied around the circle, so every arm's tip lands
// on a sector centre (−90° + k·60°) and the melakarta node sits inside its loop.
// Output uses the same 1000-wide box and stroke format as the traced kolams.
export interface MandalaOptions {
  arms?: number
  innerRadius?: number // the ring around the centre node
  spokeFrom?: number
  spokeTo?: number
  loopBase?: number // where the tip loop starts along the arm
  loopTip?: number // the outer point of the loop
  loopWidth?: number
  bridgeRadius?: number // arcs between arms
  pulliRadius?: number
}

const BOX = 1000
const CENTRE: Centre = { x: BOX / 2, y: BOX / 2 }

const polar = (r: number, angle: number): Point => [CENTRE.x + r * Math.cos(angle), CENTRE.y + r * Math.sin(angle)]
const deg = (d: number) => (d * Math.PI) / 180

function arc(r: number, fromDeg: number, toDeg: number, steps = 24): Stroke {
  return Array.from({ length: steps + 1 }, (_, i) => polar(r, deg(fromDeg + ((toDeg - fromDeg) * i) / steps)))
}

// Teardrop loop with its point outward: base at `base`, tip at `tip`.
function loop(angle: number, base: number, tip: number, width: number, steps = 48): Stroke {
  const length = tip - base
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const points: Stroke = []
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 2 * Math.PI
    const u = base + (length * (1 + Math.cos(t))) / 2 // radial: base → tip → base
    const v = width * Math.sin(t) * Math.pow((1 + Math.cos(t)) / 2, 0.35) // tangent: rounded base, pointed tip
    points.push([CENTRE.x + u * cos - v * sin, CENTRE.y + u * sin + v * cos])
  }
  return points
}

export function geometricMandala(options: MandalaOptions = {}): KolamData {
  const { arms = 6, innerRadius = 105, spokeFrom = 105, spokeTo = 330, loopBase = 320, loopTip = 500, loopWidth = 70, bridgeRadius = 255, pulliRadius = 215 } = options
  const step = 360 / arms
  const strokes: Stroke[] = []
  const dots: [number, number, number][] = []

  strokes.push(arc(innerRadius, 0, 360, 72))
  for (let k = 0; k < arms; k++) {
    const a = -90 + k * step
    strokes.push([polar(spokeFrom, deg(a)), polar(spokeTo, deg(a))])
    strokes.push(loop(deg(a), loopBase, loopTip, loopWidth))
    // Between two arms: a short arc and a pulli, the classic kolam filler.
    const mid = a + step / 2
    strokes.push(arc(bridgeRadius, mid - step * 0.3, mid + step * 0.3, 20))
    const [px, py] = polar(pulliRadius, deg(mid))
    dots.push([px, py, 7])
  }
  return { w: BOX, h: BOX, strokes, dots }
}

export const GEOMETRIC_PINWHEEL = geometricMandala()
