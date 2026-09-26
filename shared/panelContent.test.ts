import { describe, expect, it } from 'vitest'
import { buildPanelContent } from './panelContent'
import { loadRagas } from './raga'
import { loadSongs } from './song'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const ragasYaml = readFileSync(join(__dirname, '..', 'data', 'ragas.yaml'), 'utf-8')
const songsYaml = readFileSync(join(__dirname, '..', 'data', 'songs.yaml'), 'utf-8')
const ragas = loadRagas(ragasYaml)
const byId = (id: string) => ragas.find((r) => r.id === id)!

describe('buildPanelContent', () => {
  it('melakarta #29 carries its name, chakra subtitle and Sampurna tag', () => {
    const content = buildPanelContent(byId('melakarta-29'))
    expect(content.title).toBe('Dheerasankarabharanam')
    expect(content.subtitle).toContain('Chakra 5')
    expect(content.classification).toEqual(['Sampurna'])
    expect(content.ragaSurabhiUrl).toBeUndefined()
  })

  it('Hamsadhwani gets janya classification against its parent', () => {
    const content = buildPanelContent(byId('hamsadhwani'), [], byId('melakarta-29'))
    expect(content.subtitle).toContain('#29')
    expect(content.classification).toEqual(['Audava', 'Upanga'])
  })

  it('attaches songs whose ragaIds include the selected raga, including ragamalikas', () => {
    const content = buildPanelContent(byId('hamsadhwani'), loadSongs(songsYaml))
    const titles = content.songs.map((s) => s.title)
    expect(titles).toContain('Vatapi Ganapatim')
    expect(titles).toContain('Bhavayami Raghuramam')
  })

  it('defaults to an empty songs list when none are passed', () => {
    expect(buildPanelContent(byId('hamsadhwani')).songs).toEqual([])
  })
})
