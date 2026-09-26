# RaagaSudhaRasa — Design brief for the raga map

*Paste everything below the line into Claude Design (or any design tool). Attach your own sketch or the crowded screenshot as reference if you have one. Ask for 3–4 distinct prototypes, not variations of one.*

---

## Prompt

I'm building **RaagaSudhaRasa**, a personal study app for Carnatic ragas. It is a web app (Vite + TypeScript, Cytoscape.js graph, hand-drawn visual style). I need **3–4 genuinely different interaction/layout prototypes** for the main screen: the raga map. Please give each as an annotated mockup plus a short paragraph on how it behaves when the user clicks/zooms/searches. Make them look hand-drawn, warm, paper-like — never "computer-perfect" (no straight rulers, no perfect circles, wobble and tilt everywhere; fonts like Caveat / Patrick Hand; palette cream `#FBEBD6`, peach `#EE9B66`, ink `#5B4636`, greens `#8FBF8F` for "learnt", amber `#E8B86D` for "familiar").

### The domain in 6 lines
- Carnatic music has **72 parent scales (melakartas / janaka ragas)**, numbered 1–72.
- They group into **12 chakras** of 6 each. A chakra is defined by which Ri/Ga/Ma variants its members share — it's a *category*, not a raga you can sing.
- Each melakarta has **child ragas (janya ragas)** derived from it. These are the ragas people actually learn and sing. **The janyas are the point of the app; the melakartas are the scaffold; the chakras are just the shelf labels.**
- Data I have: 72 melakartas + **907 janyas** (from Wikipedia). Distribution is extremely uneven: Harikambhoji (#28) has **108** janyas, Kharaharapriya (#22) 108, Sankarabharanam (#29) 71, Mayamalavagowla (#15) 58, Natabhairavi (#20) 47… and about 30 melakartas have **fewer than 5**.
- Each raga has: name, arohanam/avarohanam (ascending/descending scale as swara chips like `S R₂ G₃ M₁ P D₂ N₂ Ṡ`), classification tags (Audava = 5 notes / Shadava = 6 / Sampurna = 7; Vakra = zig-zag; Upanga/Bhashanga = uses only parent's notes / borrows a foreign note), songs, a link to Raga Surabhi.
- The user has a **personal progress state per raga**: gray (unknown, faded), amber (familiar), green (learnt). **Green ragas must always be visible on the map**, even when their parent is collapsed. Positions the user drags to are remembered.

### The whole product I'm building (the map is the centre of this, design with it in mind)
This is a *personal study companion*, not a reference site. Everything hangs off the map:
- **Progress map** — the thing this brief is about. Gray → amber → green as I learn ragas; green ones stay visible forever; the map should slowly "grow" as I study (I want a **plant-growth / bloom animation** on gray→green).
- **Sound** — click a swara chip and hear it; play a raga's arohanam; shruti (pitch) picker so it matches my class tambura.
- **Songs** — each raga carries songs I know (kritis, film songs). Paste a **YouTube or Spotify link** → embedded player in the app. Ragamalika songs link to several ragas. An **add-song form** (paste link, title auto-fills, pick raga).
- **Library** — my YouTube/Spotify playlists and Google Drive class recordings, attached to a raga or standing alone in a sidebar.
- **Search** — by song, raga name/alias, swara combination (`g2 n2`), chakra. A result pans/zooms the map to that raga.
- **Bird companion** — a small hand-drawn bird that sits on the selected raga node, flies along an edge when I pick a related raga, and *sings* (animates) while audio plays. Chirp sample on landing.
- **Rasa scenes** — each raga has a mood (rasa) and a `scene_theme`: rain for Amritavarshini and karuna (pathos) ragas, petals/bloom for shringara (love) ragas, later storm / breeze / river / lovebirds. The scene is a light particle/weather layer over the map, tied to the selected raga. A **calm-mode toggle** turns it off.
- **Phone** — installable PWA on Android (later a Capacitor app): touch-first, long-press to mark progress, pinch zoom, works offline from a bundled snapshot.
- **ML raga suggester** — paste an unlabeled recording, get top-3 raga guesses with confidence, confirm to attach. Today a CLI; later a button in the add-song form.
- **Sync later** — a small backend so laptop and phone share progress; YAML export as the source of truth.

So the map needs room for: a bird, weather overlays, a player, song chips, search, and a right-hand detail panel — without fighting them. If the map is calmer (fewer things visible at once), the bird and the scenes have space to be delightful instead of adding to the noise.

### What exists today (keep, don't redesign)
- A **side panel** (slides in from the right, 440px) showing the selected raga: title, classification tags, arohanam/avarohanam as colour-coded swara chips (each of the 16 swaras has a fixed colour), "Play arohanam" button, songs, external link. This works well.
- Swara tone playback with a shruti (pitch) picker.
- Right-click / long-press on a raga cycles gray → amber → green.
- Dashed "similar raga" edges to ragas one swara apart, shown only for the selected raga.

### What we tried and why it failed
1. **v1: chakra nodes → click → 6 melakarta nodes → click → janya nodes.** Fine with 4 test janyas. Chakras as nodes felt wrong (they aren't ragas) and it was 3 clicks to reach anything.
2. **v2 (current): hand-drawn 12-wedge wheel** as a background (chakras are wedges with their shared swaras written inside), 72 melakartas sitting on a ring inside their wedge, click a melakarta → its janyas **fan outward in concentric arcs**. Problems, see screenshot:
   - 108 children fanned at once = an unreadable spray of same-looking dots and labels; the labels collide with each other and with the wedge labels.
   - Everything looks identical — no hierarchy of importance. A raga I've never heard of gets the same weight as Kambhoji or Mohanam.
   - The melakarta ring is too dense (72 labels, 45px apart) so the parent names are illegible too.
   - Nothing tells you *where* you are or how to get to a specific raga except panning.

### Hard requirements for any prototype
- Must scale from **1 to 108 children** under one parent without the screen becoming unreadable. Progressive disclosure is fine; "show all 108 as equal dots" is not.
- Must still express the 3-level structure (chakra → melakarta → janya) *somehow*, but chakra and melakarta should feel like context, janya like content.
- Greens always visible; gray de-emphasised; amber in between.
- Hand-drawn aesthetic throughout.
- Works on a laptop and (later) on an Android phone as a PWA — so touch-friendly and no hover-only affordances.
- Search will exist (by name, by swaras like "G2 N2", by chakra). Prototypes may lean on search as the primary entry point.
- Keep the right-hand detail panel.

### Ideas already on the table (use, combine, or beat them)
- **Two-tier janyas**: a "well-known" tier (~10–15 per big parent: Kambhoji, Mohanam, Kedaragowla, Surutti, Sahana, Nattakurinji, Bilahari, Sriranjani…) shown by default; a "show all 108" affordance for the rest. Could be driven by the user's own green/amber marks plus a curated list.
- **Group children by classification** instead of one fan: clusters or shelves for Audava / Shadava / Sampurna, Vakra, Bhashanga. Gives 108 dots structure and teaches theory at the same time.
- **Focus + list hybrid**: the map shows chakras and melakartas only; clicking a melakarta opens its janyas as a *scrollable hand-written list/index card* (alphabetical or grouped) rather than as nodes; picking one pins it onto the map near its parent as a node. The map fills up only with ragas you've touched.
- **Zoom-level semantics**: far out = 12 wedges with a count and a progress ring each; mid = melakartas with a "janya count" badge; near = the janyas of the wedge you're in, laid out as a grid/cloud. Labels appear only at the level they belong to.
- **Corner navigator / mini-map**: a small 12-spoke wheel that shows where you are and doubles as a progress dial (spoke fill = % green).
- **Compound "blob" per chakra**: chakra as a sketched blob containing its 6 melakartas; blobs can be dragged as a unit.
- **Rim labels only**: chakra names lettered on the outer rim, no fills, very light.
- **"Bookshelf" / "constellation" metaphors**: melakartas as shelves, janyas as spines; or the 72 melakartas as a star map where greens glow and grays are faint.

### What I want back
For each of 3–4 prototypes:
1. An annotated mockup of the map at **three states**: (a) first open / zoomed out, (b) one big melakarta (108 children) opened, (c) a green-heavy state after months of study.
2. How selection, expand/collapse, search-result focus, and progress marking work.
3. Which of the 3 levels is a node, which is a region/label, which is a list.
4. Honest trade-offs: what it makes worse.

Feel free to say a graph is the wrong primary view, and propose what is.

---

## For the implementer (Claude Code), after a direction is chosen

- Geometry for the wheel lives in `web/src/wheelGeometry.ts`; the wheel layer in `web/src/chakraWheel.ts` (behind a small `ChakraRenderer` interface); node building in `web/src/graph.ts` (`buildElements`, `toggleMelakarta`); persisted state in `web/src/personalState.ts` (`raga-expanded`, `raga-progress`, `raga-graph-positions`).
- Data: `data/janyas.generated.yaml` (907, generated — do not hand-edit), `data/ragas.yaml` (curated overrides), `shared/ragaClassification.ts` (Audava/Shadava/Sampurna/Vakra/Upanga/Bhashanga — usable for grouping).
- Parked ideas with sketches: `RaagaSudhaRasa/IDEAS.md`. Decisions log: `RaagaSudhaRasa/DECISIONS.md` (1e-v2 entry to revise, not patch around).
