// Adapter seam, same shape as MediaProvider (YouTube/Spotify): each source
// tries to play a swara and reports whether it actually handled it, so
// callers can fall through to the next source.
export interface AudioSource {
  play(swaraId: string, shrutiHz: number, ragaId?: string): boolean
}
