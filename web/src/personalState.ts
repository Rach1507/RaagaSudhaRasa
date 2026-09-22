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
