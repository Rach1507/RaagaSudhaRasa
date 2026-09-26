import cytoscape from 'cytoscape'
import { CHAKRA_NAMES } from '../../shared/melakarta'
import type { Raga } from '../../shared/raga'
import { findSimilar } from '../../shared/similarity'
import chakraIconSvg from './assets/chakra.svg?raw'
import janyaIconSvg from './assets/janya.svg?raw'
import melakartaIconSvg from './assets/melakarta.svg?raw'
import { jitter, rotateSvg, svgDataUri } from './handmade'
import { cycleProgress, getProgress, getSavedPosition, savePosition } from './personalState'

const CENTER = { x: 0, y: 0 }
const CHAKRA_RADIUS = 400
const MELAKARTA_RADIUS = 90
const JANYA_RADIUS = 40

const ICON_BY_KIND = { chakra: chakraIconSvg, melakarta: melakartaIconSvg, janya: janyaIconSvg } as const
const BASE_SIZE = { chakra: 42, melakarta: 28, janya: 20 } as const

function chakraId(chakraNumber: number): string {
  return `chakra-${chakraNumber}`
}

// Freehand placement: a loose ring, not a compass-drawn one. Jitter is seeded
// by id so the "sketch" is the same on every load until the user drags a node.
function circlePosition(id: string, center: { x: number; y: number }, radius: number, index: number, count: number) {
  const theta = (index / count) * 2 * Math.PI + jitter(id, 'theta', 0.12)
  const r = radius * (1 + jitter(id, 'radius', 0.12))
  return { x: center.x + r * Math.cos(theta), y: center.y + r * Math.sin(theta) }
}

function handmadeNodeData(id: string, kind: keyof typeof ICON_BY_KIND) {
  return {
    size: Math.round(BASE_SIZE[kind] * (1 + jitter(id, 'size', 0.18))),
    icon: svgDataUri(rotateSvg(ICON_BY_KIND[kind], jitter(id, 'rot', 180))),
  }
}

function handmadeEdgeData(id: string) {
  return { bend: Math.round(jitter(id, 'bend', 26)), stroke: +(1 + jitter(id, 'stroke', 0.4)).toFixed(2) }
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
  const melakartas = ragas.filter((r): r is Raga & { kind: 'melakarta' } => r.kind === 'melakarta')
  const janyas = ragas.filter((r): r is Raga & { kind: 'janya' } => r.kind === 'janya')

  CHAKRA_NAMES.forEach((name, index) => {
    const chakraNumber = index + 1
    const id = chakraId(chakraNumber)
    const position = getSavedPosition(id) ?? circlePosition(id, CENTER, CHAKRA_RADIUS, index, CHAKRA_NAMES.length)
    elements.push({
      group: 'nodes',
      data: { id, label: `#${chakraNumber} ${name}`, kind: 'chakra', chakraNumber, ...handmadeNodeData(id, 'chakra') },
      classes: 'chakra',
      position,
    })
  })

  melakartas.forEach((m) => {
    const parentId = chakraId(m.chakra.number)
    const chakraPos = getSavedPosition(parentId) ?? circlePosition(parentId, CENTER, CHAKRA_RADIUS, m.chakra.number - 1, CHAKRA_NAMES.length)
    const siblingIndex = ((m.number - 1) % 6)
    const position = getSavedPosition(m.id) ?? circlePosition(m.id, chakraPos, MELAKARTA_RADIUS, siblingIndex, 6)
    const edgeId = `edge-${parentId}-${m.id}`
    elements.push({
      group: 'nodes',
      data: { id: m.id, label: `#${m.number} ${m.name}`, kind: 'melakarta', chakraNumber: m.chakra.number, melakartaNumber: m.number, ...handmadeNodeData(m.id, 'melakarta') },
      classes: `melakarta hidden${statusClass(m.id)}`,
      position,
    })
    elements.push({
      group: 'edges',
      data: { id: edgeId, source: parentId, target: m.id, ...handmadeEdgeData(edgeId) },
    })
  })

  janyas.forEach((j, index) => {
    const parentId = `melakarta-${j.parentMelakartaNumber}`
    const parentPosition = getSavedPosition(parentId) ?? CENTER
    const position = getSavedPosition(j.id) ?? circlePosition(j.id, parentPosition, JANYA_RADIUS, index, janyas.length)
    const edgeId = `edge-${parentId}-${j.id}`
    elements.push({
      group: 'nodes',
      data: { id: j.id, label: j.name, kind: 'janya', parentMelakartaNumber: j.parentMelakartaNumber, ...handmadeNodeData(j.id, 'janya') },
      classes: `janya hidden${statusClass(j.id)}`,
      position,
    })
    elements.push({
      group: 'edges',
      data: { id: edgeId, source: parentId, target: j.id, ...handmadeEdgeData(edgeId) },
    })
  })

  return elements
}

