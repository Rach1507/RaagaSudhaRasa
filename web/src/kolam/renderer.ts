import { COLOR } from '../tokens'
import { type Centre, fitKolam, inkCentre, innerRingCentre, type KolamData, rotateStrokes, scheduleStrokes, SECTORS } from './geometry'

// Draws a traced kolam into an SVG as chalk on a cream ground, animated the
// way the handoff prototype does it: every stroke is a dust halo plus a chalk
// line revealed by a dash-offset animation (pathLength=1), a dust dot rides
// along the longer strokes, and the pulli pop in after the last stroke.
export interface KolamRenderOptions {
  size: number
  centre: Centre // where the ink centre lands, in the SVG's coordinate space
  selected?: number | null
  run?: number // bump to replay: every animated element is recreated
  lanes?: number
  speed?: number // 1 = the handoff's 2.4 s drawing; 0 = no animation
  dust?: boolean
  grain?: boolean
  strokeColor?: string
  selectedColor?: string
  minStrokeWidth?: number
  sectors?: number // 12 for the lotus, 6 for the pinwheel
  rotation?: number // degrees, to put a design's arms on the sector centres
  haloOpacity?: number
  smooth?: boolean // Catmull-Rom curves through the points instead of straight segments (polished look)
  strokeWidth?: number // fixed width in px; overrides the scale-based chalk width
}

export interface KolamRenderResult {
  end: number // seconds until the last stroke lands
  scale: number
  inkCentre: Centre
  padCentre: Centre // centre of the inner petal ring, mapped to SVG space
  radius: number // size / 2
}

const SVG_NS = 'http://www.w3.org/2000/svg'
const round = (n: number) => Math.round(n * 10) / 10

// Path data: straight segments, or a Catmull-Rom spline converted to cubic
// Béziers so a traced polyline reads as one clean curve.
function pathData(points: [number, number][], smooth: boolean): string {
  if (points.length < 3 || !smooth) return points.map(([x, y], i) => `${i ? 'L' : 'M'}${round(x)} ${round(y)}`).join(' ')
  const closed = Math.hypot(points[0][0] - points[points.length - 1][0], points[0][1] - points[points.length - 1][1]) < 1e-6
  const pts = closed ? points.slice(0, -1) : points
  const at = (i: number) => (closed ? pts[(i + pts.length) % pts.length] : pts[Math.max(0, Math.min(pts.length - 1, i))])
  let d = `M${round(pts[0][0])} ${round(pts[0][1])}`
  const last = closed ? pts.length : pts.length - 1
  for (let i = 0; i < last; i++) {
    const p0 = at(i - 1)
    const p1 = at(i)
    const p2 = at(i + 1)
    const p3 = at(i + 2)
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6]
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6]
    d += ` C${round(c1[0])} ${round(c1[1])} ${round(c2[0])} ${round(c2[1])} ${round(p2[0])} ${round(p2[1])}`
  }
  return closed ? `${d} Z` : d
}

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number> = {}): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value))
  return node
}

