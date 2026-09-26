import type { Progress } from '../../shared/focusModel'
import type { PanelContent, PanelListItem } from '../../shared/panelContent'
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

const DOT: Record<Progress, string> = { gray: '#D9C9B2', amber: '#E8B86D', green: '#8FBF8F' }
const MUTED = '#8A6E58'

function wobble(seed: string, tiltRange = 2.5): string {
  const tilt = jitter(seed, 'tilt', tiltRange).toFixed(2)
  const r = (salt: string) => Math.round(10 + jitter(seed, salt, 6))
  return `transform: rotate(${tilt}deg); border-radius: ${r('a')}px ${r('b')}px ${r('c')}px ${r('d')}px;`
}

const CHIP_BASE =
  "font-family: 'Patrick Hand', cursive; display: inline-block; padding: 4px 11px; margin: 3px 4px; font-size: 14px; cursor: pointer; box-shadow: 1px 1.5px 0 rgba(91,70,54,0.18);"

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
}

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
    .map((tag) => `<span class="tag-chip" style="${CHIP_BASE} cursor: default; background: transparent; color: #5B4636; box-shadow: none; border: 1.5px solid #C9AE8B; padding: 2px 9px; font-size: 13px; ${wobble(`tag-${tag}`, 2)}">${esc(tag)}</span>`)
    .join('')
}

function dot(progress: Progress, size = 9): string {
  return `<span style="display: inline-block; width: ${size}px; height: ${size}px; border-radius: 50%; background: ${DOT[progress]}; flex: none;"></span>`
}

function focusChip(id: string, name: string, progress: Progress): string {
  return `<span class="focus-link" data-focus-id="${esc(id)}" style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px 4px 7px; margin: 3px 3px; border-radius: 999px; background: #FFF8EE; font-size: 12px; box-shadow: 1px 1.5px 0 rgba(91,70,54,0.15); cursor: pointer; transform: rotate(${jitter(id, 'tilt', 2).toFixed(1)}deg);">${dot(progress)}${esc(name)}</span>`
}

function listRows(items: PanelListItem[]): string {
  return items
    .map(
      (item) =>
        `<div class="focus-link" data-focus-id="${esc(item.id)}" style="display: flex; align-items: center; gap: 10px; padding: 7px 12px; border-radius: 999px; font-size: 14px; cursor: pointer;">${dot(item.progress, 10)}<span style="flex: 1;">${esc(item.name)}</span><span style="font-size: 11px; color: ${MUTED};">${esc(item.meta)}</span></div>`,
    )
    .join('')
}

function shelvesHtml(content: PanelContent): string {
  if (!content.shelves) return ''
  const rows = content.shelves
    .map((shelf, i) => {
      const seeds = Array.from({ length: Math.min(10, shelf.more) }, () => `<span style="width: 5px; height: 5px; border-radius: 50%; background: #C9AE8B; display: inline-block;"></span>`).join('')
      const more = shelf.more > 0 ? `<span style="font-size: 11px; color: ${MUTED}; margin-left: 4px;">+${shelf.more}</span>` : ''
      const bg = i % 2 ? '#F3E3CC' : '#F8ECD9'
      return `<div style="padding: 10px 14px; margin: 6px 0; background: ${bg}; ${wobble(`shelf-${shelf.id}`, 0.8).replace(/border-radius:[^;]+;/, `border-radius: ${18 + Math.round(jitter(shelf.id, 'a', 4))}px ${22 + Math.round(jitter(shelf.id, 'b', 4))}px ${20 + Math.round(jitter(shelf.id, 'c', 4))}px ${24 + Math.round(jitter(shelf.id, 'd', 4))}px;`)}">
        <div style="display: flex; justify-content: space-between; align-items: baseline;"><span style="font-family: 'Caveat', cursive; font-size: 19px; font-weight: 700;">${shelf.name}</span><span style="font-size: 11px; color: ${MUTED}; white-space: nowrap;">${shelf.desc} · ${shelf.count}</span></div>
        <div style="display: flex; align-items: center; flex-wrap: wrap; gap: 2px; margin-top: 4px;">${shelf.named.map((c) => focusChip(c.id, c.name, c.progress)).join('')}<span style="display: inline-flex; gap: 3px; align-items: center; margin-left: 4px;">${seeds}</span>${more}</div>
      </div>`
    })
    .join('')
  return `<div style="display: flex; align-items: baseline; justify-content: space-between; margin-top: 14px;"><span style="font-family: 'Caveat', cursive; font-size: 24px; font-weight: 700;">Janyas by type</span><span style="font-size: 12px; color: ${MUTED};">${content.janyaCount} janyas</span></div>${rows}`
}

