import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { loadSongs } from './song'

const songsYaml = readFileSync(join(__dirname, '..', 'data', 'songs.yaml'), 'utf-8')

describe('loadSongs', () => {
  it('loads the seeded songs', () => {
    const songs = loadSongs(songsYaml)
    expect(songs.length).toBe(5)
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
