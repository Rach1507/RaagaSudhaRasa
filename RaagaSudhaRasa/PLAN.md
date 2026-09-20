# RaagaSudhaRasa — Full Build in 3 Days

**Mode:** AI-assisted sprint. Claude drafts the code, you run, verify, and understand each block; deep learning of the internals comes later, on a working product.

**What "entire idea" means in 3 days (the honest contract):**
- ✅ Interactive raga graph (chakras → melakartas → janyas), green/amber/gray progress, remembered positions, swara tones, Raga Surabhi links
- ✅ Songs, YT playback, playlists + Drive library, full search (song/raga/swara/chakra)
- ✅ Bird companion + 2–3 rasa scene themes (a taste of Phase 6, not all of it)
- ✅ Spotify alongside YouTube: paste either link, embedded playback for both
- ✅ Installable PWA (works on your Android phone from the browser today)
- ✅ ML v0: local Python pipeline → pitch → tonic → histogram → k-NN raga suggestion (CLI, top-3)
- ❌ Cut for now: native Android app (Capacitor wrap later — PWA covers the phone meanwhile), hosted backend/sync (localStorage + export files instead), sequence-model ML, full scene catalogue. All additive later; nothing gets rewritten.

**Spotify realities (so nothing surprises you mid-sprint):** the embed widget needs no API key or OAuth — full tracks play if the listener is logged into Spotify in that browser, otherwise a 30-second preview. Title/metadata comes free via Spotify's oEmbed endpoint. What Spotify will never give you is raw audio — so the ML pipeline stays YouTube-fed (yt-dlp); a Spotify-only song can still get a suggestion by pasting a YT version of it.

**Prerequisites (do before Day 1):** Node 20+, Python 3.11+, GitHub account, ~10 GB free disk.

---

## The Block Protocol (applies to EVERY block below)

No block starts with code. Every block runs this loop — in Claude Code, paste the block's checklist and say "run the protocol on this block":

1. **PLAN** — Restate the block's goal in one sentence and list what "done" looks like (the checkpoint).
2. **CLARIFY** — Surface open questions and assumptions *before* building (e.g., "should collapsed chakras hide green janyas? No — greens always visible"). Answer them; don't let them get decided silently by code.
3. **OPTIONS** — Present 2–3 real ways to build it, each with: the logic/approach, tradeoffs (complexity, performance, migration cost, learn-later readability), and which is *cleaner* vs which is *faster*. One paragraph each, no essays.
4. **DECIDE** — Pick one, state why in 1–2 lines. Record the decision in `DECISIONS.md` (one line per decision: block id, choice, reason). This file becomes your learn-later syllabus.
5. **BUILD** — Write the code with brief comments explaining *why*, not *what*. Small commits.
6. **VERIFY** — Run the checkpoint. If it fails, fix before moving on. Then a 3–5 line "what you just built and why it works" explanation — read it, that's your understanding pass.

**Protocol rules:**
- Steps 1–4 should take minutes, not hours — if OPTIONS has no meaningful tradeoff (e.g., "hardcode 72 names"), say so and skip to BUILD.
- If a decision later proves wrong, don't patch around it — revisit the DECISIONS.md entry and change it deliberately.
- Time-box: if OPTIONS debate exceeds 10 minutes, take the *cleaner* one and move.

**Claude Code handoff:**
- Put this file in the repo root as `PLAN.md`; create `DECISIONS.md` empty.
- Put the protocol (steps 1–6 + rules) in `CLAUDE.md` at the repo root so Claude Code applies it automatically to every block without being reminded.
- Work one block per session/conversation where possible; start each with "PLAN.md block <id> — run the protocol."

---

## Day 1 — The living graph

**Block 1 (morning): skeleton + theory engine**
- [ ] 1a. Repo: Vite + TS + Cytoscape.js; `web/ data/ shared/ ml/`. GitHub Pages deploy live (empty page) within the first hour.
- [ ] 1b. `shared/swaras.ts` — 16 swarasthanas (id, name, semitone, JI ratio, enharmonic overlaps).
- [ ] 1c. Melakarta generator → 72 ragas with chakra/number/names. Tests: #15, #29, #65.
- [ ] 1d. `data/ragas.yaml` — 10–15 janyas you know. Zod validation.

**Block 2 (afternoon): the map**
- [ ] 1e. Chakra ring → expand melakartas → expand janyas; collapse; green nodes always visible.
- [ ] 1f. Progress states (green/amber/gray-40%) in localStorage; long-press/right-click to cycle.
- [ ] 1g. Remembered drag positions; new nodes spawn near parent.

