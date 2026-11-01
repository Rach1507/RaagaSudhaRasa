import { load } from 'js-yaml'
import audioManifestYaml from '../../data/audio-manifest.yaml?raw'
import generatedJanyasYaml from '../../data/janyas.generated.yaml?raw'
import ragasYaml from '../../data/ragas.yaml?raw'
import songsYaml from '../../data/songs.yaml?raw'
import wellKnownYaml from '../../data/well-known.yaml?raw'
import demoClipsJson from '../../data/demo-clips.json'
import mlEvalJson from '../../data/ml-eval.json'
import fingerprintsJson from '../../data/raga-fingerprints.json'
import { DemoClipsFileSchema, EvalFileSchema, FingerprintsFileSchema } from '../../shared/contract'
import { chakraOfId, isChakraId, type Progress } from '../../shared/focusModel'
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
import { createHome, type HomeKolamStyle } from './home'
import { GEOMETRIC_LOTUS, GEOMETRIC_PINWHEEL } from './kolam/geometric'
import { LOTUS } from './kolam/lotus'
import { PINWHEEL } from './kolam/pinwheel'
import { renderKolam } from './kolam/renderer'
import { createListenCard } from './listenCard'
import { PANEL_WIDTH, ringGeometry } from './focusLayout'
import { backTo, focusOn, initialFocusState, type FocusState } from './focusState'
import { jitter, rotateSvg, svgDataUri } from './handmade'
import { createNavigator } from './navigator'
import { createNotes } from './notes'
import { createOverlay } from './overlay'
import { renderPanel, toggleShelf } from './panel'
import { createWorld } from './world'
import { addMySong, cycleProgress, getExplicitProgress, getHiddenSongs, getMySongs, getProgress, hideSong, HOME_PAGE, removeMySong, restoreHiddenSongs } from './personalState'
import { COLOR, FONT, fontsLoaded, installTokens, PROGRESS_FILL, RADIUS, SHADOW } from './tokens'

// ---- data
const ragas = loadRagas(generatedJanyasYaml, ragasYaml)
const songs = loadSongs(songsYaml)
const ragaById = new Map<string, Raga>(ragas.map((r) => [r.id, r]))
const wellKnown = new Set((load(wellKnownYaml) as string[]) ?? [])
const isWellKnown = (id: string) => wellKnown.has(id)
// ML outputs, validated against the contract on load so a bad file fails loudly, not as NaN on screen.
const listenData = { clips: DemoClipsFileSchema.parse(demoClipsJson), fingerprints: FingerprintsFileSchema.parse(fingerprintsJson), evaluation: EvalFileSchema.parse(mlEvalJson) }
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

const PILL = `font-family: ${FONT.body}; padding: 5px 12px; border-radius: ${RADIUS.pill}px; font-size: 13px; cursor: pointer; white-space: nowrap;`
const MUTED = COLOR.neutral600

