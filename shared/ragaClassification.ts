import type { Raga } from './raga'
import { SWARASTHANAS } from './swaras'

const SEMITONE_BY_ID = new Map(SWARASTHANAS.map((s) => [s.id, s.semitone]))

// Count of distinct swaras in one direction, excluding the closing S.
const COUNT_NAME: Record<number, string> = { 5: 'Audava', 6: 'Shadava', 7: 'Sampurna' }

function semitones(swaraIds: string[]): number[] {
  return swaraIds.map((id) => SEMITONE_BY_ID.get(id) ?? 0)
}

// Vakra = the line doubles back: arohanam must climb, avarohanam must fall.
// Both bounding S's are octave anchors (one low, one high) so only the
// interior swaras are compared.
function isVakra(swaraIds: string[], ascending: boolean): boolean {
  const interior = semitones(swaraIds.slice(1, -1))
  return interior.some((s, i) => i > 0 && (ascending ? s <= interior[i - 1] : s >= interior[i - 1]))
}

function countName(swaraIds: string[]): string {
  const distinct = new Set(swaraIds.slice(0, -1)).size
  return COUNT_NAME[distinct] ?? `${distinct}-swara`
}

export function classifyRaga(raga: Raga, parent?: Raga): string[] {
  const aro = countName(raga.arohanam)
  const ava = countName(raga.avarohanam)
  const tags = [aro === ava ? aro : `${aro}-${ava}`]

  if (isVakra(raga.arohanam, true) || isVakra(raga.avarohanam, false)) tags.push('Vakra')

  if (raga.kind === 'janya' && parent) {
    const parentSet = new Set(parent.arohanam)
    const foreign = [...raga.arohanam, ...raga.avarohanam].some((id) => !parentSet.has(id))
    tags.push(foreign ? 'Bhashanga' : 'Upanga')
  }

  return tags
}
