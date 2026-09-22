import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadRagas } from './raga'

const ragasYaml = readFileSync(join(__dirname, '..', 'data', 'ragas.yaml'), 'utf-8')

describe('loadRagas', () => {
  it('merges 72 generated melakartas with the seeded janyas', () => {
    const ragas = loadRagas(ragasYaml)
    expect(ragas.length).toBe(76)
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
})