installTokens()
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div id="doodles" style="position: absolute; inset: 0; overflow: hidden; pointer-events: none;">${doodles(9)}</div>
  <div id="stage" style="position: absolute; inset: 0;">
    <div id="world-under" style="position: absolute; inset: 0; pointer-events: none;"><div id="kolam-host" style="position: absolute; inset: 0;"></div><svg id="chakra-kolam" style="position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible; display: none;"></svg><div id="rings" style="position: absolute; inset: 0;"></div></div>
    <div id="graph" style="position: absolute; inset: 0;"></div>
    <div id="world-over" style="position: absolute; inset: 0; pointer-events: none;"><div id="captions" style="position: absolute; inset: 0;"></div><div id="home-over" style="position: absolute; inset: 0;"></div><div id="notes"></div></div>
  </div>
  <div id="home-column" style="position: absolute; left: 24px; top: 20px; display: flex; flex-direction: column; align-items: flex-start; gap: 12px;"></div>
  <div id="draw-again" style="position: absolute; right: 24px; top: 24px;"></div>
  <div id="listen-card"></div>
  <div id="mandala-switch" style="position: absolute; left: 50%; top: 18px; transform: translateX(-50%); display: none; align-items: center; gap: 6px;"></div>
  <button type="button" id="note-tool" title="Place a handwritten note (N)" style="position: absolute; left: 20px; bottom: 20px; display: flex; align-items: center; gap: 6px; padding: 6px 12px; border: none; border-radius: ${RADIUS.pill}px; background: ${COLOR.neutral100}; color: ${COLOR.chalk}; font-family: ${FONT.hand}; font-weight: 600; font-size: 16px; cursor: pointer; box-shadow: ${SHADOW.sm}; transform: rotate(-1deg);"><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg><span>note · N</span></button>
  <div id="chrome" style="position: absolute; left: 20px; top: 18px; width: 340px; display: flex; flex-direction: column; gap: 10px;">
    <div style="position: relative;">
      <div id="search-box" style="display: flex; align-items: center; gap: 8px; min-height: 44px; padding: 0 14px; background: ${COLOR.neutral100}; border-radius: ${RADIUS.pill}px; box-shadow: ${SHADOW.md}; transform: rotate(-0.6deg);">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="${COLOR.dust}" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>
        <input id="search" placeholder="A raga, a chakra, or swaras like “G2 N2”" autocomplete="off" style="flex: 1; border: 0; background: transparent; font: inherit; font-size: 14px; color: inherit; outline: none;">
        <button type="button" data-role="listen" title="Listen and find the raga" style="width: 32px; height: 32px; margin-right: -6px; border-radius: 50%; border: none; background: ${COLOR.accent}; color: ${COLOR.ground}; display: grid; place-items: center; cursor: pointer; padding: 0; flex: none;"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"></path></svg></button>
      </div>
      <div id="results" style="position: absolute; left: 6px; right: 6px; top: 50px; padding: 8px; background: ${COLOR.neutral100}; border-radius: ${RADIUS.md}px; box-shadow: ${SHADOW.lg}; z-index: 5; display: none;"></div>
    </div>
    <div id="trail" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;"></div>
    <div id="recent" style="display: none; flex-direction: column; align-items: flex-start; gap: 6px; font-size: 12px; color: ${MUTED}; margin-top: 4px;"></div>
  </div>
  <div id="hint" style="position: absolute; right: 20px; top: 18px; font-size: 12px; color: ${MUTED}; text-align: right; transition: right 260ms;">tap = focus · drag = move · right-click = mark progress</div>
  <div id="shruti-bar" style="position: absolute; right: 20px; top: 44px; padding: 4px 12px; background: ${COLOR.neutral100}; font-size: 13px; transform: rotate(-1.2deg); box-shadow: ${SHADOW.sm}; border-radius: 14px 9px 16px 7px; transition: right 260ms;">
    Shruti (Hz): <input id="shruti-input" type="number" value="220" style="width: 60px; font-family: inherit; border: none; border-bottom: 1.5px solid ${COLOR.neutral300}; background: transparent; color: inherit; font-size: 13px;">
  </div>
  <div id="navigator" style="position: absolute; right: 20px; bottom: 20px; transition: right 260ms;"></div>
  <div id="side" style="position: absolute; top: 0; right: 0; bottom: 0; width: ${PANEL_WIDTH}px; transform: translateX(${PANEL_WIDTH + 20}px); transition: transform 260ms cubic-bezier(.2,.9,.3,1.1);">
    <div id="panel-frame" style="position: absolute; top: 12px; right: 0; bottom: 12px; width: ${PANEL_WIDTH + 6}px; background: ${COLOR.neutral100}; box-shadow: ${SHADOW.lg}; border-radius: ${RADIUS.panel}px 0 0 ${RADIUS.panel}px;"></div>
    <div id="panel" style="position: absolute; inset: 12px 0; padding: 18px 18px 18px 24px; overflow-y: auto; box-sizing: border-box; font-size: 15px; border-radius: ${RADIUS.panel}px 0 0 ${RADIUS.panel}px;"></div>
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

