import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadRagas } from './raga'
import { classifyRaga } from './ragaClassification'

const ragas = loadRagas(readFileSync(join(__dirname, '..', 'data', 'ragas.yaml'), 'utf-8'))
const byId = (id: string) => ragas.find((r) => r.id === id)!

describe('classifyRaga', () => {
  it('melakarta #29 is Sampurna, not vakra, no janya tag', () => {
    expect(classifyRaga(byId('melakarta-29'))).toEqual(['Sampurna'])
  })

  it('Hamsadhwani is Audava + Upanga of #29', () => {
    expect(classifyRaga(byId('hamsadhwani'), byId('melakarta-29'))).toEqual(['Audava', 'Upanga'])
  })

  it('detects a vakra line and mixed counts', () => {
    const vakra = { ...byId('mohanam'), arohanam: ['S', 'R2', 'G3', 'R2', 'P', 'D2', 'S'], avarohanam: ['S', 'D2', 'P', 'G3', 'R2', 'S'] }
    expect(classifyRaga(vakra)).toEqual(['Audava', 'Vakra'])
    const mixed = { ...byId('mohanam'), avarohanam: ['S', 'N3', 'D2', 'P', 'G3', 'R2', 'S'] }
    expect(classifyRaga(mixed)).toEqual(['Audava-Shadava'])
  })

  it('flags a foreign swara as Bhashanga', () => {
    const bhashanga = { ...byId('hamsadhwani'), arohanam: ['S', 'R2', 'G3', 'P', 'N2', 'S'] }
    expect(classifyRaga(bhashanga, byId('melakarta-29'))).toContain('Bhashanga')
  })
})
