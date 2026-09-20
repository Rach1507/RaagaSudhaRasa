import cytoscape from 'cytoscape'

document.querySelector<HTMLDivElement>('#app')!.innerHTML = `<div id="graph" style="width: 100vw; height: 100vh;"></div>`

cytoscape({
  container: document.getElementById('graph'),
  elements: [],
})
