import { type DemoClipsFile, type EvalFile, type FingerprintsFile, isStub, STUB_BANNER } from '../../shared/contract'
import { identify, type RagaMatch } from '../../shared/identify'
import { jitter } from './handmade'
import { CLOSED, listenReducer, verdict, type ListenAction, type ListenState } from './listenState'
import { COLOR, FONT, RADIUS, SHADOW } from './tokens'

// The Listen card (handoff v4). Depends only on identify() and the three data
// files the ML branch owns; every number on screen comes from those files.
export interface ListenData {
  clips: DemoClipsFile
  fingerprints: FingerprintsFile
  evaluation: EvalFile
}

export interface ListenCardOptions {
  nameOf: (ragaKey: string, ragaId: string | null) => string
  onOpenRaga: (ragaId: string) => void
  thinkingMs?: number
}

const MUTED = COLOR.neutral600
const BUTTON = `font-family: ${FONT.heading}; font-size: 14px; border: none; padding: 8px 16px; cursor: pointer; border-radius: ${RADIUS.md}px;`
const PRIMARY = `${BUTTON} background: ${COLOR.accent}; color: ${COLOR.ground};`
const SECONDARY = `${BUTTON} background: transparent; box-shadow: inset 0 0 0 1.5px ${COLOR.neutral300}; color: ${COLOR.chalk};`
const MUSIC_ICON = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="${COLOR.sage800}" stroke-width="2.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18V5l12-2v13"></path><circle cx="6" cy="18" r="3"></circle><circle cx="18" cy="16" r="3"></circle></svg>`

const esc = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const pct = (x: number) => `${Math.round(x * 100)}%`
const interval = ([lo, hi]: [number, number]) => `${pct(lo)}–${pct(hi)}`

function similarityBar(similarity: number, strong: boolean): string {
  const width = Math.max(0, Math.min(1, similarity)) * 100
  return `<div style="flex: 1; height: ${strong ? 8 : 6}px; border-radius: ${RADIUS.pill}px; background: ${COLOR.surface}; overflow: hidden;"><div style="width: ${width.toFixed(1)}%; height: 100%; background: ${strong ? COLOR.accent : COLOR.trail}; border-radius: ${RADIUS.pill}px;"></div></div>`
}

export function createListenCard(host: HTMLElement, data: ListenData, options: ListenCardOptions) {
  const { nameOf, onOpenRaga, thinkingMs = 900 } = options
  const stub = isStub(data.clips) || isStub(data.fingerprints) || isStub(data.evaluation)
  let state: ListenState = CLOSED
  let timer: number | undefined

  host.style.cssText = `position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%) rotate(-0.8deg); width: 340px; box-sizing: border-box; padding: 20px 22px 18px; background: ${COLOR.neutral100}; border-radius: ${RADIUS.lg}px; box-shadow: ${SHADOW.lg}; z-index: 6; display: none; flex-direction: column; gap: 12px; font-family: ${FONT.body}; font-size: 14px; color: ${COLOR.text};`

  function dispatch(action: ListenAction): void {
    const next = listenReducer(state, action)
    if (next === state) return
    state = next
    render()
  }

  function choose(clipId: string): void {
    dispatch({ type: 'choose', clipId })
    window.clearTimeout(timer)
    timer = window.setTimeout(() => {
      const clip = data.clips.clips.find((c) => c.id === clipId)
      if (!clip) return
      // The clip's own recording is left out of the references: the demo must
      // never match a clip against itself.
      const result = identify(clip.hist, data.fingerprints.entries, { excludeRecordingId: clip.recordingId, metric: data.evaluation.metric })
      dispatch({ type: 'resolve', clipId, result })
    }, thinkingMs)
  }

  function banner(): string {
    return stub ? `<div data-role="stub-banner" style="font-family: ${FONT.heading}; font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; text-align: center; padding: 5px 10px; border-radius: ${RADIUS.sm}px; background: ${COLOR.pressed}; color: ${COLOR.ground};">${STUB_BANNER}</div>` : ''
  }

  function closeButton(): string {
    return `<button type="button" data-role="close-listen" aria-label="Close" style="width: 30px; height: 30px; border: none; border-radius: 50%; background: ${COLOR.ground}; color: ${COLOR.chalk}; font-size: 18px; line-height: 1; cursor: pointer; box-shadow: ${SHADOW.sm}; flex: none;">&times;</button>`
  }

  function accuracy(): string {
    const e = data.evaluation
    return `<div data-role="accuracy" style="margin-top: 2px; padding: 10px 12px; border-radius: ${RADIUS.md}px; background: ${COLOR.ground}; font-size: 12px; color: ${MUTED}; display: flex; flex-direction: column; gap: 4px;">
      <div style="display: flex; justify-content: space-between; align-items: baseline;"><span style="font-family: ${FONT.heading}; font-size: 14px; color: ${COLOR.ink};">Accuracy</span><span>${esc(e.protocol)}</span></div>
      <div style="display: flex; gap: 14px; color: ${COLOR.text};"><span><b>top-1</b> ${pct(e.top1)} <span style="color: ${MUTED};">(${interval(e.top1CI)})</span></span><span><b>top-3</b> ${pct(e.top3)} <span style="color: ${MUTED};">(${interval(e.top3CI)})</span></span></div>
      <div>baselines · majority ${pct(e.baselines.majority)} · random ${pct(e.baselines.random)} · ${e.nRagas} ragas, ${e.nRecordings} recordings · k=${e.k} ${esc(e.metric)}</div>
      ${e.notes ? `<div style="font-style: italic;">${esc(e.notes)}</div>` : ''}
    </div>`
  }

  function clipsHtml(): string {
    const rows = data.clips.clips
      .map(
        (clip) =>
          `<button type="button" class="demo-clip" data-clip-id="${esc(clip.id)}" style="display: flex; align-items: center; gap: 10px; width: 100%; text-align: left; padding: 8px 12px; border: none; border-radius: ${RADIUS.pill}px; background: ${COLOR.ground}; font-family: ${FONT.body}; font-size: 14px; color: ${COLOR.text}; cursor: pointer; transform: rotate(${jitter(clip.id, 'tilt', 1).toFixed(1)}deg);"><span style="width: 8px; height: 8px; border-radius: 50%; background: ${COLOR.accent}; flex: none;"></span><span style="flex: 1;">${esc(clip.label ?? clip.id)}</span><span style="font-size: 11px; color: ${MUTED};">play &rarr;</span></button>`,
      )
      .join('')
    return `${banner()}
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
        <div><div style="font-family: ${FONT.heading}; font-size: 22px; color: ${COLOR.ink};">Try a demo clip</div><div style="font-size: 12px; color: ${MUTED};">the microphone arrives later · pick a clip and see what the matcher says</div></div>
        ${closeButton()}
      </div>
      <div style="display: flex; flex-direction: column; gap: 6px;">${rows}</div>
      ${accuracy()}`
  }

  function thinkingHtml(): string {
    return `${banner()}
      <div style="display: flex; align-items: center; gap: 14px;">
        <div style="width: 54px; height: 54px; border-radius: 45% 55% 50% 50%; background: ${COLOR.sage200}; display: grid; place-items: center; animation: sway 1.1s ease-in-out infinite;">${MUSIC_ICON}</div>
        <div><div style="font-family: ${FONT.heading}; font-size: 20px; color: ${COLOR.ink};">Finding the raga…</div><div style="font-size: 12px; color: ${MUTED};">matching the pitch histogram against every reference recording</div></div>
      </div>`
  }

  function matchRow(m: RagaMatch, rank: number): string {
    return `<div data-role="match" style="display: flex; align-items: center; gap: 10px; font-size: 13px;"><span style="width: 14px; color: ${MUTED}; font-size: 11px;">${rank}</span><span style="width: 120px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${esc(nameOf(m.ragaKey, m.ragaId))}</span>${similarityBar(m.similarity, rank === 1)}<span style="width: 36px; text-align: right; font-variant-numeric: tabular-nums; color: ${MUTED};">${m.similarity.toFixed(2)}</span></div>`
  }

  function doneHtml(clipId: string, result: ListenState & { phase: 'done' }): string {
    const clip = data.clips.clips.find((c) => c.id === clipId)
    if (!clip) return clipsHtml()
    const top = result.result.top[0]
    const v = verdict(result.result, clip)
    const verdictText = { hit: '✓ hit', near: 'in the top 3', miss: '✗ miss' }[v]
    const verdictColor = { hit: COLOR.sage800, near: COLOR.dust, miss: COLOR.pressed }[v]
    const openButton = top?.ragaId
      ? `<button type="button" data-role="open-raga" data-raga-id="${esc(top.ragaId)}" style="${PRIMARY} transform: rotate(-0.8deg);">Open raga</button>`
      : `<span data-role="not-on-map" style="display: inline-flex; align-items: center; padding: 6px 12px; border-radius: ${RADIUS.pill}px; background: ${COLOR.tint}; color: ${COLOR.dust}; font-size: 12px;">not on the map yet</span>`
    return `${banner()}
      <div style="display: flex; justify-content: space-between; align-items: flex-start; gap: 10px;">
        <div>
          <div style="font-size: 12px; color: ${MUTED};">Sounds like</div>
          <div data-role="top-name" style="font-family: ${FONT.heading}; font-size: 26px; line-height: 1.1; color: ${COLOR.ink}; transform: rotate(-1deg); transform-origin: left;">${top ? esc(nameOf(top.ragaKey, top.ragaId)) : '—'}</div>
          <div style="font-size: 12px; color: ${MUTED}; margin-top: 2px;">similarity ${top ? top.similarity.toFixed(2) : '—'} · margin over next ${result.result.margin.toFixed(2)}</div>
        </div>
        ${closeButton()}
      </div>
      <div style="display: flex; flex-direction: column; gap: 6px;"><div style="font-size: 11px; color: ${MUTED}; text-transform: uppercase; letter-spacing: 0.08em;">similarity · top 3</div>${result.result.top.map((m, i) => matchRow(m, i + 1)).join('')}</div>
      <div data-role="true-raga" style="display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px; border-radius: ${RADIUS.md}px; background: ${COLOR.ground}; font-size: 13px;"><span>true raga · <b>${esc(nameOf(clip.trueRagaKey, clip.trueRagaId))}</b></span><span class="hand" style="font-size: 17px; color: ${verdictColor};">${verdictText}</span></div>
      <div style="display: flex; gap: 8px; flex-wrap: wrap; align-items: center;">${openButton}<button type="button" data-role="another-clip" style="${SECONDARY}">Another clip</button></div>
      ${accuracy()}`
  }

  function render(): void {
    if (state.phase === 'closed') {
      host.style.display = 'none'
      host.innerHTML = ''
      return
    }
    host.style.display = 'flex'
    host.innerHTML = state.phase === 'clips' ? clipsHtml() : state.phase === 'thinking' ? thinkingHtml() : doneHtml(state.clipId, state)
  }

  host.addEventListener('click', (event) => {
    const target = event.target as HTMLElement
    const clip = target.closest<HTMLElement>('.demo-clip')
    if (clip?.dataset.clipId) return choose(clip.dataset.clipId)
    if (target.closest('[data-role="close-listen"]')) return dispatch({ type: 'close' })
    if (target.closest('[data-role="another-clip"]')) return dispatch({ type: 'back' })
    const open = target.closest<HTMLElement>('[data-role="open-raga"]')
    if (open?.dataset.ragaId) {
      dispatch({ type: 'close' })
      onOpenRaga(open.dataset.ragaId)
    }
  })

  return {
    open: () => dispatch({ type: 'open' }),
    close: () => dispatch({ type: 'close' }),
    choose,
    get state() {
      return state
    },
    stub,
  }
}

export type ListenCard = ReturnType<typeof createListenCard>
