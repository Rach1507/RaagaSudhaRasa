import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadRagas } from './raga'
import { loadSongs } from './song'

const dataDir = join(__dirname, '..', 'data')
const songsYaml = readFileSync(join(dataDir, 'songs.yaml'), 'utf-8')

describe('loadSongs', () => {
  it('loads the song list with unique ids', () => {
    const songs = loadSongs(songsYaml)
    expect(songs.length).toBeGreaterThan(5)
    expect(new Set(songs.map((s) => s.id)).size).toBe(songs.length)
  })

  it('every song points at ragas that exist on the map', () => {
    const ragas = loadRagas(readFileSync(join(dataDir, 'janyas.generated.yaml'), 'utf-8'), readFileSync(join(dataDir, 'ragas.yaml'), 'utf-8'))
    const ids = new Set(ragas.map((r) => r.id))
    const missing = loadSongs(songsYaml).flatMap((s) => s.ragaIds.filter((id) => !ids.has(id)).map((id) => `${s.id} -> ${id}`))
    expect(missing).toEqual([])
  })

  it('supports a ragamalika with multiple ragaIds', () => {
    const songs = loadSongs(songsYaml)
    const ragamalika = songs.find((s) => s.id === 'bhavayami-raghuramam')!
    expect(ragamalika.ragaIds.length).toBeGreaterThan(1)
  })

  it('rejects a song missing a required field', () => {
    const broken = `
- id: broken
  ragaIds: [hamsadhwani]
  links: {}
`
    expect(() => loadSongs(broken)).toThrow()
  })
})