**Block 3 (evening): sound + panel**
- [ ] 1h. Detail panel: arohanam/avarohanam, 12-semitone strip, melakarta info, Raga Surabhi link.
- [ ] 1i. Web Audio swara tones + shruti picker + play-arohanam.
- [ ] 1j. Similarity edges for selected node.
- [ ] 1k. **Kick off overnight:** download Saraga dataset subset + `pip install librosa yt-dlp scikit-learn` in `ml/`.

✅ **Ship Day 1:** live URL — explorable, audible, progress-tracked map.

---

## Day 2 — Content, search, delight, Android

**Block 1 (morning): songs + library**
- [ ] 2a. `data/songs.yaml` + song chips in panel (ragamalika = multi-raga).
- [ ] 2b. `MediaProvider` adapter with two implementations: YouTube (IFrame API) and Spotify (embed widget). One `<Player>` component; URL detection routes to the right provider.
- [ ] 2c. Add-song form: paste YT *or* Spotify link → oEmbed title fetch (both services support it) → raga autocomplete → localStorage + YAML snippet output. Song schema stores `links: {youtube?, spotify?}` so one song can carry both.
- [ ] 2d. Library: YT playlists + Drive links, attached or standalone sidebar.
- [ ] 2e. Search: Fuse.js + swara query (`g2 n2`) + chakra facet; result pans to node. Export/import progress JSON.

**Block 2 (afternoon): scenes-lite**
- [ ] 2f. Canvas overlay synced to Cytoscape viewport (plain canvas or Pixi — keep it thin).
- [ ] 2g. Bird: idle-on-node / fly-along-edge / singing-while-audio state machine; chirp sample; simple sprite (emoji/SVG placeholder art is fine — art is swappable).
- [ ] 2h. Two rasa themes as particle presets: rain (Amritavarshini & karuna ragas), petals/bloom (shringara). `scene_theme` field drives it; calm-mode toggle.

**Block 3 (evening): Spotify depth + phone-ready**
- [ ] 2i. Spotify playlists in the Library (embed widget plays playlists too, same as YT playlists).
- [ ] 2j. Bird `singing` state hooked to both providers (YT IFrame API emits play events; Spotify embed's iframe API emits playback updates — wire both to the same `onPlay` signal).
- [ ] 2k. PWA manifest + service worker with offline data snapshot — installable from the browser on your Android phone. Touch pass: long-press status cycle, pinch zoom.

✅ **Ship Day 2:** the app installed on your phone (PWA), playing from both YT and Spotify, with a bird that sings along.

---

## Day 3 — ML + integration + v1.0

**Block 1 (morning): pipeline**
- [ ] 3a. `ml/ingest.py`: yt-dlp URL → wav.
- [ ] 3b. `ml/features.py`: librosa pyin pitch contour → tonic estimate (histogram-peak heuristic) → tonic-normalized cents histogram (120 bins). *Note: proper Carnatic tonic ID (Essentia) is a later upgrade; heuristic is fine for v0.*
- [ ] 3c. Eyeball check: plot histograms for 3 ragas you know; peaks should sit on their swarasthanas. Do not skip this.

**Block 2 (afternoon): classifier**
- [ ] 3d. Build training set from Saraga subset (pick 15–25 ragas with ≥3 recordings each).
- [ ] 3e. k-NN on histograms; hold-out evaluation; log accuracy honestly (expect rough on film songs, decent on kutcheri recordings).
- [ ] 3f. `ml/suggest.py <youtube-url>` → top-3 ragas + confidence. CLI is the integration for now.

**Block 3 (evening): close the loop + ship**
- [ ] 3g. Add-song form gains a "paste ML suggestion" affordance (JSON from CLI) → prefills raga with confidence shown; you confirm. (True one-click needs the future backend — the CLI hop is the honest v1 seam.)
- [ ] 3h. Seed 15+ songs (mix of YT and Spotify links), your playlists, Drive class-recording links. Mark all your greens.
- [ ] 3i. Final deploy + reinstall PWA. Tag `v1.0`. Write a 10-line README with the 2-line description.

✅ **Ship Day 3:** RaagaSudhaRasa v1.0 — graph, songs, search, bird, rain, Android, and a working raga-suggester you built.

---

## Triage rules (when a block overruns — some will)
1. Cut *inside* the block, never the shipping step. (e.g., 2h drops to one theme; 3e drops to 10 ragas.)
2. Sacrifice order if forced: scenes (2f–2h) → Spotify depth (2i–2j; core Spotify playback in 2b stays) → ML breadth (fewer ragas). Never sacrifice: graph, tones, songs, search.
3. Placeholder art/audio everywhere; assets are swappable, architecture isn't.
4. Deploy every evening. The live URL is the progress bar.

## After the sprint (updated roadmap)
Hosted backend + sync → Essentia tonic ID + sequence models → full rasa scene catalogue + plant growth → native Android via Capacitor (near-zero code thanks to the web-first build) → Play Store if you ever want to share it.
