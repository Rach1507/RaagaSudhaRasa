import type { Raga } from './raga'

type SwaraFamily = 'R' | 'G' | 'M' | 'D' | 'N'
const FAMILIES: SwaraFamily[] = ['R', 'G', 'M', 'D', 'N']

// Which variant of each swara family (if any) a raga uses — S and P are
// invariant (every raga has them), so only these five matter for "how many
// swaras differ" between two ragas.
function swaraSlots(raga: Raga): Partial<Record<SwaraFamily, string>> {
  const slots: Partial<Record<SwaraFamily, string>> = {}
  for (const swaraId of raga.arohanam) {
    const letter = swaraId[0]
    if (letter === 'S' || letter === 'P') continue
    slots[letter as SwaraFamily] = swaraId
  }
  return slots
}

// Counts differing swara families — e.g. Mechakalyani vs Dheerasankarabharanam
// differ only in M (M2 vs M1), so distance is 1, matching how a musician
// would describe them ("one swara apart"), not a raw semitone-set difference.
export function swaraDistance(a: Raga, b: Raga): number {
  const slotsA = swaraSlots(a)
  const slotsB = swaraSlots(b)
  return FAMILIES.filter((family) => slotsA[family] !== slotsB[family]).length
}

export function findSimilar(raga: Raga, all: Raga[], maxDistance = 1): Raga[] {
  return all.filter((r) => r.id !== raga.id && swaraDistance(raga, r) <= maxDistance)
}
