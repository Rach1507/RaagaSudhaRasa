# RaagaSudhaRasa — Claude Code Instructions

Interactive knowledge graph of Carnatic ragas built on the 16-swarasthana melakarta system. The sprint plan lives in `PLAN.md`; architectural decisions accumulate in `DECISIONS.md`.

## Block Protocol — apply to every block in PLAN.md

Never start a block with code. Run this loop:

1. **PLAN** — Restate the block's goal in one sentence + what "done" looks like (the checkpoint from PLAN.md).
2. **CLARIFY** — List open questions and assumptions before building. Ask; do not decide silently in code.
3. **OPTIONS** — Present 2–3 real implementation approaches. For each: logic, tradeoffs (complexity, performance, migration cost, readability for later learning), and label which is cleaner vs faster. One paragraph each.
4. **DECIDE** — Pick one, justify in 1–2 lines, append a one-line entry to `DECISIONS.md` (`block-id | choice | reason`).
5. **BUILD** — Write the code. Comments explain *why*, not *what*. Small commits, conventional messages.
6. **VERIFY** — Run the block's checkpoint. Fix before moving on. End with a 3–5 line "what was built and why it works" summary for the user to read.

Rules: steps 1–4 take minutes, not hours — skip OPTIONS when there's no meaningful tradeoff and say so. If a past decision proves wrong, revise its DECISIONS.md entry deliberately rather than patching around it. If OPTIONS debate exceeds ~10 minutes, take the cleaner option and move on.

## Project conventions

- **Stack:** Vite + TypeScript + Cytoscape.js SPA in `web/`; canonical data as YAML in `data/`; shared theory tables in `shared/`; Python ML in `ml/` (librosa, scikit-learn, yt-dlp). Static-first: no backend this sprint; personal state in localStorage with JSON export/import.
- **Generated > hand-typed:** melakartas, similarity edges, and derived classifications come from code, never hand-entered. Janyas and songs are curated YAML validated with Zod.
- **Two data layers, never mixed:** canonical (ragas/songs/theory, git-versioned) vs personal (`my-progress`: green/amber/gray status, node positions, notes — localStorage).
- **Adapter seams:** all external services behind interfaces the project owns — `MediaProvider` (YouTube, Spotify implementations), storage links (Drive as plain URLs), future `AudioAnalysis`. The UI never calls provider APIs directly except inside adapters and the single `<Player>` component.
- **Schema stability:** `Raga` keeps optional `rasa` / `scene_theme` fields even while unused (reserved for the scene layer). Song `links` is `{youtube?, spotify?}`.
- **Never sacrifice** (per PLAN.md triage): graph, swara tones, songs, search. Sacrifice order when a block overruns: scenes → Spotify depth → ML breadth.
- **Deploy every evening** to GitHub Pages; the live URL is the progress bar.

## Domain guardrails

- The 16 swarasthanas map to 12 semitones with enharmonic overlaps (R2≡G1, R3≡G2, D2≡N1, D3≡N2) — model label and semitone separately.
- Melakarta validity constraint: within the scale, R-variant ≤ G-variant and D-variant ≤ N-variant in pitch; 72 = 2(M) × 6(R/G) × 6(D/N).
- Verify generator output against known anchors: #15 Mayamalavagowla, #29 Dheerasankarabharanam, #65 Mechakalyani.
- Swara tones use just-intonation ratios from a user-selectable Sa (shruti picker), not equal temperament by default.
