import { load } from 'js-yaml'
import { z } from 'zod'
import { generateMelakartas } from './melakarta'
import type { Swarasthana } from './swaras'

export const JanyaSchema = z.object({
  id: z.string(),
  name: z.string(),
  kind: z.literal('janya'),
  parentMelakartaNumber: z.number().int().min(1).max(72),
  arohanam: z.array(z.string()).min(1),
  avarohanam: z.array(z.string()).min(1),
  ragaSurabhiUrl: z.string().url().optional(),
  aliases: z.array(z.string()).optional(),
  // provenance, e.g. "wikipedia:List_of_Janya_ragas@<revid>"; absent = hand-curated
  source: z.string().optional(),
})

export type Janya = z.infer<typeof JanyaSchema>

export interface MelakartaRaga {
  id: string
  name: string
  kind: 'melakarta'
  number: number
  chakra: { number: number; name: string }
  arohanam: Swarasthana['id'][]
  avarohanam: Swarasthana['id'][]
}

export type Raga = MelakartaRaga | Janya

// Melakartas are sampurna (all 7 swara slots, both directions) — derive the
// arohanam/avarohanam here rather than storing it on Melakarta (shared/melakarta.ts
// didn't need this shape for its own checkpoint).
function melakartasAsRagas(): MelakartaRaga[] {
  return generateMelakartas().map((m) => {
    const arohanam = ['S', m.swaras.R, m.swaras.G, m.swaras.M, 'P', m.swaras.D, m.swaras.N, 'S']
    return {
      id: `melakarta-${m.number}`,
      name: m.name,
      kind: 'melakarta',
      number: m.number,
      chakra: m.chakra,
      arohanam,
      avarohanam: [...arohanam].reverse(),
    }
  })
}

// Several YAML sources merge by id, later ones winning — so the generated
// Wikipedia list goes first and hand-curated data/ragas.yaml last, letting a
// curated entry correct a scraped one without editing generated output.
export function loadRagas(...yamlTexts: string[]): Raga[] {
  const janyasById = new Map<string, Janya>()
  for (const yamlText of yamlTexts) {
    const entries = z.array(z.unknown()).parse(load(yamlText) ?? [])
    for (const entry of entries) {
      const janya = JanyaSchema.parse(entry)
      janyasById.set(janya.id, janya)
    }
  }
  return [...melakartasAsRagas(), ...janyasById.values()]
}
