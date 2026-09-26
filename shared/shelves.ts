import type { Raga } from './raga'
import { classifyRaga } from './ragaClassification'

// The five shelves a melakarta's janyas are sorted onto in the panel. A janya
// lands on exactly one: Bhashanga beats Vakra beats note count, since
// "borrows a note" is the more surprising fact about a raga than its length.
export const SHELVES = [
  { id: 'audava', name: 'Audava', desc: '5 notes' },
  { id: 'shadava', name: 'Shadava', desc: '6 notes' },
  { id: 'sampurna', name: 'Sampurna', desc: '7 notes' },
  { id: 'vakra', name: 'Vakra', desc: 'zig-zag scale' },
  { id: 'bhashanga', name: 'Bhashanga', desc: 'borrows a note' },
] as const

export type ShelfId = (typeof SHELVES)[number]['id']

export function shelfOf(janya: Raga, parent: Raga): ShelfId {
  const tags = classifyRaga(janya, parent)
  if (tags.includes('Bhashanga')) return 'bhashanga'
  if (tags.includes('Vakra')) return 'vakra'
  const distinct = new Set(janya.arohanam.slice(0, -1)).size
  return distinct <= 5 ? 'audava' : distinct === 6 ? 'shadava' : 'sampurna'
}

export function groupByShelf(janyas: Raga[], parent: Raga): Record<ShelfId, Raga[]> {
  const groups: Record<ShelfId, Raga[]> = { audava: [], shadava: [], sampurna: [], vakra: [], bhashanga: [] }
  for (const j of janyas) groups[shelfOf(j, parent)].push(j)
  return groups
}
