import type { DemoClip } from '../../shared/contract'
import type { IdentifyResult } from '../../shared/identify'

// The Listen card's state machine (handoff v4 card: idle → clip list →
// thinking → done). No microphone in the MVP, so "idle" is the closed card and
// opening it goes straight to the demo clips. Pure so it can be unit-tested.
export type ListenState =
  | { phase: 'closed' }
  | { phase: 'clips' }
  | { phase: 'thinking'; clipId: string }
  | { phase: 'done'; clipId: string; result: IdentifyResult }

export type ListenAction =
  | { type: 'open' }
  | { type: 'choose'; clipId: string }
  | { type: 'resolve'; clipId: string; result: IdentifyResult }
  | { type: 'back' }
  | { type: 'close' }

export const CLOSED: ListenState = { phase: 'closed' }

export function listenReducer(state: ListenState, action: ListenAction): ListenState {
  switch (action.type) {
    case 'open':
      return state.phase === 'closed' ? { phase: 'clips' } : state
    case 'choose':
      return state.phase === 'clips' || state.phase === 'done' ? { phase: 'thinking', clipId: action.clipId } : state
    case 'resolve':
      // A result for a clip no longer being waited on is dropped (user moved on).
      return state.phase === 'thinking' && state.clipId === action.clipId ? { phase: 'done', clipId: action.clipId, result: action.result } : state
    case 'back':
      return state.phase === 'closed' ? state : { phase: 'clips' }
    case 'close':
      return CLOSED
  }
}

// How honest the demo is: the true raga is always revealed next to the guess.
export type Verdict = 'hit' | 'near' | 'miss'

export function verdict(result: IdentifyResult, clip: Pick<DemoClip, 'trueRagaKey'>): Verdict {
  if (result.top[0]?.ragaKey === clip.trueRagaKey) return 'hit'
  if (result.top.some((m) => m.ragaKey === clip.trueRagaKey)) return 'near'
  return 'miss'
}
