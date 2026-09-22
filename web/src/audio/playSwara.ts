import type { AudioSource } from './AudioSource'

export function playSwara(sources: AudioSource[], swaraId: string, shrutiHz: number, ragaId?: string): boolean {
  for (const source of sources) {
    if (source.play(swaraId, shrutiHz, ragaId)) return true
  }
  return false
}

export function playArohanam(sources: AudioSource[], swaraIds: string[], shrutiHz: number, ragaId?: string, intervalMs = 500): void {
  swaraIds.forEach((swaraId, index) => {
    setTimeout(() => playSwara(sources, swaraId, shrutiHz, ragaId), index * intervalMs)
  })
}
