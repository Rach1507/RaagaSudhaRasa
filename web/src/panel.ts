import type { PanelContent } from '../../shared/panelContent'
import { displayScale } from '../../shared/swaras'
import { jitter } from './handmade'
import { sketchBorder } from './sketchBorder'

// One colour per swarasthana so each variant is recognisable at a glance:
// R = reds/oranges, G = greens, M = blues, D = purples, N = teals/slates.
const SWARA_COLORS: Record<string, { bg: string; fg: string }> = {
  S: { bg: '#5B4636', fg: '#FFF8EE' },
  R1: { bg: '#F2A7A0', fg: '#5B2A24' },
  R2: { bg: '#E8703A', fg: '#FFF8EE' },
  R3: { bg: '#B7274F', fg: '#FFF8EE' },
  G1: { bg: '#C5DE8A', fg: '#3A4A1B' },
  G2: { bg: '#5FAE5A', fg: '#FFF8EE' },
  G3: { bg: '#1F7A6A', fg: '#FFF8EE' },
  M1: { bg: '#7FB8E6', fg: '#1B3A5B' },
  M2: { bg: '#2F4E9E', fg: '#FFF8EE' },
  P: { bg: '#A57A5A', fg: '#FFF8EE' },
  D1: { bg: '#D9A8E0', fg: '#4A1F52' },
  D2: { bg: '#8E44AD', fg: '#FFF8EE' },
  D3: { bg: '#5B2C8F', fg: '#FFF8EE' },
  N1: { bg: '#8FD8D8', fg: '#1B4A4A' },
  N2: { bg: '#1E8A8A', fg: '#FFF8EE' },
  N3: { bg: '#37474F', fg: '#FFF8EE' },
}

function wobble(seed: string, tiltRange = 2.5): string {
  const tilt = jitter(seed, 'tilt', tiltRange).toFixed(2)
  const r = (salt: string) => Math.round(10 + jitter(seed, salt, 6))
  return `transform: rotate(${tilt}deg); border-radius: ${r('a')}px ${r('b')}px ${r('c')}px ${r('d')}px;`
}

const CHIP_BASE =
  "font-family: 'Patrick Hand', cursive; display: inline-block; padding: 4px 11px; margin: 3px 4px; font-size: 14px; cursor: pointer; box-shadow: 1px 1.5px 0 rgba(91,70,54,0.18);"

function swaraChips(swaraIds: string[], role: string): string {
  const labels = displayScale(swaraIds)
  return swaraIds
    .map((id, index) => {
      const { bg, fg } = SWARA_COLORS[id] ?? { bg: '#F5E1A4', fg: '#5B4636' }
      return `<span class="swara-chip" data-swara-id="${id}" data-seq="${index}" style="${CHIP_BASE} background: ${bg}; color: ${fg}; ${wobble(`${role}-${id}-${index}`)}">${labels[index]}</span>`
    })
    .join('')
}

function tagChips(tags: string[]): string {
  return tags
    .map((tag) => `<span class="tag-chip" style="${CHIP_BASE} cursor: default; background: transparent; color: #5B4636; box-shadow: none; border: 1.5px solid #C9AE8B; padding: 2px 9px; font-size: 13px; ${wobble(`tag-${tag}`, 2)}">${tag}</span>`)
    .join('')
}

function songChips(songs: PanelContent['songs']): string {
  if (songs.length === 0) return ''
  const chips = songs
    .map((song) => {
      const url = song.links.youtube ?? song.links.spotify
      const style = `${CHIP_BASE} background: #EE9B66; color: #FFF8EE; text-decoration: none; ${wobble(song.title, 3)}`
      return url
        ? `<a class="song-chip" href="${url}" target="_blank" rel="noopener" style="${style}">${song.title}</a>`
        : `<span class="song-chip" style="${style}">${song.title}</span>`
    })
    .join('')
  return `<p>Songs</p><div class="song-row">${chips}</div>`
}

export function renderPanel(container: HTMLElement, content: PanelContent | null): void {
  if (!content) {
    container.innerHTML = ''
    return
  }

  const linkHtml = content.ragaSurabhiUrl ? `<p><a href="${content.ragaSurabhiUrl}" target="_blank" rel="noopener">Raga Surabhi &rarr;</a></p>` : ''
  const titleTilt = jitter(content.title, 'title', 1.5).toFixed(2)

  container.innerHTML = `
    <button type="button" data-role="close-panel" aria-label="Close" style="position: absolute; top: 10px; right: 14px; font-family: 'Caveat', cursive; font-size: 26px; line-height: 1; background: transparent; border: none; color: #5B4636; cursor: pointer; transform: rotate(${jitter(content.title, 'x', 8).toFixed(1)}deg);">&times;</button>
    <h2 style="font-family: 'Caveat', cursive; font-size: 34px; margin: 4px 30px 0 0; overflow-wrap: anywhere; line-height: 1.05; transform: rotate(${titleTilt}deg); transform-origin: left center;">${content.title}</h2>
    <p class="subtitle" style="margin-top: 2px;">${content.subtitle}</p>
    <div class="tag-row">${tagChips(content.classification)}</div>
    <p>Arohanam</p>
    <div class="swara-row" data-role="arohanam" style="white-space: nowrap;">${swaraChips(content.arohanam, 'aro')}</div>
    <p>Avarohanam</p>
    <div class="swara-row" data-role="avarohanam" style="white-space: nowrap;">${swaraChips(content.avarohanam, 'ava')}</div>
    <button type="button" data-role="play-arohanam" style="font-family: 'Patrick Hand', cursive; font-size: 14px; background: transparent; border: none; padding: 6px 14px; margin-top: 8px; cursor: pointer; color: #5B4636; transform: rotate(-0.8deg);">Play arohanam</button>
    ${linkHtml}
    ${songChips(content.songs)}
  `

  const playButton = container.querySelector<HTMLElement>('[data-role="play-arohanam"]')
  if (playButton) sketchBorder(playButton, { roughness: 1.8, bowing: 2 })
}
