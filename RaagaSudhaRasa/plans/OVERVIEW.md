# Plan: 2-day demo MVP — kolam canvas + Saraga raga classifier

## Where things are saved

| What | Location | Status |
|---|---|---|
| **This overview plan** | `/Users/rachithabr/.claude/plans/memoized-floating-robin.md` | exists now |
| **UI plan** (Document 1) | `/Users/rachithabr/Desktop/RSR/RaagaSudhaRasa/plans/ui.md` | written to disk **as the first action after you approve**, committed on `main` |
| **ML plan** (Document 2) | `/Users/rachithabr/Desktop/RSR/RaagaSudhaRasa/plans/ml.md` | same |
| **Integration plan** (Document 3) | `/Users/rachithabr/Desktop/RSR/RaagaSudhaRasa/plans/integration.md` | same |
| **Handoff prompts** | `/Users/rachithabr/Desktop/RSR/RaagaSudhaRasa/plans/HANDOFF_PROMPTS.md` | same |

Why not now: this session is in plan mode, which only lets me edit this one file. The three plans below are written as standalone documents; approving this plan makes me save each one verbatim to the path above, commit them, and then create the worktrees from that commit so **both worktrees already contain all three plans**.

## Context

**Today's handoff is the design source:** `design_handoff_kolam_home/` inside `~/Desktop/schoo/Mind map website navigation mockups.zip` (saved 24 Oct 14:25). It supersedes the 26 Sep handoff the current focus graph was built from. It decides: **kolam lotus home** (12 petals = 12 chakras, Listen mic and search in the centre pad), the focus graph as the inside page, a small lotus as the chakra navigator, and a **whiteboard canvas**. Its Listen flow is **stubbed** in the prototype (it cycles canned names); the ML plugs in there.

**Your decisions:** Organic design system everywhere (Caprasimo headings, Figtree body, **Caveat for anything handwritten**). The page is **one canvas**: kolam and nodes sit on it, nodes stay draggable, text you add renders in Caveat. Whiteboard scope for the MVP is **text/sticky notes only**. Listen uses **demo clips**. **Audio recording moves to phase 2.** ML is planned step by step with something to verify at every step. UI is "just do it". **Integration happens in the UI worktree once the UI is done.**

## The MVP in one sentence

Open the kolam home, tap Listen, pick a demo clip, and get the **top-3 ragas from a classifier you trained on Saraga** with an honest held-out accuracy card; tap the answer to land on that raga in the focus graph; leave a handwritten note on any page.

## Worktrees

| Worktree | Branch | Runs | Integration role |
|---|---|---|---|
| `~/Desktop/RSR` | `main` | Setup step 0, final merge, deploy | base; receives the finished work |
| `~/Desktop/RSR-ui` (new) | `ui-kolam` | **Document 1 (UI)**, then **Document 3 (Integration)** | merges `ml-track` in here when UI is done |
| `~/Desktop/RSR-ml` (exists) | `ml-track` | **Document 2 (ML)** | touches only `ml/`, three `data/*.json` files, `shared/__fixtures__/` |

Ownership rule: contract files (`shared/contract.ts`, stub data) change only on `main`; the other two branches rebase onto it.

## Setup step 0 (me, right after approval, about 45 min)

1. Extract the zip into `design_handoff_kolam_home/` in the repo.
2. Write `shared/contract.ts` (zod schemas for the three ML output files) and **clearly marked stub data** (`"stub": true`, synthetic, tiny). The accuracy card must print "STUB, not real results" whenever the flag is set, so fake numbers can never reach a demo.
3. Save Documents 1–3 and the handoff prompts to `RaagaSudhaRasa/plans/`.
4. Commit all of it on `main`.
5. `git worktree add ../RSR-ui -b ui-kolam`; `git -C ../RSR-ml merge --ff-only main`; in `RSR-ui` run `npm ci` in `web/` and recreate the root `node_modules` symlink (decision 1d).
6. Print the two handoff prompts.

## Schedule

**Day 1 (Sun 25 Oct, today)** — setup (first hour). Then in parallel: **ML** M0 → M5 (about 3.5 h with learning); **UI** U1 → U3 (about 6 h), kolam home live locally by evening.
**Day 2 (Mon 26 Oct)** — **ML** M6 → M10 (about 4.5 h); **UI** U4 → U5, U6 if time (about 4 h); then **Integration** in the UI worktree (about 2 h).
**After the demo (Wed–Fri):** microphone recording (phase 2), MediaProvider and add-song (needs your real YouTube and Spotify links), library, bird and rain scenes (your animation skill; name still needed), PWA, pen/highlighter/shapes/arrows/images/undo, TDMS.

## Later, in this order (added 1 Nov 2026)

1. **Song categories.** Songs get a `category`: `classical` (kritis, varnams; today's default), `cinema` (film songs, with film name and year when known), `light` (bhavageete, devotional, other light music). The panel's "Songs I know" shows one shelf per category; your own songs get a category picker (default classical). Data change is additive, so existing songs.yaml stays valid.
2. **Raga Surabhi import** (feeds item 1). Checked 1 Nov 2026: each raga page carries arohanam/avarohanam, one "Signature", "Carnatic (song)" and "Cine (song)" audio clip title, and links to that raga's song pages; song URLs encode title, raga(s), tala and composer. Around 350 to 400 Carnatic songs sitewide, about one film-song *title* per raga, no film names or years. So the import yields composer-attributed classical songs plus one cinema title per raga, and film names need another source. Terms: the site states all rights reserved and audio for personal use only. Import titles and attributions only (facts), never audio, one fetch per page with a delay, with `source: ragasurabhi:<url>` on each imported song, and keep it to this personal project unless the site owner says otherwise.
3. **Database and sync** (personal lists, progress, notes move off localStorage).
4. **Mobile and tablet last**, once the site works end to end and the database is in place. Scope is deliberately small: the lotus Home and the raga panel usable with a thumb; the panel becomes a bottom sheet under 700px; search and Listen reachable without the side chrome; the focus graph can stay desktop-first. Then PWA on top so it installs on a phone.

## Risks, said plainly

- **Two days is tight.** ML is the long pole. If M7 slips, the demo ships with the numbers it has; nothing waits on a better score.
- **Small data.** A raga with 3 recordings leaves 2 references under leave-one-out. Expect noisy per-raga recall and wide intervals; they get reported, not hidden. No 87% claim: that figure was a different dataset (CMD).
- **2 of the 16 trainable ragas are not on the map** (saurashtram and surati are not in the Wikipedia janya list). They stay in the classifier and display "not on the map yet". Adding map entries needs sourced scales; I will not write them from memory.
- **Licence:** Saraga is CC BY-NC-SA. Histograms and contours are derived data for non-commercial use with credit; no audio is committed.
- **Canvas sync** between Cytoscape and the overlay layers can be fiddly; the fallback is stated in U2.

## Open items for you

- One real YouTube and one real Spotify link, and your animation skill's name (both after the demo).
- Product name on Home: I will use the handoff's "Raga Chakra" wordmark unless you say otherwise.
