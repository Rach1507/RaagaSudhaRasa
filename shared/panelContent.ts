import { chakraId, chakraOfRaga, derivedMelakartaProgress, isChakraId, chakraNumberOf, janyasOf, melakartaId, type Progress } from './focusModel'
import { CHAKRA_NAMES, generateMelakartas } from './melakarta'
import type { Raga } from './raga'
import { classifyRaga } from './ragaClassification'
import { groupByShelf, SHELVES } from './shelves'
import { findSimilar } from './similarity'
import type { Song } from './song'
import { displaySwara } from './swaras'

export interface PanelSong {
  title: string
  links: Song['links']
}

// A clickable line in a list ("Six melakartas", "Close relatives").
export interface PanelListItem {
  id: string
  name: string
  progress: Progress
  meta: string
}

export interface PanelChip {
  id: string
  name: string
  progress: Progress
}

export interface PanelShelf {
  id: string
  name: string
  desc: string
  count: number
  named: PanelChip[]
  more: number
  // every janya on the shelf, named ones first, for the expanded view
  all: PanelChip[]
}

export interface PanelContent {
  kind: 'chakra' | 'melakarta' | 'janya'
  title: string
  subtitle: string
  // focus target when the subtitle is clicked (its chakra), if any
  subtitleFocusId?: string
  status: string
  classification: string[]
  arohanam: string[]
  avarohanam: string[]
  progress: Progress
  markLabel: string
  shelves?: PanelShelf[]
  janyaCount?: number
  list?: { title: string; items: PanelListItem[] }
  ragaSurabhiUrl?: string
  songs: PanelSong[]
}

export interface PanelInputs {
  ragas: Raga[]
  songs?: Song[]
  progressOf: (id: string) => Progress
  isWellKnown?: (id: string) => boolean
}

const MARK_LABEL: Record<Progress, string> = { gray: 'Mark familiar', amber: 'Mark learnt', green: 'Reset to not yet' }
const PROGRESS_WORD: Record<Progress, string> = { gray: 'Not yet', amber: 'Familiar', green: 'Learnt' }

function chakraSwaras(chakraNumber: number): string {
  const first = generateMelakartas()[(chakraNumber - 1) * 6].swaras
  return `${displaySwara(first.R)} ${displaySwara(first.G)} · ${displaySwara(first.M)}`
}

function chip(raga: Raga, progressOf: PanelInputs['progressOf']): PanelChip {
  return { id: raga.id, name: raga.name, progress: progressOf(raga.id) }
}

// Progress for any node id: melakartas derive from their children unless marked.
export function progressForPanel(ragas: Raga[], id: string, progressOf: PanelInputs['progressOf'], explicit: (id: string) => Progress | undefined): Progress {
  const raga = ragas.find((r) => r.id === id)
  if (raga?.kind === 'melakarta') return explicit(id) ?? derivedMelakartaProgress(ragas, raga.number, progressOf)
  return progressOf(id)
}

