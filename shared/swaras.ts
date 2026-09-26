// 16 swarasthanas map onto 12 semitones — 4 enharmonic pairs (R2≡G1, R3≡G2,
// D2≡N1, D3≡N2) share a semitone but keep distinct labels, since which name
// applies depends on the raga's swara set (see CLAUDE.md domain guardrails).
// `ratio` (just intonation, relative to Sa) is deferred until sourced from a
// convention you trust — see DECISIONS.md 1b.
export interface Swarasthana {
  id: string
  name: string
  semitone: number
  ratio?: [number, number]
}

// Display form uses the conventional subscript notation (R₂, N₃); ids stay
// ASCII ("R2") for data files and lookups. The closing S of a scale is the
// upper octave, written Ṡ.
const SUBSCRIPT_DIGITS: Record<string, string> = { '1': '₁', '2': '₂', '3': '₃' }

export function displaySwara(id: string, { upperOctave = false }: { upperOctave?: boolean } = {}): string {
  if (id === 'S' && upperOctave) return 'Ṡ'
  return id.replace(/[123]$/, (d) => SUBSCRIPT_DIGITS[d])
}

// A scale's final S is the upper-octave anchor; everything else is displayed as-is.
export function displayScale(ids: string[]): string[] {
  return ids.map((id, i) => displaySwara(id, { upperOctave: i === ids.length - 1 && i > 0 && id === 'S' }))
}

export const SWARASTHANAS: Swarasthana[] = [
  { id: 'S', name: 'Shadjam', semitone: 0 },
  { id: 'R1', name: 'Shuddha Rishabham', semitone: 1 },
  { id: 'R2', name: 'Chatusruti Rishabham', semitone: 2 },
  { id: 'G1', name: 'Shuddha Gandharam', semitone: 2 },
  { id: 'R3', name: 'Shatsruti Rishabham', semitone: 3 },
  { id: 'G2', name: 'Sadharana Gandharam', semitone: 3 },
  { id: 'G3', name: 'Antara Gandharam', semitone: 4 },
  { id: 'M1', name: 'Shuddha Madhyamam', semitone: 5 },
  { id: 'M2', name: 'Prati Madhyamam', semitone: 6 },
  { id: 'P', name: 'Panchamam', semitone: 7 },
  { id: 'D1', name: 'Shuddha Dhaivatam', semitone: 8 },
  { id: 'D2', name: 'Chatusruti Dhaivatam', semitone: 9 },
  { id: 'N1', name: 'Shuddha Nishadam', semitone: 9 },
  { id: 'D3', name: 'Shatsruti Dhaivatam', semitone: 10 },
  { id: 'N2', name: 'Kaisiki Nishadam', semitone: 10 },
  { id: 'N3', name: 'Kakali Nishadam', semitone: 11 },
]
