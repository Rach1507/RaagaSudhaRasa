import type { Progress } from '../../shared/focusModel'
import type { PanelContent, PanelListItem } from '../../shared/panelContent'
import { displayScale } from '../../shared/swaras'
import { jitter } from './handmade'
import { COLOR, FONT, PROGRESS_FILL, RADIUS, SHADOW } from './tokens'

// One colour per swarasthana so each variant is recognisable at a glance:
// R = reds/oranges, G = greens, M = blues, D = purples, N = teals/slates.
const SWARA_COLORS: Record<string, { bg: string; fg: string }> = {
  S: { bg: COLOR.chalk, fg: COLOR.ground },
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

const MUTED = COLOR.neutral600

// Which "Janyas by type" shelves are opened out; remembered for the session.
const expandedShelves = new Set<string>()

export function toggleShelf(shelfEl: HTMLElement): void {
  const id = shelfEl.dataset.shelfId!
  const expanded = !expandedShelves.has(id)
  if (expanded) expandedShelves.add(id)
  else expandedShelves.delete(id)
  shelfEl.querySelector<HTMLElement>('[data-role="shelf-collapsed"]')!.style.display = expanded ? 'none' : 'flex'
  shelfEl.querySelector<HTMLElement>('[data-role="shelf-expanded"]')!.style.display = expanded ? 'flex' : 'none'
  const hint = shelfEl.querySelector<HTMLElement>('[data-role="shelf-hint"]')
  if (hint) hint.textContent = expanded ? 'show fewer' : 'show all'
}

// Chips keep a small tilt and uneven corners: the Organic frame is clean, the
// contents still look placed by hand.
function wobble(seed: string, tiltRange = 2.5): string {
  const tilt = jitter(seed, 'tilt', tiltRange).toFixed(2)
  const r = (salt: string) => Math.round(10 + jitter(seed, salt, 6))
  return `transform: rotate(${tilt}deg); border-radius: ${r('a')}px ${r('b')}px ${r('c')}px ${r('d')}px;`
}

const CHIP_BASE = `font-family: ${FONT.body}; font-weight: 600; display: inline-block; padding: 4px 11px; margin: 3px 4px; font-size: 13px; cursor: pointer; box-shadow: ${SHADOW.sm};`
const HEADING = `font-family: ${FONT.heading}; font-weight: 400;`

function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
}

function swaraChips(swaraIds: string[], role: string): string {
  const labels = displayScale(swaraIds)
  return swaraIds
    .map((id, index) => {
      const { bg, fg } = SWARA_COLORS[id] ?? { bg: COLOR.tint, fg: COLOR.chalk }
      return `<span class="swara-chip" data-swara-id="${id}" data-seq="${index}" style="${CHIP_BASE} background: ${bg}; color: ${fg}; ${wobble(`${role}-${id}-${index}`)}">${labels[index]}</span>`
    })
    .join('')
}

function tagChips(tags: string[]): string {
  return tags
    .map((tag) => `<span class="tag-chip" style="${CHIP_BASE} cursor: default; background: ${COLOR.tint}; color: ${COLOR.dust}; box-shadow: none; padding: 2px 9px; font-size: 12px; ${wobble(`tag-${tag}`, 2)}">${esc(tag)}</span>`)
    .join('')
}

function dot(progress: Progress, size = 9): string {
  return `<span style="display: inline-block; width: ${size}px; height: ${size}px; border-radius: 50%; background: ${PROGRESS_FILL[progress]}; flex: none;"></span>`
}

function focusChip(id: string, name: string, progress: Progress): string {
  return `<span class="focus-link" data-focus-id="${esc(id)}" style="display: inline-flex; align-items: center; gap: 6px; padding: 4px 10px 4px 7px; margin: 3px 3px; border-radius: ${RADIUS.pill}px; background: ${COLOR.ground}; font-size: 12px; box-shadow: ${SHADOW.sm}; cursor: pointer; transform: rotate(${jitter(id, 'tilt', 2).toFixed(1)}deg);">${dot(progress)}${esc(name)}</span>`
}

function listRows(items: PanelListItem[]): string {
  return items
    .map(
      (item) =>
        `<div class="focus-link" data-focus-id="${esc(item.id)}" style="display: flex; align-items: center; gap: 10px; padding: 7px 12px; border-radius: ${RADIUS.pill}px; font-size: 14px; cursor: pointer;">${dot(item.progress, 10)}<span style="flex: 1;">${esc(item.name)}</span><span style="font-size: 11px; color: ${MUTED};">${esc(item.meta)}</span></div>`,
    )
    .join('')
}

