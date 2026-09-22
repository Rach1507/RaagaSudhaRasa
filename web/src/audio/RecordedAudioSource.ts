import { load } from 'js-yaml'
import type { AudioSource } from './AudioSource'

export function parseManifest(yamlText: string): Record<string, string> {
  try {
    const parsed = load(yamlText)
    return (parsed as Record<string, string> | undefined) ?? {}
  } catch {
    // js-yaml throws on an all-comment/empty document rather than returning undefined.
    return {}
  }
}

// Raga-specific entries ("<ragaId>:<swaraId>") win over a global swara entry.
export class RecordedAudioSource implements AudioSource {
  private readonly manifest: Record<string, string>
  private readonly publicBaseUrl: string

  constructor(manifest: Record<string, string>, publicBaseUrl = '/audio/') {
    this.manifest = manifest
    this.publicBaseUrl = publicBaseUrl
  }

  private lookup(swaraId: string, ragaId?: string): string | undefined {
    if (ragaId && this.manifest[`${ragaId}:${swaraId}`]) return this.manifest[`${ragaId}:${swaraId}`]
    return this.manifest[swaraId]
  }

  play(swaraId: string, _shrutiHz: number, ragaId?: string): boolean {
    const file = this.lookup(swaraId, ragaId)
    if (!file) return false
    const audio = new Audio(`${this.publicBaseUrl}${file}`)
    void audio.play()
    return true
  }
}
