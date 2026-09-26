import cytoscape from 'cytoscape'
import type { Raga } from '../../shared/raga'
import { findSimilar } from '../../shared/similarity'
import janyaIconSvg from './assets/janya.svg?raw'
import melakartaIconSvg from './assets/melakarta.svg?raw'
import { jitter, rotateSvg, svgDataUri } from './handmade'
import { cycleProgress, getProgress, getSavedPosition, isExpanded, savePosition, setExpanded } from './personalState'
import { janyaFanSlot, melakartaAngle, MELAKARTA_RING_RADIUS, polar } from './wheelGeometry'

// Chakras are not nodes — they are wedges drawn by chakraWheel.ts underneath.
// The graph holds two tiers: 72 melakartas (always visible, context) and the
// janyas fanned around each one (the tier you actually study).
const ICON_BY_KIND = { melakarta: melakartaIconSvg, janya: janyaIconSvg } as const
const BASE_SIZE = { melakarta: 22, janya: 24 } as const

type Melakarta = Raga & { kind: 'melakarta' }
type Janya = Raga & { kind: 'janya' }

function handmadeNodeData(id: string, kind: keyof typeof ICON_BY_KIND) {
  return {
    size: Math.round(BASE_SIZE[kind] * (1 + jitter(id, 'size', 0.18))),
    icon: svgDataUri(rotateSvg(ICON_BY_KIND[kind], jitter(id, 'rot', 180))),
  }
}

function handmadeEdgeData(id: string) {
  return { bend: Math.round(jitter(id, 'bend', 26)), stroke: +(1 + jitter(id, 'stroke', 0.4)).toFixed(2) }
}

// Freehand placement on the wheel: the slot is exact, the hand is not.
function melakartaPosition(m: Melakarta) {
  const angle = melakartaAngle(m.number) + jitter(m.id, 'theta', 0.015)
  return polar(angle, MELAKARTA_RING_RADIUS * (1 + jitter(m.id, 'radius', 0.03)))
}

function janyaPosition(j: Janya, siblingIndex: number) {
  const slot = janyaFanSlot(melakartaAngle(j.parentMelakartaNumber), siblingIndex)
  return polar(slot.angle + jitter(j.id, 'theta', 0.01), slot.radius + jitter(j.id, 'radius', 8))
}

// Green ragas stay visible regardless of collapse state (see hideRespectingGreen).
export function isGreen(ragaId: string): boolean {
  return getProgress(ragaId) === 'green'
}

function statusClass(ragaId: string): string {
  const progress = getProgress(ragaId)
  return progress === 'gray' ? '' : ` status-${progress}`
}

export function buildElements(ragas: Raga[]): cytoscape.ElementDefinition[] {
  const elements: cytoscape.ElementDefinition[] = []
  const melakartas = ragas.filter((r): r is Melakarta => r.kind === 'melakarta')
  const janyas = ragas.filter((r): r is Janya => r.kind === 'janya')

  melakartas.forEach((m) => {
    elements.push({
      group: 'nodes',
      // Neighbours on the ring are ~45px apart, tighter than a label; alternating
      // the label above/below the node gives each one twice the room.
      data: { id: m.id, label: `#${m.number} ${m.name}`, kind: 'melakarta', chakraNumber: m.chakra.number, melakartaNumber: m.number, labelSide: m.number % 2 ? 'bottom' : 'top', ...handmadeNodeData(m.id, 'melakarta') },
      classes: `melakarta${statusClass(m.id)}`,
      position: getSavedPosition(m.id) ?? melakartaPosition(m),
    })
  })

  // Stable sibling order (alphabetical) so a janya keeps its slot as data grows.
  const siblingsByParent = new Map<number, Janya[]>()
  janyas.forEach((j) => {
    const list = siblingsByParent.get(j.parentMelakartaNumber) ?? []
    list.push(j)
    siblingsByParent.set(j.parentMelakartaNumber, list)
  })

  siblingsByParent.forEach((siblings, parentNumber) => {
    const parentId = `melakarta-${parentNumber}`
    const visible = isExpanded(parentId)
    siblings
      .sort((a, b) => a.name.localeCompare(b.name))
      .forEach((j, index) => {
        const edgeId = `edge-${parentId}-${j.id}`
        const hidden = visible || isGreen(j.id) ? '' : ' hidden'
        elements.push({
          group: 'nodes',
          data: { id: j.id, label: j.name, kind: 'janya', parentMelakartaNumber: j.parentMelakartaNumber, ...handmadeNodeData(j.id, 'janya') },
          classes: `janya${hidden}${statusClass(j.id)}`,
          position: getSavedPosition(j.id) ?? janyaPosition(j, index),
        })
        elements.push({
          group: 'edges',
          data: { id: edgeId, source: parentId, target: j.id, ...handmadeEdgeData(edgeId) },
        })
      })
  })

  return elements
}

function hideRespectingGreen(nodes: cytoscape.NodeCollection): void {
  nodes.forEach((node) => {
    if (!isGreen(node.id())) node.addClass('hidden')
  })
}

export function toggleMelakarta(cy: cytoscape.Core, melakartaNumber: number): void {
  const id = `melakarta-${melakartaNumber}`
  const janyaNodes = cy.nodes(`[parentMelakartaNumber = ${melakartaNumber}]`)
  const expanded = isExpanded(id)

  if (expanded) hideRespectingGreen(janyaNodes)
  else janyaNodes.removeClass('hidden')
  setExpanded(id, !expanded)
}

