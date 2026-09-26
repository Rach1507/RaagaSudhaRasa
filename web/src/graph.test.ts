import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import cytoscape from 'cytoscape'
import { beforeEach, describe, expect, it } from 'vitest'
import { loadRagas } from '../../shared/raga'
import { buildElements, showSimilarity, toggleChakra, toggleMelakarta } from './graph'

const ragasYaml = readFileSync(join(__dirname, '..', '..', 'data', 'ragas.yaml'), 'utf-8')

function freshLocalStorage() {
  const store = new Map<string, string>()
  ;(globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage
}

describe('buildElements', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  it('produces 12 chakra + 72 melakarta + 4 janya nodes', () => {
    const ragas = loadRagas(ragasYaml)
    const elements = buildElements(ragas)
    const nodes = elements.filter((e) => e.group === 'nodes')
    expect(nodes.filter((n) => (n.classes as string).includes('chakra')).length).toBe(12)
    expect(nodes.filter((n) => (n.classes as string).includes('melakarta')).length).toBe(72)
    expect(nodes.filter((n) => (n.classes as string).includes('janya')).length).toBe(4)
  })

  it('hides melakarta/janya nodes by default, shows chakra nodes', () => {
    const ragas = loadRagas(ragasYaml)
    const elements = buildElements(ragas)
    const chakra = elements.find((e) => e.data.id === 'chakra-1')!
    const melakarta = elements.find((e) => e.data.id === 'melakarta-1')!
    expect(chakra.classes).not.toContain('hidden')
    expect(melakarta.classes).toContain('hidden')
  })

  it('places chakra-1 near the ring start with a stable freehand jitter when nothing is saved', () => {
    const ragas = loadRagas(ragasYaml)
    const chakra1 = buildElements(ragas).find((e) => e.data.id === 'chakra-1')!
    const { x, y } = chakra1.position!
    const radius = Math.hypot(x, y)
    expect(radius).toBeGreaterThan(400 * 0.88)
    expect(radius).toBeLessThan(400 * 1.12)
    expect(Math.abs(Math.atan2(y, x))).toBeLessThan(0.12)
    expect(buildElements(ragas).find((e) => e.data.id === 'chakra-1')!.position).toEqual(chakra1.position)
  })

  it('uses a saved position instead of the circle position', () => {
    ;(globalThis as unknown as { localStorage: Storage }).localStorage.setItem(
      'raga-graph-positions',
      JSON.stringify({ 'chakra-1': { x: 123, y: 456 } }),
    )
    const ragas = loadRagas(ragasYaml)
    const elements = buildElements(ragas)
    const chakra1 = elements.find((e) => e.data.id === 'chakra-1')!
    expect(chakra1.position).toEqual({ x: 123, y: 456 })
  })
})

describe('toggleChakra / toggleMelakarta', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  function buildCy() {
    const ragas = loadRagas(ragasYaml)
    return cytoscape({ headless: true, elements: buildElements(ragas) })
  }

  it('expanding chakra 5 reveals melakarta #29 (Dheerasankarabharanam)', () => {
    const cy = buildCy()
    expect(cy.getElementById('melakarta-29').hasClass('hidden')).toBe(true)

    toggleChakra(cy, 5)
    expect(cy.getElementById('melakarta-29').hasClass('hidden')).toBe(false)

    toggleChakra(cy, 5)
    expect(cy.getElementById('melakarta-29').hasClass('hidden')).toBe(true)
  })

  it('expanding melakarta 29 reveals its janya Hamsadhwani, collapsing the chakra hides it too', () => {
    const cy = buildCy()
    toggleChakra(cy, 5)

    toggleMelakarta(cy, 29)
    expect(cy.getElementById('hamsadhwani').hasClass('hidden')).toBe(false)

    toggleChakra(cy, 5)
    expect(cy.getElementById('hamsadhwani').hasClass('hidden')).toBe(true)
  })

  it('a raga marked green stays visible after its chakra collapses', () => {
    ;(globalThis as unknown as { localStorage: Storage }).localStorage.setItem(
      'raga-progress',
      JSON.stringify({ 'melakarta-29': 'green' }),
    )
    const cy = buildCy()
    toggleChakra(cy, 5)
    expect(cy.getElementById('melakarta-29').hasClass('hidden')).toBe(false)

    toggleChakra(cy, 5)
    expect(cy.getElementById('melakarta-29').hasClass('hidden')).toBe(false)
    expect(cy.getElementById('melakarta-30').hasClass('hidden')).toBe(true)
  })
})

describe('showSimilarity', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  it('draws a dashed edge from Mechakalyani to Dheerasankarabharanam, replacing prior similarity edges', () => {
    const ragas = loadRagas(ragasYaml)
    const cy = cytoscape({ headless: true, elements: buildElements(ragas) })

    showSimilarity(cy, ragas, 'melakarta-65')
    expect(cy.edges('.similarity-edge').length).toBeGreaterThan(0)
    expect(cy.getElementById('similarity-melakarta-65-melakarta-29').length).toBe(1)

    showSimilarity(cy, ragas, 'melakarta-1')
    expect(cy.getElementById('similarity-melakarta-65-melakarta-29').length).toBe(0)
  })
})
