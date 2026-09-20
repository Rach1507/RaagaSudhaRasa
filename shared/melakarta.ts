// 72 melakarta names + 12 chakra names sourced from Wikipedia's Melakarta
// article (en.wikipedia.org/wiki/Melakarta), cross-checked row-by-row against
// the numbering formula below (all 72 rows matched, including anchors #15,
// #29, #65). The swara-combo/chakra structure itself is derived, not looked
// up — see DECISIONS.md 1c for why the names stay hardcoded.
import type { Swarasthana } from './swaras'

export const CHAKRA_NAMES = [
  'Indu', 'Netra', 'Agni', 'Veda', 'Bana', 'Rutu',
  'Rishi', 'Vasu', 'Brahma', 'Disi', 'Rudra', 'Aditya',
] as const

export const MELAKARTA_NAMES = [
  'Kanakangi', 'Ratnangi', 'Ganamurti', 'Vanaspati', 'Manavati', 'Tanarupi',
  'Senavati', 'Hanumatodi', 'Dhenuka', 'Natakapriya', 'Kokilapriya', 'Rupavati',
  'Gayakapriya', 'Vakulabharanam', 'Mayamalavagowla', 'Chakravakam', 'Suryakantam', 'Hatakambari',
  'Jhankaradhvani', 'Natabhairavi', 'Kiravani', 'Kharaharapriya', 'Gourimanohari', 'Varunapriya',
  'Mararanjani', 'Charukesi', 'Sarasangi', 'Harikambhoji', 'Dheerasankarabharanam', 'Naganandini',
  'Yagapriya', 'Ragavardhini', 'Gangeyabhushani', 'Vagadheeswari', 'Sulini', 'Chalanata',
  'Salagam', 'Jalarnavam', 'Jhalavarali', 'Navaneetam', 'Pavani', 'Raghupriya',
  'Gavambhodi', 'Bhavapriya', 'Shubhapantuvarali', 'Shadvidamargini', 'Suvarnangi', 'Divyamani',
  'Dhavalambari', 'Namanarayani', 'Kamavardhini', 'Ramapriya', 'Gamanasrama', 'Vishwambhari',
  'Shamalangi', 'Shanmukhapriya', 'Simhendramadhyamam', 'Hemavati', 'Dharmavati', 'Nitimati',
  'Kantamani', 'Rishabhapriya', 'Latangi', 'Vachaspati', 'Mechakalyani', 'Chitrambari',
  'Sucharitra', 'Jyotiswarupini', 'Dhatuvardhani', 'Nasikabhushani', 'Kosalam', 'Rasikapriya',
] as const

const RG_COMBOS: Array<Pick<Record<'R' | 'G', string>, 'R' | 'G'>> = [
  { R: 'R1', G: 'G1' },
  { R: 'R1', G: 'G2' },
  { R: 'R1', G: 'G3' },
  { R: 'R2', G: 'G2' },
  { R: 'R2', G: 'G3' },
  { R: 'R3', G: 'G3' },
]

const DN_COMBOS: Array<Pick<Record<'D' | 'N', string>, 'D' | 'N'>> = [
  { D: 'D1', N: 'N1' },
  { D: 'D1', N: 'N2' },
  { D: 'D1', N: 'N3' },
  { D: 'D2', N: 'N2' },
  { D: 'D2', N: 'N3' },
  { D: 'D3', N: 'N3' },
]

export interface Melakarta {
  number: number
  name: string
  chakra: { number: number; name: string }
  swaras: {
    R: Swarasthana['id']
    G: Swarasthana['id']
    M: Swarasthana['id']
    D: Swarasthana['id']
    N: Swarasthana['id']
  }
}

export function generateMelakartas(): Melakarta[] {
  const melakartas: Melakarta[] = []

  for (let n = 1; n <= 72; n++) {
    const chakraNumber = Math.ceil(n / 6)
    const positionInChakra = ((n - 1) % 6) + 1
    const rgIndex = ((chakraNumber - 1) % 6) + 1
    const { R, G } = RG_COMBOS[rgIndex - 1]
    const { D, N } = DN_COMBOS[positionInChakra - 1]
    const M = chakraNumber <= 6 ? 'M1' : 'M2'

    melakartas.push({
      number: n,
      name: MELAKARTA_NAMES[n - 1],
      chakra: { number: chakraNumber, name: CHAKRA_NAMES[chakraNumber - 1] },
      swaras: { R, G, M, D, N },
    })
  }

  return melakartas
}
