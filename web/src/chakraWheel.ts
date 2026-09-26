import type cytoscape from 'cytoscape'
import rough from 'roughjs'
import { CHAKRA_NAMES, generateMelakartas } from '../../shared/melakarta'
import { displaySwara } from '../../shared/swaras'
import { collapseChakra } from './graph'
import { jitter } from './handmade'
import {
  CHAKRA_COUNT,
  MELAKARTAS_PER_CHAKRA,
  polar,
  WEDGE_INNER_RADIUS,
  WEDGE_OUTER_RADIUS,
  wedgeAt,
  wedgeMidAngle,
  wedgeStartAngle,
} from './wheelGeometry'

// The 12 chakras drawn as a hand-sketched mandala under the Cytoscape canvas.
// It is a grouping, not a set of nodes: nothing here is selectable as a raga.
// The SVG lives in model coordinates and is kept in step with the graph's
// pan/zoom by one CSS transform, so it costs nothing per frame.
export interface ChakraRenderer {
  mount(cy: cytoscape.Core, container: HTMLElement): void
  destroy(): void
}

const SVG_NS = 'http://www.w3.org/2000/svg'
const WASHES = ['#F6D9B8', '#FBE7CD'] as const
const INK = '#8A6E58'

function annulusSector(chakraNumber: number): string {
  const a0 = wedgeStartAngle(chakraNumber)
  const a1 = wedgeStartAngle(chakraNumber + 1)
  const o0 = polar(a0, WEDGE_OUTER_RADIUS)
  const o1 = polar(a1, WEDGE_OUTER_RADIUS)
  const i0 = polar(a0, WEDGE_INNER_RADIUS)
  const i1 = polar(a1, WEDGE_INNER_RADIUS)
  return [
    `M ${o0.x} ${o0.y}`,
    `A ${WEDGE_OUTER_RADIUS} ${WEDGE_OUTER_RADIUS} 0 0 1 ${o1.x} ${o1.y}`,
    `L ${i1.x} ${i1.y}`,
    `A ${WEDGE_INNER_RADIUS} ${WEDGE_INNER_RADIUS} 0 0 0 ${i0.x} ${i0.y}`,
    'Z',
  ].join(' ')
}

// Arc for the name to sit on, just outside the wedge. Drawn clockwise on the
// top half and counter-clockwise on the bottom so the lettering never hangs upside down.
function labelArc(chakraNumber: number, radius: number): string {
  const mid = wedgeMidAngle(chakraNumber)
  const half = Math.PI / CHAKRA_COUNT - 0.03
  const bottomHalf = Math.sin(mid) > 0
  const [from, to] = bottomHalf ? [mid + half, mid - half] : [mid - half, mid + half]
  const p0 = polar(from, radius)
  const p1 = polar(to, radius)
  return `M ${p0.x} ${p0.y} A ${radius} ${radius} 0 0 ${bottomHalf ? 0 : 1} ${p1.x} ${p1.y}`
}

function chakraSwaraGlyph(chakraNumber: number): string {
  const first = generateMelakartas()[(chakraNumber - 1) * MELAKARTAS_PER_CHAKRA]
  return `${displaySwara(first.swaras.R)} ${displaySwara(first.swaras.G)} · ${displaySwara(first.swaras.M)}`
}

function el<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  return node
}

export function createChakraWheel(): ChakraRenderer {
  let svg: SVGSVGElement | undefined
  let group: SVGGElement | undefined
  let cyRef: cytoscape.Core | undefined
  const sync = () => {
    if (!cyRef || !group || !svg) return
    const pan = cyRef.pan()
    const zoom = cyRef.zoom()
    group.setAttribute('transform', `translate(${pan.x} ${pan.y}) scale(${zoom})`)
    // Wedges are for orientation; once you're in among the janyas they recede.
    svg.style.opacity = String(Math.min(1, Math.max(0.12, 1 - (zoom - 1.3) / 1.2)))
  }

  return {
    mount(cy, container) {
      cyRef = cy
      svg = el('svg', { width: '100%', height: '100%' })
      svg.style.cssText = 'position: absolute; inset: 0; pointer-events: none; overflow: visible;'
      group = el('g', {})
      svg.appendChild(group)
      container.appendChild(svg)

      const rc = rough.svg(svg)
      for (let n = 1; n <= CHAKRA_COUNT; n++) {
        const seed = `wedge-${n}`
        const wedge = rc.path(annulusSector(n), {
          stroke: INK,
          strokeWidth: 1.1 + jitter(seed, 'stroke', 0.3),
          roughness: 1.6,
          bowing: 1.5,
          fill: WASHES[n % 2],
          fillStyle: 'solid',
          seed: Math.floor(Math.abs(jitter(seed, 'seed', 1)) * 1e6),
        })
        wedge.style.opacity = '0.55'
        group.appendChild(wedge)

        // Name along the rim, sketchy tilt via a tiny per-wedge dy wobble.
        const arcId = `chakra-arc-${n}`
        const defs = el('defs', {})
        defs.appendChild(el('path', { id: arcId, d: labelArc(n, WEDGE_OUTER_RADIUS + 26) }))
        group.appendChild(defs)
        const text = el('text', { fill: INK, 'font-family': 'Caveat, cursive', 'font-size': 30, 'font-weight': 700 })
        const textPath = el('textPath', { href: `#${arcId}`, startOffset: '50%', 'text-anchor': 'middle' })
        textPath.textContent = `${n} · ${CHAKRA_NAMES[n - 1]}`
        text.appendChild(textPath)
        group.appendChild(text)

        // The wedge's shared swaras, small, near the hub — what actually makes it a chakra.
        const glyphPos = polar(wedgeMidAngle(n), WEDGE_INNER_RADIUS + 28)
        const glyph = el('text', {
          x: glyphPos.x,
          y: glyphPos.y,
          fill: INK,
          'font-family': 'Patrick Hand, cursive',
          'font-size': 15,
          'text-anchor': 'middle',
          'dominant-baseline': 'middle',
          transform: `rotate(${jitter(seed, 'tilt', 6).toFixed(1)} ${glyphPos.x} ${glyphPos.y})`,
        })
        glyph.textContent = chakraSwaraGlyph(n)
        group.appendChild(glyph)
      }

      // Hub doodle: a loose double circle, like the one on the chakra icon.
      const hub = rc.circle(0, 0, WEDGE_INNER_RADIUS * 0.5, { stroke: INK, roughness: 2.5, strokeWidth: 1.2, seed: 11 })
      hub.style.opacity = '0.35'
      group.appendChild(hub)

      cy.on('pan zoom viewport', sync)
      cy.on('resize', sync)
      sync()
    },
    destroy() {
      cyRef?.off('pan zoom viewport resize', sync)
      svg?.remove()
      svg = group = cyRef = undefined
    },
  }
}

// Tap on a wedge (reported by the graph as a background tap): collapse the
// wedge if any of its melakartas are open, otherwise glide the view to it.
export function handleWedgeTap(cy: cytoscape.Core, modelPoint: { x: number; y: number }): void {
  const chakraNumber = wedgeAt(modelPoint)
  if (!chakraNumber) return
  const melakartas = cy.nodes(`[chakraNumber = ${chakraNumber}][kind = "melakarta"]`)
  if (collapseChakra(cy, chakraNumber)) return
  // Centre on the wedge at a reading zoom; fitting 6 tiny nodes alone would zoom in absurdly.
  cy.animate({ center: { eles: melakartas }, zoom: 1.4, duration: 450, easing: 'ease-in-out-cubic' })
}
