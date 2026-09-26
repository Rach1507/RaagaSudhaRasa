import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Progress } from './focusModel'
import { buildPanelContent } from './panelContent'
import { loadRagas } from './raga'
import { loadSongs } from './song'

const dataDir = join(__dirname, '..', 'data')
const ragas = loadRagas(readFileSync(join(dataDir, 'janyas.generated.yaml'), 'utf-8'), readFileSync(join(dataDir, 'ragas.yaml'), 'utf-8'))
const songs = loadSongs(readFileSync(join(dataDir, 'songs.yaml'), 'utf-8'))
const wellKnown = new Set(['kambhoji', 'mohanam', 'kedaragowla'])

function inputs(progress: Record<string, Progress> = {}) {
  return { ragas, songs, progressOf: (id: string) => progress[id] ?? ('gray' as Progress), isWellKnown: (id: string) => wellKnown.has(id) }
}

describe('buildPanelContent', () => {
  it('chakra: six melakartas as a clickable list, no scale', () => {
    const content = buildPanelContent('chakra-5', inputs())!
    expect(content.kind).toBe('chakra')
    expect(content.title).toBe('Bana')
    expect(content.list!.items.map((i) => i.id)).toContain('melakarta-28')
    expect(content.list!.items[3].meta).toBe('108 janyas')
    expect(content.arohanam).toEqual([])
  })

  it('melakarta: shelves cover every janya, named chips = marked + well-known', () => {
    const content = buildPanelContent('melakarta-28', inputs({ bahudari: 'green' }))!
    expect(content.subtitle).toContain('Chakra 5')
    expect(content.subtitleFocusId).toBe('chakra-5')
    expect(content.status).toBe('108 janyas · 1 learnt')
    expect(content.classification).toEqual(['Sampurna', 'Parent scale'])
    const shelves = content.shelves!
    expect(shelves.reduce((n, s) => n + s.count, 0)).toBe(108)
    const named = shelves.flatMap((s) => s.named.map((c) => c.id))
    expect(named).toEqual(expect.arrayContaining(['kambhoji', 'mohanam', 'kedaragowla', 'bahudari']))
    expect(named.length).toBe(4)
    expect(shelves.find((s) => s.id === 'bhashanga')!.named.map((c) => c.id)).toContain('kambhoji')
  })

  it('janya: parent subtitle, status with songs, close relatives excluding the parent', () => {
    const content = buildPanelContent('hamsadhwani', inputs({ hamsadhwani: 'amber' }))!
    expect(content.kind).toBe('janya')
    expect(content.subtitle).toContain('#29 Dheerasankarabharanam')
    expect(content.status).toBe('Familiar · 2 songs')
    expect(content.classification).toEqual(['Audava', 'Upanga'])
    expect(content.markLabel).toBe('Mark learnt')
    expect(content.list?.items.some((i) => i.id === 'melakarta-29')).toBe(false)
    expect(content.songs.map((s) => s.title)).toContain('Vatapi Ganapatim')
  })

  it('returns null for an unknown id', () => {
    expect(buildPanelContent('nope', inputs())).toBeNull()
  })
})