export function buildPanelContent(focusId: string, { ragas, songs = [], progressOf, isWellKnown = () => false }: PanelInputs): PanelContent | null {
  if (isChakraId(focusId)) {
    const n = chakraNumberOf(focusId)
    const members = ragas.filter((r): r is Raga & { kind: 'melakarta' } => r.kind === 'melakarta' && r.chakra.number === n)
    return {
      kind: 'chakra',
      title: CHAKRA_NAMES[n - 1],
      subtitle: `Chakra ${n} of 12 · shared swaras ${chakraSwaras(n)}`,
      status: `${members.reduce((sum, m) => sum + janyasOf(ragas, m.number).length, 0)} janyas across six melakartas`,
      classification: ['Grouping, not a raga'],
      arohanam: [],
      avarohanam: [],
      progress: 'gray',
      markLabel: '',
      list: {
        title: 'Six melakartas',
        items: members.map((m) => ({ id: m.id, name: `#${m.number} ${m.name}`, progress: progressOf(m.id), meta: `${janyasOf(ragas, m.number).length} janyas` })),
      },
      songs: [],
    }
  }

  const raga = ragas.find((r) => r.id === focusId)
  if (!raga) return null
  const progress = progressOf(raga.id)
  const ragaSongs = songs.filter((s) => s.ragaIds.includes(raga.id)).map((s) => ({ title: s.title, links: s.links }))
  const chakra = chakraOfRaga(raga)

  if (raga.kind === 'melakarta') {
    const kids = janyasOf(ragas, raga.number)
    const groups = groupByShelf(kids, raga)
    const shelves = SHELVES.map((shelf) => {
      const all = groups[shelf.id]
      const isNamed = (j: Raga) => progressOf(j.id) !== 'gray' || isWellKnown(j.id)
      const named = all.filter(isNamed).map((j) => chip(j, progressOf))
      const rest = all.filter((j) => !isNamed(j)).sort((a, b) => a.name.localeCompare(b.name)).map((j) => chip(j, progressOf))
      return { id: shelf.id, name: shelf.name, desc: shelf.desc, count: all.length, named, more: rest.length, all: [...named, ...rest] }
    })
    return {
      kind: 'melakarta',
      title: raga.name,
      subtitle: `Melakarta #${raga.number} · Chakra ${chakra} (${raga.chakra.name}) ↗`,
      subtitleFocusId: chakraId(chakra),
      status: `${kids.length} janyas · ${kids.filter((j) => progressOf(j.id) === 'green').length} learnt${songCount(ragaSongs.length)}`,
      classification: [...classifyRaga(raga), 'Parent scale'],
      arohanam: raga.arohanam,
      avarohanam: raga.avarohanam,
      progress,
      markLabel: MARK_LABEL[progress],
      shelves,
      janyaCount: kids.length,
      songs: ragaSongs,
      ragaSurabhiUrl: ragaSurabhiUrl(raga.name),
    }
  }

  const parent = ragas.find((r) => r.id === melakartaId(raga.parentMelakartaNumber))
  const relatives = findSimilar(raga, ragas, 1)
    .filter((r) => r.id !== parent?.id)
    .slice(0, 8)
    .map((r) => ({
      id: r.id,
      name: r.name,
      progress: progressOf(r.id),
      meta: r.kind === 'melakarta' ? `melakarta #${r.number}` : `janya of ${ragas.find((m) => m.id === melakartaId(r.parentMelakartaNumber))?.name ?? '#' + r.parentMelakartaNumber}`,
    }))
  return {
    kind: 'janya',
    title: raga.name,
    subtitle: `Janya of #${raga.parentMelakartaNumber} ${parent?.name ?? ''} · Chakra ${chakra} ${CHAKRA_NAMES[chakra - 1]} ↗`,
    subtitleFocusId: chakraId(chakra),
    status: `${PROGRESS_WORD[progress]}${songCount(ragaSongs.length)}`,
    classification: classifyRaga(raga, parent),
    arohanam: raga.arohanam,
    avarohanam: raga.avarohanam,
    progress,
    markLabel: MARK_LABEL[progress],
    list: relatives.length ? { title: 'Close relatives', items: relatives } : undefined,
    ragaSurabhiUrl: raga.ragaSurabhiUrl ?? ragaSurabhiUrl(raga.name),
    songs: ragaSongs,
  }
}

// " · 2 songs", or nothing when there are none. The count covers the list the
// panel shows: dataset songs minus struck-off ones, plus the ones you added.
const songCount = (n: number) => (n ? ` · ${n} song${n > 1 ? 's' : ''}` : '')

// Raga Surabhi's page for a raga, by its naming convention:
// https://www.ragasurabhi.com/carnatic-music/raga/raga--abheri.html
// A URL in the data (ragas.yaml) wins over this guess, for spellings that differ.
export function ragaSurabhiUrl(name: string): string {
  const slug = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
  return `https://www.ragasurabhi.com/carnatic-music/raga/raga--${slug}.html`
}
