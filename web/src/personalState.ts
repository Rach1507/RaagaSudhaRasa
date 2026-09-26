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

// Which melakartas currently show their janyas. Remembered so the map opens the
// way you left it; first visit = nothing expanded.
const EXPANDED_KEY = 'raga-expanded'

function readExpanded(): Set<string> {
  const raw = getStorage().getItem(EXPANDED_KEY)
  if (!raw) return new Set()
  try {
    return new Set(JSON.parse(raw) as string[])
  } catch {
    return new Set()
  }
}

export function isExpanded(nodeId: string): boolean {
  return readExpanded().has(nodeId)
}

export function setExpanded(nodeId: string, expanded: boolean): void {
  const set = readExpanded()
  if (expanded) set.add(nodeId)
  else set.delete(nodeId)
  getStorage().setItem(EXPANDED_KEY, JSON.stringify([...set]))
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

export function cycleProgress(ragaId: string): Progress {
  const current = getProgress(ragaId)
  const next = PROGRESS_CYCLE[(PROGRESS_CYCLE.indexOf(current) + 1) % PROGRESS_CYCLE.length]
  const progressMap = readProgressMap()
  progressMap[ragaId] = next
  getStorage().setItem(PROGRESS_KEY, JSON.stringify(progressMap))
  return next
}