function songChips(songs: PanelContent['songs']): string {
  if (songs.length === 0) return ''
  const chips = songs
    .map((song) => {
      const url = song.links.youtube ?? song.links.spotify
      const style = `${CHIP_BASE} background: #EE9B66; color: #FFF8EE; text-decoration: none; ${wobble(song.title, 3)}`
      return url
        ? `<a class="song-chip" href="${esc(url)}" target="_blank" rel="noopener" style="${style}">${esc(song.title)}</a>`
        : `<span class="song-chip" style="${style}">${esc(song.title)}</span>`
    })
    .join('')
  return `<p style="margin: 14px 0 2px; color: ${MUTED}; font-size: 12px;">Songs</p><div class="song-row">${chips}</div>`
}

export function renderPanel(container: HTMLElement, content: PanelContent | null): void {
  if (!content) {
    container.innerHTML = ''
    return
  }

  const hasScale = content.arohanam.length > 0
  const titleTilt = jitter(content.title, 'title', 1.5).toFixed(2)
  const subtitle = content.subtitleFocusId
    ? `<p class="subtitle focus-link" data-focus-id="${esc(content.subtitleFocusId)}" style="margin: 4px 0 0; color: ${MUTED}; font-size: 13px; cursor: pointer;">${esc(content.subtitle)}</p>`
    : `<p class="subtitle" style="margin: 4px 0 0; color: ${MUTED}; font-size: 13px;">${esc(content.subtitle)}</p>`

  container.innerHTML = `
    <button type="button" data-role="close-panel" aria-label="Close" style="position: absolute; top: 10px; right: 14px; font-family: 'Caveat', cursive; font-size: 26px; line-height: 1; background: transparent; border: none; color: #5B4636; cursor: pointer; transform: rotate(${jitter(content.title, 'x', 8).toFixed(1)}deg);">&times;</button>
    <h2 style="font-family: 'Caveat', cursive; font-size: 32px; margin: 4px 30px 0 0; overflow-wrap: anywhere; line-height: 1.05; transform: rotate(${titleTilt}deg); transform-origin: left center;">${esc(content.title)}</h2>
    ${subtitle}
    <p class="status" style="margin: 2px 0 6px; font-size: 13px;">${esc(content.status)}</p>
    <div class="tag-row">${tagChips(content.classification)}</div>
    ${
      hasScale
        ? `<p style="margin: 12px 0 2px; color: ${MUTED}; font-size: 12px;">Arohanam</p>
    <div class="swara-row" data-role="arohanam" style="display: flex; flex-wrap: wrap;">${swaraChips(content.arohanam, 'aro')}</div>
    <p style="margin: 8px 0 2px; color: ${MUTED}; font-size: 12px;">Avarohanam</p>
    <div class="swara-row" data-role="avarohanam" style="display: flex; flex-wrap: wrap;">${swaraChips(content.avarohanam, 'ava')}</div>
    <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 10px;">
      <button type="button" data-role="play-arohanam" style="font-family: 'Patrick Hand', cursive; font-size: 14px; background: #EE9B66; color: #FFF8EE; border: none; padding: 6px 14px; cursor: pointer; transform: rotate(-0.8deg); border-radius: 999px;">Play arohanam</button>
      <button type="button" data-role="mark-progress" style="font-family: 'Patrick Hand', cursive; font-size: 14px; background: transparent; border: none; padding: 6px 14px; cursor: pointer; color: #5B4636; transform: rotate(0.6deg);">${esc(content.markLabel)}</button>
    </div>`
        : ''
    }
    ${shelvesHtml(content)}
    ${content.list ? `<p style="margin: 14px 0 4px; font-family: 'Caveat', cursive; font-size: 24px; font-weight: 700;">${esc(content.list.title)}</p><div>${listRows(content.list.items)}</div>` : ''}
    ${songChips(content.songs)}
    ${content.ragaSurabhiUrl ? `<p style="margin-top: 14px;"><a href="${esc(content.ragaSurabhiUrl)}" target="_blank" rel="noopener" style="color: #A0522D;">Open on Raga Surabhi &rarr;</a></p>` : ''}
  `

  const markButton = container.querySelector<HTMLElement>('[data-role="mark-progress"]')
  if (markButton) sketchBorder(markButton, { roughness: 1.8, bowing: 2 })
}
