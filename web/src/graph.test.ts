import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import cytoscape from 'cytoscape'
import { beforeEach, describe, expect, it } from 'vitest'
import { loadRagas } from '../../shared/raga'
import { buildElements, collapseChakra, showSimilarity, toggleMelakarta } from './graph'
import { MELAKARTA_RING_RADIUS, wedgeAt } from './wheelGeometry'

const dataDir = join(__dirname, '..', '..', 'data')
const generatedYaml = readFileSync(join(dataDir, 'janyas.generated.yaml'), 'utf-8')
const ragasYaml = readFileSync(join(dataDir, 'ragas.yaml'), 'utf-8')
const ragas = loadRagas(generatedYaml, ragasYaml)
const janyaCount = ragas.filter((r) => r.kind === 'janya').length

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

  it('has no chakra nodes: 72 melakartas + every janya', () => {
    const nodes = buildElements(ragas).filter((e) => e.group === 'nodes')
    expect(nodes.some((n) => (n.classes as string).includes('chakra'))).toBe(false)
    expect(nodes.filter((n) => (n.classes as string).includes('melakarta')).length).toBe(72)
    expect(nodes.filter((n) => (n.classes as string).includes('janya')).length).toBe(janyaCount)
  })

  it('shows melakartas and hides janyas on a first visit', () => {
    const elements = buildElements(ragas)
    expect(elements.find((e) => e.data.id === 'melakarta-28')!.classes).not.toContain('hidden')
    expect(elements.find((e) => e.data.id === 'kambhoji')!.classes).toContain('hidden')
  })

  it('puts each melakarta on the ring inside its own chakra wedge', () => {
    const elements = buildElements(ragas)
    for (let n = 1; n <= 72; n++) {
      const node = elements.find((e) => e.data.id === `melakarta-${n}`)!
      const radius = Math.hypot(node.position!.x, node.position!.y)
      expect(radius).toBeGreaterThan(MELAKARTA_RING_RADIUS * 0.95)
      expect(radius).toBeLessThan(MELAKARTA_RING_RADIUS * 1.05)
      expect(wedgeAt(node.position!)).toBe(Math.ceil(n / 6))
    }
  })

  it('fans janyas outward from their parent without stacking them', () => {
    const elements = buildElements(ragas)
    const parent = elements.find((e) => e.data.id === 'melakarta-28')!.position!
    const parentRadius = Math.hypot(parent.x, parent.y)
    const children = elements.filter((e) => e.group === 'nodes' && e.data.parentMelakartaNumber === 28)
    expect(children.length).toBeGreaterThan(40)
    const seen = new Set<string>()
    for (const child of children) {
      const { x, y } = child.position!
      expect(Math.hypot(x, y)).toBeGreaterThan(parentRadius + 30)
      const key = `${Math.round(x / 20)},${Math.round(y / 20)}`
      expect(seen.has(key), `two janyas share a 20px cell near ${key}`).toBe(false)
      seen.add(key)
    }
  })

  it('uses a saved position instead of the computed one', () => {
    ;(globalThis as unknown as { localStorage: Storage }).localStorage.setItem(
      'raga-graph-positions',
      JSON.stringify({ 'melakarta-1': { x: 123, y: 456 } }),
    )
    expect(buildElements(ragas).find((e) => e.data.id === 'melakarta-1')!.position).toEqual({ x: 123, y: 456 })
  })

  it('opens the melakartas that were expanded last time', () => {
    ;(globalThis as unknown as { localStorage: Storage }).localStorage.setItem('raga-expanded', JSON.stringify(['melakarta-28']))
    const elements = buildElements(ragas)
    expect(elements.find((e) => e.data.id === 'kambhoji')!.classes).not.toContain('hidden')
    expect(elements.find((e) => e.data.id === 'bilahari')!.classes).toContain('hidden')
  })
})

describe('toggleMelakarta / collapseChakra', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  const buildCy = () => cytoscape({ headless: true, elements: buildElements(ragas) })

  it('toggles janyas and remembers the state', () => {
    const cy = buildCy()
    toggleMelakarta(cy, 28)
    expect(cy.getElementById('kambhoji').hasClass('hidden')).toBe(false)
    expect(JSON.parse(globalThis.localStorage.getItem('raga-expanded')!)).toEqual(['melakarta-28'])

    toggleMelakarta(cy, 28)
    expect(cy.getElementById('kambhoji').hasClass('hidden')).toBe(true)
    expect(JSON.parse(globalThis.localStorage.getItem('raga-expanded')!)).toEqual([])
  })

  it('a green janya stays visible after its melakarta collapses', () => {
    ;(globalThis as unknown as { localStorage: Storage }).localStorage.setItem('raga-progress', JSON.stringify({ kambhoji: 'green' }))
    const cy = buildCy()
    expect(cy.getElementById('kambhoji').hasClass('hidden')).toBe(false)
    toggleMelakarta(cy, 28)
    toggleMelakarta(cy, 28)
    expect(cy.getElementById('kambhoji').hasClass('hidden')).toBe(false)
    expect(cy.getElementById('mohanam').hasClass('hidden')).toBe(true)
  })

  it('collapseChakra closes every open melakarta in the wedge and reports it', () => {
    const cy = buildCy()
    toggleMelakarta(cy, 28)
    toggleMelakarta(cy, 29)
    expect(collapseChakra(cy, 5)).toBe(true)
    expect(cy.getElementById('kambhoji').hasClass('hidden')).toBe(true)
    expect(cy.getElementById('bilahari').hasClass('hidden')).toBe(true)
    expect(collapseChakra(cy, 5)).toBe(false)
  })
})

describe('showSimilarity', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  it('draws a dashed edge from Mechakalyani to Dheerasankarabharanam, replacing prior similarity edges', () => {
    const cy = cytoscape({ headless: true, elements: buildElements(ragas) })

    showSimilarity(cy, ragas, 'melakarta-65')
    expect(cy.getElementById('similarity-melakarta-65-melakarta-29').length).toBe(1)

    showSimilarity(cy, ragas, 'melakarta-1')
    expect(cy.getElementById('similarity-melakarta-65-melakarta-29').length).toBe(0)
  })

  it('skips hidden janyas and the node’s own children/parent', () => {
    const cy = cytoscape({ headless: true, elements: buildElements(ragas) })
    toggleMelakarta(cy, 28)
    showSimilarity(cy, ragas, 'melakarta-28')
    cy.edges('.similarity-edge').forEach((edge) => {
      expect(edge.target().hasClass('hidden')).toBe(false)
      expect(edge.target().data('parentMelakartaNumber')).not.toBe(28)
    })
    showSimilarity(cy, ragas, 'kambhoji')
    expect(cy.getElementById('similarity-kambhoji-melakarta-28').length).toBe(0)
  })
})