function hideRespectingGreen(nodes: cytoscape.NodeCollection): void {
  nodes.forEach((node) => {
    if (!isGreen(node.id())) node.addClass('hidden')
  })
}

export function toggleChakra(cy: cytoscape.Core, chakraNumber: number): void {
  const melakartaNodes = cy.nodes(`[chakraNumber = ${chakraNumber}][kind = "melakarta"]`)
  const isExpanded = melakartaNodes.toArray().some((n) => !n.hasClass('hidden'))

  if (isExpanded) {
    const melakartaNumbers = melakartaNodes.map((n) => n.data('melakartaNumber') as number)
    melakartaNumbers.forEach((num) => {
      hideRespectingGreen(cy.nodes(`[parentMelakartaNumber = ${num}]`))
    })
    hideRespectingGreen(melakartaNodes)
  } else {
    melakartaNodes.removeClass('hidden')
  }
}

export function toggleMelakarta(cy: cytoscape.Core, melakartaNumber: number): void {
  const janyaNodes = cy.nodes(`[parentMelakartaNumber = ${melakartaNumber}]`)
  const isExpanded = janyaNodes.toArray().some((n) => !n.hasClass('hidden'))

  if (isExpanded) {
    hideRespectingGreen(janyaNodes)
  } else {
    janyaNodes.removeClass('hidden')
  }
}

export function showSimilarity(cy: cytoscape.Core, ragas: Raga[], ragaId: string): void {
  cy.edges('.similarity-edge').remove()

  const raga = ragas.find((r) => r.id === ragaId)
  if (!raga) return

  findSimilar(raga, ragas, 1).forEach((similar) => {
    if (!cy.getElementById(similar.id).length) return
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
  { selector: 'node.chakra', style: { 'background-color': '#EE9B66', 'font-size': 15 } },
  { selector: 'node.melakarta', style: { 'background-color': '#F5E1A4', opacity: 0.6 } },
  { selector: 'node.janya', style: { 'background-color': '#F7DFB5', opacity: 0.8 } },
  { selector: 'node.status-amber', style: { 'background-color': '#E8B86D', opacity: 1 } },
  { selector: 'node.status-green', style: { 'background-color': '#8FBF8F', opacity: 1 } },
  {
    selector: 'edge',
    style: {
      'line-color': '#C9AE8B',
      width: 'data(stroke)',
      'curve-style': 'unbundled-bezier',
      'control-point-distances': 'data(bend)',
      'control-point-weights': 0.5,
      'line-cap': 'round',
    },
  },
  { selector: 'edge.similarity-edge', style: { 'line-color': '#C98B7D', 'line-style': 'dashed', 'line-dash-pattern': [6, 5] } },
  { selector: '.hidden', style: { display: 'none' } },
]

export interface CreateGraphOptions {
  onSelectRaga?: (ragaId: string) => void
}

export function createGraph(container: HTMLElement, ragas: Raga[], options: CreateGraphOptions = {}): cytoscape.Core {
  const cy = cytoscape({
    container,
    elements: buildElements(ragas),
    style: STYLESHEET,
    layout: { name: 'preset' },
  })

  cy.on('tap', 'node.chakra', (event) => {
    toggleChakra(cy, event.target.data('chakraNumber'))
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
    }
  })

  cy.on('dragfree', 'node', (event) => {
    const node = event.target
    savePosition(node.id(), node.position())
  })

  cy.on('cxttap', 'node.melakarta, node.janya', (event) => {
    const node = event.target
    const next = cycleProgress(node.id())
    node.removeClass('status-amber status-green')
    if (next !== 'gray') node.addClass(`status-${next}`)
  })

  return cy
}
