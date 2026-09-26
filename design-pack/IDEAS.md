# Ideas parked for later

Not scheduled. Each is a real option that lost (or wasn't tried) when the block was decided; they're here so they aren't re-derived from scratch.

## Chakra representations (block 1e-v2 chose the wedge wheel)

The chakra is a grouping of 6 melakartas by shared R/G/M, not a raga — so it shouldn't be a node. The wheel (`web/src/chakraWheel.ts`) won. Alternatives, any of which can replace it behind the `ChakraRenderer` interface:

### Rim arcs — hand-lettered labels only
```
        ~ I n d u ~      ~ N e t r a ~
     ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·        one arc label + a sketched
   A                                          tick pair per chakra at
   d    (72 melakartas on ring)      A        the rim; no fills.
   i                                 g        Lightest; reads like a
   t                                 n        compass rose / clock face.
   y  ·  ·  ·  ·  ·  ·  ·  ·  ·  ·  i
```
Same SVG layer as the wheel, `<textPath>` on 12 arcs + rough.js tick marks. No click target. Good if the wedge washes ever feel heavy.

### Compound parent nodes — one hand-drawn blob per chakra
```
   ╭~~~~~~~~~~~~~~~~~~~╮
   ( Rishi  ·#37 ·#38  )     Cytoscape compound node as the blob
   (  ·#39 ·#40 ·#41  )      (rough.js SVG background-image, padding 24),
   (      ·#42        )       label top-left, children = melakartas.
   ╰~~~~~~~~~~~~~~~~~~~╯
```
`data.parent = chakra-n` on melakartas; style `node:parent`. Tap parent toggles its melakartas' janyas; dragging the blob moves the whole chakra (nice). Caveats: compound bounds auto-grow when janyas expand and blobs start overlapping; it's still technically a node.

### Corner navigator — a small 12-spoke wheel as mini-map
```
  ┌──────────────┐          140px sketched wheel bottom-left.
  │   ╲  │  ╱    │          hover spoke = chakra name;
  │  ── ● ──     │          tap = cy.animate fit to that chakra;
  │   ╱  │  ╲    │          spoke fill = % of greens in the chakra,
  └──────────────┘          so it doubles as a progress dial.
```
Plain SVG in a `<div>`, no viewport sync needed. Combines well *with* the wheel rather than replacing it — worth adding once the 900-janya graph makes finding your place harder (see Block 2e search).

## Surfaced by the janya dataset (block 1d-v2)
- Janya-only similarity edges — `findSimilar` is already generic; a "same swara set, different parent" view would be interesting (e.g. Sahana appears under #22 and #28).
- Per-melakarta janya count badge on the node label (`#28 Harikambhoji · 108`).
- Raga Surabhi URL guessed from slug behind a flag — must be verified per raga before shipping links.
- Wikipedia's "Other janyas" section (names only, no scales) — ~60 more names; could be listed as "known but unscaled" entries once the schema allows a missing arohanam.
