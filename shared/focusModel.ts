import { CHAKRA_NAMES } from './melakarta'
import type { Raga } from './raga'
import { findSimilar } from './similarity'

// What the map shows around one focused raga (or chakra, or nothing = Home).
// Pure: takes the raga list plus two lookups the UI owns (progress, well-known
// tier) and returns who sits on which ring. Geometry is the web layer's job.
export type Progress = 'gray' | 'amber' | 'green'
export type FocusKind = 'home' | 'chakra' | 'melakarta' | 'janya'

export interface RingNode {
  id: string
  label: string
  kind: 'chakra' | 'melakarta' | 'janya'
  role: 'centre' | 'parent' | 'family' | 'relative'
  count?: number // janya count, for chakra/melakarta blobs
}

export interface FocusView {
  kind: FocusKind
  centre?: RingNode
  ring1: RingNode[]
  ring2: RingNode[]
  haloCount: number
  chakraNumber?: number
}

export interface FocusInputs {
  ragas: Raga[]
  progressOf: (id: string) => Progress
  isWellKnown: (id: string) => boolean
  ring1Max?: number
  ring2Max?: number
}

const PROGRESS_RANK: Record<Progress, number> = { green: 0, amber: 1, gray: 2 }

export const chakraId = (n: number) => `chakra-${n}`
export const melakartaId = (n: number) => `melakarta-${n}`
export const isChakraId = (id: string) => /^chakra-\d+$/.test(id)
export const chakraNumberOf = (id: string) => Number(id.slice('chakra-'.length))

export function janyasOf(ragas: Raga[], melakartaNumber: number): Raga[] {
  return ragas.filter((r): r is Raga & { kind: 'janya' } => r.kind === 'janya' && r.parentMelakartaNumber === melakartaNumber)
}

export function chakraOfRaga(raga: Raga): number {
  return raga.kind === 'melakarta' ? raga.chakra.number : Math.ceil(raga.parentMelakartaNumber / 6)
}

export function chakraOfId(ragas: Raga[], id: string): number | undefined {
  if (isChakraId(id)) return chakraNumberOf(id)
  const raga = ragas.find((r) => r.id === id)
  return raga ? chakraOfRaga(raga) : undefined
}

// A melakarta's colour comes from its children unless marked directly:
// three learnt janyas make the parent feel learnt, one makes it familiar.
export function derivedMelakartaProgress(ragas: Raga[], melakartaNumber: number, progressOf: (id: string) => Progress): Progress {
  const greens = janyasOf(ragas, melakartaNumber).filter((j) => progressOf(j.id) === 'green').length
  return greens >= 3 ? 'green' : greens >= 1 ? 'amber' : 'gray'
}

function node(raga: Raga, role: RingNode['role'], count?: number): RingNode {
  const label = raga.kind === 'melakarta' ? `#${raga.number} ${raga.name}` : raga.name
  return { id: raga.id, label, kind: raga.kind, role, count }
}

// Learnt first, then familiar, then the curated tier, then the rest alphabetically —
// so the ring shows what you know before what everybody knows.
export function rankFamily(janyas: Raga[], { progressOf, isWellKnown }: Pick<FocusInputs, 'progressOf' | 'isWellKnown'>): Raga[] {
  return [...janyas].sort((a, b) => {
    const p = PROGRESS_RANK[progressOf(a.id)] - PROGRESS_RANK[progressOf(b.id)]
    if (p !== 0) return p
    const w = Number(isWellKnown(b.id)) - Number(isWellKnown(a.id))
    if (w !== 0) return w
    return a.name.localeCompare(b.name)
  })
}

// Ring 1 only shows janyas worth naming: marked or well-known. If there are none, the
// first few alphabetically stand in so a fresh melakarta is never an empty ring.
function namedFamily(janyas: Raga[], inputs: FocusInputs, max: number): Raga[] {
  const ranked = rankFamily(janyas, inputs)
  const named = ranked.filter((j) => inputs.progressOf(j.id) !== 'gray' || inputs.isWellKnown(j.id))
  return (named.length ? named : ranked).slice(0, max)
}

export function buildFocusView(focus: string | null, inputs: FocusInputs): FocusView {
  const { ragas, ring1Max = 12, ring2Max = 6 } = inputs
  const melakartas = ragas.filter((r): r is Raga & { kind: 'melakarta' } => r.kind === 'melakarta')

  if (!focus) {
    const ring1 = CHAKRA_NAMES.map((name, i) => {
      const n = i + 1
      const count = melakartas.filter((m) => m.chakra.number === n).reduce((sum, m) => sum + janyasOf(ragas, m.number).length, 0)
      return { id: chakraId(n), label: name, kind: 'chakra' as const, role: 'family' as const, count }
    })
    return { kind: 'home', ring1, ring2: [], haloCount: 0 }
  }

  if (isChakraId(focus)) {
    const n = chakraNumberOf(focus)
    const members = melakartas.filter((m) => m.chakra.number === n)
    return {
      kind: 'chakra',
      chakraNumber: n,
      centre: { id: focus, label: CHAKRA_NAMES[n - 1], kind: 'chakra', role: 'centre' },
      ring1: members.map((m) => node(m, 'family', janyasOf(ragas, m.number).length)),
      ring2: [],
      haloCount: 0,
    }
  }

  const raga = ragas.find((r) => r.id === focus)
  if (!raga) return { kind: 'home', ring1: [], ring2: [], haloCount: 0 }

  if (raga.kind === 'melakarta') {
    const kids = janyasOf(ragas, raga.number)
    const ring1 = namedFamily(kids, inputs, ring1Max).map((j) => node(j, 'family'))
    const ring2 = findSimilar(raga, melakartas, 1)
      .slice(0, ring2Max)
      .map((m) => node(m, 'relative'))
    return { kind: 'melakarta', chakraNumber: raga.chakra.number, centre: node(raga, 'centre'), ring1, ring2, haloCount: kids.length - ring1.length }
  }

  const parent = melakartas.find((m) => m.number === raga.parentMelakartaNumber)!
  // Relatives you know or would recognise first; a melakarta relative beats an obscure janya.
  const relatives = rankFamily(
    findSimilar(raga, ragas, 1).filter((r) => r.id !== parent.id),
    { progressOf: inputs.progressOf, isWellKnown: (id) => inputs.isWellKnown(id) || id.startsWith('melakarta-') },
  ).slice(0, ring2Max)
  const relativeIds = new Set(relatives.map((r) => r.id))
  const siblings = namedFamily(
    janyasOf(ragas, raga.parentMelakartaNumber).filter((j) => j.id !== raga.id && !relativeIds.has(j.id)),
    inputs,
    Math.max(0, ring1Max - 4),
  )
  return {
    kind: 'janya',
    chakraNumber: parent.chakra.number,
    centre: node(raga, 'centre'),
    ring1: [node(parent, 'parent'), ...siblings.map((j) => node(j, 'family'))],
    ring2: relatives.map((r) => node(r, 'relative')),
    haloCount: 0,
  }
}
