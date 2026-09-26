import { beforeEach, describe, expect, it } from 'vitest'
import { cycleProgress, getExplicitProgress, getOffset, getProgress, saveOffset } from './personalState'

describe('focus offsets', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  it('remembers a drag per (focus, node) pair only', () => {
    expect(getOffset('melakarta-28', 'kambhoji')).toEqual({ x: 0, y: 0 })
    saveOffset('melakarta-28', 'kambhoji', { x: 12, y: -8 })
    expect(getOffset('melakarta-28', 'kambhoji')).toEqual({ x: 12, y: -8 })
    expect(getOffset('kedaragowla', 'kambhoji')).toEqual({ x: 0, y: 0 })
  })

  it('explicit progress is undefined until marked', () => {
    expect(getExplicitProgress('melakarta-28')).toBeUndefined()
    cycleProgress('melakarta-28')
    expect(getExplicitProgress('melakarta-28')).toBe('amber')
  })
})

function freshLocalStorage() {
  const store = new Map<string, string>()
  ;(globalThis as unknown as { localStorage: Storage }).localStorage = {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value)
    },
    removeItem: (key: string) => store.delete(key),
    clear: () => store.clear(),
    key: () => null,
    length: 0,
  } as Storage
}

describe('progress', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  it('defaults to gray for an unmarked raga', () => {
    expect(getProgress('melakarta-29')).toBe('gray')
  })

  it('cycles gray -> amber -> green -> gray and persists', () => {
    expect(cycleProgress('melakarta-29')).toBe('amber')
    expect(getProgress('melakarta-29')).toBe('amber')

    expect(cycleProgress('melakarta-29')).toBe('green')
    expect(getProgress('melakarta-29')).toBe('green')

    expect(cycleProgress('melakarta-29')).toBe('gray')
    expect(getProgress('melakarta-29')).toBe('gray')
  })

  it('tracks progress independently per raga', () => {
    cycleProgress('melakarta-29')
    expect(getProgress('melakarta-65')).toBe('gray')
  })
})
