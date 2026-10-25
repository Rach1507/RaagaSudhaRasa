import type { FingerprintEntry } from './contract'

// k-NN over raga fingerprints. This is the TypeScript half of the classifier;
// ml/knn.py is the Python half and shared/__fixtures__/knn-parity.json proves
// they agree. Keep the two definitions identical:
//
//   distance   cosine: 1 - cos(a, b)   (a zero vector has distance 1 to everything)
//              l1:     sum |a_i - b_i|
//   ranking    each raga is scored by the DISTANCE OF ITS NEAREST reference
//              (so top-3 needs no k above 1); ragas sorted ascending, ties by ragaKey
//   similarity cosine: 1 - distance;  l1: 1 - distance / 2   (both lie in [0, 1] for
//              histograms that sum to 1). It is a similarity, NOT a probability.
//   margin     distance of the 2nd raga minus the 1st (0 if only one raga)
export type Metric = 'cosine' | 'l1'

export interface IdentifyOptions {
  metric?: Metric
  // Leave this recording out of the references: a demo clip must never be
  // matched against its own recording (that would be a leaky test).
  excludeRecordingId?: string | null
  kinds?: FingerprintEntry['kind'][]
  topN?: number
}

export interface RagaMatch {
  ragaKey: string
  ragaId: string | null
  distance: number
  similarity: number
  nearestRecordingId: string
}

export interface IdentifyResult {
  top: RagaMatch[]
  margin: number
}

export function distance(a: readonly number[], b: readonly number[], metric: Metric): number {
  if (a.length !== b.length) throw new Error(`histogram length mismatch: ${a.length} vs ${b.length}`)
  if (metric === 'l1') {
    let sum = 0
    for (let i = 0; i < a.length; i++) sum += Math.abs(a[i] - b[i])
    return sum
  }
  let dot = 0
  let na = 0
  let nb = 0
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i]
    na += a[i] * a[i]
    nb += b[i] * b[i]
  }
  if (na === 0 || nb === 0) return 1
  return 1 - dot / Math.sqrt(na * nb)
}

export function identify(query: readonly number[], references: readonly FingerprintEntry[], options: IdentifyOptions = {}): IdentifyResult {
  const { metric = 'cosine', excludeRecordingId = null, kinds, topN = 3 } = options
  const best = new Map<string, RagaMatch>()

  for (const ref of references) {
    if (excludeRecordingId !== null && ref.recordingId === excludeRecordingId) continue
    if (kinds && !kinds.includes(ref.kind)) continue
    const d = distance(query, ref.hist, metric)
    const current = best.get(ref.ragaKey)
    if (!current || d < current.distance) {
      best.set(ref.ragaKey, {
        ragaKey: ref.ragaKey,
        ragaId: ref.ragaId,
        distance: d,
        similarity: metric === 'l1' ? 1 - d / 2 : 1 - d,
        nearestRecordingId: ref.recordingId,
      })
    }
  }

  const ranked = [...best.values()].sort((x, y) => x.distance - y.distance || x.ragaKey.localeCompare(y.ragaKey))
  const top = ranked.slice(0, topN)
  return { top, margin: ranked.length > 1 ? ranked[1].distance - ranked[0].distance : 0 }
}