function shelvesHtml(content: PanelContent): string {
  if (!content.shelves) return ''
  const rows = content.shelves
    .map((shelf, i) => {
      const seeds = Array.from({ length: Math.min(10, shelf.more) }, () => `<span style="width: 5px; height: 5px; border-radius: 50%; background: ${COLOR.neutral400}; display: inline-block;"></span>`).join('')
      const more = shelf.more > 0 ? `<span style="font-size: 11px; color: ${MUTED}; margin-left: 4px;">+${shelf.more}</span>` : ''
      const bg = i % 2 ? COLOR.surface : COLOR.ground
      const corner = (salt: string, base: number) => `${base + Math.round(jitter(shelf.id, salt, 4))}px`
      const expanded = expandedShelves.has(shelf.id)
      const canExpand = shelf.more > 0
      // Collapsed: the named chips plus seed dots for the rest. Expanded: every janya, clickable.
      const collapsedRow = `<div data-role="shelf-collapsed" style="display: ${expanded ? 'none' : 'flex'}; align-items: center; flex-wrap: wrap; gap: 2px; margin-top: 4px;">${shelf.named.map((c) => focusChip(c.id, c.name, c.progress)).join('')}<span style="display: inline-flex; gap: 3px; align-items: center; margin-left: 4px;">${seeds}</span>${more}</div>`
      const expandedRow = `<div data-role="shelf-expanded" style="display: ${expanded ? 'flex' : 'none'}; align-items: center; flex-wrap: wrap; gap: 2px; margin-top: 4px;">${shelf.all.map((c) => focusChip(c.id, c.name, c.progress)).join('')}</div>`
      return `<div data-role="shelf" data-shelf-id="${shelf.id}" style="padding: 10px 14px; margin: 6px 0; background: ${bg}; transform: rotate(${jitter(`shelf-${shelf.id}`, 'tilt', 0.8).toFixed(2)}deg); border-radius: ${corner('a', 18)} ${corner('b', 22)} ${corner('c', 20)} ${corner('d', 24)};">
        <div data-role="shelf-toggle" style="display: flex; justify-content: space-between; align-items: baseline; cursor: ${canExpand ? 'pointer' : 'default'};" title="${canExpand ? 'Show every janya on this shelf' : ''}"><span style="${HEADING} font-size: 16px;">${shelf.name}</span><span style="font-size: 11px; color: ${MUTED}; white-space: nowrap;">${shelf.desc} · ${shelf.count}${canExpand ? ` · <span data-role="shelf-hint">${expanded ? 'show fewer' : 'show all'}</span>` : ''}</span></div>
        ${collapsedRow}${expandedRow}
      </div>`
    })
    .join('')
  return `<div style="display: flex; align-items: baseline; justify-content: space-between; margin-top: 16px;"><span style="${HEADING} font-size: 20px;">Janyas by type</span><span style="font-size: 12px; color: ${MUTED};">${content.janyaCount} janyas</span></div>${rows}`
}

// Songs I know: one list. Dataset songs and the ones you typed in sit
// together; every chip can be struck off (dataset ones are hidden for this
// raga, yours are deleted).
export interface SongsView {
  mine: string[]
  hiddenCount: number
}

function songsHtml(songs: PanelContent['songs'], view: SongsView): string {
  const mine = new Set(view.mine)
  const chips = songs
    .map((song) => {
      const own = mine.has(song.title)
      const url = song.links.youtube ?? song.links.spotify
      const style = `${CHIP_BASE} cursor: default; display: inline-flex; align-items: center; gap: 6px; background: ${own ? COLOR.ground : COLOR.accent}; color: ${own ? COLOR.chalk : COLOR.ground}; ${wobble(song.title, 2.5)}`
      const label = url ? `<a href="${esc(url)}" target="_blank" rel="noopener" style="color: inherit; text-decoration: none;">${esc(song.title)}</a>` : esc(song.title)
      return `<span class="song-chip" data-own="${own}" style="${style}">${label}<button type="button" data-role="drop-song" data-title="${esc(song.title)}" aria-label="Remove from my list" title="${own ? 'Delete' : "I don't know this one"}" style="border: none; background: transparent; color: inherit; opacity: 0.7; font-size: 14px; line-height: 1; padding: 0; cursor: pointer;">&times;</button></span>`
    })
    .join('')
  const restore = view.hiddenCount ? `<button type="button" data-role="restore-songs" style="border: none; background: transparent; font: inherit; font-size: 12px; color: ${COLOR.dust}; cursor: pointer; padding: 0; text-decoration: underline;">restore ${view.hiddenCount} hidden</button>` : ''
  return `<div style="display: flex; align-items: baseline; justify-content: space-between; margin-top: 16px;"><span style="${HEADING} font-size: 20px;">Songs I know</span><span style="font-size: 12px; color: ${MUTED};">${songs.length} song${songs.length === 1 ? '' : 's'}${view.mine.length ? ` · ${view.mine.length} added by you` : ''}</span></div>
    <div class="song-row" style="margin-top: 4px;">${chips || `<span style="font-size: 12px; color: ${MUTED};">none yet · type one below</span>`}</div>
    <input data-role="add-song" placeholder="type a song you know, Enter to add" autocomplete="off" style="width: 100%; box-sizing: border-box; margin-top: 8px; padding: 7px 12px; border: none; border-radius: ${RADIUS.pill}px; background: ${COLOR.ground}; box-shadow: inset 0 0 0 1.5px ${COLOR.neutral300}; font-family: ${FONT.hand}; font-weight: 500; font-size: 17px; color: ${COLOR.text}; outline: none;">
    ${restore ? `<div style="margin-top: 4px;">${restore}</div>` : ''}`
}