// Returns true if anything was open (and is now closed).
export function collapseChakra(cy: cytoscape.Core, chakraNumber: number): boolean {
  let collapsed = false
  cy.nodes(`[chakraNumber = ${chakraNumber}][kind = "melakarta"]`).forEach((node) => {
    const number = node.data('melakartaNumber') as number
    if (isExpanded(`melakarta-${number}`)) {
      toggleMelakarta(cy, number)
      collapsed = true
    }
  })
  return collapsed
}

function isParentChild(a: Raga, b: Raga): boolean {
  if (a.kind === 'melakarta' && b.kind === 'janya') return b.parentMelakartaNumber === a.number
  if (a.kind === 'janya' && b.kind === 'melakarta') return a.parentMelakartaNumber === b.number
  return false
}

export function showSimilarity(cy: cytoscape.Core, ragas: Raga[], ragaId: string): void {
  cy.edges('.similarity-edge').remove()

  const raga = ragas.find((r) => r.id === ragaId)
  if (!raga) return

  findSimilar(raga, ragas, 1).forEach((similar) => {
    const target = cy.getElementById(similar.id)
    // Only link to what's on screen — a dashed edge into a hidden node is noise.
    if (!target.length || target.hasClass('hidden')) return
    // Parent↔janya already share a tree edge; a janya trivially "resembles" its parent.
    if (isParentChild(raga, similar)) return
    const edgeId = `similarity-${raga.id}-${similar.id}`
    cy.add({
      group: 'edges',
      data: { id: edgeId, source: raga.id, target: similar.id, ...handmadeEdgeData(edgeId) },
      classes: 'similarity-edge',
    })
  })
}

// Node size/icon and edge bend/stroke come from per-element data (see
// handmadeNodeData / handmadeEdgeData) so no two look identical.
const STYLESHEET: cytoscape.StylesheetJson = [
  {
    selector: 'node',
    style: {
      'background-color': '#FFF1D6',
      'background-image': 'data(icon)',
      'background-fit': 'contain',
      'background-clip': 'node',
      width: 'data(size)',
      height: 'data(size)',
      label: 'data(label)',
      color: '#5B4636',
      'font-family': 'Patrick Hand, cursive',
      'font-size': 12,
      'text-valign': 'bottom',
      'text-margin-y': 4,
    },
  },
  // Melakartas are the quiet scaffold; janyas carry the ink.
  { selector: 'node.melakarta', style: { 'background-color': '#F5E1A4', opacity: 0.55, 'font-size': 9, color: '#8A6E58', 'text-valign': 'data(labelSide)' as 'bottom' } },
  { selector: 'node.melakarta[labelSide = "top"]', style: { 'text-margin-y': -4 } },
  { selector: 'node.janya', style: { 'background-color': '#F7DFB5', opacity: 0.85, 'font-size': 12 } },
  { selector: 'node.status-amber', style: { 'background-color': '#E8B86D', opacity: 1, color: '#5B4636' } },
  { selector: 'node.status-green', style: { 'background-color': '#8FBF8F', opacity: 1, color: '#5B4636' } },
  {
    selector: 'edge',
    style: {
      'line-color': '#C9AE8B',
      width: 'data(stroke)',
      'curve-style': 'unbundled-bezier',
      'control-point-distances': 'data(bend)',
      'control-point-weights': 0.5,
      'line-cap': 'round',
      opacity: 0.7,
    },
  },
  { selector: 'edge.similarity-edge', style: { 'line-color': '#C98B7D', 'line-style': 'dashed', 'line-dash-pattern': [6, 5], opacity: 1 } },
  { selector: '.hidden', style: { display: 'none' } },
]

export interface CreateGraphOptions {
  onSelectRaga?: (ragaId: string) => void
  // Fired for taps on empty canvas with the model-space point, so the wheel
  // layer (which sits under the canvas and gets no pointer events) can hit-test wedges.
  onBackgroundTap?: (modelPoint: { x: number; y: number }) => void
}

export function createGraph(container: HTMLElement, ragas: Raga[], options: CreateGraphOptions = {}): cytoscape.Core {
  const cy = cytoscape({
    container,
    elements: buildElements(ragas),
    style: STYLESHEET,
    layout: { name: 'preset' },
  })

  cy.on('tap', 'node.melakarta', (event) => {
    toggleMelakarta(cy, event.target.data('melakartaNumber'))
    showSimilarity(cy, ragas, event.target.id())
    options.onSelectRaga?.(event.target.id())
  })

  cy.on('tap', 'node.janya', (event) => {
    showSimilarity(cy, ragas, event.target.id())
    options.onSelectRaga?.(event.target.id())
  })

  cy.on('tap', (event) => {
    if (event.target === cy) {
      cy.edges('.similarity-edge').remove()
      options.onSelectRaga?.('')
      options.onBackgroundTap?.(event.position)
    }
  })

  cy.on('dragfree', 'node', (event) => {
    const node = event.target
    savePosition(node.id(), node.position())
  })

  cy.on('cxttap', 'node', (event) => {
    const node = event.target
    const next = cycleProgress(node.id())
    node.removeClass('status-amber status-green')
    if (next !== 'gray') node.addClass(`status-${next}`)
  })

  return cy
}
