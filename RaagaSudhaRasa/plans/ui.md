# DOCUMENT 1 — UI plan
*Saved as `RaagaSudhaRasa/plans/ui.md`. Worktree `~/Desktop/RSR-ui`, branch `ui-kolam`. Self-contained: a fresh session can start from this file.*

## Goal
Rebuild the app shell to the new handoff: kolam lotus home, one pannable canvas holding kolam, nodes and handwritten notes, a Listen card driven by a pluggable identify function, Organic styling. Keep the existing focus graph and panel logic.

## Read first
`design_handoff_kolam_home/README.md` (layout, tokens, renderer algorithm), `Kolam Home -lotus-.dc.html`, `Focus Graph v4 Whiteboard.dc.html` (Listen card, notes, canvas behaviour), `RaagaSudhaRasa/DECISIONS.md`, `RaagaSudhaRasa/CLAUDE.md`. Prototype HTML is a design reference, not code to copy; **reuse the traced data files (`kolam-lotus.js`) and port the logic**.

## Reuse, do not rewrite
`shared/focusModel.ts`, `panelContent.ts`, `search.ts`, `shelves.ts`; `web/src/focusGraph.ts`, `focusLayout.ts`, `overlay.ts`, `focusState.ts`, `personalState.ts`, `handmade.ts`, `main.ts`. The pan/zoom-synced overlay technique is in git history: `web/src/chakraWheel.ts` at commit `6eece49`.

## Steps (commit after each; run `npx tsc --noEmit` and `npx vitest run` every time)

### U1 — Organic tokens and fonts
- **Do:** one source of truth for colour and type. `web/src/tokens.ts` plus CSS variables: ground `#f5ead8`, surface `#ebddc5`, chalk `#643312`, dust `#8c491a`, selected `#d67f48`, trail `#f6a06b`, accent `#c67139`, pressed `#b2622d`, tint `#ffe1d0`, neutrals per the README. Fonts via Google Fonts in `web/index.html`: Caprasimo (headings, wordmark, focus labels), Figtree (body), Caveat 500/600 (notes, handwritten bits). The Cytoscape stylesheet reads `tokens.ts`.
- **Panel:** Organic rounded frame (about 34 px left corners) replacing the torn-edge clip-path; keep chip tilt and jitter.
- **Verify:** Playwright screenshot of a raga page shows the new fonts and palette; no leftover Patrick Hand; fonts loaded before the first Cytoscape draw; existing tests green.

### U2 — One canvas
- **Do:** enable Cytoscape pan and wheel zoom. Put rings, captions, kolam and notes in a single `world` layer whose CSS transform (`translate(pan) scale(zoom)`) follows `cy.on('viewport')`. Reset the view on focus change. Nodes stay draggable (existing offsets per focus).
- **Fallback if the sync is fiddly:** keep the viewport locked; pan only the Home kolam and place notes screen-fixed per page. Say so in `DECISIONS.md`.
- **Verify:** pan and zoom keep rings, captions and nodes aligned (measure: a node's screen position equals `pan + zoom·model` within 1 px); dragging a node does not pan; console clean.

### U3 — Kolam home
- **Do:** ship `kolam-lotus.js` strokes as `web/src/kolam/lotus.ts` (typed data). Port the renderer from the README: fit to the ink centre; sort strokes by midpoint angle; deal round-robin to 3 lanes; duration `length / speed` with `speed = totalLength / lanes / 2.4`, minimum 0.08 s, first stroke at 0.3 s; each stroke is a dust-halo path (`#8c491a`, 2.6× width, opacity 0.13) and a chalk path (`#643312`, `max(1.8, 3.2·s)`) using `pathLength=1` dash-offset animation; dust dot travelling the path for strokes longer than 40; pulli dots pop in after the last stroke; 12 invisible 30° click sectors (a stroke belongs to the sector holding its midpoint angle). Ring labels at radius `size/2 + 28` from −90° (Indu on top, clockwise): name in Caprasimo, `n · R G` in small caps. Centre pad (circle, 0.27 × size) holds the Listen mic button and a search pill; **centre it on the mean of the 12 petal tips, not the ink bounding box** (README known issue). Petal tap toggles the chakra and lists its six melakartas as chips; a chip calls `setFocus`. Wordmark "Raga Chakra" with a "today · …" line. "draw again" replays.
- **Home now replaces the chakra-blob ring** in `focusModel`'s home view; keep `chakra-N` focus views reachable from search and the navigator.
- **Verify:** vitest for the sector hit-test (a point inside each 30° wedge maps to the right chakra, outside the radius maps to none) and for stroke-to-sector assignment; Playwright: kolam finishes drawing, petal tap shows six melakartas, chip opens the focus graph, "draw again" replays, console clean.

### U4 — Listen card (no microphone in the MVP)
- **Do:** port the v4 card states: idle → clip list → thinking → done. Depends only on `identify(query) → {top3: [{ragaKey, ragaId|null, similarity}], margin}` from `shared/identify.ts` (Integration plan) and `data/demo-clips.json`. "Try a demo clip" lists the clips; choosing one runs `identify` (with the clip's own recording excluded) and shows top-3, a similarity bar (labelled "similarity", not "confidence"), and the **true raga revealed** so the demo shows hits and misses honestly. "Open raga" calls `setFocus(ragaId)`; a null id shows "not on the map yet". The accuracy card reads `data/ml-eval.json` and shows "STUB, not real results" if `stub` is true.
- **Build against the stub data** until the ML output lands; do not hand-write any numbers into the UI.
- **Verify:** vitest for the card's state machine; Playwright: Listen → clip → result → Open raga lands on the node; with stub data the banner is visible.

### U5 — Notes
- **Do:** key `N` (or a toolbar button) then click to place a note; `contenteditable` in Caveat; drag to move; empty note deletes itself; saved per page (Home or focus id) as `{id, x, y, text, rot}` in world coordinates under localStorage `raga-notes` via `personalState.ts`.
- **Verify:** vitest for save/load and per-page isolation; Playwright: add, type, drag, reload, note is still there and still aligned after pan and zoom.

### U6 — Small lotus navigator (only if time remains)
- **Do:** the same kolam renderer at 140 px, drawn once, current chakra tinted `#d67f48`, click a petal to focus that chakra, tooltip with the chakra name; replaces `navigator.ts`.
- **Verify:** current-chakra tint follows focus; clicks jump.

## Done when
Demo script (Document 3) passes through U5 on stub data; `tsc`, `vitest`, `npm run build` green; screenshots saved under `RaagaSudhaRasa/plans/screenshots/ui/`.

## Out of scope (parked)
Pen, highlighter, shapes, arrows, images, undo, the 3c listening star, `tracer.js`, microphone recording, bird and rain scenes, MediaProvider.
