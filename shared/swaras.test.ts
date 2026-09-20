import { describe, expect, it } from 'vitest'
import { SWARASTHANAS } from './swaras'

describe('SWARASTHANAS', () => {
  it('has all 16 swarasthanas', () => {
    expect(SWARASTHANAS.length).toBe(16)
  })

  it('maps onto 12 distinct semitones', () => {
    const semitones = new Set(SWARASTHANAS.map((s) => s.semitone))
    expect(semitones.size).toBe(12)
  })
})
