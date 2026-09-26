import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { JanyaSchema, loadRagas } from './raga'
import { SWARASTHANAS } from './swaras'

const ragasYaml = readFileSync(join(__dirname, '..', 'data', 'ragas.yaml'), 'utf-8')
const generatedYaml = readFileSync(join(__dirname, '..', 'data', 'janyas.generated.yaml'), 'utf-8')

describe('loadRagas', () => {
  it('merges 72 generated melakartas with the curated janyas', () => {
    const ragas = loadRagas(ragasYaml)
    expect(ragas.filter((r) => r.kind === 'melakarta').length).toBe(72)
    expect(ragas.filter((r) => r.kind === 'janya').length).toBe(4)
  })

  it('rejects a janya missing a required field', () => {
    const broken = `
- id: broken
  name: Broken Raga
  kind: janya
  arohanam: [S]
  avarohanam: [S]
`
    expect(() => loadRagas(broken)).toThrow()
  })

  it('later sources override earlier ones by id (curated wins over generated)', () => {
    const generated = `
- id: hamsadhwani
  name: Hamsadhwani (wiki)
  kind: janya
  parentMelakartaNumber: 65
  arohanam: [S, R2, G3, P, N3, S]
  avarohanam: [S, N3, P, G3, R2, S]
  source: wikipedia:test
- id: only-generated
  name: Only Generated
  kind: janya
  parentMelakartaNumber: 1
  arohanam: [S, R1, G1, S]
  avarohanam: [S, G1, R1, S]
`
    const ragas = loadRagas(generated, ragasYaml)
    const hamsadhwani = ragas.find((r) => r.id === 'hamsadhwani')!
    expect(hamsadhwani.name).toBe('Hamsadhwani')
    expect(hamsadhwani.kind === 'janya' && hamsadhwani.parentMelakartaNumber).toBe(29)
    expect(ragas.find((r) => r.id === 'only-generated')).toBeDefined()
  })
})

describe('data/janyas.generated.yaml', () => {
  const ragas = loadRagas(generatedYaml, ragasYaml)
  const janyas = ragas.filter((r): r is Extract<typeof r, { kind: 'janya' }> => r.kind === 'janya')
  const validSwaras = new Set(SWARASTHANAS.map((s) => s.id))

  it('loads at least 400 janyas, all schema-valid with known swaras', () => {
    expect(janyas.length).toBeGreaterThanOrEqual(400)
    for (const j of janyas) {
      expect(() => JanyaSchema.parse(j)).not.toThrow()
      for (const s of [...j.arohanam, ...j.avarohanam]) expect(validSwaras.has(s), `${j.id}: ${s}`).toBe(true)
    }
  })

  it('has unique ids', () => {
    expect(new Set(janyas.map((j) => j.id)).size).toBe(janyas.length)
  })

  it('places well-known janyas under their conventional parents', () => {
    const parentOf = (id: string) => janyas.find((j) => j.id === id)?.parentMelakartaNumber
    expect(parentOf('kambhoji')).toBe(28)
    expect(parentOf('mohanam')).toBe(28)
    expect(parentOf('bilahari')).toBe(29)
    expect(parentOf('shreeranjani')).toBe(22)
    expect(parentOf('hindolam')).toBe(20)
    expect(janyas.filter((j) => j.parentMelakartaNumber === 28).length).toBeGreaterThan(40)
  })

  it('keeps Kambhoji’s bhashanga N3 in the avarohanam as written', () => {
    expect(janyas.find((j) => j.id === 'kambhoji')!.avarohanam).toContain('N3')
  })
})
