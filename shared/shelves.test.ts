import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadRagas } from './raga'
import { groupByShelf, shelfOf } from './shelves'

const dataDir = join(__dirname, '..', 'data')
const ragas = loadRagas(readFileSync(join(dataDir, 'janyas.generated.yaml'), 'utf-8'), readFileSync(join(dataDir, 'ragas.yaml'), 'utf-8'))
const byId = (id: string) => ragas.find((r) => r.id === id)!
const harikambhoji = byId('melakarta-28')

describe('shelfOf', () => {
  it('sorts by note count when the line is straight and upanga', () => {
    expect(shelfOf(byId('mohanam'), harikambhoji)).toBe('audava')
    expect(shelfOf(byId('hamsadhwani'), byId('melakarta-29'))).toBe('audava')
  })

  it('Bhashanga wins over Vakra wins over count', () => {
    expect(shelfOf(byId('kambhoji'), harikambhoji)).toBe('bhashanga') // N3 borrowed
    expect(shelfOf(byId('surutti'), harikambhoji)).toBe('vakra')
  })

  it('every Harikambhoji janya lands on exactly one shelf', () => {
    const kids = ragas.filter((r) => r.kind === 'janya' && r.parentMelakartaNumber === 28)
    const groups = groupByShelf(kids, harikambhoji)
    expect(Object.values(groups).reduce((n, g) => n + g.length, 0)).toBe(kids.length)
    expect(groups.vakra.length).toBeGreaterThan(5)
  })
})
