import { describe, expect, it } from 'vitest'
import type { AudioSource } from './AudioSource'
import { parseManifest, RecordedAudioSource } from './RecordedAudioSource'
import { frequencyFor } from './SynthAudioSource'
import { playSwara } from './playSwara'

describe('frequencyFor', () => {
  it('computes equal-tempered frequency from semitone when no ratio is set', () => {
    expect(frequencyFor('S', 220)).toBeCloseTo(220, 5)
    expect(frequencyFor('P', 220)).toBeCloseTo(220 * Math.pow(2, 7 / 12), 5)
  })

  it('throws for an unknown swara id', () => {
    expect(() => frequencyFor('X9', 220)).toThrow()
  })
})

describe('parseManifest', () => {
  it('returns an empty map for an all-comment manifest', () => {
    expect(parseManifest('# just a comment\n')).toEqual({})
  })

  it('parses real entries', () => {
    expect(parseManifest('S: swaras/sa.mp3\n')).toEqual({ S: 'swaras/sa.mp3' })
  })
})

describe('playSwara fallback chain', () => {
  it('falls through to the next source when the first does not handle it', () => {
    const calls: string[] = []
    const unhandled: AudioSource = {
      play: () => {
        calls.push('unhandled')
        return false
      },
    }
    const handled: AudioSource = {
      play: () => {
        calls.push('handled')
        return true
      },
    }
    const result = playSwara([unhandled, handled], 'S', 220)
    expect(result).toBe(true)
    expect(calls).toEqual(['unhandled', 'handled'])
  })

  it('returns false if no source handles it', () => {
    const neverHandles: AudioSource = { play: () => false }
    expect(playSwara([neverHandles], 'S', 220)).toBe(false)
  })

  it('RecordedAudioSource reports unhandled when the manifest has no entry', () => {
    const source = new RecordedAudioSource({})
    expect(source.play('S', 220)).toBe(false)
  })
})