// ---- state
const hashFocus = decodeURIComponent(location.hash.slice(1)) || null
let state: FocusState = initialFocusState(hashFocus && (ragaById.has(hashFocus) || /^chakra-\d+$/.test(hashFocus)) ? hashFocus : null)
let panelOpen = !!state.focus

const nameOf = (id: string) => (id.startsWith('chakra-') ? CHAKRA_NAMES[Number(id.slice(7)) - 1] : ragaById.get(id)?.name ?? id)

let audioContext: AudioContext | undefined
const audioSources = [new RecordedAudioSource(parseManifest(audioManifestYaml)), new SynthAudioSource(() => (audioContext ??= new AudioContext()))]

// ---- graph + overlays (built after fonts so Cytoscape rasterises the right face)
fontsLoaded().then(() => {
  const graph = createFocusGraph($('graph'), ragas, { isWellKnown }, {
    onFocus: setFocus,
    onBackgroundTap: (position) => {
      if (notes.placeAt(position)) return
      clearSearch()
      if (!state.focus) home.tapAt(position)
    },
    onProgressCycle: (id) => {
      cycleProgress(id)
      afterProgressChange()
      return progressOf(id)
    },
  })
  const overlay = createOverlay($('rings'), $('captions'), { onFocus: setFocus, onOpenPanel: () => setPanelOpen(true) })
  const navigator = createNavigator($('navigator'), ragas, setFocus)
  const world = createWorld(graph.cy, [$('world-under'), $('world-over')])
  // "today · …" picks a well-known raga by the day of the year, so it changes daily but not per reload.
  const todayIds = [...wellKnown].filter((id) => ragaById.has(id))
  const dayOfYear = Math.floor((Date.now() - Date.UTC(new Date().getUTCFullYear(), 0, 0)) / 864e5)
  const todayId = todayIds.length ? todayIds[dayOfYear % todayIds.length] : null
  // Kolam style. Three candidates live side by side until one is chosen
  // (?mandala=…, or the pills at the top of Home and the chakra page):
  //   chalk-trace      the photo-traced kolam in chalk (as shipped)
  //   cleanup-trace    the same trace, smoothed, thin clean ink, no grain
  //   geometry-mandala a kolam built from geometry: exact symmetry, crisp lines
  const MANDALA_MODES = ['chalk-trace', 'cleanup-trace', 'geometry-mandala'] as const
  type MandalaMode = (typeof MANDALA_MODES)[number]
  const MANDALA_LABEL: Record<MandalaMode, string> = { 'chalk-trace': 'chalk trace', 'cleanup-trace': 'clean trace', 'geometry-mandala': 'geometry' }
  const isMandalaMode = (m: string | null): m is MandalaMode => (MANDALA_MODES as readonly string[]).includes(m ?? '')
  const queryMode = new URLSearchParams(location.search).get('mandala')
  let mandalaMode: MandalaMode = isMandalaMode(queryMode) ? queryMode : ((m) => (isMandalaMode(m) ? m : 'chalk-trace'))(localStorage.getItem('raga-mandala'))
  // Home: the twelve-petal lotus in each style.
  const HOME_KOLAM_STYLE: Record<MandalaMode, HomeKolamStyle> = {
    'chalk-trace': { data: LOTUS, clean: false },
    'cleanup-trace': { data: LOTUS, clean: true },
    'geometry-mandala': { data: GEOMETRIC_LOTUS, clean: true },
  }

  const home = createHome(
    { under: $('kolam-host'), over: $('home-over'), column: $('home-column'), replay: $('draw-again') },
    { todayRagaId: todayId, todayRagaName: todayId ? ragaById.get(todayId)!.name : null, kolamStyle: () => HOME_KOLAM_STYLE[mandalaMode], onListen: () => listen.open(), onFocus: setFocus },
  )
  const noteTool = $('note-tool')
  const notes = createNotes($('notes'), world, {
    onPlacingChange: (placing) => {
      noteTool.style.background = placing ? COLOR.accent : COLOR.neutral100
      noteTool.style.color = placing ? COLOR.ground : COLOR.chalk
    },
  })
  noteTool.addEventListener('click', () => notes.togglePlacing())
  const listen = createListenCard($('listen-card'), listenData, {
    nameOf: (ragaKey, ragaId) => (ragaId && ragaById.get(ragaId)?.name) || ragaKey,
    onOpenRaga: setFocus,
  })
  $('search-box').querySelector('[data-role="listen"]')!.addEventListener('click', () => listen.open())

  // Chakra page: a six-arm mandala with one melakarta node in each arm, in the
  // same three styles (the clean ones draw smaller: thin ink wants less room).
  const PINWHEEL_ROTATION = 13 // arm tips trace at ≈17° + k·60°; sectors centre on 30° + k·60°
  const MANDALA_STYLE: Record<MandalaMode, { data: typeof PINWHEEL; sizeFactor: number; ring: number; rotation: number; clean: boolean }> = {
    'chalk-trace': { data: PINWHEEL, sizeFactor: 1, ring: 0.4, rotation: PINWHEEL_ROTATION, clean: false },
    'cleanup-trace': { data: PINWHEEL, sizeFactor: 0.6, ring: 0.4, rotation: PINWHEEL_ROTATION, clean: true },
    'geometry-mandala': { data: GEOMETRIC_PINWHEEL, sizeFactor: 0.62, ring: 0.41, rotation: 0, clean: true },
  }
  const chakraKolam = $<HTMLElement>('chakra-kolam') as unknown as SVGSVGElement
  let chakraDrawnFor: string | null = null

  function chakraKolamLayout(s: { w: number; h: number; panelOpen: boolean }) {
    const g = ringGeometry(s)
    const style = MANDALA_STYLE[mandalaMode]
    const size = Math.min((s.panelOpen ? s.w - PANEL_WIDTH : s.w) - 140, s.h - 150) * style.sizeFactor
    return { size, centre: { x: g.cx, y: g.cy }, ring: size * style.ring }
  }

  function drawChakraKolam(s: { w: number; h: number; panelOpen: boolean }): void {
    const { size, centre } = chakraKolamLayout(s)
    const style = MANDALA_STYLE[mandalaMode]
    const key = `${state.focus}|${mandalaMode}`
    const fresh = chakraDrawnFor !== key
    chakraDrawnFor = key
    renderKolam(chakraKolam, style.data, {
      size,
      centre,
      sectors: 6,
      rotation: style.rotation,
      speed: fresh ? 1 : 0,
      run: fresh ? Date.now() : 0,
      dust: fresh && !style.clean,
      grain: !style.clean,
      haloOpacity: style.clean ? 0 : 0.13,
      smooth: style.clean,
      strokeWidth: style.clean ? 1.7 : undefined,
    })
    chakraKolam.style.display = ''
    renderMandalaSwitch()
  }

  function renderMandalaSwitch(): void {
    const host = $('mandala-switch')
    host.style.display = !state.focus || isChakraId(state.focus) ? 'flex' : 'none'
    // Home's top label (Indu) sits where the pills go, so there they move to the bottom.
    host.style.top = state.focus ? '18px' : 'auto'
    host.style.bottom = state.focus ? 'auto' : '22px'
    host.innerHTML = `<span style="font-size: 12px; color: ${MUTED};">mandala</span>${MANDALA_MODES.map((m) => `<span class="mandala-mode" data-mode="${m}" style="${PILL} font-size: 12px; background: ${m === mandalaMode ? COLOR.accent : COLOR.neutral100}; color: ${m === mandalaMode ? COLOR.ground : COLOR.chalk}; box-shadow: ${SHADOW.sm};">${MANDALA_LABEL[m]}</span>`).join('')}`
  }

  $('mandala-switch').addEventListener('click', (event) => {
    const pill = (event.target as HTMLElement).closest<HTMLElement>('.mandala-mode')
    if (!pill || !isMandalaMode(pill.dataset.mode ?? null)) return
    mandalaMode = pill.dataset.mode as MandalaMode
    localStorage.setItem('raga-mandala', mandalaMode)
    const url = new URL(location.href)
    url.searchParams.set('mandala', mandalaMode)
    history.replaceState(null, '', url)
    renderAll()
    if (onHome) home.replay() // Home is already shown: redraw the lotus in the new style
  })

  function stage() {
    const base = { w: window.innerWidth, h: window.innerHeight, panelOpen: panelOpen && !!state.focus }
    return state.focus && isChakraId(state.focus) ? { ...base, chakraRing: chakraKolamLayout(base).ring } : base
  }

  let onHome = false

  function renderAll(): void {
    const s = stage()
    const page = state.focus ?? HOME_PAGE
    if (notes.page !== page || !notes.rendered) notes.setPage(page)
    if (state.focus) {
      if (onHome) home.hide()
      onHome = false
      const rendered = graph.render(state.focus, s, progressOf)
      overlay.render(rendered, s)
      navigator.render(chakraOfId(ragas, state.focus), progressOf)
      if (isChakraId(state.focus)) drawChakraKolam(s)
      else {
        chakraKolam.style.display = 'none'
        chakraDrawnFor = null
      }
    } else {
      graph.clear()
      overlay.clear()
      chakraKolam.style.display = 'none'
      chakraDrawnFor = null
      if (!onHome) home.show()
      onHome = true
    }
    renderMandalaSwitch()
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
    $('hint').style.display = onHome || (open && window.innerWidth < 1150) ? 'none' : ''
    // Home has its own chrome: the wordmark column, the lotus (which is the navigator) and the centre pad's search.
    $('chrome').style.display = onHome ? 'none' : ''
    $('shruti-bar').style.display = onHome ? 'none' : ''
    $('navigator').style.display = onHome ? 'none' : ''
    renderPanel(panelEl, state.focus ? buildPanelContent(state.focus, { ragas, songs: songsFor(state.focus), progressOf, isWellKnown }) : null, state.focus ? { mine: getMySongs(state.focus), hiddenCount: getHiddenSongs(state.focus).length } : undefined)
  }

  // The song list a raga shows: dataset songs minus the ones you struck off, plus the ones you added.
  function songsFor(focus: string) {
    const hidden = new Set(getHiddenSongs(focus))
    const own = getMySongs(focus).map((title) => ({ id: `mine-${focus}-${title}`, title, ragaIds: [focus], links: {} }))
    return [...songs.filter((s) => !(s.ragaIds.includes(focus) && hidden.has(s.title))), ...own]
  }

  function renderChrome(): void {
    const crumbs = [{ label: 'Home', index: -1 }, ...state.trail.map((id, index) => ({ label: nameOf(id), index }))]
    trailEl.innerHTML = crumbs
      .map((c, k) => {
        const current = k === crumbs.length - 1
        const bg = current ? (state.focus && progressOf(state.focus) === 'green' ? COLOR.sage500 : COLOR.accent) : COLOR.surface
        const fg = current ? COLOR.ground : COLOR.chalk
        return `<span class="crumb" data-index="${c.index}" style="${PILL} background: ${bg}; color: ${fg}; transform: rotate(${jitter(c.label, 'tilt', 2).toFixed(1)}deg);">${c.label}</span>`
      })
      .join(`<span style="color: ${COLOR.neutral400};">›</span>`)
    const recent = state.recent.filter((id) => id !== state.focus)
    recentEl.style.display = recent.length ? 'flex' : 'none'
    recentEl.innerHTML = `<span class="hand" style="font-size: 17px; color: ${COLOR.chalk};">Recent hops</span><div style="display: flex; flex-wrap: wrap; gap: 6px;">${recent
      .map((id) => `<span class="focus-link" data-focus-id="${id}" style="${PILL} background: ${COLOR.neutral100}; box-shadow: ${SHADOW.sm}; font-size: 12px; transform: rotate(${jitter(id, 'tilt', 2).toFixed(1)}deg);">${nameOf(id)}</span>`)
      .join('')}</div>`
  }

  function afterProgressChange(): void {
    graph.recolor(progressOf)
    navigator.render(state.focus ? chakraOfId(ragas, state.focus) : undefined, progressOf)
    renderChrome()
    renderSide()
  }

  function setFocus(id: string): void {
    if (state.focus !== id) world.reset()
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
    world.reset()
    state = backTo(state, index)
    history.replaceState(null, '', state.focus ? `#${encodeURIComponent(state.focus)}` : ' ')
    renderAll()
  }

  // ---- search
  const searchBoxes: [HTMLInputElement, HTMLElement][] = [
    [searchInput, resultsEl],
    [home.searchInput, home.resultsEl],
  ]

  function clearSearch(): void {
    for (const [input, results] of searchBoxes) {
      input.value = ''
      results.style.display = 'none'
      results.innerHTML = ''
    }
  }

  function renderResults(input: HTMLInputElement, results: HTMLElement): void {
    const found = searchRagas(input.value, ragas, progressOf)
    results.style.display = found.length ? 'block' : 'none'
    results.innerHTML = found
      .map(
        (r, i) =>
          `<div class="result focus-link" data-focus-id="${r.id}" data-first="${i === 0}" style="display: flex; align-items: center; gap: 10px; padding: 8px 10px; border-radius: 999px; font-size: 14px; cursor: pointer;"><span style="width: 10px; height: 10px; border-radius: 50%; background: ${PROGRESS_FILL[r.progress]}; flex: none;"></span><span style="flex: 1;">${r.name}</span><span style="font-size: 11px; color: ${MUTED};">${r.meta}</span></div>`,
      )
      .join('')
  }

  for (const [input, results] of searchBoxes) {
    input.addEventListener('input', () => renderResults(input, results))
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') {
        const first = results.querySelector<HTMLElement>('[data-first="true"]')
        if (first?.dataset.focusId) setFocus(first.dataset.focusId)
      }
      if (event.key === 'Escape') clearSearch()
    })
  }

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
    const shelf = target.closest<HTMLElement>('[data-role="shelf-toggle"]')?.closest<HTMLElement>('[data-role="shelf"]')
    if (shelf) {
      toggleShelf(shelf)
      return
    }
    const drop = target.closest<HTMLElement>('[data-role="drop-song"]')
    if (drop?.dataset.title && state.focus) {
      if (getMySongs(state.focus).includes(drop.dataset.title)) removeMySong(state.focus, drop.dataset.title)
      else hideSong(state.focus, drop.dataset.title)
      renderSide()
      return
    }
    if (target.closest('[data-role="restore-songs"]') && state.focus) {
      restoreHiddenSongs(state.focus)
      renderSide()
      return
    }
    if (target.closest('[data-role="mark-progress"]') && state.focus) {
      const next = cycleProgress(state.focus)
      afterProgressChange()
      if (next === 'green') graph.bloom(state.focus)
    }
  })

  // N places a note, Escape cancels — unless you are typing somewhere.
  window.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement
    if (target.closest('input, textarea, [contenteditable]')) return
    if (event.key === 'n' || event.key === 'N') notes.togglePlacing()
    if (event.key === 'Escape' && notes.placing) notes.togglePlacing()
  })

  panelEl.addEventListener('keydown', (event) => {
    const input = (event.target as HTMLElement).closest<HTMLInputElement>('[data-role="add-song"]')
    if (!input || event.key !== 'Enter' || !state.focus) return
    addMySong(state.focus, input.value)
    renderSide()
    panelEl.querySelector<HTMLInputElement>('[data-role="add-song"]')?.focus()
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
      home.resize()
      renderAll()
    }, 80)
  })

  if (import.meta.env.DEV) Object.assign(window as unknown as Record<string, unknown>, { cy: graph.cy, setFocus, world, home, listen, notes })
  renderAll()
})
