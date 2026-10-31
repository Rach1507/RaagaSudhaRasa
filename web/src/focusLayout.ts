// Ring geometry for the focus graph. Pure so it can be unit-tested; the
// numbers follow the handoff's layout rules that fixed the overlaps: the
// outer ring must clear a label margin on the left and bottom and the
// search/trail column top-left.
export interface Stage {
  w: number
  h: number
  panelOpen: boolean
  // chakra view: radius the six melakartas sit on (the pinwheel's arms)
  chakraRing?: number
}

export interface RingGeometry {
  cx: number
  cy: number
  scale: number
  r1: number
  r2: number
  r3: number
  small: boolean
}

export const PANEL_WIDTH = 360

export function ringGeometry({ w, h, panelOpen }: Stage): RingGeometry {
  const stageW = panelOpen ? w - PANEL_WIDTH : w
  const cx = stageW / 2
  const cy = h / 2 + 24
  const fit = Math.min(cx - 110, h - cy - 44, cy - 60, (cx - 20) / Math.SQRT2 + 40)
  const scale = Math.max(0.6, Math.min(1, fit / 300))
  const r1 = Math.max(110, 140 * scale)
  const r2 = Math.min(fit, Math.max(r1 + 95, 240 * scale))
  const r3 = r2 + Math.max(50, 60 * scale)
  return { cx, cy, scale, r1, r2, r3, small: scale < 0.8 }
}

export function polar(cx: number, cy: number, r: number, deg: number): { x: number; y: number } {
  const a = (deg * Math.PI) / 180
  return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) }
}

// Ring 1 fills the circle evenly from the top.
export function ring1Angle(index: number, count: number): number {
  return -90 + index * (360 / Math.max(count, 1))
}

// Ring 2 faces away from the panel when it is open (the left/lower-left
// sector), otherwise spreads evenly.
export function ring2Angle(index: number, count: number, panelOpen: boolean): number {
  if (!panelOpen) return -60 + index * (360 / Math.max(count, 3))
  if (count === 1) return 180
  if (count === 2) return 150 + index * 60
  return 110 + index * (140 / (count - 1))
}

// Home ring: 12 chakras, clamped so big blobs stay inside the stage.
export function homeRadius(geometry: RingGeometry, h: number): number {
  return Math.max(170, Math.min(Math.max(215, geometry.r2), h - geometry.cy - 60, geometry.cx - 70))
}

// Where a radial label sits relative to its node, expressed as Cytoscape
// text alignment. Left-side labels that would run off the stage drop below.
export function labelAlign(deg: number, x: number, labelWidth: number): { halign: 'left' | 'center' | 'right'; valign: 'top' | 'center' | 'bottom' } {
  const c = Math.cos((deg * Math.PI) / 180)
  if (c < -0.25) return x - labelWidth < 12 ? { halign: 'center', valign: 'bottom' } : { halign: 'left', valign: 'center' }
  if (c > 0.25) return { halign: 'right', valign: 'center' }
  return { halign: 'center', valign: Math.sin((deg * Math.PI) / 180) < 0 ? 'top' : 'bottom' }
}

export const estimateLabelWidth = (text: string, fontSize: number) => text.length * fontSize * 0.58
