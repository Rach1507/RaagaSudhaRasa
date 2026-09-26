import { beforeEach, describe, expect, it } from 'vitest'
import { cycleProgress, getProgress, isExpanded, setExpanded } from './personalState'

describe('expanded', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  it('starts collapsed and remembers toggles per node', () => {
    expect(isExpanded('melakarta-28')).toBe(false)
    setExpanded('melakarta-28', true)
    expect(isExpanded('melakarta-28')).toBe(true)
    expect(isExpanded('melakarta-29')).toBe(false)
    setExpanded('melakarta-28', false)
    expect(isExpanded('melakarta-28')).toBe(false)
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
