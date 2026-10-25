import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DemoClipsFileSchema, FingerprintsFileSchema, ParityFixtureSchema, HIST_BINS, type FingerprintEntry } from './contract'
import { distance, identify } from './identify'

const unit = (index: number): number[] => {
  const h = new Array(HIST_BINS).fill(0)
  h[index] = 1
  return h
}
const ref = (ragaKey: string, recordingId: string, hist: number[], ragaId: string | null = ragaKey): FingerprintEntry => ({ ragaKey, ragaId, recordingId, kind: 'recording', hist })

describe('distance', () => {
  it('cosine: identical = 0, orthogonal = 1, zero vector = 1', () => {
    expect(distance(unit(3), unit(3), 'cosine')).toBeCloseTo(0, 12)
    expect(distance(unit(3), unit(4), 'cosine')).toBeCloseTo(1, 12)
    expect(distance(new Array(HIST_BINS).fill(0), unit(4), 'cosine')).toBe(1)
  })

  it('l1: disjoint unit histograms are 2 apart', () => {
    expect(distance(unit(3), unit(4), 'l1')).toBe(2)
    expect(distance(unit(3), unit(3), 'l1')).toBe(0)
  })

  it('throws on a length mismatch instead of silently truncating', () => {
    expect(() => distance([1, 0], [1], 'cosine')).toThrow()
  })
})

describe('identify', () => {
  const refs = [ref('a', 'a1', unit(0)), ref('a', 'a2', unit(1)), ref('b', 'b1', unit(2)), ref('c', 'c1', unit(3), null)]

  it('ranks ragas by their nearest reference and reports similarity and margin', () => {
    const result = identify(unit(1), refs)
    expect(result.top.map((m) => m.ragaKey)).toEqual(['a', 'b', 'c'])
    expect(result.top[0]).toMatchObject({ ragaKey: 'a', nearestRecordingId: 'a2', distance: 0, similarity: 1 })
    expect(result.margin).toBeCloseTo(1, 12)
    expect(result.top[2].ragaId).toBeNull()
  })

  it('excludes the named recording so a clip never matches itself', () => {
    expect(identify(unit(1), refs).top[0].nearestRecordingId).toBe('a2')
    const held = identify(unit(1), refs, { excludeRecordingId: 'a2' })
    expect(held.top[0].nearestRecordingId).toBe('a1')
    expect(held.top[0].distance).toBeCloseTo(1, 12)
  })

  it('breaks ties by raga key so Python and TypeScript agree', () => {
    const tied = [ref('z', 'z1', unit(5)), ref('m', 'm1', unit(6))]
    expect(identify(unit(9), tied).top.map((m) => m.ragaKey)).toEqual(['m', 'z'])
  })

  it('returns what it can when fewer than topN ragas exist, margin 0 for one raga', () => {
    const one = identify(unit(0), [ref('a', 'a1', unit(0))])
    expect(one.top).toHaveLength(1)
    expect(one.margin).toBe(0)
  })

  it('l1 similarity stays in [0, 1]', () => {
    const m = identify(unit(0), refs, { metric: 'l1' }).top
    for (const match of m) {
      expect(match.similarity).toBeGreaterThanOrEqual(0)
      expect(match.similarity).toBeLessThanOrEqual(1)
    }
  })
})

describe('identify on the shipped data', () => {
  const dataDir = join(__dirname, '..', 'data')
  const fingerprints = FingerprintsFileSchema.parse(JSON.parse(readFileSync(join(dataDir, 'raga-fingerprints.json'), 'utf-8')))
  const clips = DemoClipsFileSchema.parse(JSON.parse(readFileSync(join(dataDir, 'demo-clips.json'), 'utf-8')))

  it('every demo clip runs end to end with its own recording excluded', () => {
    for (const clip of clips.clips) {
      const result = identify(clip.hist, fingerprints.entries, { excludeRecordingId: clip.recordingId })
      expect(result.top.length, clip.id).toBeGreaterThan(0)
      expect(result.top.every((m) => m.nearestRecordingId !== clip.recordingId), clip.id).toBe(true)
    }
  })
})

describe('parity with the Python classifier (activates when ml/ ships its fixture)', () => {
  const path = join(__dirname, '__fixtures__', 'knn-parity.json')
  const fingerprintsPath = join(__dirname, '..', 'data', 'raga-fingerprints.json')
  it.skipIf(!existsSync(path))('reproduces every expected top-3 and distance within 1e-6', () => {
    const fixture = ParityFixtureSchema.parse(JSON.parse(readFileSync(path, 'utf-8')))
    const refs = FingerprintsFileSchema.parse(JSON.parse(readFileSync(fingerprintsPath, 'utf-8'))).entries
    for (const q of fixture.queries) {
      const got = identify(q.hist, refs, { metric: fixture.metric, excludeRecordingId: q.excludeRecordingId }).top
      expect(got.map((m) => m.ragaKey)).toEqual(q.top3.map((t) => t.ragaKey))
      got.forEach((m, i) => expect(Math.abs(m.distance - q.top3[i].distance)).toBeLessThan(1e-6))
    }
  })
})
