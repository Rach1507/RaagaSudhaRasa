import { chakraId, janyasOf, type Progress } from '../../shared/focusModel'
import { CHAKRA_NAMES } from '../../shared/melakarta'
import type { Raga } from '../../shared/raga'
import { jitter } from './handmade'
import { COLOR, SHADOW } from './tokens'

// Corner navigator: a small wobbly wheel of 12 spokes. Tells you which chakra
// you're in and how green each one is; tap a spoke to focus that chakra.
const SVG_NS = 'http://www.w3.org/2000/svg'

function wedgePath(r0: number, r1: number, a0: number, a1: number): string {
  const p = (r: number, deg: number) => [r * Math.cos((deg * Math.PI) / 180), r * Math.sin((deg * Math.PI) / 180)]
  const [ax, ay] = p(r1, a0)
  const [bx, by] = p(r1, a1)
  const [cx, cy] = p(r0, a1)
  const [dx, dy] = p(r0, a0)
  return `M${ax} ${ay} A${r1} ${r1} 0 0 1 ${bx} ${by} L${cx} ${cy} A${r0} ${r0} 0 0 0 ${dx} ${dy} Z`
}

export function createNavigator(host: HTMLElement, ragas: Raga[], onFocus: (id: string) => void) {
  host.style.cssText += `width: 104px; height: 104px; border-radius: 47% 53% 50% 50% / 52% 48% 52% 48%; background: ${COLOR.neutral100}; box-shadow: ${SHADOW.md}; display: grid; place-items: center; transform: rotate(${jitter('nav', 'tilt', 4).toFixed(1)}deg);`
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('width', '104')
  svg.setAttribute('height', '104')
  svg.setAttribute('viewBox', '-64 -64 128 128')
  host.appendChild(svg)

  const spokes = CHAKRA_NAMES.map((name, i) => {
    const path = document.createElementNS(SVG_NS, 'path')
    path.setAttribute('d', wedgePath(20, 56, -90 + i * 30 + 1.5, -60 + i * 30 - 1.5))
    path.setAttribute('stroke', COLOR.neutral100)
    path.setAttribute('stroke-width', '1.5')
    path.style.cursor = 'pointer'
    path.setAttribute('title', name)
    path.addEventListener('click', () => onFocus(chakraId(i + 1)))
    const title = document.createElementNS(SVG_NS, 'title')
    title.textContent = `${i + 1} · ${name}`
    path.appendChild(title)
    svg.appendChild(path)
    return path
  })
  const hub = document.createElementNS(SVG_NS, 'circle')
  hub.setAttribute('r', '16')
  hub.setAttribute('fill', COLOR.neutral100)
  svg.appendChild(hub)

  const melakartas = ragas.filter((r): r is Raga & { kind: 'melakarta' } => r.kind === 'melakarta')

  function render(currentChakra: number | undefined, progressOf: (id: string) => Progress): void {
    spokes.forEach((path, i) => {
      const n = i + 1
      const greens = melakartas.filter((m) => m.chakra.number === n).reduce((sum, m) => sum + janyasOf(ragas, m.number).filter((j) => progressOf(j.id) === 'green').length, 0)
      const fill = n === currentChakra ? COLOR.selected : greens >= 3 ? COLOR.sage400 : greens >= 1 ? COLOR.sage200 : COLOR.neutral200
      path.setAttribute('fill', fill)
    })
  }

  return { render }
}
