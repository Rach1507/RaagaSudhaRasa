import type { PanelContent } from '../../shared/panelContent'

const SEMITONE_COUNT = 12

const CHIP_STYLE =
  'display: inline-block; padding: 3px 8px; margin: 2px; border-radius: 12px; background: #F5E1A4; color: #5B4636; font-size: 12px; cursor: pointer;'

function swaraChips(swaraIds: string[]): string {
  return swaraIds
    .map((id, index) => `<span class="swara-chip" data-swara-id="${id}" data-seq="${index}" style="${CHIP_STYLE}">${id}</span>`)
    .join('')
}

const BOX_STYLE = 'display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px; margin: 2px; border-radius: 4px; font-size: 10px;'

function semitoneStrip(highlighted: number[]): string {
  const highlightedSet = new Set(highlighted)
  return Array.from({ length: SEMITONE_COUNT }, (_, semitone) => {
    const on = highlightedSet.has(semitone)
    const colors = on ? 'background: #8FBF8F; color: #FFF8EE;' : 'background: #EDE3D3; color: #5B4636;'
    return `<span class="semitone-box${on ? ' on' : ''}" style="${BOX_STYLE}${colors}">${semitone}</span>`
  }).join('')
}

export function renderPanel(container: HTMLElement, content: PanelContent | null): void {
  if (!content) {
    container.innerHTML = ''
    return
  }

  const linkHtml = content.ragaSurabhiUrl ? `<p><a href="${content.ragaSurabhiUrl}" target="_blank" rel="noopener">Raga Surabhi &rarr;</a></p>` : ''

  container.innerHTML = `
    <h2>${content.title}</h2>
    <p class="subtitle">${content.subtitle}</p>
    <div class="semitone-strip">${semitoneStrip(content.highlightedSemitones)}</div>
    <p>Arohanam</p>
    <div class="swara-row" data-role="arohanam">${swaraChips(content.arohanam)}</div>
    <p>Avarohanam</p>
    <div class="swara-row" data-role="avarohanam">${swaraChips(content.avarohanam)}</div>
    <button type="button" data-role="play-arohanam">Play arohanam</button>
    ${linkHtml}
  `
}
