import ragasYaml from '../../data/ragas.yaml?raw'
import { buildPanelContent } from '../../shared/panelContent'
import { loadRagas, type Raga } from '../../shared/raga'
import { createGraph } from './graph'
import { renderPanel } from './panel'

document.body.style.backgroundColor = '#FDF6EC'
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `
  <div id="graph" style="position: absolute; inset: 0;"></div>
  <div id="panel" style="position: absolute; top: 0; right: 0; width: 280px; height: 100vh; padding: 16px; background: #FFF8EE; box-shadow: -2px 0 6px rgba(0,0,0,0.06); overflow-y: auto; box-sizing: border-box;"></div>
`

const ragas = loadRagas(ragasYaml)
const ragaById = new Map<string, Raga>(ragas.map((r) => [r.id, r]))
const panelEl = document.getElementById('panel')!

createGraph(document.getElementById('graph')!, ragas, {
  onSelectRaga: (ragaId) => {
    const raga = ragaById.get(ragaId)
    renderPanel(panelEl, raga ? buildPanelContent(raga) : null)
  },
})
