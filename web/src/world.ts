import type cytoscape from 'cytoscape'

// One canvas: everything that is not a Cytoscape node (rings, captions, the
// kolam, notes) lives in "world" layers laid out in model coordinates. One CSS
// transform per layer follows the graph's pan/zoom, so overlays stay aligned
// with nodes at zero per-frame cost (the technique from chakraWheel.ts at
// commit 6eece49). Model coordinates equal screen pixels at zoom 1, pan 0.
export interface Viewport {
  pan: { x: number; y: number }
  zoom: number
}

export interface World {
  sync(): void
  reset(animate?: boolean): void
  viewport(): Viewport
  // Screen pixel → model coordinate, for placing things where the user clicked.
  toModel(screen: { x: number; y: number }): { x: number; y: number }
}

export const transformFor = ({ pan, zoom }: Viewport): string => `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`

export const toModel = (screen: { x: number; y: number }, { pan, zoom }: Viewport) => ({ x: (screen.x - pan.x) / zoom, y: (screen.y - pan.y) / zoom })

export function createWorld(cy: cytoscape.Core, layers: HTMLElement[]): World {
  layers.forEach((layer) => {
    layer.style.transformOrigin = '0 0'
    layer.style.willChange = 'transform'
  })

  const viewport = (): Viewport => ({ pan: cy.pan(), zoom: cy.zoom() })

  function sync(): void {
    const transform = transformFor(viewport())
    layers.forEach((layer) => {
      layer.style.transform = transform
    })
  }

  function reset(animate = true): void {
    const home = { zoom: 1, pan: { x: 0, y: 0 } }
    if (animate && (cy.zoom() !== 1 || cy.pan().x !== 0 || cy.pan().y !== 0)) cy.animate(home, { duration: 300, easing: 'ease-in-out-cubic' })
    else cy.viewport(home)
    sync()
  }

  cy.on('viewport', sync)
  sync()
  return { sync, reset, viewport, toModel: (screen) => toModel(screen, viewport()) }
}
