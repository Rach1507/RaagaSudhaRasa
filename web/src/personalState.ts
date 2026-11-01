// Personal state (localStorage) — never mixed with canonical data (shared/, data/).
// Falls back to an in-memory store when no localStorage global exists (older
// Node under Vitest); tests can still override globalThis.localStorage to
// exercise the "saved position" path explicitly.
const POSITIONS_KEY = 'raga-graph-positions'
const memoryStore = new Map<string, string>()

function getStorage(): Pick<Storage, 'getItem' | 'setItem'> {
  if (typeof globalThis.localStorage !== 'undefined') return globalThis.localStorage
  return {
    getItem: (key) => memoryStore.get(key) ?? null,
    setItem: (key, value) => {
      memoryStore.set(key, value)
    },
  }
}

export interface Position {
  x: number
  y: number
}

function readPositions(): Record<string, Position> {
  const raw = getStorage().getItem(POSITIONS_KEY)
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, Position>
  } catch {
    return {}
  }
}

export function getSavedPosition(nodeId: string): Position | undefined {
  return readPositions()[nodeId]
}

export function savePosition(nodeId: string, position: Position): void {
  const positions = readPositions()
  positions[nodeId] = position
  getStorage().setItem(POSITIONS_KEY, JSON.stringify(positions))
}

// Drag offsets in the focus graph. A node's slot depends on what is in focus,
// so the offset is remembered per (focus, node) pair and reapplied whenever
// that same raga is the focus again.
const OFFSETS_KEY = 'raga-focus-offsets'

function readOffsets(): Record<string, Position> {
  const raw = getStorage().getItem(OFFSETS_KEY)
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, Position>
  } catch {
    return {}
  }
}

export function getOffset(focusId: string, nodeId: string): Position {
  return readOffsets()[`${focusId}|${nodeId}`] ?? { x: 0, y: 0 }
}

export function saveOffset(focusId: string, nodeId: string, offset: Position): void {
  const offsets = readOffsets()
  offsets[`${focusId}|${nodeId}`] = offset
  getStorage().setItem(OFFSETS_KEY, JSON.stringify(offsets))
}

const PROGRESS_KEY = 'raga-progress'
export type Progress = 'gray' | 'amber' | 'green'
const PROGRESS_CYCLE: Progress[] = ['gray', 'amber', 'green']

function readProgressMap(): Record<string, Progress> {
  const raw = getStorage().getItem(PROGRESS_KEY)
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, Progress>
  } catch {
    return {}
  }
}

export function getProgress(ragaId: string): Progress {
  return readProgressMap()[ragaId] ?? 'gray'
}

// Undefined when the user has never marked this id (melakartas then derive from children).
export function getExplicitProgress(ragaId: string): Progress | undefined {
  return readProgressMap()[ragaId]
}

export function cycleProgress(ragaId: string): Progress {
  const current = getProgress(ragaId)
  const next = PROGRESS_CYCLE[(PROGRESS_CYCLE.indexOf(current) + 1) % PROGRESS_CYCLE.length]
  const progressMap = readProgressMap()
  progressMap[ragaId] = next
  getStorage().setItem(PROGRESS_KEY, JSON.stringify(progressMap))
  return next
}

// Handwritten notes on the board, kept per page (Home or the focus id) in
// world coordinates so they stay put under pan and zoom.
const NOTES_KEY = 'raga-notes'
export const HOME_PAGE = 'home'

export interface Note {
  id: string
  x: number
  y: number
  text: string
  rot: number
}

function readNotes(): Record<string, Note[]> {
  const raw = getStorage().getItem(NOTES_KEY)
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, Note[]>
  } catch {
    return {}
  }
}

function writeNotes(all: Record<string, Note[]>): void {
  getStorage().setItem(NOTES_KEY, JSON.stringify(all))
}

export function getNotes(pageId: string): Note[] {
  return readNotes()[pageId] ?? []
}

// Insert or update; an empty note deletes itself.
export function saveNote(pageId: string, note: Note): Note[] {
  const all = readNotes()
  const others = (all[pageId] ?? []).filter((n) => n.id !== note.id)
  all[pageId] = note.text.trim() ? [...others, note] : others
  if (all[pageId].length === 0) delete all[pageId]
  writeNotes(all)
  return all[pageId] ?? []
}

export function deleteNote(pageId: string, id: string): Note[] {
  return saveNote(pageId, { id, x: 0, y: 0, text: '', rot: 0 })
}

// Songs you know in a raga, typed in by hand. Canonical songs live in
// data/songs.yaml; this list is personal and never mixed with it.
const MY_SONGS_KEY = 'raga-my-songs'

function readMySongs(): Record<string, string[]> {
  const raw = getStorage().getItem(MY_SONGS_KEY)
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, string[]>
  } catch {
    return {}
  }
}

export function getMySongs(ragaId: string): string[] {
  return readMySongs()[ragaId] ?? []
}

export function addMySong(ragaId: string, title: string): string[] {
  const clean = title.trim()
  const all = readMySongs()
  const current = all[ragaId] ?? []
  if (clean && !current.some((t) => t.toLowerCase() === clean.toLowerCase())) all[ragaId] = [...current, clean]
  getStorage().setItem(MY_SONGS_KEY, JSON.stringify(all))
  return all[ragaId] ?? []
}

export function removeMySong(ragaId: string, title: string): string[] {
  const all = readMySongs()
  all[ragaId] = (all[ragaId] ?? []).filter((t) => t !== title)
  if (all[ragaId].length === 0) delete all[ragaId]
  getStorage().setItem(MY_SONGS_KEY, JSON.stringify(all))
  return all[ragaId] ?? []
}

// Dataset songs you have struck off a raga's list (you don't know them, or
// disagree). Canonical data/songs.yaml stays untouched; this is a per-raga veto.
const HIDDEN_SONGS_KEY = 'raga-hidden-songs'

function readHidden(): Record<string, string[]> {
  const raw = getStorage().getItem(HIDDEN_SONGS_KEY)
  if (!raw) return {}
  try {
    return JSON.parse(raw) as Record<string, string[]>
  } catch {
    return {}
  }
}

export function getHiddenSongs(ragaId: string): string[] {
  return readHidden()[ragaId] ?? []
}

export function hideSong(ragaId: string, title: string): string[] {
  const all = readHidden()
  const current = all[ragaId] ?? []
  if (!current.includes(title)) all[ragaId] = [...current, title]
  getStorage().setItem(HIDDEN_SONGS_KEY, JSON.stringify(all))
  return all[ragaId] ?? []
}

export function restoreHiddenSongs(ragaId: string): void {
  const all = readHidden()
  delete all[ragaId]
  getStorage().setItem(HIDDEN_SONGS_KEY, JSON.stringify(all))
}
