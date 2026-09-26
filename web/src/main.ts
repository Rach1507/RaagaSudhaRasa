import { load } from 'js-yaml'
import audioManifestYaml from '../../data/audio-manifest.yaml?raw'
import generatedJanyasYaml from '../../data/janyas.generated.yaml?raw'
import ragasYaml from '../../data/ragas.yaml?raw'
import songsYaml from '../../data/songs.yaml?raw'
import wellKnownYaml from '../../data/well-known.yaml?raw'
import { chakraOfId, type Progress } from '../../shared/focusModel'
import { CHAKRA_NAMES } from '../../shared/melakarta'
import { buildPanelContent, progressForPanel } from '../../shared/panelContent'
import { loadRagas, type Raga } from '../../shared/raga'
import { searchRagas } from '../../shared/search'
import { loadSongs } from '../../shared/song'
import janyaIconSvg from './assets/janya.svg?raw'
import { parseManifest, RecordedAudioSource } from './audio/RecordedAudioSource'
import { SynthAudioSource } from './audio/SynthAudioSource'
import { playArohanam, playSwara } from './audio/playSwara'
import { createFocusGraph } from './focusGraph'
import { PANEL_WIDTH } from './focusLayout'
import { backTo, focusOn, initialFocusState, type FocusState } from './focusState'
import { jitter, PAPER_GRAIN, rotateSvg, svgDataUri } from './handmade'
import { createNavigator } from './navigator'
import { createOverlay } from './overlay'
import { renderPanel } from './panel'
import { cycleProgress, getExplicitProgress, getProgress } from './personalState'
import { sketchBorder } from './sketchBorder'

// ---- data
const ragas = loadRagas(generatedJanyasYaml, ragasYaml)
const songs = loadSongs(songsYaml)
const ragaById = new Map<string, Raga>(ragas.map((r) => [r.id, r]))
const wellKnown = new Set((load(wellKnownYaml) as string[]) ?? [])
const isWellKnown = (id: string) => wellKnown.has(id)
// Melakartas derive their colour from their janyas unless marked directly.
const progressOf = (id: string): Progress => progressForPanel(ragas, id, getProgress, getExplicitProgress)

// ---- chrome
function doodles(count: number): string {
  return Array.from({ length: count }, (_, i) => {
    const id = `doodle-${i}`
    const size = Math.round(28 + jitter(id, 'size', 16))
    const left = 4 + ((i * 23 + jitter(id, 'x', 8) + 100) % 88)
    const top = 4 + ((i * 37 + jitter(id, 'y', 10) + 100) % 90)
    const src = svgDataUri(rotateSvg(janyaIconSvg, jitter(id, 'rot', 180)))
    return `<img src="${src}" alt="" style="position: absolute; left: ${left}%; top: ${top}%; width: ${size}px; opacity: 0.12; pointer-events: none;">`
  }).join('')
}

const PILL = "font-family: 'Patrick Hand', cursive; padding: 5px 12px; border-radius: 999px; font-size: 13px; cursor: pointer; white-space: nowrap;"

document.body.style.cssText = `margin: 0; background: #FBEBD6 url("${PAPER_GRAIN}"); font-family: 'Patrick Hand', cursive; color: #5B4636; overflow: hidden;`
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <svg width="0" height="0" style="position: absolute;">
    <filter id="ink-wobble">
      <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="3" seed="7" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" />
    </filter>
  </svg>
  <div id="doodles" style="position: absolute; inset: 0; overflow: hidden; pointer-events: none;">${doodles(9)}</div>
  <div id="stage" style="position: absolute; inset: 0;">
    <div id="rings" style="position: absolute; inset: 0; pointer-events: none;"></div>
    <div id="graph" style="position: absolute; inset: 0;"></div>
    <div id="captions" style="position: absolute; inset: 0; pointer-events: none;"></div>
  </div>
  <div id="chrome" style="position: absolute; left: 20px; top: 18px; width: 340px; display: flex; flex-direction: column; gap: 10px;">
    <div style="position: relative;">
      <div id="search-box" style="display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; background: #FFF8EE; border-radius: 999px; box-shadow: 1px 2px 0 rgba(91,70,54,0.15); transform: rotate(-0.6deg);">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#A0522D" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
        <input id="search" placeholder="A raga, a chakra, or swaras like “G2 N2”" autocomplete="off" style="flex: 1; border: 0; background: transparent; font: inherit; font-size: 14px; color: inherit; outline: none;">
      </div>
      <div id="results" style="position: absolute; left: 6px; right: 6px; top: 50px; padding: 8px; background: #FFF8EE; border-radius: 18px; box-shadow: 2px 4px 0 rgba(91,70,54,0.15); z-index: 5; display: none;"></div>
    </div>
    <div id="trail" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;"></div>
    <div id="recent" style="display: none; flex-direction: column; align-items: flex-start; gap: 6px; font-size: 12px; color: #8A6E58; margin-top: 4px;"></div>
  </div>
  <div id="hint" style="position: absolute; right: 20px; top: 18px; font-size: 12px; color: #8A6E58; text-align: right; transition: right 260ms;">tap = focus · drag = move · right-click = mark progress</div>
  <div id="shruti-bar" style="position: absolute; right: 20px; top: 44px; padding: 4px 12px; background: #FFF8EE; font-size: 13px; transform: rotate(-1.2deg); box-shadow: 1px 2px 0 rgba(91,70,54,0.15); border-radius: 14px 9px 16px 7px; transition: right 260ms;">
    Shruti (Hz): <input id="shruti-input" type="number" value="220" style="width: 60px; font-family: inherit; border: none; border-bottom: 1.5px solid #C9AE8B; background: transparent; color: inherit; font-size: 13px;">
  </div>
  <div id="navigator" style="position: absolute; right: 20px; bottom: 20px; transition: right 260ms;"></div>
  <div id="side" style="position: absolute; top: 0; right: 0; bottom: 0; width: ${PANEL_WIDTH}px; transform: translateX(${PANEL_WIDTH + 20}px); transition: transform 260ms cubic-bezier(.2,.9,.3,1.1);">
    <div id="panel-frame" style="position: absolute; top: -6px; right: -6px; bottom: -6px; width: ${PANEL_WIDTH + 8}px; background: #FFF8EE; box-shadow: -3px 0 12px rgba(91,70,54,0.10); filter: url(#ink-wobble); clip-path: polygon(2% 0, 100% 0, 100% 100%, 0.5% 100%, 1.4% 78%, 0.2% 55%, 1.8% 30%, 0.4% 12%);"></div>
    <div id="panel" style="position: absolute; inset: 0; padding: 18px 18px 18px 22px; overflow-y: auto; box-sizing: border-box; font-size: 15px;"></div>
  </div>
