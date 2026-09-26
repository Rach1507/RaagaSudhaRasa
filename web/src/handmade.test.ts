import { describe, expect, it } from 'vitest'
import { jitter, pick, rotateSvg } from './handmade'

describe('handmade jitter', () => {
  it('is deterministic for the same id + salt', () => {
    expect(jitter('hamsadhwani', 'size', 10)).toBe(jitter('hamsadhwani', 'size', 10))
  })

  it('stays within ±range and differs across ids/salts', () => {
    const values = ['a', 'b', 'c', 'd', 'e'].map((id) => jitter(id, 'x', 5))
    values.forEach((v) => expect(Math.abs(v)).toBeLessThanOrEqual(5))
    expect(new Set(values).size).toBeGreaterThan(1)
    expect(jitter('a', 'x', 5)).not.toBe(jitter('a', 'y', 5))
  })

  it('pick returns one of the options deterministically', () => {
    const options = ['p', 'q', 'r'] as const
    const chosen = pick('melakarta-29', 'variant', options)
    expect(options).toContain(chosen)
    expect(pick('melakarta-29', 'variant', options)).toBe(chosen)
  })

  it('rotateSvg wraps the body in a rotate group and keeps the root attrs', () => {
    const out = rotateSvg('<svg viewBox="0 0 100 100"><circle r="1"/></svg>', 33)
    expect(out).toBe('<svg viewBox="0 0 100 100"><g transform="rotate(33.0 50 50)"><circle r="1"/></g></svg>')
  })
})
