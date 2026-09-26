# Carnatic Raga Graph — Step-wise Build Plan

Static-first. Every step is small, ends with something you can run and see, and commits cleanly. Steps within a phase are ordered by dependency; don't skip checkpoints.

---

## Phase 0 — Foundations (½ day)

**0.1 — Repo + tooling.**
Init repo with `web/` (Vite + TypeScript), `data/`, `shared/`. Add ESLint/Prettier. CI later; keep it light.
✅ *Checkpoint: `npm run dev` serves a blank page.*

**0.2 — Swara table.**
`shared/swaras.ts`: the 16 swarasthanas with id, name, semitone (0–11), just-intonation ratio. Encode the enharmonic overlaps (R2≡G1, R3≡G2, D2≡N1, D3≡N2) as separate labels sharing a semitone.
✅ *Checkpoint: unit test asserts 16 entries, 12 distinct semitones.*

**0.3 — Schemas.**
JSON Schema (or Zod) for `Raga`, `Song`, `LibraryItem`, `PersonalState`, with optional `rasa`/`scene_theme` on Raga reserved for Phase 6.
✅ *Checkpoint: sample YAML validates; a deliberately broken one fails.*

**0.4 — Melakarta generator.**
Pure function → all 72 melakartas: swara combos, chakra, number, name (hardcode the 72 names; verify numbering against the Katapayadi scheme).
✅ *Checkpoint: test — #29 is Dheerasankarabharanam (R2 G3 M1 D2 N3), #65 Mechakalyani, #15 Mayamalavagowla.*

**0.5 — Seed janyas + your ragas.**
`data/ragas.yaml`: 15–25 janyas you actually know (arohanam/avarohanam, parent, Raga Surabhi URL). `data/my-progress.json`: mark your greens.
✅ *Checkpoint: loader merges generated melakartas + YAML janyas into one validated raga list.*

---

## Phase 1 — Core graph (1–2 weeks of evenings)

**1.1 — Render chakra ring.**
Cytoscape.js: 12 chakra nodes in a circle. No expansion yet.
✅ *Checkpoint: 12 nodes render, pan/zoom works.*

**1.2 — Expand/collapse.**
Click chakra → its 6 melakartas appear around it; click melakarta → its janyas. Collapse on re-click. Green ragas always visible regardless of collapse state.
✅ *Checkpoint: expand Chakra 5, see Mayamalavagowla's chakra-mates; collapse cleanly.*

**1.3 — Progress colors.**
Style from `my-progress.json`: learnt = green, familiar = amber, unknown = gray @40% opacity. Right-click / long-press cycles the status.
✅ *Checkpoint: toggle a node gray→green; refresh; it persisted (localStorage).*

**1.4 — Remembered positions.**
Drag saves `{x,y}` to personal state; saved positions override layout on load. New nodes auto-place near parent.
✅ *Checkpoint: drag three nodes, refresh, they stay put.*

**1.5 — Detail panel.**
Click raga → side panel: name, melakarta #/parent, arohanam/avarohanam, swara set on a 12-semitone strip, Raga Surabhi link.
✅ *Checkpoint: panel correct for one melakarta and one janya.*

**1.6 — Swara tones.**
Web Audio oscillator; Sa configurable (shruti picker, default C or your class pitch). Click swara in panel or the S/R1/G2 chips → plays tone. Play-arohanam button (sequenced).
✅ *Checkpoint: Mayamalavagowla arohanam plays and sounds right against your tambura.*

**1.7 — Similarity edges.**
Compute raga↔raga edges by swara-set distance; render only for the selected node (toggle) to avoid hairball.
✅ *Checkpoint: select Kalyani → Shankarabharanam appears as a 1-swara neighbor.*

🎯 **Phase 1 exit: a static site (GitHub Pages) that is already a usable study map.** Deploy it now.

---

## Phase 2 — Content & search (1–2 weeks)

**2.1 — Songs data + rendering.** `data/songs.yaml`; song chips in raga panel; ragamalika = multiple raga links.
**2.2 — MediaProvider adapter + embeds.** `resolve(url)` via oEmbed (no keys needed); YT IFrame + Spotify embed behind one `<Player>` component.
**2.3 — Add-song form.** Paste link → title auto-fills → raga autocomplete (with aliases) → writes to local store, exports YAML snippet to copy into `data/`.
**2.4 — Library.** Playlists + Drive links; sidebar for unattached, panel section for attached. YT playlists playable in-app.
**2.5 — Search.** Fuse.js over songs/ragas/aliases + swara query parser (`g2 n2 !m2`) + chakra/family facets. Search result focuses & pans graph to the node.
✅ *Phase exit: add a real song end-to-end and find it three ways (name, raga, swara combo).*

---

## Phase 3 — Backend & sync (1 week)

**3.1** FastAPI + Postgres + docker-compose; models mirror the schemas.
**3.2** CRUD for songs/library/personal-state; SPA switches from localStorage to API when reachable, degrades to bundled snapshot offline.
**3.3** Nightly YAML export job → private Git repo (the real source of truth).
**3.4** Deploy: one small VPS/free-tier instance, Caddy for HTTPS, billing alarm on day one.
✅ *Phase exit: edit progress on laptop, see it on phone browser.*

---

## Phase 4 — ML (open-ended, the learning arc)

**4.1** `ml/` env: Python, Essentia, yt-dlp. Download Saraga dataset.
**4.2** Pipeline v0: audio → pitch contour → tonic ID → tonic-normalized cents histogram. Visualize histograms for 3 ragas you know — sanity-check by eye.
**4.3** Baseline classifier: k-NN / logistic regression on histograms, evaluated on Saraga splits. Log accuracy; this is your benchmark.
**4.4** Sequence model: pitch-contour windows → CNN or LSTM. Beat the baseline.
**4.5** `AudioAnalysis` adapter + API endpoint; "Suggest raga" in add-song flow → top-3 with confidence, confirm-to-commit, never auto.
✅ *Phase exit: paste an unlabeled YT kriti; correct raga appears in top-3.*

---

## Phase 5 — Android (2–3 days)

**5.1** Capacitor init + Android shell; verify Web Audio, embeds, localStorage/filesystem behavior in WebView.
**5.2** Touch polish: long-press = status cycle, pinch zoom tuning, safe-area insets.
✅ *Phase exit: APK on your phone, study on the train (offline snapshot works).*

---

## Phase 6 — Scenes (delight layer)

**6.1** Pixi overlay synced to Cytoscape viewport transform.
**6.2** Bird companion: idle / fly-along-edge / singing state machine + chirp samples.
**6.3** Rasa weather themes from `scene_theme` (rain, storm, breeze, river, bloom, lovebirds). Amritavarshini → rain, obviously.
**6.4** Plant-growth animation on gray→green. Calm-mode toggle (battery, focus).

---

## Working rules

1. One step per sitting; commit at every checkpoint.
2. Nothing hand-entered that can be generated (melakartas, edges, derived classifications).
3. Personal state never mixes with canonical data.
4. Every external service behind an adapter; frontend talks only to your interfaces.
5. Deploy early (end of Phase 1) — a live URL you actually use daily beats a perfect local build.