const BUTTON = `font-family: ${FONT.heading}; font-size: 14px; border: none; padding: 8px 16px; cursor: pointer; border-radius: ${RADIUS.md}px;`

export function renderPanel(container: HTMLElement, content: PanelContent | null, songsView: SongsView = { mine: [], hiddenCount: 0 }): void {
  if (!content) {
    container.innerHTML = ''
    return
  }

  const hasScale = content.arohanam.length > 0
  const titleTilt = jitter(content.title, 'title', 1.5).toFixed(2)
  const subtitle = content.subtitleFocusId
    ? `<p class="subtitle focus-link" data-focus-id="${esc(content.subtitleFocusId)}" style="margin: 4px 0 0; color: ${MUTED}; font-size: 13px; cursor: pointer; display: inline-block; border-radius: ${RADIUS.pill}px;">${esc(content.subtitle)}</p>`
    : `<p class="subtitle" style="margin: 4px 0 0; color: ${MUTED}; font-size: 13px;">${esc(content.subtitle)}</p>`

  container.innerHTML = `
    <button type="button" data-role="close-panel" aria-label="Close" style="position: absolute; top: 12px; right: 14px; width: 30px; height: 30px; font-family: ${FONT.body}; font-size: 18px; line-height: 1; background: ${COLOR.ground}; border: none; border-radius: 50%; color: ${COLOR.chalk}; cursor: pointer; box-shadow: ${SHADOW.sm};">&times;</button>
    <h2 style="${HEADING} font-size: 28px; color: ${COLOR.ink}; margin: 4px 36px 0 0; overflow-wrap: anywhere; line-height: 1.1; transform: rotate(${titleTilt}deg); transform-origin: left center;">${esc(content.title)}</h2>
    ${subtitle}
    ${content.ragaSurabhiUrl ? `<p style="margin: 4px 0 0;"><a data-role="raga-surabhi" href="${esc(content.ragaSurabhiUrl)}" target="_blank" rel="noopener" title="Open this raga on Raga Surabhi (new tab)" style="color: ${COLOR.dust}; font-size: 13px; text-decoration: none; border-bottom: 1px dashed ${COLOR.dust};">Raga Surabhi &nearr;</a></p>` : ''}
    <p class="status hand" style="margin: 4px 0 6px; font-size: 17px; color: ${COLOR.chalk};">${esc(content.status)}</p>
    <div class="tag-row">${tagChips(content.classification)}</div>
    ${
      hasScale
        ? `<p style="margin: 12px 0 2px; color: ${MUTED}; font-size: 12px;">Arohanam</p>
    <div class="swara-row" data-role="arohanam" style="display: flex; flex-wrap: wrap;">${swaraChips(content.arohanam, 'aro')}</div>
    <p style="margin: 8px 0 2px; color: ${MUTED}; font-size: 12px;">Avarohanam</p>
    <div class="swara-row" data-role="avarohanam" style="display: flex; flex-wrap: wrap;">${swaraChips(content.avarohanam, 'ava')}</div>
    <div style="display: flex; gap: 10px; flex-wrap: wrap; margin-top: 12px;">
      <button type="button" data-role="play-arohanam" style="${BUTTON} background: ${COLOR.accent}; color: ${COLOR.ground}; transform: rotate(-0.8deg);">Play arohanam</button>
      <button type="button" data-role="mark-progress" style="${BUTTON} background: transparent; box-shadow: inset 0 0 0 1.5px ${COLOR.neutral300}; color: ${COLOR.chalk}; transform: rotate(0.6deg);">${esc(content.markLabel)}</button>
    </div>`
        : ''
    }
    ${content.kind === 'chakra' ? '' : songsHtml(content.songs, songsView)}
    ${shelvesHtml(content)}
    ${content.list ? `<p style="margin: 16px 0 4px; ${HEADING} font-size: 20px;">${esc(content.list.title)}</p><div>${listRows(content.list.items)}</div>` : ''}
  `
}
