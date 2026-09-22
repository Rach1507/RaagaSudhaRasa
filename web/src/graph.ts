import cytoscape from 'cytoscape'
import { CHAKRA_NAMES } from '../../shared/melakarta'
import type { Raga } from '../../shared/raga'
import { findSimilar } from '../../shared/similarity'
import { cycleProgress, getProgress, getSavedPosition, savePosition } from './personalState'

const CENTER = { x: 0, y: 0 }
const CHAKRA_RADIUS = 400
const MELAKARTA_RADIUS = 90
const JANYA_RADIUS = 40

function chakraId(chakraNumber: number): string {
  return `chakra-${chakraNumber}`
}

function circlePosition(center: { x: number; y: number }, radius: number, index: number, count: number) {
  const theta = (index / count) * 2 * Math.PI
  return { x: center.x + radius * Math.cos(theta), y: center.y + radius * Math.sin(theta) }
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
    const position = getSavedPosition(id) ?? circlePosition(CENTER, CHAKRA_RADIUS, index, CHAKRA_NAMES.length)
    elements.push({
      group: 'nodes',
      data: { id, label: `#${chakraNumber} ${name}`, kind: 'chakra', chakraNumber },
      classes: 'chakra',
      position,
    })
  })

  melakartas.forEach((m) => {
    const chakraPos = getSavedPosition(chakraId(m.chakra.number)) ?? circlePosition(CENTER, CHAKRA_RADIUS, m.chakra.number - 1, CHAKRA_NAMES.length)
    const siblingIndex = ((m.number - 1) % 6)
    const position = getSavedPosition(m.id) ?? circlePosition(chakraPos, MELAKARTA_RADIUS, siblingIndex, 6)
    elements.push({
      group: 'nodes',
      data: { id: m.id, label: `#${m.number} ${m.name}`, kind: 'melakarta', chakraNumber: m.chakra.number, melakartaNumber: m.number },
      classes: `melakarta hidden${statusClass(m.id)}`,
      position,
    })
    elements.push({
      group: 'edges',
      data: { id: `edge-${chakraId(m.chakra.number)}-${m.id}`, source: chakraId(m.chakra.number), target: m.id },
    })
  })

  janyas.forEach((j, index) => {
    const parentId = `melakarta-${j.parentMelakartaNumber}`
    const parentPosition = getSavedPosition(parentId) ?? CENTER
    const position = getSavedPosition(j.id) ?? circlePosition(parentPosition, JANYA_RADIUS, index, janyas.length)
    elements.push({
      group: 'nodes',
      data: { id: j.id, label: j.name, kind: 'janya', parentMelakartaNumber: j.parentMelakartaNumber },
      classes: `janya hidden${statusClass(j.id)}`,
      position,
    })
    elements.push({
      group: 'edges',
      data: { id: `edge-${parentId}-${j.id}`, source: parentId, target: j.id },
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
    cy.add({
      group: 'edges',
      data: { id: `similarity-${raga.id}-${similar.id}`, source: raga.id, target: similar.id },
      classes: 'similarity-edge',
    })
  })
}

const STYLESHEET: cytoscape.StylesheetJson = [
  { selector: 'node', style: { 'background-color': '#FFF1D6', label: 'data(label)', color: '#5B4636', 'font-size': 10, 'text-valign': 'bottom' } },
  { selector: 'node.chakra', style: { 'background-color': '#F4A87C', width: 40, height: 40, 'font-size': 12 } },
  { selector: 'node.melakarta', style: { 'background-color': '#F5E1A4', width: 24, height: 24, opacity: 0.4 } },
  { selector: 'node.janya', style: { 'background-color': '#FFF1D6', width: 16, height: 16, opacity: 0.4 } },
  { selector: 'node.status-amber', style: { 'background-color': '#E8B86D', opacity: 1 } },
  { selector: 'node.status-green', style: { 'background-color': '#8FBF8F', opacity: 1 } },
  { selector: 'edge', style: { 'line-color': '#D8C3A5', width: 1, 'curve-style': 'bezier' } },
  { selector: 'edge.similarity-edge', style: { 'line-color': '#C98B7D', 'line-style': 'dashed', width: 1.5 } },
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
