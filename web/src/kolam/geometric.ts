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

// Coordinates are rounded to 0.1 like the traced kolams, which also keeps
// cos/sin noise (−1e-30) from leaking outside the box.
const round1 = (n: number) => Math.round(n * 10) / 10
const polar = (r: number, angle: number): Point => [round1(CENTRE.x + r * Math.cos(angle)), round1(CENTRE.y + r * Math.sin(angle))]
const deg = (d: number) => (d * Math.PI) / 180

function arc(r: number, fromDeg: number, toDeg: number, steps = 24): Stroke {
  return Array.from({ length: steps + 1 }, (_, i) => polar(r, deg(fromDeg + ((toDeg - fromDeg) * i) / steps)))
}

// A closed loop along one radius: base at `base`, tip at `tip`. The two pinch
// factors shape its ends: `basePinch` narrows it towards the centre and
// `tipPinch` towards the outside. The pinwheel's arms keep a round tip
// (0.35, 0); a lotus petal pinches both ends (0.6, 0.35) and is widest in
// the middle, so neighbouring petals clear each other near their bases.
function loop(angle: number, base: number, tip: number, width: number, steps = 48, basePinch = 0.35, tipPinch = 0): Stroke {
  const length = tip - base
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const points: Stroke = []
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * 2 * Math.PI
    const u = base + (length * (1 + Math.cos(t))) / 2 // radial: base → tip → base
    const v = width * Math.sin(t) * Math.pow((1 + Math.cos(t)) / 2, basePinch) * Math.pow((1 - Math.cos(t)) / 2, tipPinch) // tangent offset
    points.push([round1(CENTRE.x + u * cos - v * sin), round1(CENTRE.y + u * sin + v * cos)])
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

// The Home lotus built from geometry (option "geometry-mandala" on Home):
// twelve petals, one per chakra, each centred on its sector (−90° + k·30°) so
// a tap on a petal hits the right chakra, with a shorter petal nested inside
// each (on the same axis, so both tint together); a plain ring at the centre
// holds the Listen pad; and a pulli sits between each pair of petals.
export interface LotusOptions {
  petals?: number
  innerRadius?: number // the ring around the centre pad
  outerBase?: number
  outerTip?: number
  outerWidth?: number
  innerBase?: number
  innerTip?: number
  innerWidth?: number
  pulliRadius?: number
}

export function geometricLotus(options: LotusOptions = {}): KolamData {
  const { petals = 12, innerRadius = 118, outerBase = 225, outerTip = 485, outerWidth = 90, innerBase = 135, innerTip = 330, innerWidth = 54, pulliRadius = 440 } = options
  const step = 360 / petals
  const strokes: Stroke[] = []
  const dots: [number, number, number][] = []
  const BASE_PINCH = 0.6
  const TIP_PINCH = 0.35

  strokes.push(arc(innerRadius, 0, 360, 96))
  for (let k = 0; k < petals; k++) {
    const a = -90 + k * step
    strokes.push(loop(deg(a), outerBase, outerTip, outerWidth, 64, BASE_PINCH, TIP_PINCH))
    strokes.push(loop(deg(a), innerBase, innerTip, innerWidth, 48, BASE_PINCH, TIP_PINCH))
    const [px, py] = polar(pulliRadius, deg(a + step / 2))
    dots.push([px, py, 6])
  }
  return { w: BOX, h: BOX, strokes, dots }
}

export const GEOMETRIC_LOTUS = geometricLotus()
