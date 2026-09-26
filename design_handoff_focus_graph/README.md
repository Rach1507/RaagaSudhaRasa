# Handoff: RaagaSudhaRasa — Focus Graph (raga map v3)

## Overview
Replaces the 12-wedge chakra wheel (DECISIONS.md entry `1e-v2`) with a **focus graph**: one raga is always at the centre, the map rebuilds around it, and you travel hop by hop. It resolves the "108 janyas fanned at once" problem by never showing more than ~25 named nodes: ring 1 = family, ring 2 = one-swara relatives, the rest a quiet dotted halo whose contents live in the side panel as shelves by classification.

## About the design files
`Focus Graph.dc.html` is a **design reference / interactive prototype written in HTML**, not production code. Recreate its look and behaviour in the existing `web/` stack (Vite + TypeScript + Cytoscape.js, hand-drawn style with rough.js, Caveat / Patrick Hand). The prototype uses a placeholder design system (Caprasimo/Figtree, cream/terracotta/sage); **keep the app's existing hand-drawn palette and fonts** (cream `#FBEBD6`, peach `#EE9B66`, ink `#5B4636`, green `#8FBF8F` learnt, amber `#E8B86D` familiar). Treat colours below as roles, not hex values to copy.

`Raga Map Options.dc.html` is the earlier exploration board (three directions); direction **1c** is the one chosen. Keep for context only.

## Fidelity
**Mid-fidelity.** Layout, hierarchy, interaction model and panel structure are final. Exact pixel values, node art and wobble amounts should follow the app's existing hand-drawn tier (`web/src/handmade.ts`, rough.js). Data in the prototype is partial (~36 janyas with scales) and shelf totals are illustrative; the real app uses `data/janyas.generated.yaml` + `shared/ragaClassification.ts`.

## Levels
- **Chakra** — not a node on the map. Appears as: a petal on the Home screen, a clickable line in the panel sub-title, a spoke in the corner navigator, and as a focus target (centre blob with its 6 melakartas on ring 1).
- **Melakarta** — a node when it is the focus, the parent (ring 1, larger, with halo) or a one-swara relative (ring 2). Size by janya count where several appear (chakra focus).
- **Janya** — a node in ring 1 (well-known / marked ones) or a 5px dot in the halo; always listed on the panel shelves.

## Screens / views

### 1. Home (no focus)
- Centre: heading "Where to today?" (display font, ~34px, tilted −1.5°) and subline "search above, or pick a chakra to start browsing".
- Around it, a dotted wobbly ring (r ≈ 215px, clamped to stage) with the **12 chakras as soft blobs** (surface fill, size 54 + √janyaCount·2.4 px, irregular border-radius, ±6° tilt), name in display font on the blob, "N janyas" caption under it.
- Tap a petal → focus that chakra.

### 2. Chakra focus
- Centre blob (80px, surface fill) with the chakra name; caption "Chakra 5 · R₂ G₃ · M₁".
- Ring 1 (r1 + 30): its 6 melakartas, size 16 + √count·2.6, label `#28 Harikambhoji · 108` placed radially outward.
- Panel: title, sub, tag "Grouping, not a raga", list "Six melakartas" (dot colour = progress, count meta, click → focus).

### 3. Melakarta focus (e.g. Harikambhoji)
- Centre node 76px, progress-coloured, 8px soft halo ring in a lighter tint of the same colour; **name above the node** (display font 20px).
- Ring 1 (r1 ≈ 140): up to 12 janyas — sorted learnt → familiar → unknown, then curated well-known tier. 18px dots, label radial outward (12px). On small stages (scale < 0.8) unknown-progress ring-1 nodes drop their label.
- Ring 2 (r2 ≈ 240, dashed ring): one-swara-apart melakartas (from `findSimilar`), 26px, display-font label, dashed peach edges. Caption pill "one swara apart" at ring 2, angle 135°.
- Halo (r3 = r2 + 60): the remaining janyas as 5px faint dots (cap 96); caption pill "96 more · see the shelves in the panel" bottom-left of the graph (angle 120°), click → opens panel.
- Panel: title, sub `Melakarta #28 · Chakra 5 (Bana) ↗` (click → chakra focus), status `108 janyas · 4 learnt`, tags, arohanam/avarohanam swara chips (existing 16-colour scheme), buttons **Play arohanam** (primary) and **Mark …** (secondary, cycles progress), then **Janyas by type** — five shelves.

#### Shelves (panel section)
Rows in alternating surface tints, radius ~20px, each: name (display 15px) + meta `5 notes · 26` (nowrap), then chips.
1. Audava — 5 notes
2. Shadava — 6 notes
3. Sampurna — 7 notes
4. Vakra — zig-zag scale
5. Bhashanga — borrows a note

Shelf assignment priority: Bhashanga > Vakra > note count (use `shared/ragaClassification.ts`; arohanam note count decides Audava/Shadava/Sampurna). Named chips = well-known tier + anything the user has marked (dot = progress colour, chip tilt ±2°, click → focus). Remaining janyas = row of 5px seeds (max 10) + `+n`. A "Show all names" affordance can expand every seed into a chip (from option 1b; not built in the prototype).

### 4. Janya focus (e.g. Kedaragowla)
- Centre node as above (colour = progress).
- Ring 1: **parent melakarta at −90° (top)**, 34px with 5px neutral halo, display-font label; then up to 8 siblings sorted by progress. Any sibling that is also a close relative appears only in ring 2.
- Ring 2: close relatives (one swara apart, any parent), dashed edges; caption "close relatives".
- Panel: title, sub `Janya of #28 Harikambhoji · Chakra 5 Bana ↗`, status `Familiar · 2 songs`, tags (Audava/Shadava/Sampurna or Vakra/Bhashanga + Upanga), swara chips, buttons, **Close relatives** list (name, dot, `janya of …`, click → focus), **Songs** chips, "Open on Raga Surabhi ↗".

