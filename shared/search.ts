import { chakraId, melakartaId, type Progress } from './focusModel'
import { CHAKRA_NAMES } from './melakarta'
import type { Raga } from './raga'
import { SWARASTHANAS } from './swaras'

// Lightweight search for the focus graph: substring on names and aliases,
// or a swara query like "G2 N2" (every listed swara must be in the arohanam).
// Fuse.js fuzzy matching arrives with Block 2e; this is the seam it plugs into.
export interface SearchResult {
  id: string
  name: string
  meta: string
  progress: Progress
}

const SWARA_IDS = new Set(SWARASTHANAS.map((s) => s.id))

function fold(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
}

export function parseSwaraQuery(query: string): string[] | undefined {
  const tokens = query.trim().toUpperCase().split(/[\s,]+/).filter(Boolean)
  if (tokens.length === 0 || !tokens.every((t) => SWARA_IDS.has(t))) return undefined
  return tokens
}

export function searchRagas(query: string, ragas: Raga[], progressOf: (id: string) => Progress, max = 7): SearchResult[] {
  const q = fold(query.trim())
  if (q.length < 2) return []
  const parentName = (n: number) => ragas.find((r) => r.id === melakartaId(n))?.name ?? `#${n}`
  const describe = (r: Raga): SearchResult => ({
    id: r.id,
    name: r.name,
    meta: r.kind === 'melakarta' ? `melakarta #${r.number}` : `janya of ${parentName(r.parentMelakartaNumber)}`,
    progress: progressOf(r.id),
  })

  const swaras = parseSwaraQuery(query)
  if (swaras) {
    return ragas
      .filter((r) => swaras.every((s) => r.arohanam.includes(s) || r.avarohanam.includes(s)))
      .sort((a, b) => a.arohanam.length - b.arohanam.length || a.name.localeCompare(b.name))
      .slice(0, max)
      .map(describe)
  }

  const matches = (r: Raga) => fold(r.name).includes(q) || (r.kind === 'janya' && (r.aliases ?? []).some((a) => fold(a).includes(q)))
  const starts = (r: Raga) => fold(r.name).startsWith(q)
  const ragaHits = ragas
    .filter(matches)
    .sort((a, b) => Number(starts(b)) - Number(starts(a)) || a.name.length - b.name.length || a.name.localeCompare(b.name))
    .map(describe)
  const chakraHits = CHAKRA_NAMES.map((name, i) => ({ name, n: i + 1 }))
    .filter(({ name }) => fold(name).includes(q))
    .map(({ name, n }) => ({ id: chakraId(n), name, meta: `chakra ${n}`, progress: 'gray' as Progress }))
  return [...ragaHits, ...chakraHits].slice(0, max)
}
