import type { Raga } from './raga'
import { SWARASTHANAS } from './swaras'

const SEMITONE_BY_ID = new Map(SWARASTHANAS.map((s) => [s.id, s.semitone]))

export interface PanelContent {
  title: string
  subtitle: string
  arohanam: string[]
  avarohanam: string[]
  highlightedSemitones: number[]
  ragaSurabhiUrl?: string
}

export function buildPanelContent(raga: Raga): PanelContent {
  const highlightedSemitones = [...new Set(raga.arohanam.map((id) => SEMITONE_BY_ID.get(id)).filter((s): s is number => s !== undefined))].sort(
    (a, b) => a - b,
  )

  const subtitle =
    raga.kind === 'melakarta' ? `Melakarta #${raga.number} · Chakra ${raga.chakra.number} (${raga.chakra.name})` : `Janya of Melakarta #${raga.parentMelakartaNumber}`

  return {
    title: raga.name,
    subtitle,
    arohanam: raga.arohanam,
    avarohanam: raga.avarohanam,
    highlightedSemitones,
    ragaSurabhiUrl: raga.kind === 'janya' ? raga.ragaSurabhiUrl : undefined,
  }
}
