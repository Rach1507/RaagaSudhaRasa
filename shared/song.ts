import { load } from 'js-yaml'
import { z } from 'zod'

export const SongSchema = z.object({
  id: z.string(),
  title: z.string(),
  ragaIds: z.array(z.string()).min(1),
  links: z
    .object({
      youtube: z.string().url().optional(),
      spotify: z.string().url().optional(),
    })
    .partial(),
})

export type Song = z.infer<typeof SongSchema>

export function loadSongs(yamlText: string): Song[] {
  const parsed = load(yamlText)
  const entries = z.array(z.unknown()).parse(parsed)
  return entries.map((entry) => SongSchema.parse(entry))
}
