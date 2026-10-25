import { z } from 'zod'

// The seam between the ML track (Python, ml/) and the app (TypeScript, web/).
// The ML branch WRITES these files; the UI branch only READS them. This file
// is owned by main — if a schema must change, change it here and rebase.
//
// Any file may carry `stub: true`: synthetic placeholder data used to build
// the UI before real ML output exists. The UI must show a visible banner for
// it (see isStub), so stub numbers can never be mistaken for results.
export const HIST_BINS = 120

const Hist = z
  .array(z.number().finite().min(0))
  .length(HIST_BINS)
  .refine((h) => Math.abs(h.reduce((a, b) => a + b, 0) - 1) < 1e-3, 'histogram must sum to 1')

// null ragaId = the raga is in Saraga but not (yet) a node on the map.
const RagaId = z.string().nullable()

export const FingerprintEntrySchema = z.object({
  ragaKey: z.string().min(1),
  ragaId: RagaId,
  recordingId: z.string().min(1),
  kind: z.enum(['recording', 'window']),
  hist: Hist,
})

export const FingerprintsFileSchema = z.object({
  stub: z.boolean().optional(),
  version: z.literal(1),
  bins: z.literal(HIST_BINS),
  source: z.string(),
  entries: z.array(FingerprintEntrySchema).min(1),
})

export const DemoClipSchema = z.object({
  id: z.string().min(1),
  recordingId: z.string().min(1),
  trueRagaKey: z.string().min(1),
  trueRagaId: RagaId,
  label: z.string().optional(),
  hist: Hist,
  // downsampled cents-above-tonic contour (0..1200) for drawing; may be empty
  trace: z.array(z.number()),
})

export const DemoClipsFileSchema = z.object({
  stub: z.boolean().optional(),
  version: z.literal(1),
  clips: z.array(DemoClipSchema).min(1),
})

const Interval = z.tuple([z.number(), z.number()])

export const EvalFileSchema = z.object({
  stub: z.boolean().optional(),
  version: z.literal(1),
  protocol: z.string(),
  k: z.number().int().min(1),
  metric: z.enum(['cosine', 'l1']),
  nRagas: z.number().int().min(0),
  nRecordings: z.number().int().min(0),
  top1: z.number().min(0).max(1),
  top3: z.number().min(0).max(1),
  top1CI: Interval,
  top3CI: Interval,
  baselines: z.object({ majority: z.number().min(0).max(1), random: z.number().min(0).max(1) }),
  perRaga: z.array(z.object({ ragaKey: z.string(), recall: z.number().min(0).max(1), n: z.number().int().min(0) })),
  belowTarget: z.boolean().optional(),
  notes: z.string().optional(),
})

// Python writes these; the TypeScript identify() must reproduce them exactly.
export const ParityFixtureSchema = z.object({
  version: z.literal(1),
  metric: z.enum(['cosine', 'l1']),
  queries: z
    .array(
      z.object({
        hist: Hist,
        excludeRecordingId: z.string().nullable(),
        top3: z.array(z.object({ ragaKey: z.string(), distance: z.number() })).min(1).max(3),
      }),
    )
    .min(1),
})

export type FingerprintEntry = z.infer<typeof FingerprintEntrySchema>
export type FingerprintsFile = z.infer<typeof FingerprintsFileSchema>
export type DemoClip = z.infer<typeof DemoClipSchema>
export type DemoClipsFile = z.infer<typeof DemoClipsFileSchema>
export type EvalFile = z.infer<typeof EvalFileSchema>
export type ParityFixture = z.infer<typeof ParityFixtureSchema>

export const isStub = (file: { stub?: boolean }): boolean => file.stub === true

export const STUB_BANNER = 'STUB, not real results'
