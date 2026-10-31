import cytoscape from 'cytoscape'
import { buildFocusView, isChakraId, type FocusInputs, type FocusView, type Progress, type RingNode } from '../../shared/focusModel'
import type { Raga } from '../../shared/raga'
import chakraIconSvg from './assets/chakra.svg?raw'
import janyaIconSvg from './assets/janya.svg?raw'
import melakartaIconSvg from './assets/melakarta.svg?raw'
import { estimateLabelWidth, homeRadius, labelAlign, polar, ring1Angle, ring2Angle, ringGeometry, type RingGeometry, type Stage } from './focusLayout'
import { jitter, rotateSvg, svgDataUri } from './handmade'
import { getOffset, saveOffset } from './personalState'
import { COLOR, CY_FONT, PROGRESS_FILL, PROGRESS_HALO, PROGRESS_LABEL } from './tokens'

// The focus graph: one raga in the middle, its family on ring 1, one-swara
// relatives on ring 2, the rest as a quiet dotted halo. Cytoscape draws nodes
// and edges; the user pans and zooms the Cytoscape viewport, and world.ts
// keeps the overlay layers (rings, captions, kolam, notes) on the same
// transform, so model coordinates are screen pixels at zoom 1 / pan 0.

export const FILL = PROGRESS_FILL
const HALO = PROGRESS_HALO
const SURFACE = COLOR.surface
const INK = COLOR.ink
const MUTED = COLOR.neutral600
const ICON_BY_KIND = { chakra: chakraIconSvg, melakarta: melakartaIconSvg, janya: janyaIconSvg } as const

export interface PlacedNode extends RingNode {
  x: number
  y: number
  size: number
  deg: number
  progress: Progress
}

export interface FocusRender {
  view: FocusView
  geometry: RingGeometry
  nodes: PlacedNode[]
  haloDots: { x: number; y: number }[]
}

export interface FocusGraphOptions {
  onFocus: (id: string) => void
  onBackgroundTap?: (position: { x: number; y: number }) => void
  onProgressCycle: (id: string) => Progress
}

export interface FocusGraph {
  cy: cytoscape.Core
  render(focus: string | null, stage: Stage, progressOf: (id: string) => Progress): FocusRender
  clear(): void
  recolor(progressOf: (id: string) => Progress): void
  bloom(id: string): void
}

function iconFor(kind: RingNode['kind'], id: string): string {
  return svgDataUri(rotateSvg(ICON_BY_KIND[kind], jitter(id, 'rot', 180)))
}

function sizeFor(node: RingNode, view: FocusView, scale: number): number {
  if (node.role === 'centre') return (node.kind === 'chakra' ? 80 : 76) * scale
  if (view.kind === 'home') return (54 + Math.sqrt(node.count ?? 0) * 2.4) * scale
  if (view.kind === 'chakra') return (16 + Math.sqrt(node.count ?? 0) * 2.6) * scale
  if (node.role === 'parent') return 34 * scale
  if (node.role === 'relative') return (node.kind === 'melakarta' ? 26 : 20) * scale
  return 20 * scale
}

// Lay the view out on the stage. Pure apart from reading saved drag offsets.
export function placeView(view: FocusView, stage: Stage, focus: string | null, progressOf: (id: string) => Progress): FocusRender {
  const geometry = ringGeometry(stage)
  const { cx, cy, scale, r1, r2, r3 } = geometry
  const nodes: PlacedNode[] = []
  const place = (node: RingNode, x: number, y: number, deg: number) => {
    const offset = focus && node.role !== 'centre' ? getOffset(focus, node.id) : { x: 0, y: 0 }
    nodes.push({ ...node, x: x + offset.x, y: y + offset.y, deg, size: sizeFor(node, view, scale), progress: progressOf(node.id) })
  }

  if (view.centre) place(view.centre, cx, cy, -90)

  const ring1Radius = view.kind === 'home' ? homeRadius(geometry, stage.h) : view.kind === 'chakra' ? (stage.chakraRing ?? r1 + 30) : r1
  view.ring1.forEach((node, i) => {
    const deg = view.kind === 'home' ? -90 + i * 30 : ring1Angle(i, view.ring1.length)
    const p = polar(cx, cy, ring1Radius, deg)
    place(node, p.x, p.y, deg)
  })
  view.ring2.forEach((node, i) => {
    const deg = ring2Angle(i, view.ring2.length, stage.panelOpen)
    const p = polar(cx, cy, r2, deg)
    place(node, p.x, p.y, deg)
  })

  const haloDots: { x: number; y: number }[] = []
  const shown = Math.min(view.haloCount, 96)
  for (let i = 0; i < shown; i++) haloDots.push(polar(cx, cy, r3 + jitter(`halo-${i}`, 'r', 3), -90 + i * (360 / shown) + 1.9))

  return { view, geometry, nodes, haloDots }
}

