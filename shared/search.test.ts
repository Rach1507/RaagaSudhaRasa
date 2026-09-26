import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadRagas } from './raga'
import { parseSwaraQuery, searchRagas } from './search'

const dataDir = join(__dirname, '..', 'data')
const ragas = loadRagas(readFileSync(join(dataDir, 'janyas.generated.yaml'), 'utf-8'), readFileSync(join(dataDir, 'ragas.yaml'), 'utf-8'))
const gray = () => 'gray' as const

describe('searchRagas', () => {
  it('needs two characters and caps at 7', () => {
    expect(searchRagas('k', ragas, gray)).toEqual([])
    expect(searchRagas('ka', ragas, gray).length).toBe(7)
  })

  it('ranks prefix matches first and ignores diacritics', () => {
    const hits = searchRagas('kambh', ragas, gray)
    expect(hits[0].name).toBe('Kāmbhoji')
    expect(hits[0].meta).toBe('janya of Harikambhoji')
  })

  it('finds chakras and melakartas with meta lines', () => {
    expect(searchRagas('bana', ragas, gray).some((h) => h.id === 'chakra-5')).toBe(true)
    expect(searchRagas('harikam', ragas, gray)[0]).toMatchObject({ id: 'melakarta-28', meta: 'melakarta #28' })
  })

  it('treats an all-swara query as a scale filter', () => {
    expect(parseSwaraQuery('g2 n2')).toEqual(['G2', 'N2'])
    expect(parseSwaraQuery('gowla')).toBeUndefined()
    const hits = searchRagas('G2 M1 D1 N2', ragas, gray, 500)
    expect(hits.every((h) => h.id !== 'mohanam')).toBe(true)
    expect(hits.some((h) => h.id === 'hindolam')).toBe(true)
  })
})
