import rough from 'roughjs'

interface SketchOptions {
  color?: string
  roughness?: number
  strokeWidth?: number
  bowing?: number
  inset?: number
}

// Draws a hand-sketched rectangle into a canvas layered over `el`, sized to its
// current box. One rough.js draw per call — call after the element is in the
// DOM (so its size is known), once per render pass.
export function sketchBorder(el: HTMLElement, { color = '#5B4636', roughness = 2, strokeWidth = 1.5, bowing = 1, inset = 2 }: SketchOptions = {}): void {
  const width = el.offsetWidth
  const height = el.offsetHeight
  if (width === 0 || height === 0) return

  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  canvas.style.position = 'absolute'
  canvas.style.inset = '0'
  canvas.style.pointerEvents = 'none'

  rough.canvas(canvas).rectangle(inset, inset, width - inset * 2, height - inset * 2, { stroke: color, roughness, strokeWidth, bowing })

  if (getComputedStyle(el).position === 'static') el.style.position = 'relative'
  el.appendChild(canvas)
}
