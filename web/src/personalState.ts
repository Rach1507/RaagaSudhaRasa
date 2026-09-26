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
