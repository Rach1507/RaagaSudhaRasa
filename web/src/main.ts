import audioManifestYaml from '../../data/audio-manifest.yaml?raw'
import ragasYaml from '../../data/ragas.yaml?raw'
import { buildPanelContent } from '../../shared/panelContent'
import { loadRagas, type Raga } from '../../shared/raga'
import { parseManifest, RecordedAudioSource } from './audio/RecordedAudioSource'
import { SynthAudioSource } from './audio/SynthAudioSource'
import { playArohanam, playSwara } from './audio/playSwara'
import { createGraph } from './graph'
import { renderPanel } from './panel'

document.body.style.backgroundColor = '#FDF6EC'
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div id="graph" style="position: absolute; inset: 0;"></div>
  <div id="shruti-bar" style="position: absolute; top: 0; right: 280px; padding: 8px 12px; background: #FFF8EE; font-size: 12px;">
    Shruti (Hz): <input id="shruti-input" type="number" value="220" style="width: 60px;">
  </div>
  <div id="panel" style="position: absolute; top: 0; right: 0; width: 280px; height: 100vh; padding: 16px; background: #FFF8EE; box-shadow: -2px 0 6px rgba(0,0,0,0.06); overflow-y: auto; box-sizing: border-box;"></div>
`

const ragas = loadRagas(ragasYaml)
const ragaById = new Map<string, Raga>(ragas.map((r) => [r.id, r]))
const panelEl = document.getElementById('panel')!
const shrutiInput = document.getElementById('shruti-input') as HTMLInputElement

let audioContext: AudioContext | undefined
const audioSources = [
  new RecordedAudioSource(parseManifest(audioManifestYaml)),
  new SynthAudioSource(() => (audioContext ??= new AudioContext())),
]

let selectedRagaId: string | undefined

panelEl.addEventListener('click', (event) => {
  const target = event.target as HTMLElement
  const shrutiHz = Number(shrutiInput.value) || 220

  const chip = target.closest<HTMLElement>('.swara-chip')
  if (chip?.dataset.swaraId) {
    playSwara(audioSources, chip.dataset.swaraId, shrutiHz, selectedRagaId)
    return
  }

  if (target.dataset.role === 'play-arohanam' && selectedRagaId) {
    const raga = ragaById.get(selectedRagaId)
    if (raga) playArohanam(audioSources, raga.arohanam, shrutiHz, selectedRagaId)
  }
})

createGraph(document.getElementById('graph')!, ragas, {
  onSelectRaga: (ragaId) => {
    selectedRagaId = ragaId || undefined
    const raga = ragaById.get(ragaId)
    renderPanel(panelEl, raga ? buildPanelContent(raga) : null)
  },
})
