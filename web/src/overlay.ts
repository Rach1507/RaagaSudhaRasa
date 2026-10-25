import rough from 'roughjs'
import { chakraId, type FocusView } from '../../shared/focusModel'
import { CHAKRA_NAMES, generateMelakartas } from '../../shared/melakarta'
import { displaySwara } from '../../shared/swaras'
import type { FocusRender } from './focusGraph'
import { polar } from './focusLayout'
import { jitter } from './handmade'
import { COLOR, FONT, SHADOW } from './tokens'

// Everything on the stage that is not a node: the sketched rings under the
// graph and the caption pills over it. Coordinates are screen pixels because
// the Cytoscape viewport is locked (see focusGraph.ts).
export interface OverlayOptions {
  onFocus: (id: string) => void
  onOpenPanel: () => void
}

const SVG_NS = 'http://www.w3.org/2000/svg'
const RING_INK = COLOR.neutral300
const MUTED = COLOR.neutral600

const PILL_BASE = `position: absolute; transform: translate(-50%, -50%); padding: 5px 12px; border-radius: 999px; font-family: ${FONT.body}; font-size: 12px; white-space: nowrap; pointer-events: auto;`

function pill(text: string, x: number, y: number, seed: string, extra: string, onClick?: () => void): HTMLElement {
  const el = document.createElement('div')
  el.textContent = text
  el.style.cssText = `${PILL_BASE} left: ${x}px; top: ${y}px; transform: translate(-50%, -50%) rotate(${jitter(seed, 'tilt', 3).toFixed(1)}deg); ${extra}`
  if (onClick) {
    el.style.cursor = 'pointer'
    el.addEventListener('click', onClick)
  }
  return el
}

function chakraSwaras(chakraNumber: number): string {
  const first = generateMelakartas()[(chakraNumber - 1) * 6].swaras
  return `${displaySwara(first.R)} ${displaySwara(first.G)} · ${displaySwara(first.M)}`
}

export function createOverlay(ringsHost: HTMLElement, captionsHost: HTMLElement, options: OverlayOptions) {
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.style.cssText = 'position: absolute; inset: 0; width: 100%; height: 100%; pointer-events: none; overflow: visible;'
  ringsHost.appendChild(svg)
  const rc = rough.svg(svg)

  function ring(cx: number, cy: number, r: number, seed: string, dashed: boolean): void {
    const g = rc.circle(cx, cy, r * 2, {
      stroke: RING_INK,
      strokeWidth: 1.4,
      roughness: 1.8,
      bowing: 1.2,
      seed: Math.floor(Math.abs(jitter(seed, 'seed', 1)) * 1e6) + 1,
      strokeLineDash: dashed ? [2, 8] : undefined,
    })
    svg.appendChild(g)
  }

  function render(rendered: FocusRender, stage: { w: number; h: number; panelOpen: boolean }): void {
    svg.replaceChildren()
    captionsHost.replaceChildren()
    const { view, geometry } = rendered
    const { cx, cy, r1, r2, r3, scale } = geometry
    const focusSeed = view.centre?.id ?? 'home'

    if (view.kind === 'home') {
      ring(cx, cy, rendered.nodes.length ? Math.hypot(rendered.nodes[0].x - cx, rendered.nodes[0].y - cy) : r2, 'home', true)
      const heading = document.createElement('div')
      heading.style.cssText = `position: absolute; left: ${cx}px; top: ${cy}px; transform: translate(-50%, -50%); width: 360px; text-align: center; pointer-events: none;`
      heading.innerHTML = `<div style="font-family: ${FONT.heading}; font-size: 30px; color: ${COLOR.ink}; transform: rotate(-1.5deg);">Where to today?</div><div style="font-size: 13px; color: ${MUTED}; margin-top: 6px;">search above, or pick a chakra to start browsing</div>`
      captionsHost.appendChild(heading)
      rendered.nodes.forEach((n) => {
        captionsHost.appendChild(pill(`${n.count} janyas`, n.x, n.y + n.size / 2 + 12, n.id, `color: ${MUTED}; pointer-events: none;`))
      })
      return
    }

    if (view.kind === 'chakra') {
      ring(cx, cy, r1 + 30, focusSeed, false)
      captionsHost.appendChild(pill(`Chakra ${view.chakraNumber} · ${chakraSwaras(view.chakraNumber!)}`, cx, cy + 40 * scale + 34, focusSeed + 'c', `color: ${MUTED}; pointer-events: none;`))
      return
    }

    ring(cx, cy, r1, focusSeed + 'r1', false)
    ring(cx, cy, r2, focusSeed + 'r2', true)

    if (view.ring2.length) {
      // Ring-2 nodes sit between 110° and 250° when the panel is open, so the
      // caption goes to the bottom of the ring where nothing else is labelled.
      const p = polar(cx, cy, r2 + 26, 90)
      captionsHost.appendChild(pill(view.kind === 'melakarta' ? 'one swara apart' : 'close relatives', p.x, p.y, focusSeed + 'q', `background: ${COLOR.tint}; color: ${COLOR.dust};`))
    }
    if (view.haloCount) {
      const p = polar(cx, cy, r3 + 10, 120)
      captionsHost.appendChild(
        pill(`${view.haloCount} more · see the shelves in the panel`, Math.max(p.x, 150), Math.min(p.y, stage.h - 28), focusSeed + 'h', `background: ${COLOR.neutral100}; color: ${COLOR.chalk}; box-shadow: ${SHADOW.sm};`, options.onOpenPanel),
      )
    }
    if (!stage.panelOpen && view.chakraNumber) {
      const p = polar(cx, cy, r2 + 30, -135)
      const n = view.chakraNumber
      captionsHost.appendChild(pill(`Chakra ${n} · ${CHAKRA_NAMES[n - 1]}`, p.x, p.y, focusSeed + 'k', `background: ${COLOR.surface}; color: ${COLOR.dust};`, () => options.onFocus(chakraId(n))))
    }
  }

  return { render }
}

export type Overlay = ReturnType<typeof createOverlay>
export type { FocusView }
