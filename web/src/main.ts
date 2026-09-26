import audioManifestYaml from '../../data/audio-manifest.yaml?raw'
import generatedJanyasYaml from '../../data/janyas.generated.yaml?raw'
import ragasYaml from '../../data/ragas.yaml?raw'
import songsYaml from '../../data/songs.yaml?raw'
import { buildPanelContent } from '../../shared/panelContent'
import { loadRagas, type Raga } from '../../shared/raga'
import { loadSongs } from '../../shared/song'
import janyaIconSvg from './assets/janya.svg?raw'
import { parseManifest, RecordedAudioSource } from './audio/RecordedAudioSource'
import { SynthAudioSource } from './audio/SynthAudioSource'
import { playArohanam, playSwara } from './audio/playSwara'
import { createChakraWheel, handleWedgeTap } from './chakraWheel'
import { createGraph } from './graph'
import { jitter, PAPER_GRAIN, rotateSvg, svgDataUri } from './handmade'
import { renderPanel } from './panel'
import { sketchBorder } from './sketchBorder'

// Wide enough for an 8-chip arohanam on one line.
const PANEL_WIDTH = 440

// A few faint ink stars scattered like margin doodles. Seeded so they don't
// hop around on reload; pointer-events off so the graph underneath still gets clicks.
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

document.body.style.cssText = `margin: 0; background: #FBEBD6 url("${PAPER_GRAIN}"); font-family: 'Patrick Hand', cursive; color: #5B4636;`
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <svg width="0" height="0" style="position: absolute;">
    <filter id="ink-wobble">
      <feTurbulence type="fractalNoise" baseFrequency="0.015" numOctaves="3" seed="7" result="noise" />
      <feDisplacementMap in="SourceGraphic" in2="noise" scale="7" />
    </filter>
  </svg>
  <div id="doodles" style="position: absolute; inset: 0; overflow: hidden; pointer-events: none;">${doodles(9)}</div>
  <div id="wheel" style="position: absolute; inset: 0; pointer-events: none;"></div>
  <div id="graph" style="position: absolute; inset: 0;"></div>
  <div id="shruti-bar" style="position: absolute; top: 10px; right: 14px; padding: 6px 12px; background: #FFF8EE; font-size: 14px; transform: rotate(-1.2deg); box-shadow: 1px 2px 0 rgba(91,70,54,0.15); border-radius: 14px 9px 16px 7px;">
    Shruti (Hz): <input id="shruti-input" type="number" value="220" style="width: 60px; font-family: inherit; border: none; border-bottom: 1.5px solid #C9AE8B; background: transparent; color: inherit; font-size: 14px;">
  </div>
  <div id="side" style="position: absolute; top: 0; right: 0; bottom: 0; width: ${PANEL_WIDTH}px; transform: translateX(${PANEL_WIDTH + 20}px); transition: transform 260ms cubic-bezier(.2,.9,.3,1.1);">
    <div id="panel-frame" style="position: absolute; top: -6px; right: -6px; bottom: -6px; width: ${PANEL_WIDTH + 8}px; background: #FFF8EE; box-shadow: -3px 0 12px rgba(91,70,54,0.10); filter: url(#ink-wobble); clip-path: polygon(2% 0, 100% 0, 100% 100%, 0.5% 100%, 1.4% 78%, 0.2% 55%, 1.8% 30%, 0.4% 12%);"></div>
    <div id="panel" style="position: absolute; inset: 0; padding: 18px 18px 18px 22px; overflow-y: auto; box-sizing: border-box; font-size: 15px;"></div>
  </div>
`

// Generated Wikipedia list first, hand-curated ragas.yaml last (wins on id).
const ragas = loadRagas(generatedJanyasYaml, ragasYaml)
const songs = loadSongs(songsYaml)
const ragaById = new Map<string, Raga>(ragas.map((r) => [r.id, r]))
const sideEl = document.getElementById('side')!
const panelEl = document.getElementById('panel')!
const shrutiInput = document.getElementById('shruti-input') as HTMLInputElement

// The frame is off-screen (but laid out) at startup, so its size is known and
// the sketch can be drawn once here rather than on first open.
sketchBorder(document.getElementById('panel-frame')!, { color: '#C98B7D', roughness: 2.5, bowing: 3, strokeWidth: 1.2, inset: 8 })

function setPanelOpen(open: boolean): void {
  sideEl.style.transform = open ? 'translateX(0)' : `translateX(${PANEL_WIDTH + 20}px)`
  document.getElementById('shruti-bar')!.style.right = open ? `${PANEL_WIDTH + 14}px` : '14px'
}

let audioContext: AudioContext | undefined
const audioSources = [
  new RecordedAudioSource(parseManifest(audioManifestYaml)),
  new SynthAudioSource(() => (audioContext ??= new AudioContext())),
]

let selectedRagaId: string | undefined

panelEl.addEventListener('click', (event) => {
  const target = event.target as HTMLElement
  const shrutiHz = Number(shrutiInput.value) || 220

  if (target.closest('[data-role="close-panel"]')) {
    setPanelOpen(false)
    return
  }

  const chip = target.closest<HTMLElement>('.swara-chip')
  if (chip?.dataset.swaraId) {
    playSwara(audioSources, chip.dataset.swaraId, shrutiHz, selectedRagaId)
    return
  }

  if (target.closest('[data-role="play-arohanam"]') && selectedRagaId) {
    const raga = ragaById.get(selectedRagaId)
    if (raga) playArohanam(audioSources, raga.arohanam, shrutiHz, selectedRagaId)
  }
})

// Cytoscape rasterises labels to canvas, so the handwritten font must be loaded
// before the first draw or labels fall back to system sans and stay that way.
document.fonts.ready.then(() => {
  const cy = createGraph(document.getElementById('graph')!, ragas, {
    onBackgroundTap: (point) => handleWedgeTap(cy, point),
    onSelectRaga: (ragaId) => {
      selectedRagaId = ragaId || undefined
      const raga = ragaById.get(ragaId)
      if (!raga) {
        setPanelOpen(false)
        return
      }
      const parent = raga.kind === 'janya' ? ragaById.get(`melakarta-${raga.parentMelakartaNumber}`) : undefined
      renderPanel(panelEl, buildPanelContent(raga, songs, parent))
      setPanelOpen(true)
    },
  })
  createChakraWheel().mount(cy, document.getElementById('wheel')!)
  // Dev-only handle for poking the graph from the console / browser automation.
  if (import.meta.env.DEV) (window as unknown as { cy: typeof cy }).cy = cy
  // Open on the whole wheel (melakarta ring + wedge labels), not just the nodes.
  cy.fit(cy.nodes('.melakarta'), 120)
})