function labelData(node: PlacedNode, view: FocusView, small: boolean) {
  const display = node.role === 'centre' || node.role === 'parent' || node.kind !== 'janya'
  const fontSize = node.role === 'centre' ? 22 : node.role === 'parent' ? 16 : view.kind === 'chakra' ? 15 : display ? 15 : 13
  const label = view.kind === 'chakra' && node.role !== 'centre' ? `${node.label} · ${node.count}` : view.kind === 'home' ? node.label : node.label
  // On cramped stages, unknown ring-1 janyas keep their dot but lose their name.
  const quiet = small && node.role === 'family' && node.kind === 'janya' && node.progress === 'gray'
  if (node.role === 'centre') return { label, fontSize, halign: 'center', valign: 'top', mx: 0, my: -14, display }
  if (view.kind === 'home') return { label, fontSize: 17, halign: 'center', valign: 'center', mx: 0, my: 0, display: true }
  const { halign, valign } = labelAlign(node.deg, node.x, estimateLabelWidth(label, fontSize))
  const gap = 8
  return {
    label: quiet ? '' : label,
    fontSize,
    halign,
    valign,
    mx: halign === 'left' ? -gap : halign === 'right' ? gap : 0,
    my: valign === 'top' ? -gap : valign === 'bottom' ? gap : 0,
    display,
  }
}

const STYLESHEET: cytoscape.StylesheetJson = [
  {
    selector: 'node',
    style: {
      shape: 'ellipse',
      'background-color': 'data(fill)',
      'background-image': 'data(icon)',
      'background-fit': 'contain',
      'background-clip': 'node',
      'background-image-opacity': 0.55,
      width: 'data(size)',
      height: 'data(size)',
      label: 'data(label)',
      color: INK,
      'font-family': CY_FONT.body,
      'font-size': 'data(fontSize)',
      'text-halign': 'data(halign)' as 'center',
      'text-valign': 'data(valign)' as 'center',
      'text-margin-x': 'data(mx)' as unknown as number,
      'text-margin-y': 'data(my)' as unknown as number,
      'text-wrap': 'none',
      'border-width': 'data(borderWidth)',
      'border-color': 'data(borderColor)',
      'border-opacity': 1,
      'transition-property': 'background-color',
      'transition-duration': 250,
    },
  },
  { selector: 'node.display', style: { 'font-family': CY_FONT.heading, 'font-weight': 400 } },
  { selector: 'node.centre', style: { 'background-image-opacity': 0.25 } },
  { selector: 'node.centre.display', style: { color: 'data(labelColor)' } },
  { selector: 'node.chakra', style: { 'background-image-opacity': 0.18 } },
  { selector: 'node.gray', style: { color: MUTED } },
  { selector: 'node.halo', style: { 'background-image': 'none', 'background-color': COLOR.neutral300, label: '', 'border-width': 0, events: 'no' } },
  {
    selector: 'edge',
    style: {
      'line-color': COLOR.neutral300,
      width: 1.6,
      'curve-style': 'unbundled-bezier',
      'control-point-distances': 'data(bend)',
      'control-point-weights': 0.5,
      'line-cap': 'round',
    },
  },
  { selector: 'edge.relative', style: { 'line-color': COLOR.trail, 'line-style': 'dashed', 'line-dash-pattern': [5, 6] } },
]

