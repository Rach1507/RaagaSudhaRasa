import { chakraId, melakartaId } from '../../shared/focusModel'
import { CHAKRA_NAMES, generateMelakartas } from '../../shared/melakarta'
import { displaySwara } from '../../shared/swaras'
import { type Centre, hitSector, type KolamData, sectorAngle } from './kolam/geometry'
import { renderKolam, tintSector } from './kolam/renderer'
import { COLOR, FONT, RADIUS, SHADOW } from './tokens'

// The Home page (handoff screen 1): the twelve-petal lotus draws itself, one
// petal per chakra, with the Listen button and search in a pad at its centre.
// The kolam and its ring labels live in the world layers so they pan and zoom
// with everything else; the wordmark column and "draw again" are screen chrome.
export interface HomeHosts {
  under: HTMLElement // world layer beneath the graph canvas: the kolam
  over: HTMLElement // world layer above it: ring labels, centre pad, search results
  column: HTMLElement // screen-fixed left column
  replay: HTMLElement // screen-fixed "draw again"
}

// How the lotus is drawn: the traced chalk kolam, the same trace cleaned up,
// or a lotus built from geometry (see the mandala switch in main.ts).
export interface HomeKolamStyle {
  data: KolamData
  clean: boolean // smooth thin ink, no grain, no dust, no halo
}

export interface HomeOptions {
  todayRagaId: string | null
  todayRagaName: string | null
  kolamStyle: () => HomeKolamStyle
  onListen: () => void
  onFocus: (id: string) => void
}

export interface HomeLayout {
  size: number
  centre: Centre
  labelRadius: number
  hitRadius: number
  padDiameter: number
}

const LEFT_COLUMN = 230

export function homeLayout(w: number, h: number): HomeLayout {
  const left = w < 900 ? 0 : LEFT_COLUMN
  const size = Math.min(w - left - 40, h - 56) * 0.86
  return { size, centre: { x: left + (w - left) / 2, y: h / 2 + 6 }, labelRadius: size / 2 + 28, hitRadius: size / 2 + 12, padDiameter: size * 0.27 }
}

const chakraSwaras = (sector: number) => {
  const first = generateMelakartas()[sector * 6].swaras
  return `${displaySwara(first.R)} ${displaySwara(first.G)}`
}

const MIC_ICON = `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"></path></svg>`
const SEARCH_ICON = `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="${COLOR.dust}" stroke-width="2.75" stroke-linecap="round"><circle cx="11" cy="11" r="8"></circle><path d="m21 21-4.3-4.3"></path></svg>`
const REPLAY_ICON = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"></path><path d="M3 3v5h5"></path></svg>`

