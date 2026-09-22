import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { findSimilar, swaraDistance } from './similarity'
import { loadRagas } from './raga'

const ragasYaml = readFileSync(join(__dirname, '..', 'data', 'ragas.yaml'), 'utf-8')

describe('swaraDistance / findSimilar', () => {
  const ragas = loadRagas(ragasYaml)
  const mechakalyani = ragas.find((r) => r.id === 'melakarta-65')! // Mechakalyani
  const dheerasankarabharanam = ragas.find((r) => r.id === 'melakarta-29')! // Dheerasankarabharanam

  it('Mechakalyani and Dheerasankarabharanam differ by exactly 1 swara (M)', () => {
    expect(swaraDistance(mechakalyani, dheerasankarabharanam)).toBe(1)
  })

  it('a raga has distance 0 from itself', () => {
    expect(swaraDistance(mechakalyani, mechakalyani)).toBe(0)
  })

  it('findSimilar on Mechakalyani includes Dheerasankarabharanam within distance 1', () => {
    const similar = findSimilar(mechakalyani, ragas, 1)
    expect(similar.some((r) => r.id === 'melakarta-29')).toBe(true)
    expect(similar.some((r) => r.id === mechakalyani.id)).toBe(false)
  })
})
