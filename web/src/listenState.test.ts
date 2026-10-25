import { describe, expect, it } from 'vitest'
import type { IdentifyResult } from '../../shared/identify'
import { CLOSED, listenReducer, verdict, type ListenState } from './listenState'

const match = (ragaKey: string, distance: number) => ({ ragaKey, ragaId: ragaKey, distance, similarity: 1 - distance, nearestRecordingId: `${ragaKey}-1` })
const result: IdentifyResult = { top: [match('mohanam', 0.1), match('kamas', 0.3), match('todi', 0.5)], margin: 0.2 }

describe('listen card state machine', () => {
  it('walks closed → clips → thinking → done', () => {
    let state: ListenState = CLOSED
    state = listenReducer(state, { type: 'open' })
    expect(state).toEqual({ phase: 'clips' })
    state = listenReducer(state, { type: 'choose', clipId: 'c1' })
    expect(state).toEqual({ phase: 'thinking', clipId: 'c1' })
    state = listenReducer(state, { type: 'resolve', clipId: 'c1', result })
    expect(state).toEqual({ phase: 'done', clipId: 'c1', result })
  })

  it('ignores a result for a clip that is no longer awaited', () => {
    const thinking: ListenState = { phase: 'thinking', clipId: 'c2' }
    expect(listenReducer(thinking, { type: 'resolve', clipId: 'c1', result })).toBe(thinking)
    expect(listenReducer({ phase: 'clips' }, { type: 'resolve', clipId: 'c1', result })).toEqual({ phase: 'clips' })
  })

  it('can pick another clip from the result, go back to the list, or close', () => {
    const done: ListenState = { phase: 'done', clipId: 'c1', result }
    expect(listenReducer(done, { type: 'choose', clipId: 'c2' })).toEqual({ phase: 'thinking', clipId: 'c2' })
    expect(listenReducer(done, { type: 'back' })).toEqual({ phase: 'clips' })
    expect(listenReducer(done, { type: 'close' })).toEqual(CLOSED)
    expect(listenReducer(CLOSED, { type: 'back' })).toEqual(CLOSED)
  })

  it('open only acts on a closed card', () => {
    const done: ListenState = { phase: 'done', clipId: 'c1', result }
    expect(listenReducer(done, { type: 'open' })).toBe(done)
  })
})

describe('verdict', () => {
  it('is honest about hits, near misses and misses', () => {
    expect(verdict(result, { trueRagaKey: 'mohanam' })).toBe('hit')
    expect(verdict(result, { trueRagaKey: 'todi' })).toBe('near')
    expect(verdict(result, { trueRagaKey: 'kambhoji' })).toBe('miss')
  })
})