### Persistent chrome
- **Search** top-left (340px pill, 44px tall, tilted −0.6°): placeholder "A raga, a chakra, or swaras like “G2 N2”". Results dropdown (≥2 chars, max 7): progress dot, name, meta (`janya of X` / `melakarta #n` / `chakra n`). Enter = first result, Esc clears, click on stage clears. **Selecting a result makes that raga the focus, opens the panel** and adds it to the trail.
- **Trail** under search: pills `Home › … › current`; current pill filled (accent, or learnt-green if the focus is learnt); click a pill to go back to that point (truncates the trail).
- **Recent hops** under the trail (only when non-empty): heading + up to 5 neutral tag chips, most recent first, click → focus. Excludes the current focus.
- **Navigator** bottom-right (104px wobbly circle, moves left by the panel width when open): 12 wedges (inner r 20, outer 56 in a 128 viewBox, 3° gaps). Fill: current chakra = accent; ≥3 greens = learnt green; ≥1 green = light green; else faint. Click wedge → chakra focus.
- **Hint** top-right (hidden when panel open on stages < 1150px): "tap = focus · drag = move · right-click = mark progress".
- **Panel** right, 360px, full height, rounded left corners (~34px), top elevation shadow, scrolls; close button (icon button) — closing widens the stage and recentres the graph.

## Interactions & behaviour
- **Tap node** (pointer up with < 4px movement) → `focus(id)`; the graph rebuilds; nodes animate to new positions (`left/top` transition 450ms, `cubic-bezier(.3,.9,.4,1)`); panel opens.
- **Drag node** → offsets stored per `(focus, node)` pair and reapplied whenever that raga is the focus again (maps to existing `raga-graph-positions` seam, keyed by focus). The centre node is not draggable. Edges follow the dragged node.
- **Right-click / long-press node** → cycle progress unknown → familiar → learnt (existing `cxttap` behaviour). On → learnt, the node plays a **bloom** (scale 0.4 → 1.25 → 1 with a −20° → 4° rotation, 700ms, `cubic-bezier(.2,1.2,.4,1)`); this is where the plant-growth animation goes.
- **Mark button** in the panel does the same for the focus.
- **Melakarta colour** derives from its children: ≥3 learnt janyas = green, ≥1 = amber, else grey (or use share-learnt).
- **Hover** on nodes: slight darken (`brightness 0.94`); chips/results: accent-tint background. Keyboard focus ring per the app's style.
- No hover-only affordances; all targets ≥ 18px visual with a larger hit area on touch (recommend 44px invisible hit target).

## Layout rules (important — these fixed the overlaps)
Stage = viewport minus panel (360px) when open. `cx = stageW/2`, `cy = h/2 + 24`.
- `fit = min(cx − 110, h − cy − 44, cy − 60, (cx − 20)/√2 + 40)` — the outer ring must clear a 110px label margin on the left, the bottom, and the top-left chrome column.
- `scale = clamp(fit / 300, 0.6, 1)`; `r1 = max(110, 140·scale)`; `r2 = min(fit, max(r1 + 95, 240·scale))`; `r3 = r2 + max(50, 60·scale)`.
- Ring-1 nodes evenly spaced from −90°. Ring-2: when the panel is open, place in the sector facing away from it (1 item → 180°, 2 → 150°/210°, n → 110°…250°); otherwise evenly from −60°.
- Labels are radial (outside the node, anchored by cos θ). If a left-side label would cross x = 12 (estimate width as `chars × fontSize × 0.58`), place it centred below the node instead.
- Focus label sits **above** the centre node; the sub-caption lives in the panel (status line), not on the map.
- Hand-drawn feel: rings are 40-point polylines with ±4px radius jitter; edges are quadratic curves with a ±14px perpendicular control-point offset (seeded by ids so they are stable); node blobs use seeded irregular border-radius and ±6° tilt; labels/pills tilt ±2–4°. In the app, render these through rough.js as already done for the wheel.

## State
```ts
focus: string | null            // raga id, 'm28' melakarta, 'c5' chakra, or janya id
history: string[]               // trail
recent: string[]                // last 5 focused (excl. current)
query: string
progress: Record<id, 'n'|'a'|'g'>   // existing raga-progress
pos: Record<`${focus}|${id}`, {dx,dy}>  // drag offsets, existing raga-graph-positions
panelOpen: boolean
w, h                            // stage size (ResizeObserver)
bloom: string | null            // id:timestamp of last → learnt
```
Derived per render: ring1, ring2, haloCount, shelves, search results, navigator fills.

## Design tokens (roles → use the app's hand-drawn palette)
- Ground: cream. Surface: sand (chakra blobs, shelf rows, song chips).
- Learnt: green; Familiar: amber; Unknown: faint grey. Lighter tints of each for the focus halo.
- Accent (current trail pill, current navigator spoke, dashed similarity edges, Play button): peach.
- Edges: faint ink 1.6px, similarity edges dashed `5 6`.
- Display font for names of focus/parent/melakartas and headings; body font for janya labels (12px), captions (12px), panel (13–14px).
- Radii: everything pill or blob; panel 34px left corners; shelves ~20px irregular.

## Assets
None; Lucide `search` icon (stroke 2.75). Bird companion and rasa weather overlays are out of scope here but the calm centre stage is designed for them (bird perches on the focus node).

## Files
- `Focus Graph.dc.html` — the interactive prototype (open in a browser; logic and data are inline at the bottom of the file).
- `Raga Map Options.dc.html` — the three-direction exploration board (1c chosen).
- `_ds/` — placeholder design-system stylesheet the prototypes load (not for the app).
