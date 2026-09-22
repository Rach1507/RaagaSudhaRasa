import { SWARASTHANAS } from '../../../shared/swaras'
import type { AudioSource } from './AudioSource'

const SEMITONE_BY_ID = new Map(SWARASTHANAS.map((s) => [s.id, s.semitone]))

// Equal-tempered approximation — a stand-in, not "the real ratio". The
// moment a Swarasthana gets a real `ratio` (shared/swaras.ts), this is the
// one place to change: prefer ratio.num/ratio.den when present.
export function frequencyFor(swaraId: string, shrutiHz: number): number {
  const swara = SWARASTHANAS.find((s) => s.id === swaraId)
  if (swara?.ratio) {
    const [num, den] = swara.ratio
    return shrutiHz * (num / den)
  }
  const semitone = SEMITONE_BY_ID.get(swaraId)
  if (semitone === undefined) throw new Error(`Unknown swara id: ${swaraId}`)
  return shrutiHz * Math.pow(2, semitone / 12)
}

export class SynthAudioSource implements AudioSource {
  private readonly audioContext: () => AudioContext
  private readonly durationMs: number

  constructor(audioContext: () => AudioContext, durationMs = 500) {
    this.audioContext = audioContext
    this.durationMs = durationMs
  }

  play(swaraId: string, shrutiHz: number): boolean {
    const ctx = this.audioContext()
    const oscillator = ctx.createOscillator()
    oscillator.frequency.value = frequencyFor(swaraId, shrutiHz)
    oscillator.connect(ctx.destination)
    oscillator.start()
    oscillator.stop(ctx.currentTime + this.durationMs / 1000)
    return true
  }
}
