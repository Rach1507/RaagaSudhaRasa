import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { buildFocusView, derivedMelakartaProgress, type Progress } from './focusModel'
import { loadRagas } from './raga'

const dataDir = join(__dirname, '..', 'data')
const ragas = loadRagas(readFileSync(join(dataDir, 'janyas.generated.yaml'), 'utf-8'), readFileSync(join(dataDir, 'ragas.yaml'), 'utf-8'))
const wellKnown = new Set(['kambhoji', 'mohanam', 'kedaragowla', 'surutti', 'bilahari'])

function inputs(progress: Record<string, Progress> = {}) {
  return { ragas, progressOf: (id: string) => progress[id] ?? ('gray' as Progress), isWellKnown: (id: string) => wellKnown.has(id) }
}

describe('buildFocusView', () => {
  it('Home shows the 12 chakras with janya counts', () => {
    const view = buildFocusView(null, inputs())
    expect(view.kind).toBe('home')
    expect(view.ring1.length).toBe(12)
    expect(view.ring1[4].label).toBe('Bana')
    expect(view.ring1[4].count).toBeGreaterThan(150) // #25–#30 incl. Harikambhoji 108 + Sankarabharanam 71
  })

  it('chakra focus rings its six melakartas', () => {
    const view = buildFocusView('chakra-5', inputs())
    expect(view.kind).toBe('chakra')
    expect(view.ring1.map((n) => n.id)).toEqual(['melakarta-25', 'melakarta-26', 'melakarta-27', 'melakarta-28', 'melakarta-29', 'melakarta-30'])
    expect(view.ring1[3].count).toBe(108)
  })

  it('Harikambhoji focus names at most 12 janyas, learnt first, and counts the rest as halo', () => {
    const view = buildFocusView('melakarta-28', inputs({ bahudari: 'green', sahana: 'amber' }))
    expect(view.kind).toBe('melakarta')
    expect(view.ring1.length).toBeLessThanOrEqual(12)
    expect(view.ring1[0].id).toBe('bahudari')
    expect(view.ring1.map((n) => n.id)).toContain('kambhoji')
    expect(view.ring1.length + view.haloCount).toBe(108)
    expect(view.ring2.every((n) => n.kind === 'melakarta')).toBe(true)
    expect(view.ring2.map((n) => n.id)).toContain('melakarta-29')
  })

  it('janya focus puts the parent first on ring 1 and relatives on ring 2, never both', () => {
    const view = buildFocusView('kedaragowla', inputs())
    expect(view.kind).toBe('janya')
    expect(view.ring1[0]).toMatchObject({ id: 'melakarta-28', role: 'parent' })
    const ring1Ids = new Set(view.ring1.map((n) => n.id))
    expect(view.ring2.some((n) => ring1Ids.has(n.id))).toBe(false)
    expect(view.ring2.length).toBeLessThanOrEqual(6)
    expect(view.chakraNumber).toBe(5)
  })

  it('unknown focus falls back to home', () => {
    expect(buildFocusView('nope', inputs()).kind).toBe('home')
  })
})

describe('derivedMelakartaProgress', () => {
  it('three learnt janyas make the parent green, one makes it amber', () => {
    const p = (m: Record<string, Progress>) => derivedMelakartaProgress(ragas, 28, (id) => m[id] ?? 'gray')
    expect(p({})).toBe('gray')
    expect(p({ kambhoji: 'green' })).toBe('amber')
    expect(p({ kambhoji: 'green', mohanam: 'green', bahudari: 'green' })).toBe('green')
  })
})