export function createHome(hosts: HomeHosts, options: HomeOptions) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.id = 'kolam'
  svg.style.cssText = 'position: absolute; inset: 0; width: 100%; height: 100%; overflow: visible;'
  hosts.under.appendChild(svg)

  const labelsHost = document.createElement('div')
  labelsHost.id = 'kolam-labels'
  labelsHost.style.cssText = 'position: absolute; inset: 0; pointer-events: none;'
  const pad = document.createElement('div')
  pad.id = 'centre-pad'
  pad.style.cssText = `position: absolute; transform: translate(-50%, -50%); border-radius: 50%; background: rgba(245, 234, 216, 0.88); box-shadow: 0 0 0 1.5px ${COLOR.tint}, 0 0 28px 18px rgba(245, 234, 216, 0.85); backdrop-filter: blur(1.5px); box-sizing: border-box; pointer-events: auto;`
  pad.innerHTML = `
    <button type="button" data-role="listen" title="Hum it · find the raga" style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); width: 48px; height: 48px; border-radius: 50%; border: none; background: ${COLOR.accent}; color: ${COLOR.ground}; display: grid; place-items: center; cursor: pointer; padding: 0;">${MIC_ICON}</button>
    <div style="position: absolute; left: 50%; top: 50%; transform: translate(-50%, 32px);">
      <div style="display: flex; align-items: center; gap: 6px; width: 112px; padding: 5px 10px; border-radius: ${RADIUS.pill}px; background: ${COLOR.ground}; box-shadow: inset 0 0 0 1.5px ${COLOR.neutral300}; box-sizing: border-box;">
        ${SEARCH_ICON}
        <input id="home-search" placeholder="raga or chakra" autocomplete="off" style="flex: 1; min-width: 0; border: 0; background: transparent; font-family: ${FONT.body}; font-size: 12px; color: ${COLOR.text}; outline: none;">
      </div>
      <div id="home-results" style="position: absolute; left: 50%; top: 34px; transform: translateX(-50%); width: 240px; padding: 8px; background: ${COLOR.neutral100}; border-radius: ${RADIUS.md}px; box-shadow: ${SHADOW.lg}; z-index: 5; display: none; text-align: left;"></div>
    </div>`
  hosts.over.append(labelsHost, pad)
  // Hidden until show(): the app may load straight onto a raga page.
  pad.style.display = 'none'
  hosts.column.style.display = 'none'
  hosts.replay.style.display = 'none'
  const micButton = pad.querySelector<HTMLButtonElement>('[data-role="listen"]')!
  micButton.addEventListener('mouseenter', () => (micButton.style.background = COLOR.pressed))
  micButton.addEventListener('mouseleave', () => (micButton.style.background = COLOR.accent))
  micButton.addEventListener('click', options.onListen)

  hosts.replay.innerHTML = `${REPLAY_ICON}<span>draw again</span>`
  hosts.replay.style.cssText += `display: flex; align-items: center; gap: 6px; font-size: 13px; color: ${COLOR.neutral700}; cursor: pointer;`
  hosts.replay.addEventListener('mouseenter', () => (hosts.replay.style.color = COLOR.chalk))
  hosts.replay.addEventListener('mouseleave', () => (hosts.replay.style.color = COLOR.neutral700))
  hosts.replay.addEventListener('click', () => replay())

  let run = 0
  let selected: number | null = null
  let layout: HomeLayout = homeLayout(window.innerWidth, window.innerHeight)
  let drawEnd = 0
  let visible = false
  let padTimer: number | undefined

  function renderLabels(): void {
    labelsHost.replaceChildren()
    for (let i = 0; i < 12; i++) {
      const angle = sectorAngle(i)
      const x = layout.centre.x + Math.cos(angle) * layout.labelRadius
      const y = layout.centre.y + Math.sin(angle) * layout.labelRadius
      const label = document.createElement('div')
      label.className = 'chakra-label'
      label.dataset.sector = String(i)
      label.style.cssText = `position: absolute; left: ${x.toFixed(1)}px; top: ${y.toFixed(1)}px; transform: translate(-50%, -50%); cursor: pointer; text-align: center; white-space: nowrap; line-height: 1.05; pointer-events: auto; animation: settle 0.5s ease ${(drawEnd + 0.2 + i * 0.04).toFixed(2)}s both;`
      label.title = `Open the ${CHAKRA_NAMES[i]} chakra`
      label.innerHTML = `<div data-role="chakra-name" style="font-family: ${FONT.heading}; font-size: 18px; color: ${selected === i ? COLOR.dust : COLOR.ink};">${CHAKRA_NAMES[i]}</div><div style="font-family: ${FONT.body}; font-size: 11px; letter-spacing: 0.08em; color: ${COLOR.neutral600}; text-transform: uppercase; margin-top: 2px;">${i + 1} · ${chakraSwaras(i)}</div>`
      // The petal previews (tap → six chips); the name opens the chakra page.
      label.addEventListener('click', () => options.onFocus(chakraId(i + 1)))
      labelsHost.appendChild(label)
    }
  }

  function renderColumn(): void {
    const today = options.todayRagaName
      ? `<div class="hand focus-link" data-focus-id="${options.todayRagaId}" style="font-size: 17px; color: ${COLOR.chalk}; transform: rotate(-2deg); margin-left: 6px; cursor: pointer; display: inline-block; padding: 0 6px; border-radius: ${RADIUS.pill}px;">today · ${options.todayRagaName}</div>`
      : ''
    const list =
      selected === null
        ? ''
        : `<div data-role="chakra-list" style="display: flex; flex-direction: column; align-items: flex-start; gap: 5px; margin-top: 6px; animation: settle-up 0.4s ease both;">
            <span class="focus-link" data-focus-id="${chakraId(selected + 1)}" style="font-family: ${FONT.heading}; font-size: 18px; color: ${COLOR.ink}; margin-bottom: 2px; cursor: pointer; padding: 0 6px; border-radius: ${RADIUS.pill}px;" title="Open the chakra page">${CHAKRA_NAMES[selected]} chakra &rarr;</span>
            ${Array.from({ length: 6 }, (_, j) => selected! * 6 + j + 1)
              .map((n) => `<span class="focus-link" data-focus-id="${melakartaId(n)}" style="font-family: ${FONT.body}; font-weight: 600; font-size: 15px; padding: 5px 14px; border-radius: ${RADIUS.pill}px; background: ${COLOR.tint}; color: ${COLOR.dust}; cursor: pointer; box-shadow: ${SHADOW.sm};">${n} · ${generateMelakartas()[n - 1].name}</span>`)
              .join('')}
          </div>`
    hosts.column.innerHTML = `<div style="font-family: ${FONT.heading}; font-size: 22px; color: ${COLOR.ink}; transform: rotate(-1.5deg);">Raga Chakra</div>${today}${list}`
  }

  function renderPad(padCentre: Centre, delay: number): void {
    pad.style.left = `${padCentre.x.toFixed(1)}px`
    pad.style.top = `${padCentre.y.toFixed(1)}px`
    pad.style.width = `${layout.padDiameter.toFixed(1)}px`
    pad.style.height = `${layout.padDiameter.toFixed(1)}px`
    pad.style.animation = 'none'
    void pad.offsetWidth // restart the fade-in on replay
    pad.style.animation = `padin 0.5s ease ${delay.toFixed(2)}s both`
    micButton.style.animation = 'none'
    void micButton.offsetWidth
    window.clearTimeout(padTimer)
    padTimer = window.setTimeout(() => (micButton.style.animation = 'pulse 2.4s ease-out infinite'), (delay + 0.8) * 1000)
  }

  function draw(): void {
    layout = homeLayout(window.innerWidth, window.innerHeight)
    const style = options.kolamStyle()
    const result = renderKolam(svg, style.data, {
      size: layout.size,
      centre: layout.centre,
      selected,
      run,
      dust: !style.clean,
      grain: !style.clean,
      haloOpacity: style.clean ? 0 : 0.13,
      smooth: style.clean,
      strokeWidth: style.clean ? 1.7 : undefined,
    })
    drawEnd = result.end
    renderLabels()
    renderPad(result.padCentre, drawEnd + 0.5)
    renderColumn()
  }

  function toggle(sector: number): void {
    selected = selected === sector ? null : sector
    tintSector(svg, selected)
    labelsHost.querySelectorAll<HTMLElement>('.chakra-label').forEach((label) => {
      const name = label.querySelector<HTMLElement>('[data-role="chakra-name"]')!
      name.style.color = Number(label.dataset.sector) === selected ? COLOR.dust : COLOR.ink
    })
    renderColumn()
  }

  function replay(): void {
    run += 1
    selected = null
    draw()
  }

  // A tap on the canvas (which sits above the kolam) in model coordinates.
  function tapAt(point: Centre): boolean {
    const sector = hitSector(point, layout.centre, layout.hitRadius)
    if (sector === null) return false
    toggle(sector)
    return true
  }

  // Coming back to Home redraws from scratch (fresh elements, like the prototype's run counter).
  function show(): void {
    visible = true
    hosts.column.style.display = 'flex'
    hosts.replay.style.display = 'flex'
    svg.style.display = ''
    pad.style.display = 'block'
    draw()
  }

  function hide(): void {
    visible = false
    svg.style.display = 'none'
    labelsHost.replaceChildren()
    pad.style.display = 'none'
    hosts.column.style.display = 'none'
    hosts.replay.style.display = 'none'
    window.clearTimeout(padTimer)
  }

  function resize(): void {
    if (visible) draw()
  }

  return {
    show,
    hide,
    replay,
    tapAt,
    resize,
    get selected() {
      return selected
    },
    searchInput: pad.querySelector<HTMLInputElement>('#home-search')!,
    resultsEl: pad.querySelector<HTMLElement>('#home-results')!,
  }
}

export type Home = ReturnType<typeof createHome>
