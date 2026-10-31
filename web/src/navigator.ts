import { chakraId, type Progress } from '../../shared/focusModel'
import { CHAKRA_NAMES } from '../../shared/melakarta'
import type { Raga } from '../../shared/raga'
import { jitter } from './handmade'
import { hitSector } from './kolam/geometry'
import { LOTUS } from './kolam/lotus'
import { renderKolam, tintSector } from './kolam/renderer'
import { COLOR, SHADOW } from './tokens'

// Corner navigator (handoff screen 2): the same twelve-petal lotus at 140 px,
// drawn once without animation. The focused raga's chakra petal is tinted;
// click a petal to jump to that chakra; hover names it.
const SIZE = 140
const INK = SIZE * 0.9

export function createNavigator(host: HTMLElement, _ragas: Raga[], onFocus: (id: string) => void) {
  host.style.cssText += `width: ${SIZE}px; height: ${SIZE}px; border-radius: 47% 53% 50% 50% / 52% 48% 52% 48%; background: ${COLOR.neutral100}; box-shadow: ${SHADOW.md}; transform: rotate(${jitter('nav', 'tilt', 3).toFixed(1)}deg); cursor: pointer;`
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('width', String(SIZE))
  svg.setAttribute('height', String(SIZE))
  svg.style.cssText = 'display: block; overflow: visible;'
  host.appendChild(svg)
  const centre = { x: SIZE / 2, y: SIZE / 2 }
  renderKolam(svg, LOTUS, { size: INK, centre, speed: 0, dust: false, grain: false, minStrokeWidth: 1.4, haloOpacity: 0 })

  const sectorAt = (event: MouseEvent) => {
    const rect = svg.getBoundingClientRect()
    return hitSector({ x: event.clientX - rect.left, y: event.clientY - rect.top }, centre, SIZE / 2)
  }
  host.addEventListener('mousemove', (event) => {
    const sector = sectorAt(event)
    host.title = sector === null ? '' : `${sector + 1} · ${CHAKRA_NAMES[sector]}`
  })
  host.addEventListener('click', (event) => {
    const sector = sectorAt(event)
    if (sector !== null) onFocus(chakraId(sector + 1))
  })

  function render(currentChakra: number | undefined, _progressOf: (id: string) => Progress): void {
    tintSector(svg, currentChakra === undefined ? null : currentChakra - 1)
  }

  return { render }
}
