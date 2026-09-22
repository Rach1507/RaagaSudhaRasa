import ragasYaml from '../../data/ragas.yaml?raw'
import { loadRagas } from '../../shared/raga'
import { createGraph } from './graph'

document.body.style.backgroundColor = '#FDF6EC'
document.querySelector<HTMLDivElement>('#app')!.innerHTML = `<div id="graph" style="width: 100vw; height: 100vh;"></div>`

const ragas = loadRagas(ragasYaml)
createGraph(document.getElementById('graph')!, ragas)
