// Generates data/janyas.generated.yaml from Wikipedia's "List of Janya ragas".
// Run manually (cd web && npm run janyas:fetch); the output is committed so the
// app never fetches at runtime. Rows the parser can't make sense of go to
// data/janyas.rejects.txt — nothing is dropped silently (DECISIONS.md 1d-v2).
import { writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { dump } from 'js-yaml'
import { generateMelakartas } from '../shared/melakarta'
import { SWARASTHANAS } from '../shared/swaras'

const SOURCE_PAGE = 'List_of_Janya_ragas'
const API = `https://en.wikipedia.org/w/api.php?action=parse&page=${SOURCE_PAGE}&prop=wikitext|revid&format=json&formatversion=2`
const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), '..', 'data')

const VALID_SWARAS = new Set(SWARASTHANAS.map((s) => s.id))
const MELAKARTA_SWARAS = new Map(generateMelakartas().map((m) => [m.number, m.swaras]))

interface GeneratedJanya {
  id: string
  name: string
  kind: 'janya'
  parentMelakartaNumber: number
  arohanam: string[]
  avarohanam: string[]
  aliases?: string[]
  source: string
}

// Wikitext markup → plain name. Keeps the first of "A / B" alternatives as the
// name and the rest as aliases; drops footnotes, "(created by …)", "{Hindustani}".
function cleanName(cell: string): { name: string; aliases: string[] } | undefined {
  let text = cell
    .replace(/<ref[\s\S]*?<\/ref>|<ref[^>]*\/>/g, '')
    .replace(/<small>[\s\S]*?<\/small>/g, '')
    .replace(/\{\{not a typo\|([^}]*)\}\}/g, '$1')
    .replace(/\[\[([^\]|]*)\|([^\]]*)\]\]/g, '$2 / $1')
    .replace(/\[\[([^\]]*)\]\]/g, '$1')
    .replace(/'{2,3}/g, '')
    .replace(/\{[^}]*\}/g, '')
    .replace(/\(.*?(\)|$)/g, '')
    .replace(/\bcf\..*$/i, '')
    .replace(/['\s]+$/, '')
    .trim()
  if (!/[a-z]/i.test(text)) return undefined
  const parts = text.split('/').map((p) => p.trim()).filter(Boolean)
  const [name, ...aliases] = parts
  return { name, aliases: aliases.filter((a) => a.toLowerCase() !== name.toLowerCase()) }
}

function slug(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ṭḍṅṇśṣḷṛđ]/g, (c) => ({ ṭ: 't', ḍ: 'd', ṅ: 'n', ṇ: 'n', ś: 's', ṣ: 's', ḷ: 'l', ṛ: 'r', đ: 'd' })[c] ?? c)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

// First {{svaraC|…}} template in the cell is the scale; later ones are "anya
// swara" annotations. Tokens may carry positional prefixes ("5=D2"), an
// upper-octave apostrophe ("S'"), or be bare families ("G") that the parent
// melakarta resolves.
function parseScale(cell: string, parent: number): { swaras?: string[]; error?: string } {
  const template = cell.match(/\{\{svaraC\|([^}]*)\}\}/)
  if (!template) return { error: 'no svaraC template' }
  const swaras: string[] = []
  for (let token of template[1].split('|')) {
    token = token.trim().replace(/^\d+=/, '').replace(/^'/, '').replace(/'$/, '')
    if (!token || token.startsWith('abbr')) continue
    if (/^[RGMDN]$/.test(token)) token = MELAKARTA_SWARAS.get(parent)![token as 'R' | 'G' | 'M' | 'D' | 'N']
    if (!VALID_SWARAS.has(token)) return { error: `unknown swara "${token}"` }
    swaras.push(token)
  }
  if (swaras.length < 3) return { error: `too short: ${swaras.join(' ')}` }
  return { swaras }
}

// Rows are "|-" separated; cells are "||" or a line starting with "|".
function rowCells(row: string): string[] {
  return row
    .split('\n')
    .filter((line) => line.startsWith('|') && !line.startsWith('|-'))
    .join('||')
    .replace(/^\|/, '')
    .split(/\|\|/)
    .map((c) => c.trim())
    .filter((c) => c.length > 0)
}

async function main(): Promise<void> {
  const response = await fetch(API)
  const json = (await response.json()) as { parse: { wikitext: string; revid: number } }
  const { wikitext, revid } = json.parse

  const janyas: GeneratedJanya[] = []
  const rejects: string[] = []
  const usedIds = new Map<string, number>()
  let parent = 0

  // Table runs from the "{|" line to the line that is exactly "|}" — an
  // indexOf('|}') would stop at the first empty template arg ("{{svaraC|R2|}}").
  const tableStart = wikitext.search(/^\{\|/m)
  const tableEnd = wikitext.search(/^\|\}\s*$/m)
  const table = wikitext.slice(tableStart, tableEnd)
  for (const row of table.split(/^\|-/m)) {
    const cells = rowCells(row)
    if (cells.length === 0 || !cells.some((c) => c.includes('svaraC'))) continue

    const header = cells[0].match(/^'''(\d+) /)
    if (header) {
      parent = Number(header[1])
      continue
    }
    if (parent === 0) continue

    const nameCell = cells.find((c) => !c.includes('svaraC'))
    const scaleCells = cells.filter((c) => c.includes('svaraC'))
    const named = nameCell ? cleanName(nameCell) : undefined
    if (!named || scaleCells.length < 2) {
      rejects.push(`#${parent} | unparseable row | ${row.replace(/\s+/g, ' ').slice(0, 160)}`)
      continue
    }
    const aro = parseScale(scaleCells[0], parent)
    const ava = parseScale(scaleCells[1], parent)
    if (!aro.swaras || !ava.swaras) {
      rejects.push(`#${parent} | ${named.name} | ${aro.error ?? ava.error}`)
      continue
    }

    let id = slug(named.name)
    const seen = usedIds.get(id)
    if (seen !== undefined) {
      id = seen === parent ? `${id}-2` : `${id}-${parent}`
      rejects.push(`#${parent} | ${named.name} | dup name (also under #${seen}) → id ${id}`)
    }
    usedIds.set(slug(named.name), seen ?? parent)

    janyas.push({
      id,
      name: named.name,
      kind: 'janya',
      parentMelakartaNumber: parent,
      arohanam: aro.swaras,
      avarohanam: ava.swaras,
      ...(named.aliases.length ? { aliases: named.aliases } : {}),
      source: `wikipedia:${SOURCE_PAGE}@${revid}`,
    })
  }

  const banner = `# GENERATED by scripts/fetch-janyas.ts from https://en.wikipedia.org/wiki/${SOURCE_PAGE} (revision ${revid}).\n# Do not edit — put corrections in data/ragas.yaml (same id wins on merge).\n`
  writeFileSync(join(DATA_DIR, 'janyas.generated.yaml'), banner + dump(janyas, { lineWidth: 120, noRefs: true }))
  writeFileSync(join(DATA_DIR, 'janyas.rejects.txt'), `${rejects.length} notes for revision ${revid}\n${rejects.join('\n')}\n`)
  console.log(`${janyas.length} janyas written, ${rejects.length} rejects/notes`)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
