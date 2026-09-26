import type { Raga } from './raga'
import { classifyRaga } from './ragaClassification'
import type { Song } from './song'

export interface PanelSong {
  title: string
  links: Song['links']
}

export interface PanelContent {
  title: string
  subtitle: string
  arohanam: string[]
  avarohanam: string[]
  classification: string[]
  ragaSurabhiUrl?: string
  songs: PanelSong[]
}

export function buildPanelContent(raga: Raga, songs: Song[] = [], parent?: Raga): PanelContent {
  const subtitle =
    raga.kind === 'melakarta' ? `Melakarta #${raga.number} · Chakra ${raga.chakra.number} (${raga.chakra.name})` : `Janya of Melakarta #${raga.parentMelakartaNumber}`

  return {
    title: raga.name,
    subtitle,
    arohanam: raga.arohanam,
    avarohanam: raga.avarohanam,
    classification: classifyRaga(raga, parent),
    ragaSurabhiUrl: raga.kind === 'janya' ? raga.ragaSurabhiUrl : undefined,
    songs: songs.filter((s) => s.ragaIds.includes(raga.id)).map((s) => ({ title: s.title, links: s.links })),
  }
}