export function createFocusGraph(container: HTMLElement, ragas: Raga[], inputs: Omit<FocusInputs, 'ragas' | 'progressOf'>, options: FocusGraphOptions): FocusGraph {
  const cy = cytoscape({
    container,
    elements: [],
    style: STYLESHEET,
    layout: { name: 'preset' },
    userZoomingEnabled: true,
    userPanningEnabled: true,
    minZoom: 0.5,
    maxZoom: 2.5,
    boxSelectionEnabled: false,
    autoungrabify: false,
    zoom: 1,
    pan: { x: 0, y: 0 },
  })

  let currentFocus: string | null = null
  let currentView: FocusView | null = null

  function fillFor(node: PlacedNode): string {
    if (node.kind === 'chakra') return SURFACE
    return FILL[node.progress]
  }

  function nodeDefinition(node: PlacedNode, view: FocusView, small: boolean): cytoscape.ElementDefinition {
    const text = labelData(node, view, small)
    const isCentre = node.role === 'centre'
    // Only janyas go muted when unknown; melakarta/chakra names are wayfinding and stay ink.
    const classes = [node.kind, node.role, node.kind === 'janya' ? node.progress : '', text.display ? 'display' : '']
    const borderWidth = isCentre && node.kind !== 'chakra' ? 8 * (node.size / 76) : node.role === 'parent' ? 5 : 0
    return {
      group: 'nodes',
      data: {
        id: node.id,
        label: text.label,
        fontSize: text.fontSize,
        halign: text.halign,
        valign: text.valign,
        mx: text.mx,
        my: text.my,
        size: Math.round(node.size),
        fill: fillFor(node),
        icon: iconFor(node.kind, node.id),
        borderWidth,
        borderColor: node.role === 'parent' ? COLOR.neutral200 : HALO[node.progress],
        labelColor: PROGRESS_LABEL[node.progress],
        baseX: node.x,
        baseY: node.y,
        role: node.role,
      },
      classes: classes.join(' '),
      position: { x: node.x, y: node.y },
      grabbable: !isCentre,
    }
  }

  function render(focus: string | null, stage: Stage, progressOf: (id: string) => Progress): FocusRender {
    const view = buildFocusView(focus, { ragas, progressOf, ...inputs })
    const placed = placeView(view, stage, focus, progressOf)
    const focusChanged = focus !== currentFocus
    currentFocus = focus
    currentView = view

    const wanted = new Map(placed.nodes.map((n) => [n.id, n]))
    cy.batch(() => {
      cy.edges().remove()
      cy.nodes('.halo').remove()
      cy.nodes().forEach((existing) => {
        const target = wanted.get(existing.id())
        if (!target) {
          existing.remove()
          return
        }
        const def = nodeDefinition(target, view, placed.geometry.small)
        existing.data(def.data!)
        existing.classes(def.classes as string)
        if (target.role === 'centre') existing.ungrabify()
        else existing.grabify()
        existing.stop(true)
        existing.animate({ position: { x: target.x, y: target.y }, duration: focusChanged ? 450 : 200, easing: 'ease-in-out-cubic' })
        wanted.delete(existing.id())
      })
      wanted.forEach((node) => {
        const added = cy.add(nodeDefinition(node, view, placed.geometry.small))
        added.style('opacity', 0)
        added.animate({ style: { opacity: 1 }, duration: 300 })
      })
      placed.haloDots.forEach((dot, i) => {
        cy.add({ group: 'nodes', data: { id: `halo-${i}`, label: '', size: 5, fill: COLOR.neutral300, icon: ICON_BY_KIND.janya && svgDataUri(ICON_BY_KIND.janya), fontSize: 1, halign: 'center', valign: 'center', mx: 0, my: 0, borderWidth: 0, borderColor: '#000' }, classes: 'halo', position: dot, grabbable: false, selectable: false })
      })
      if (view.centre) {
        const centreId = view.centre.id
        placed.nodes
          .filter((n) => n.role !== 'centre')
          .forEach((n) => {
            const edgeId = `edge-${centreId}-${n.id}`
            cy.add({ group: 'edges', data: { id: edgeId, source: centreId, target: n.id, bend: Math.round(jitter(edgeId, 'bend', 14)) }, classes: n.role === 'relative' ? 'relative' : '' })
          })
      }
    })
    return placed
  }

  // Home shows the kolam instead of nodes (home.ts), so the graph empties.
  function clear(): void {
    currentFocus = null
    currentView = null
    cy.elements().remove()
  }

  function recolor(progressOf: (id: string) => Progress): void {
    if (!currentView) return
    cy.nodes().not('.halo').forEach((node) => {
      const role = node.data('role') as RingNode['role']
      const kind = node.hasClass('chakra') ? 'chakra' : node.hasClass('melakarta') ? 'melakarta' : 'janya'
      if (kind === 'chakra') return
      const progress = progressOf(node.id())
      node.removeClass('gray amber green')
      if (kind === 'janya') node.addClass(progress)
      node.data({ fill: FILL[progress], labelColor: PROGRESS_LABEL[progress] })
      if (role === 'centre') node.data('borderColor', HALO[progress])
    })
  }

  // Marking something learnt makes it bloom: shrink, overshoot, settle — the
  // seed of the plant-growth animation the scenes layer will grow into.
  function bloom(id: string): void {
    const node = cy.getElementById(id)
    if (!node.length) return
    const size = node.data('size') as number
    const step = (factor: number, duration: number, easing: string) =>
      node.animation({ style: { width: size * factor, height: size * factor }, duration, easing } as unknown as cytoscape.SingularAnimationOptionsPos).play().promise('completed')
    node.stop(true)
    step(0.4, 1, 'linear')
      .then(() => step(1.25, 380, 'ease-out-cubic'))
      .then(() => step(1, 320, 'ease-in-out-cubic'))
      .then(() => node.removeStyle('width height'))
  }

  cy.on('tap', 'node', (event) => {
    if (event.target.hasClass('halo')) return
    if (event.target.id() === currentFocus && !isChakraId(event.target.id())) return
    options.onFocus(event.target.id())
  })

  cy.on('tap', (event) => {
    if (event.target === cy) options.onBackgroundTap?.(event.position)
  })

  cy.on('dragfree', 'node', (event) => {
    const node = event.target
    if (!currentFocus || node.hasClass('halo') || node.data('role') === 'centre') return
    const position = node.position()
    saveOffset(currentFocus, node.id(), { x: position.x - node.data('baseX'), y: position.y - node.data('baseY') })
  })

  cy.on('cxttap', 'node', (event) => {
    const node = event.target
    if (node.hasClass('halo') || node.hasClass('chakra')) return
    const next = options.onProgressCycle(node.id())
    if (next === 'green') bloom(node.id())
  })

  return { cy, render, clear, recolor, bloom }
}
