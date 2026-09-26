import { describe, expect, it } from 'vitest'
import { backTo, focusOn, initialFocusState } from './focusState'

describe('focus state', () => {
  it('builds a trail and keeps the last five hops as recent, excluding the current', () => {
    let s = initialFocusState()
    for (const id of ['chakra-5', 'melakarta-28', 'kambhoji', 'kedaragowla', 'surutti', 'sahana', 'mohanam']) s = focusOn(s, id)
    expect(s.focus).toBe('mohanam')
    expect(s.trail.at(-1)).toBe('mohanam')
    expect(s.recent).toEqual(['sahana', 'surutti', 'kedaragowla', 'kambhoji', 'melakarta-28'])
    expect(s.recent).not.toContain('mohanam')
  })

  it('revisiting a raga moves it to the end of the trail instead of duplicating', () => {
    let s = focusOn(focusOn(focusOn(initialFocusState(), 'a'), 'b'), 'a')
    expect(s.trail).toEqual(['b', 'a'])
    s = focusOn(s, 'a')
    expect(s.trail).toEqual(['b', 'a'])
  })

  it('backTo truncates the trail; index -1 is Home', () => {
    const s = focusOn(focusOn(focusOn(initialFocusState(), 'a'), 'b'), 'c')
    expect(backTo(s, 0)).toMatchObject({ focus: 'a', trail: ['a'] })
    expect(backTo(s, -1)).toMatchObject({ focus: null, trail: [] })
  })
})
