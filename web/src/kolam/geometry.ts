// Pure geometry for a traced kolam (see design_handoff_kolam_home/README.md,
// "The kolam renderer"). No DOM here so the sector hit-test, the stroke→sector
// assignment and the drawing schedule can be unit-tested.
export type Point = [number, number]
export type Stroke = Point[]

export interface KolamData {
  w: number
  h: number
  strokes: Stroke[]
  dots: [number, number, number][]
}

export const SECTORS = 12
const SECTOR_RAD = (2 * Math.PI) / SECTORS

export interface Centre {
  x: number
  y: number
}

// The ink centre: middle of the bounding box of every stroke point.
export function inkCentre(strokes: Stroke[]): Centre {
  let x0 = Infinity
  let x1 = -Infinity
  let y0 = Infinity
  let y1 = -Infinity
  for (const stroke of strokes)
    for (const [x, y] of stroke) {
      if (x < x0) x0 = x
      if (x > x1) x1 = x
      if (y < y0) y0 = y
      if (y > y1) y1 = y
    }
  return { x: (x0 + x1) / 2, y: (y0 + y1) / 2 }
}

export function strokeLength(stroke: Stroke): number {
  let length = 0
  for (let i = 1; i < stroke.length; i++) length += Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1])
  return length
}

// Angle of the stroke's middle point around the centre, in radians (0 = east).
export function strokeMidAngle(stroke: Stroke, centre: Centre): number {
  const mid = stroke[Math.floor(stroke.length / 2)]
  return Math.atan2(mid[1] - centre.y, mid[0] - centre.x)
}

// Sector i is the 30° wedge centred on −90° + i·30° (Indu at the top, clockwise).
export function sectorOfAngle(angle: number): number {
  return ((Math.round((angle + Math.PI / 2) / SECTOR_RAD) % SECTORS) + SECTORS) % SECTORS
}

export const sectorAngle = (sector: number): number => -Math.PI / 2 + sector * SECTOR_RAD

// Which sector a click lands in, or null outside the kolam's radius.
export function hitSector(point: Centre, centre: Centre, radius: number): number | null {
  const dx = point.x - centre.x
  const dy = point.y - centre.y
  if (Math.hypot(dx, dy) > radius) return null
  return sectorOfAngle(Math.atan2(dy, dx))
}

export function strokeSectors(strokes: Stroke[], centre: Centre): number[] {
  return strokes.map((stroke) => sectorOfAngle(strokeMidAngle(stroke, centre)))
}

// The tip of each petal: the point farthest from the centre inside each
// sector. Their mean is where the centre pad goes (the ink bounding box is
// skewed by stray marks at the top of the trace — README known issue).
export function petalTips(strokes: Stroke[], centre: Centre): Centre[] {
  const tips: (Centre & { d: number })[] = Array.from({ length: SECTORS }, () => ({ x: centre.x, y: centre.y, d: -1 }))
  for (const stroke of strokes)
    for (const [x, y] of stroke) {
      const d = Math.hypot(x - centre.x, y - centre.y)
      const sector = sectorOfAngle(Math.atan2(y - centre.y, x - centre.x))
      if (d > tips[sector].d) tips[sector] = { x, y, d }
    }
  return tips.map(({ x, y }) => ({ x, y }))
}

// The centre of the mandala's inner circle: the petal bases, i.e. the point
// closest to the centre in each sector (short strokes are stray marks and are
// ignored). Iterated a few times since sectors depend on the centre itself.
// This is where the eye reads the middle, unlike the ink bounding box or the
// petal tips, both skewed by uneven petals and stray marks (README known issue).
export function innerRingCentre(strokes: Stroke[], minStrokeLength = 150, iterations = 5): Centre {
  const long = strokes.filter((s) => strokeLength(s) > minStrokeLength)
  if (long.length === 0) return inkCentre(strokes)
  let centre = inkCentre(long)
  for (let n = 0; n < iterations; n++) {
    const nearest: (Centre & { d: number })[] = Array.from({ length: SECTORS }, () => ({ x: centre.x, y: centre.y, d: Infinity }))
    for (const stroke of long)
      for (const [x, y] of stroke) {
        const d = Math.hypot(x - centre.x, y - centre.y)
        const sector = sectorOfAngle(Math.atan2(y - centre.y, x - centre.x))
        if (d < nearest[sector].d) nearest[sector] = { x, y, d }
      }
    centre = meanPoint(nearest.filter((p) => Number.isFinite(p.d)))
  }
  return centre
}

export function meanPoint(points: Centre[]): Centre {
  const n = Math.max(1, points.length)
  return { x: points.reduce((s, p) => s + p.x, 0) / n, y: points.reduce((s, p) => s + p.y, 0) / n }
}

export interface ScheduledStroke {
  index: number
  stroke: Stroke
  sector: number
  length: number
  start: number
  duration: number
}

export interface Schedule {
  strokes: ScheduledStroke[]
  end: number
}

export const FIRST_STROKE_AT = 0.3
export const TOTAL_DRAW_SECONDS = 2.4
export const MIN_STROKE_SECONDS = 0.08

// Strokes sorted by angle, dealt round-robin to `lanes` chalk points. Each
// lane draws in sequence; speed is set so the whole drawing takes ≈ 2.4 s
// whatever the trace's complexity.
export function scheduleStrokes(strokes: Stroke[], centre: Centre, lanes = 3, speedFactor = 1): Schedule {
  const ordered = strokes
    .map((stroke, index) => ({ stroke, index, angle: strokeMidAngle(stroke, centre), length: strokeLength(stroke), sector: sectorOfAngle(strokeMidAngle(stroke, centre)) }))
    .sort((a, b) => a.angle - b.angle)
  const total = ordered.reduce((sum, o) => sum + o.length, 0)
  const speed = (total / Math.max(1, lanes) / TOTAL_DRAW_SECONDS) * speedFactor
  const laneTime = new Array<number>(Math.max(1, lanes)).fill(FIRST_STROKE_AT / speedFactor)
  const scheduled = ordered.map((o, n) => {
    const lane = n % laneTime.length
    const start = laneTime[lane]
    const duration = Math.max(MIN_STROKE_SECONDS / speedFactor, o.length / speed)
    laneTime[lane] += duration
    return { index: o.index, stroke: o.stroke, sector: o.sector, length: o.length, start, duration }
  })
  return { strokes: scheduled, end: Math.max(...laneTime) }
}

export interface Fit {
  scale: number
  toX: (x: number) => number
  toY: (y: number) => number
}

// Scale the 1000-wide box to `size` and land the ink centre on the layout centre.
export function fitKolam(data: KolamData, size: number, layoutCentre: Centre, centre = inkCentre(data.strokes)): Fit {
  const scale = size / Math.max(1000, data.h)
  const ox = layoutCentre.x - centre.x * scale
  const oy = layoutCentre.y - centre.y * scale
  return { scale, toX: (x) => ox + x * scale, toY: (y) => oy + y * scale }
}