`

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T
const sideEl = $('side')
const panelEl = $('panel')
const searchInput = $<HTMLInputElement>('search')
const resultsEl = $('results')
const trailEl = $('trail')
const recentEl = $('recent')
const shrutiInput = $<HTMLInputElement>('shruti-input')

sketchBorder($('panel-frame'), { color: '#C98B7D', roughness: 2.5, bowing: 3, strokeWidth: 1.2, inset: 8 })

// ---- state
const hashFocus = decodeURIComponent(location.hash.slice(1)) || null
let state: FocusState = initialFocusState(hashFocus && (ragaById.has(hashFocus) || /^chakra-\d+$/.test(hashFocus)) ? hashFocus : null)
let panelOpen = !!state.focus

const nameOf = (id: string) => (id.startsWith('chakra-') ? CHAKRA_NAMES[Number(id.slice(7)) - 1] : ragaById.get(id)?.name ?? id)

let audioContext: AudioContext | undefined
const audioSources = [new RecordedAudioSource(parseManifest(audioManifestYaml)), new SynthAudioSource(() => (audioContext ??= new AudioContext()))]

// ---- graph + overlays (built after fonts so Cytoscape rasterises the right face)
document.fonts.ready.then(() => {
  const graph = createFocusGraph($('graph'), ragas, { isWellKnown }, {
    onFocus: setFocus,
    onBackgroundTap: () => clearSearch(),
    onProgressCycle: (id) => {
      cycleProgress(id)
      afterProgressChange()
      return progressOf(id)
    },
  })
  const overlay = createOverlay($('rings'), $('captions'), { onFocus: setFocus, onOpenPanel: () => setPanelOpen(true) })
  const navigator = createNavigator($('navigator'), ragas, setFocus)

  function stage() {
    return { w: window.innerWidth, h: window.innerHeight, panelOpen: panelOpen && !!state.focus }
  }

  function renderAll(): void {
    const s = stage()
    const rendered = graph.render(state.focus, s, progressOf)
    overlay.render(rendered, s)
    navigator.render(state.focus ? chakraOfId(ragas, state.focus) : undefined, progressOf)
    renderChrome()
    renderSide()
  }

  function renderSide(): void {
    const open = panelOpen && !!state.focus
    sideEl.style.transform = open ? 'translateX(0)' : `translateX(${PANEL_WIDTH + 20}px)`
    const right = open ? `${PANEL_WIDTH + 20}px` : '20px'
    $('navigator').style.right = right
    $('shruti-bar').style.right = right
    $('hint').style.right = right
    $('hint').style.display = open && window.innerWidth < 1150 ? 'none' : ''
    renderPanel(panelEl, state.focus ? buildPanelContent(state.focus, { ragas, songs, progressOf, isWellKnown }) : null)
  }

  function renderChrome(): void {
    const crumbs = [{ label: 'Home', index: -1 }, ...state.trail.map((id, index) => ({ label: nameOf(id), index }))]
    trailEl.innerHTML = crumbs
      .map((c, k) => {
        const current = k === crumbs.length - 1
        const bg = current ? (state.focus && progressOf(state.focus) === 'green' ? '#8FBF8F' : '#EE9B66') : '#F3E3CC'
        const fg = current ? '#FFF8EE' : '#8A6E58'
        return `<span class="crumb" data-index="${c.index}" style="${PILL} background: ${bg}; color: ${fg}; transform: rotate(${jitter(c.label, 'tilt', 2).toFixed(1)}deg);">${c.label}</span>`
      })
      .join('<span style="color: #C9AE8B;">›</span>')
    const recent = state.recent.filter((id) => id !== state.focus)
    recentEl.style.display = recent.length ? 'flex' : 'none'
    recentEl.innerHTML = `<span style="font-family: 'Caveat', cursive; font-size: 16px;">Recent hops</span><div style="display: flex; flex-wrap: wrap; gap: 6px;">${recent
      .map((id) => `<span class="focus-link" data-focus-id="${id}" style="${PILL} background: #FFF8EE; box-shadow: 1px 1.5px 0 rgba(91,70,54,0.15); font-size: 12px; transform: rotate(${jitter(id, 'tilt', 2).toFixed(1)}deg);">${nameOf(id)}</span>`)
      .join('')}</div>`
  }

  function afterProgressChange(): void {
    graph.recolor(progressOf)
    navigator.render(state.focus ? chakraOfId(ragas, state.focus) : undefined, progressOf)
    renderChrome()
    renderSide()
  }

  function setFocus(id: string): void {
    state = focusOn(state, id)
    panelOpen = true
    clearSearch()
    history.replaceState(null, '', `#${encodeURIComponent(id)}`)
    renderAll()
  }

  function setPanelOpen(open: boolean): void {
    panelOpen = open
    renderAll()
  }

  function goBackTo(index: number): void {
    state = backTo(state, index)
    history.replaceState(null, '', state.focus ? `#${encodeURIComponent(state.focus)}` : ' ')
    renderAll()
  }

  // ---- search
  function clearSearch(): void {
    searchInput.value = ''
    resultsEl.style.display = 'none'
    resultsEl.innerHTML = ''
  }

  function renderResults(): void {
    const results = searchRagas(searchInput.value, ragas, progressOf)
    resultsEl.style.display = results.length ? 'block' : 'none'
    const dotColor: Record<Progress, string> = { gray: '#D9C9B2', amber: '#E8B86D', green: '#8FBF8F' }
    resultsEl.innerHTML = results
      .map(
        (r, i) =>
          `<div class="result focus-link" data-focus-id="${r.id}" data-first="${i === 0}" style="display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 999px; font-size: 14px; cursor: pointer;"><span style="width: 10px; height: 10px; border-radius: 50%; background: ${dotColor[r.progress]}; flex: none;"></span><span style="flex: 1;">${r.name}</span><span style="font-size: 11px; color: #8A6E58;">${r.meta}</span></div>`,
      )
      .join('')
  }

  searchInput.addEventListener('input', renderResults)
  searchInput.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') {
      const first = resultsEl.querySelector<HTMLElement>('[data-first="true"]')
      if (first?.dataset.focusId) setFocus(first.dataset.focusId)
    }
    if (event.key === 'Escape') clearSearch()
  })

  // ---- delegated clicks: anything with data-focus-id focuses; crumbs go back
  document.addEventListener('click', (event) => {
    const target = event.target as HTMLElement
    const link = target.closest<HTMLElement>('[data-focus-id]')
    if (link?.dataset.focusId) {
      setFocus(link.dataset.focusId)
      return
    }
    const crumb = target.closest<HTMLElement>('.crumb')
    if (crumb) goBackTo(Number(crumb.dataset.index))
  })

  panelEl.addEventListener('click', (event) => {
    const target = event.target as HTMLElement
    const shrutiHz = Number(shrutiInput.value) || 220
    if (target.closest('[data-role="close-panel"]')) {
      setPanelOpen(false)
      return
    }
    const chip = target.closest<HTMLElement>('.swara-chip')
    if (chip?.dataset.swaraId) {
      playSwara(audioSources, chip.dataset.swaraId, shrutiHz, state.focus ?? undefined)
      return
    }
    if (target.closest('[data-role="play-arohanam"]') && state.focus) {
      const raga = ragaById.get(state.focus)
      if (raga) playArohanam(audioSources, raga.arohanam, shrutiHz, state.focus)
      return
    }
    if (target.closest('[data-role="mark-progress"]') && state.focus) {
      const next = cycleProgress(state.focus)
      afterProgressChange()
      if (next === 'green') graph.bloom(state.focus)
    }
  })

  window.addEventListener('hashchange', () => {
    const id = decodeURIComponent(location.hash.slice(1))
    if (id && id !== state.focus && (ragaById.has(id) || /^chakra-\d+$/.test(id))) setFocus(id)
  })

  let resizeTimer: number | undefined
  window.addEventListener('resize', () => {
    window.clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(() => {
      graph.cy.resize()
      renderAll()
    }, 80)
  })

  if (import.meta.env.DEV) Object.assign(window as unknown as Record<string, unknown>, { cy: graph.cy, setFocus })
  renderAll()
})
