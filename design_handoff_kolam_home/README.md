# Handoff: Raga Chakra — kolam home page (3a) and inside-page motifs

## Overview
Home page for a raga memory mind-map app. A twelve-petal lotus kolam draws itself in brown chalk on a cream ground; each petal is one of the 12 melakarta chakras. The listen (hum-to-identify) button and raga search sit in a round pad at the centre of the kolam. Clicking a petal or its name highlights that petal's strokes and lists the chakra's six melakartas. "Draw again" replays the drawing.

The same renderer draws any traced kolam; four alternates (3b–3e) ship for the inside pages and for future use.

## About the design files
Everything in this bundle is a **design reference written in HTML** (Design Component prototypes). It is not production code to copy. Recreate the designs in the target codebase's own stack (React + whatever the app already uses; Excalidraw for the whiteboard layer per the earlier handoff). Where the prototype's logic is worth keeping as-is, it is the **data**, not the UI: the traced stroke files (`kolam-*.js`) and the tracer (`tracer.js`) can be reused directly.

## Fidelity
**High-fidelity** for layout, colour, type, motion timing and the kolam artwork itself (the strokes are traced from the user's reference photos, not hand-drawn). Treat the layout and the animation choreography as final. Search/identify behaviour is stubbed (no backend yet).

## Decision: which kolam where
- **Home page: 3a (twelve-petal lotus).** One petal per chakra, mic + search in the centre pad.
- **Raga inside pages: a small 3a as the chakra navigator**, bottom-right, replacing the pie navigator in `Focus Graph v4 Whiteboard.dc.html`. ~120–160 px, drawn once (no animation, or a 0.6 s draw on first mount), the current chakra's petal tinted terracotta, every petal clickable to jump. This keeps one visual language across the app and the 12-petal = 12-chakra mapping stays legible even when small.
- **3c (eight-loop star)** is reserved for the **listening / identify state**: when the mic is active, the lotus fades to 30 % and the star draws at the centre, its eight loops pulsing with input level; on a match, the star's loops highlight the matched chakra's petal. If the team prefers 3c on inside pages instead, the renderer is the same — swap the data file; only the sector count (8 instead of 12) changes.
- 3b, 3d, 3e: not used. Kept as alternates in `Kolam Designs -all five-.dc.html`.

## Screens / views

### 1 · Home (`Kolam Home -lotus-.dc.html`, board "home")
Prototype artboard 900 × 640; in the app it is the full viewport.

Layout (full viewport):
- Ground: `#f5ead8` with a soft radial highlight `radial-gradient(ellipse at 60% 50%, #f9f4ed 0%, transparent 60%)`.
- Left column at `left 24px, top 20px`, vertical stack, gap 12px: wordmark, "today · Kambhoji", and (when a chakra is selected) the melakarta list.
- Kolam: square of side `size = min(W − 230 − 40, H − 56) × 0.86`, centred at `(230 + (W − 230) / 2, H / 2 + 6)` (the 230 px reserves the left column; on viewports under 900 px wide the column collapses and the kolam centres on the full width).
- Twelve chakra labels on a ring of radius `size / 2 + 28`, at −90° + i·30° (Indu at the top, clockwise).
- Centre pad: circle, diameter `0.27 × size`, at the kolam's ink centre.
- "draw again" at `right 24px, top 24px`.

Components:
- **Wordmark** "Raga Chakra": Caprasimo 22px, `#402310`, rotated −1.5°.
- **Today line** "today · Kambhoji": Caveat 600 17px, `#643312`, rotated −2°, margin-left 6px.
- **Centre pad**: `background: color-mix(in srgb, #f5ead8 88%, transparent)`, `box-shadow: 0 0 0 1.5px #ffe1d0, 0 0 28px 18px color-mix(in srgb, #f5ead8 85%, transparent)`, `backdrop-filter: blur(1.5px)`, flex column centred, gap 8px, padding 12px. Fades/scales in (0.9 → 1) over 0.5 s, 3.2 s after load (after the drawing).
  - **Listen button**: 48 × 48 circle, `#c67139`, Lucide `mic` 20px white, stroke 2.5. Hover `#b2622d`. After 4 s an infinite 2.4 s pulse ring (`box-shadow 0 0 0 0 #ffc6a5 → 0 0 0 22px transparent`).
  - **Search**: pill 112 × 28, `#f5ead8`, inset ring `0 0 0 1.5px #dcd3c4`, Lucide `search` 12px `#8c491a`, input Figtree 12px, placeholder "raga or chakra" in `#a19786`.
- **Chakra label**: name in Caprasimo 15px `#402310` (selected: `#8c491a`), under it `"{n} · {R G pair}"` in Figtree 10px uppercase, letter-spacing 0.08em, `#82796a`. Centred on its ring point, white-space nowrap. Fades in with a 6px rise, 0.5 s, staggered 0.04 s per label after the drawing ends.
- **Melakarta list** (selected chakra): title `"{Chakra} chakra"` Caprasimo 15px `#402310`, then six `.tag.tag-accent` chips (`#ffe1d0` fill, `#8c491a` text, 12px, pill) each `"{number} · {name}"`, vertical stack gap 5px, slides up 6px over 0.4 s.
- **Draw again**: Lucide `rotate-ccw` 14px + "draw again", Figtree 13px `#645c50`, hover `#643312`.

### 2 · Raga page navigator (planned, not built)
Small 3a at bottom-right of the raga page (see `Focus Graph v4 Whiteboard.dc.html` for the page itself: board, toolbar, navigator, side panel). 140 px square, no labels, strokes `#643312` at 1.4 px, the focused raga's chakra petal strokes `#d67f48`. Click a petal → focus that chakra. Hover a petal → tooltip with the chakra name.

### 3 · Listening state (planned, not built)
3c drawn at the centre over a 30 % lotus. Eight loops; each loop's stroke width scales 1 → 2.2 px with input level. On match: fade the star, tint the matched petal, open the raga.

## The kolam renderer (behaviour to recreate)
Input: `{ w: 1000, h, strokes: [[[x,y],…],…], dots: [[x,y,r],…] }` in a 1000-wide box (see `kolam-lotus.js`).

1. **Fit**: compute the bounding box of all stroke points; its centre is the ink centre. Scale `s = size / max(1000, h)`; translate so the ink centre lands on the layout centre.
2. **Order and timing**: sort strokes by the angle of their midpoint around the ink centre. Deal them round-robin to `lanes` chalk points (default 3). Each lane draws its strokes in sequence; a stroke's duration is `length / speed` where `speed = totalLength / lanes / 2.4` (so the whole drawing takes ≈ 2.4 s regardless of complexity), minimum 0.08 s. First stroke starts at 0.3 s.
3. **Stroke**: each stroke is two SVG paths with `pathLength=1`, `stroke-dasharray 1`, `stroke-dashoffset 1 → 0`, linear easing, `fill-mode both`:
   - dust halo: stroke `#8c491a`, width `2.6 × bw`, opacity 0.13
   - chalk: stroke `#643312` (selected sector: `#d67f48`), width `bw = max(1.8, 3.2 × s)`, opacity 0.92, round caps and joins.
4. **Dust trail**: for strokes longer than 40 units, a circle r `1.3 × bw` fill `#f6a06b` travels the path (`offset-path`, `offset-distance 0 → 100%`) with the same timing, opacity 0 → 1 (at 8 %) → 1 (92 %) → 0.
5. **Dots** (pulli): circles `#643312`, r `max(2.2, 0.9 × r × s)`, pop in (scale 0 → 1.4 → 1, 0.35 s) after the last stroke, staggered 0.03 s.
6. **Chalk grain** (optional, default on): SVG filter on the whole drawing — fractal-noise displacement (`baseFrequency 0.05, scale 1.6`) plus a second high-frequency noise (`baseFrequency 1.3`) used as an alpha mask (`feColorMatrix` alpha row `2.4 −0.45`, `feComposite in`). Can be dropped for performance on low-end devices with no change to layout.
7. **Sectors**: 12 invisible wedges from the centre to radius `size / 2 + 12`, 30° each, centred on −90° + i·30°. Click → select chakra i (toggle). A stroke belongs to the sector its midpoint angle falls in; selected-sector strokes recolour.
8. **Replay**: bump a run counter so every animated element remounts with fresh keys.

Tweakable in the prototype (expose as props/config): `speed` (0.25–3×), `lanes` (1–6), `dust` on/off, `grain` on/off.

## Tracing new kolams
`tracer.js` turns a photo into the stroke format above: threshold ink vs background (either polarity), close small gaps, detect small round blobs as pulli, Zhang–Suen thinning, greedy centreline walk that goes straight through crossings, end-joining within 7–12 px, Douglas–Peucker (ε ≈ 1.5–2) and one Chaikin pass, normalised to a 1000-wide box. Best input: dark pen on plain white paper, straight-on, even light. It runs in a browser canvas context (`readImage`, `createCanvas` helpers; swap in the DOM/Node equivalents).

## State
- `run` (int) — replay counter
- `sel` (0–11 | null) — selected chakra
- `query` (string) — search text
- `K` — loaded kolam data
- Planned: `listening` (bool), `level` (0–1), `match` (raga id | null)

## Design tokens (Organic design system, `_ds/…/styles.css`)
- Ground `#f5ead8`, surface `#ebddc5`, text `#201e1d`
- Chalk `#643312` (accent-800), dust `#8c491a` (accent-700), selected `#d67f48` (accent-500), trail `#f6a06b` (accent-400)
- Accent `#c67139`, pressed `#b2622d`, tint `#ffe1d0`, pulse `#ffc6a5`
- Neutrals: 100 `#f9f4ed`, 300 `#dcd3c4`, 500 `#a19786`, 600 `#82796a`, 700 `#645c50`
- Type: Caprasimo (headings), Figtree (body), Caveat 500/600 (handwritten notes)
- Radii: pills `999px`, panels 24–28px; shadows `--shadow-sm/md/lg` from the stylesheet
- Icons: Lucide, stroke 2.5–2.75

## Assets
- `kolam-lotus.js` — the home kolam (traced from `uploads/lotus-source.png`)
- `kolam-star.js` (3c), `kolam-knot.js` (3b), `kolam-maroon.js` (3d), `kolam-green.js` (3e)
- `uploads/lotus-source.png` — the user's reference photo for 3a
- Fonts from Google Fonts (Caprasimo, Figtree, Caveat); icons from Lucide

## Files
- `Kolam Home -lotus-.dc.html` — the chosen home page (3a)
- `Kolam Designs -all five-.dc.html` — all five candidates side by side
- `Focus Graph v4 Whiteboard.dc.html` — the raga inside page (board, tools, navigator, side panel) the small lotus navigator plugs into
- `tracer.js` — photo → strokes
- `support.js`, `_ds/` — prototype runtime and stylesheet (reference only)

Known prototype issue: the centre pad on 3a sits slightly off the lotus's visual centre because the ink bounding box is skewed by the two stray marks at the top of the trace; in the app, centre the pad on the petal ring (the mean of the 12 petal tips) rather than the bounding box.
