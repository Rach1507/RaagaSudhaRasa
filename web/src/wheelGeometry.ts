// Geometry shared by the Cytoscape graph (node placement) and the chakra wheel
// layer drawn beneath it — both must agree on where wedge n is, or melakartas
// drift out of their chakra. All values are Cytoscape model coordinates.
export const WHEEL_CENTER = { x: 0, y: 0 }
export const WEDGE_INNER_RADIUS = 380
export const WEDGE_OUTER_RADIUS = 660
export const MELAKARTA_RING_RADIUS = 520
export const CHAKRA_COUNT = 12
export const MELAKARTAS_PER_CHAKRA = 6

// Chakra 1 sits at 12 o'clock and numbering runs clockwise (screen y grows downward).
const START_ANGLE = -Math.PI / 2

export function wedgeStartAngle(chakraNumber: number): number {
  return START_ANGLE + ((chakraNumber - 1) / CHAKRA_COUNT) * 2 * Math.PI
}

export function wedgeMidAngle(chakraNumber: number): number {
  return wedgeStartAngle(chakraNumber) + Math.PI / CHAKRA_COUNT
}

// Melakarta k (1..72) sits at the centre of its 1/72 slice, so 6 of them fill a wedge evenly.
export function melakartaAngle(melakartaNumber: number): number {
  return START_ANGLE + ((melakartaNumber - 0.5) / (CHAKRA_COUNT * MELAKARTAS_PER_CHAKRA)) * 2 * Math.PI
}

export function polar(angle: number, radius: number, center = WHEEL_CENTER): { x: number; y: number } {
  return { x: center.x + radius * Math.cos(angle), y: center.y + radius * Math.sin(angle) }
}

// Inverse: which wedge (1..12) contains a model point inside the annulus, or undefined.
export function wedgeAt(point: { x: number; y: number }): number | undefined {
  const dx = point.x - WHEEL_CENTER.x
  const dy = point.y - WHEEL_CENTER.y
  const radius = Math.hypot(dx, dy)
  if (radius < WEDGE_INNER_RADIUS || radius > WEDGE_OUTER_RADIUS) return undefined
  let turns = (Math.atan2(dy, dx) - START_ANGLE) / (2 * Math.PI)
  turns = ((turns % 1) + 1) % 1
  return Math.floor(turns * CHAKRA_COUNT) + 1
}

// Janyas fan outward from their melakarta in concentric arcs. Each arc holds as
// many as fit at LABEL_SPACING along a ±FAN_HALF_ANGLE sector; overflow moves to
// the next arc out. Returns the slot for janya `index` of `count` siblings.
const FAN_HALF_ANGLE = Math.PI / 6
const FAN_FIRST_OFFSET = 70
const FAN_RING_STEP = 62
const LABEL_SPACING = 64

export function janyaFanSlot(parentAngle: number, index: number): { angle: number; radius: number } {
  let remaining = index
  let ring = 0
  for (;;) {
    const radius = MELAKARTA_RING_RADIUS + FAN_FIRST_OFFSET + ring * FAN_RING_STEP
    const capacity = Math.max(1, Math.floor((radius * 2 * FAN_HALF_ANGLE) / LABEL_SPACING))
    if (remaining < capacity) {
      // Centre the arc's occupants on the spoke rather than filling from one edge.
      const step = (2 * FAN_HALF_ANGLE) / capacity
      const angle = parentAngle - FAN_HALF_ANGLE + step * (remaining + 0.5)
      return { angle, radius }
    }
    remaining -= capacity
    ring++
  }
}
