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

export function loadRagas(yamlText: string): Raga[] {
  const parsed = load(yamlText)
  const entries = z.array(z.unknown()).parse(parsed)
  const janyas = entries.map((entry) => JanyaSchema.parse(entry))
  return [...melakartasAsRagas(), ...janyas]
}