export function renderKolam(svg: SVGSVGElement, data: KolamData, options: KolamRenderOptions): KolamRenderResult {
  const { size, centre, selected = null, run = 0, lanes = 3, speed = 1, dust = true, grain = true, strokeColor = COLOR.chalk, selectedColor = COLOR.selected, minStrokeWidth = 1.8, sectors = SECTORS, rotation = 0, haloOpacity = 0.13, smooth = false, strokeWidth } = options
  const rawInk = inkCentre(data.strokes)
  const strokes = rotateStrokes(data.strokes, rotation, rawInk)
  const ink = inkCentre(strokes)
  const fit = fitKolam(data, size, centre, ink)
  const animate = speed > 0
  const schedule = scheduleStrokes(strokes, ink, lanes, animate ? speed : 1, sectors)
  const bw = strokeWidth ?? Math.max(minStrokeWidth, 3.2 * fit.scale)
  const seconds = (t: number) => `${t.toFixed(2)}s`

  svg.replaceChildren()
  const filterId = `chalk-grain-${run}-${Math.round(size)}`
  if (grain) {
    const defs = el('defs')
    const filter = el('filter', { id: filterId, x: '-5%', y: '-5%', width: '110%', height: '110%' })
    filter.appendChild(el('feTurbulence', { type: 'fractalNoise', baseFrequency: 0.05, numOctaves: 2, seed: 7, result: 'warp' }))
    filter.appendChild(el('feDisplacementMap', { in: 'SourceGraphic', in2: 'warp', scale: 1.6, xChannelSelector: 'R', yChannelSelector: 'G', result: 'w' }))
    filter.appendChild(el('feTurbulence', { type: 'fractalNoise', baseFrequency: 1.3, numOctaves: 3, seed: 3, result: 'g' }))
    filter.appendChild(el('feColorMatrix', { in: 'g', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 2.4 -0.45', result: 'ga' }))
    filter.appendChild(el('feComposite', { in: 'w', in2: 'ga', operator: 'in' }))
    defs.appendChild(filter)
    svg.appendChild(defs)
  }

  const inkGroup = el('g', { 'data-role': 'ink' })
  if (grain) inkGroup.style.filter = `url(#${filterId})`
  const movers = el('g', { 'data-role': 'dust' })

  for (const s of schedule.strokes) {
    const d = pathData(s.stroke.map(([x, y]) => [fit.toX(x), fit.toY(y)]), smooth)
    const animation = animate ? `kdraw ${seconds(s.duration)} linear ${seconds(s.start)} both` : 'none'
    const base = { d, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', pathLength: 1, 'stroke-dasharray': 1, 'stroke-dashoffset': animate ? 1 : 0 }
    const halo = el('path', { ...base, stroke: COLOR.dust, 'stroke-width': bw * 2.6, opacity: haloOpacity })
    halo.style.animation = animation
    if (haloOpacity === 0) halo.style.display = 'none'
    const chalk = el('path', { ...base, stroke: s.sector === selected ? selectedColor : strokeColor, 'stroke-width': bw, opacity: 0.92, 'data-sector': s.sector, 'data-role': 'chalk' })
    chalk.style.animation = animation
    inkGroup.append(halo, chalk)
    if (dust && animate && s.length > 40) {
      const mover = el('circle', { r: bw * 1.3, fill: COLOR.trail, opacity: 0 })
      mover.style.offsetPath = `path("${d}")`
      mover.style.animation = `travel ${seconds(s.duration)} linear ${seconds(s.start)} both`
      movers.appendChild(mover)
    }
  }

  data.dots.forEach(([x, y, r], i) => {
    const dot = el('circle', { cx: round(fit.toX(x)), cy: round(fit.toY(y)), r: Math.max(2.2, r * fit.scale * 0.9), fill: strokeColor, opacity: 0.92 })
    if (animate) {
      dot.style.transformBox = 'fill-box'
      dot.style.transformOrigin = 'center'
      dot.style.animation = `kpop 0.35s ease-out ${seconds(schedule.end + 0.1 + i * 0.03)} both`
    }
    inkGroup.appendChild(dot)
  })

  svg.append(inkGroup, movers)
  const padModel = innerRingCentre(strokes, 150, 5, sectors)
  return { end: animate ? schedule.end : 0, scale: fit.scale, inkCentre: centre, padCentre: { x: fit.toX(padModel.x), y: fit.toY(padModel.y) }, radius: size / 2 }
}

// Recolour the strokes of one sector without replaying the drawing.
export function tintSector(svg: SVGSVGElement, selected: number | null, strokeColor = COLOR.chalk, selectedColor = COLOR.selected): void {
  svg.querySelectorAll<SVGPathElement>('path[data-role="chalk"]').forEach((path) => {
    path.setAttribute('stroke', Number(path.dataset.sector) === selected ? selectedColor : strokeColor)
  })
}
