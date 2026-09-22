import { describe, expect, it } from 'vitest'
import { generateMelakartas } from './melakarta'
import { buildPanelContent } from './panelContent'
import { loadRagas } from './raga'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ragasYaml = readFileSync(join(__dirname, '..', 'data', 'ragas.yaml'), 'utf-8')

describe('buildPanelContent', () => {
  it('melakarta #29 (sampurna) highlights all 7 distinct semitones', () => {
    const m29 = generateMelakartas().find((m) => m.number === 29)!
    const ragas = loadRagas(ragasYaml)
    const raga = ragas.find((r) => r.id === `melakarta-${m29.number}`)!
    const content = buildPanelContent(raga)
    expect(content.title).toBe('Dheerasankarabharanam')
    expect(content.highlightedSemitones.length).toBe(7)
    expect(content.ragaSurabhiUrl).toBeUndefined()
  })

  it('Hamsadhwani (pentatonic janya) highlights 5 distinct semitones, no link seeded', () => {
    const ragas = loadRagas(ragasYaml)
    const hamsadhwani = ragas.find((r) => r.id === 'hamsadhwani')!
    const content = buildPanelContent(hamsadhwani)
    expect(content.title).toBe('Hamsadhwani')
    expect(content.highlightedSemitones.length).toBe(5)
    expect(content.subtitle).toContain('#29')
    expect(content.ragaSurabhiUrl).toBeUndefined()
  })
})
