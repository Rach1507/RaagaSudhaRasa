import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { DemoClipsFileSchema, EvalFileSchema, FingerprintsFileSchema, HIST_BINS, isStub, ParityFixtureSchema } from './contract'

const dataDir = join(__dirname, '..', 'data')
const read = (name: string) => JSON.parse(readFileSync(join(dataDir, name), 'utf-8'))

describe('data/*.json follow the ML/app contract', () => {
  const fingerprints = FingerprintsFileSchema.parse(read('raga-fingerprints.json'))
  const clips = DemoClipsFileSchema.parse(read('demo-clips.json'))
  const evaluation = EvalFileSchema.parse(read('ml-eval.json'))

  it('all three files parse against their schemas', () => {
    expect(fingerprints.entries.length).toBeGreaterThan(0)
    expect(clips.clips.length).toBeGreaterThan(0)
    expect(evaluation.protocol.length).toBeGreaterThan(0)
  })

  it('stub is all-or-nothing: either every file is a stub or none is', () => {
    const flags = [isStub(fingerprints), isStub(clips), isStub(evaluation)]
    expect(new Set(flags).size).toBe(1)
  })

  it('every demo clip names a raga that exists in the fingerprints and has a recording to exclude', () => {
    const keys = new Set(fingerprints.entries.map((e) => e.ragaKey))
    const recordings = new Set(fingerprints.entries.map((e) => e.recordingId))
    for (const clip of clips.clips) {
      expect(keys.has(clip.trueRagaKey), clip.id).toBe(true)
      expect(recordings.has(clip.recordingId), clip.id).toBe(true)
    }
  })

  it('a raga key always maps to one ragaId', () => {
    const idByKey = new Map<string, string | null>()
    for (const e of fingerprints.entries) {
      if (idByKey.has(e.ragaKey)) expect(idByKey.get(e.ragaKey), e.ragaKey).toBe(e.ragaId)
      idByKey.set(e.ragaKey, e.ragaId)
    }
  })

  it('non-stub data must carry real evidence: results above zero and a source that is not a stub', () => {
    if (isStub(evaluation)) return
    expect(evaluation.nRecordings).toBeGreaterThan(0)
    expect(evaluation.baselines.majority).toBeGreaterThan(0)
    expect(fingerprints.source).not.toMatch(/stub|synthetic/i)
  })
})

describe('schema guards', () => {
  it('rejects a histogram of the wrong length or that does not sum to 1', () => {
    const entry = { ragaKey: 'x', ragaId: null, recordingId: 'r', kind: 'recording' as const }
    const base = { version: 1 as const, bins: HIST_BINS, source: 's' }
    expect(() => FingerprintsFileSchema.parse({ ...base, entries: [{ ...entry, hist: [1] }] })).toThrow()
    expect(() => FingerprintsFileSchema.parse({ ...base, entries: [{ ...entry, hist: new Array(HIST_BINS).fill(0.5) }] })).toThrow()
    expect(() => FingerprintsFileSchema.parse({ ...base, entries: [{ ...entry, hist: new Array(HIST_BINS).fill(1 / HIST_BINS) }] })).not.toThrow()
  })
})

describe('parity fixture (appears with the ML output)', () => {
  const path = join(__dirname, '__fixtures__', 'knn-parity.json')
  it.skipIf(!existsSync(path))('validates against the schema', () => {
    expect(() => ParityFixtureSchema.parse(JSON.parse(readFileSync(path, 'utf-8')))).not.toThrow()
  })
})
