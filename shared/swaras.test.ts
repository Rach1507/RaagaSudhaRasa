import { describe, expect, it } from 'vitest'
import { displayScale, displaySwara, SWARASTHANAS } from './swaras'

describe('displaySwara / displayScale', () => {
  it('renders subscripts and the upper-octave Sa', () => {
    expect(displaySwara('N3')).toBe('N₃')
    expect(displaySwara('P')).toBe('P')
    expect(displayScale(['S', 'R2', 'G3', 'P', 'N3', 'S'])).toEqual(['S', 'R₂', 'G₃', 'P', 'N₃', 'Ṡ'])
  })

  it('does not mark a descending scale opening S as upper octave (leading S is the anchor)', () => {
    // avarohanam starts on the upper S in reality but both ends are anchors; only the
    // last element gets the dot so arohanam/avarohanam rows read symmetrically.
    expect(displayScale(['S', 'N3', 'P', 'S'])).toEqual(['S', 'N₃', 'P', 'Ṡ'])
  })
})

describe('SWARASTHANAS', () => {
  it('has all 16 swarasthanas', () => {
    expect(SWARASTHANAS.length).toBe(16)
  })

  it('maps onto 12 distinct semitones', () => {
    const semitones = new Set(SWARASTHANAS.map((s) => s.semitone))
    expect(semitones.size).toBe(12)
  })
})
