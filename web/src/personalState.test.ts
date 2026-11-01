import { beforeEach, describe, expect, it } from 'vitest'
import { addMySong, cycleProgress, deleteNote, getHiddenSongs, getMySongs, hideSong, removeMySong, restoreHiddenSongs, getExplicitProgress, getNotes, getOffset, getProgress, saveNote, saveOffset } from './personalState'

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

describe('notes', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  it('saves and loads a note per page, in world coordinates', () => {
    saveNote('home', { id: 'n1', x: 120, y: 80, text: 'gamaka here', rot: -2 })
    expect(getNotes('home')).toEqual([{ id: 'n1', x: 120, y: 80, text: 'gamaka here', rot: -2 }])
    saveNote('home', { id: 'n1', x: 150, y: 90, text: 'gamaka here', rot: -2 })
    expect(getNotes('home')).toHaveLength(1)
    expect(getNotes('home')[0].x).toBe(150)
  })

  it('keeps pages apart', () => {
    saveNote('home', { id: 'n1', x: 1, y: 1, text: 'a', rot: 0 })
    saveNote('kambhoji', { id: 'n2', x: 2, y: 2, text: 'b', rot: 0 })
    expect(getNotes('home').map((n) => n.id)).toEqual(['n1'])
    expect(getNotes('kambhoji').map((n) => n.id)).toEqual(['n2'])
    expect(getNotes('melakarta-28')).toEqual([])
  })

  it('an empty note deletes itself', () => {
    saveNote('home', { id: 'n1', x: 1, y: 1, text: 'draft', rot: 0 })
    saveNote('home', { id: 'n1', x: 1, y: 1, text: '   ', rot: 0 })
    expect(getNotes('home')).toEqual([])
    saveNote('home', { id: 'n2', x: 1, y: 1, text: 'keep', rot: 0 })
    deleteNote('home', 'n2')
    expect(getNotes('home')).toEqual([])
  })

  it('survives a reload (fresh read from storage)', () => {
    saveNote('home', { id: 'n1', x: 5, y: 6, text: 'remember', rot: 1 })
    const raw = globalThis.localStorage.getItem('raga-notes')!
    expect(JSON.parse(raw)).toEqual({ home: [{ id: 'n1', x: 5, y: 6, text: 'remember', rot: 1 }] })
  })
})

describe('songs I know', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  it('adds, de-duplicates and removes per raga', () => {
    expect(getMySongs('mohanam')).toEqual([])
    addMySong('mohanam', '  Nannu Palimpa ')
    addMySong('mohanam', 'nannu palimpa')
    addMySong('mohanam', 'Mohana Rama')
    expect(getMySongs('mohanam')).toEqual(['Nannu Palimpa', 'Mohana Rama'])
    expect(getMySongs('kambhoji')).toEqual([])
    removeMySong('mohanam', 'Nannu Palimpa')
    expect(getMySongs('mohanam')).toEqual(['Mohana Rama'])
    addMySong('kambhoji', '   ')
    expect(getMySongs('kambhoji')).toEqual([])
  })
})

describe('hidden dataset songs', () => {
  beforeEach(() => {
    freshLocalStorage()
  })

  it('hides per raga and restores all at once', () => {
    hideSong('mohanam', 'Mohana Rama')
    hideSong('mohanam', 'Mohana Rama')
    expect(getHiddenSongs('mohanam')).toEqual(['Mohana Rama'])
    expect(getHiddenSongs('hindolam')).toEqual([])
    restoreHiddenSongs('mohanam')
    expect(getHiddenSongs('mohanam')).toEqual([])
  })
})
