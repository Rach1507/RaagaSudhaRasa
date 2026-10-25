# DOCUMENT 2 — ML plan
*Saved as `RaagaSudhaRasa/plans/ml.md`. Worktree `~/Desktop/RSR-ml`, branch `ml-track`. Self-contained, teaching mode.*

## Goal
Train and honestly evaluate a raga classifier on Saraga, then export the files the app needs. You learn each step by doing it.

## Rules for this track
- Work **one step at a time**. Each step has **Do / How / Verify / Learn**. A failed Verify is a **gate**: stop and debug before moving on.
- ✍ marks functions **you write**; I write scaffolding, tests and plots. I write the tests first, so you can check your code against them.
- After every step: answer the two check questions, add a `learning-records/000N-*.md` entry, commit.
- Touch only: `ml/`, `data/raga-fingerprints.json`, `data/demo-clips.json`, `data/ml-eval.json`, `shared/__fixtures__/`, `learning-records/`, `explainers/`.
- Commands run from the repo root: `ml/venv/bin/python …`.
- Existing learning context: `MISSION.md`, `explainers/01-saraga-and-the-task.html`, `explainers/02-answers-session-1.md`, `RESOURCES.md`.

## What we are building, in plain words
For each recording, turn its melody into a 120-number **fingerprint**: how much time the singer spends at each pitch above Sa. Two recordings of the same raga should have similar fingerprints. To name an unknown recording, find the most similar known fingerprints. That is a **k-nearest-neighbours** classifier. Then measure how often it is right on recordings it never saw.

## Data facts (measured 24 Oct, read-only)
249 tracks. 184 have pitch + tonic + exactly one raga label (13 more are ragamalika or unlabelled). 124 raw raga names collapse to **101 after merging spelling variants**. **16 ragas have at least 3 recordings, 67 recordings in total**: todi 7, saurashtram 7, kamas 7, bhairavi 5, behag 5, surati 4, mohanam 4, kalyani 4, then sindhubhairavi, saveri, sankarabharanam, reetigowla, kanada, kambhoji, harikambhoji, begada at 3 each. Majority-class baseline is about 10%, random about 6%. Pitch files are `time(s)  Hz` rows about every 4.4 ms, 0 meaning no pitch; tonic files hold one Hz value. **No audio decoding and no ffmpeg are needed.** Audio recording is phase 2.

## Steps

### M0 — Environment (15 min)
- **Do:** make the toolchain importable.
- **How:** `ml/venv/bin/pip install matplotlib pytest pyyaml`; add them to `ml/requirements.txt`; create `ml/config.py` with `SARAGA_DIR = ~/mir_datasets/saraga_carnatic/saraga1.5_carnatic` (env-var override).
- **Verify:** `python -c "import numpy, scipy, sklearn, matplotlib, yaml"` succeeds. `python -m ml.check_data` prints **249** metadata files and **197** pitch+tonic pairs.
- **Learn:** what each library is for. Before M7, watch StatQuest "K-nearest neighbors" (about 5 min; check the link is the right video).

### M1 — Read one recording (30 min)
- **Do:** look at one track.
- **How:** `ml/explore_one.py`: `np.loadtxt` the pitch file, read the tonic, print duration, fraction of rows with pitch above 0, min/median/max voiced Hz; plot Hz over time to `ml/out/01_contour.png`.
- **Verify:** the tonic is a plausible singing pitch (roughly 100–300 Hz); the voiced fraction is neither about 0 nor exactly 1; the contour looks like phrases separated by gaps. Write the three numbers in the learning record.
- **Learn:** Hz versus cents (a log scale); what "unvoiced" means. Q1: why is 294 Hz a different note when Sa is 196 Hz than when Sa is 220 Hz? Q2: why drop the zero rows?

### M2 — Cents and the histogram ✍ (45 min)
- **Do:** write `hz_to_cents(f, tonic)` and `cents_histogram(cents, bins=120)` in `ml/features.py`.
- **How:** `cents = 1200·log2(f/tonic)`, fold with `% 1200`, count into 120 bins of 10 cents, normalise to sum 1. I write `ml/tests/test_features.py` first: f = tonic → 0; 2·tonic → folds to 0; tonic·2^(7/12) → 700; pitches [tonic, 1.5·tonic] put mass in bins 0 and 70; sums to 1; 1200 + x equals x.
- **Verify:** `python -m pytest ml/tests -q` green. Then plot one real track's histogram: **Sa (bin 0) and Pa (about bin 70) must be tall**, since every raga in this set has both. If not, the tonic or folding is wrong: gate.
- **Learn:** a histogram is counting per bucket; octave folding. Q1: what would the histogram look like if the tonic were wrong? Q2: why 120 bins and not 12?

### M3 — The eyeball check, do not skip (45 min)
- **Do:** see whether fingerprints separate ragas.
- **How:** `ml/eyeball.py`: two recordings each of todi, mohanam and kamas; plot the six histograms in a grid and print the 6×6 cosine-distance table. Draw 100-cent grid lines as references only (Carnatic intonation is not equal-tempered; decision 1b). Add a **theory cross-check from the app's own data**: take each raga's swaras from `data/janyas.generated.yaml` / `data/ragas.yaml` (mohanam is S R2 G3 P D2, semitones 0, 2, 4, 7, 9; todi is Hanumatodi, melakarta 8), compute the share of histogram mass within ±40 cents of those semitones, and compare with the share under a different raga's scale. A 16-entry swara-to-semitone table in `ml/swaras.py` is checked by a pytest that parses `shared/swaras.ts`.
- **Verify:** (a) same-raga pairs are closer than different-raga pairs for most of the six; (b) in-scale mass is clearly higher for the true raga's scale than for a wrong one. Record the numbers and choose thresholds only after seeing them. If either fails, debug (tonic versus pitch file mismatch, octave errors) before M4.
- **Learn:** the fingerprint idea. Q1: why can two different ragas have similar histograms? (Same notes, different phrases and gamakas; this motivates TDMS later.) Q2: what does a histogram throw away?

### M4 — Dataset index and label cleaning (60 min)
- **Do:** list usable recordings with clean raga keys.
- **How:** `ml/dataset.py` plus a hand-reviewed `ml/raga_aliases.yaml` (raw Saraga name → key → graph id or null). Fold diacritics, merge spellings (thodi/Tōḍi, riti gaula/reetigowla, saurashtram variants), drop ragamalika and empty labels, keep ragas with at least 3 recordings. Output `ml/out/index.csv`: recordingId, artist, title, ragaKey, ragaRaw, pitchPath, tonicHz, durationS.
- **Verify:** prints **16 ragas / 67 recordings** with the counts above; prints every raw name merged into each key so you can confirm nothing different was merged; asserts recordingId is unique and each recording has one key; a test checks every graph id exists in the loaded raga list or is null.
- **Learn:** label noise and class imbalance. Q1: why is ragamalika excluded? Q2: how does having only 3 recordings per raga limit what we can claim?

### M5 — Fingerprints per recording and per window (30 min)
- **Do:** one histogram per recording, plus one per 60 s window (hop 30 s).
- **How:** `ml/fingerprints.py` using M2's functions; skip windows with too little voiced audio (threshold chosen from the M1 stats, logged); every window keeps its `recordingId`; cache `ml/out/fingerprints.npz`.
- **Verify:** counts printed per raga; every histogram sums to 1 within 1e-9, no NaN; `ml/out/05_heatmap.png` (16 rows of per-raga mean histograms) shows **bright Sa and Pa columns in every row and visibly different rows**.
- **Learn:** why windows exist (short queries, more samples) and why they stay grouped with their recording. Q1: what goes wrong if windows from one recording land in both train and test? Q2: what does a window lose compared with the whole recording?

### M6 — Baselines before any model (45 min)
- **Do:** set the bar.
- **How:** `ml/split.py` with `leave_one_recording_out()` and a hard assertion that train and test recordings never overlap (a unit test with a deliberately bad split must raise). `ml/baselines.py`: majority class and random under the same protocol. Optional, time-boxed to 30 min: a **theory baseline with no training** that ranks ragas by in-scale mass using the app's swara data.
- **Verify:** majority prints about 10%, random about 6%; the leak-assertion test passes by raising on the bad split.
- **Learn:** why baselines come first. Q1: what accuracy does "always say todi" get? Q2: why is a leaky split dangerous?

### M7 — k-NN ✍ and the honest number (90 min)
- **Do:** write the classifier and measure it.
- **How:** ✍ `ml/knn.py`: `predict_topk(query, refs, labels, k)` in NumPy with cosine and L1 distance; **top-3 ragas are ranked by each raga's nearest-neighbour distance**, so top-3 needs no k above 1. `ml/evaluate.py`: (E1) recording-level leave-one-recording-out; (E2) window-level grouped leave-one-out with a per-recording vote. Also run **one deliberately leaky random-window split** to show the inflated number beside the honest one. Report top-1, top-3, macro recall, per-raga recall, confusion matrix, both baselines, and a bootstrap or Wilson 95% interval over recordings (n = 67, so wide).
- **Verify:** your k-NN predictions **equal scikit-learn's** `KNeighborsClassifier(metric="cosine")` on the same folds; top-3 is at least top-1; honest accuracy is below leaky accuracy; results are written to `data/ml-eval.json` with protocol, k, metric and baselines. **Decision rule fixed before you see results:** the MVP card ships if top-1 beats 2× the majority baseline on E1 or E2; otherwise it ships labelled "below target" with the debugging candidates listed (pitch file choice, tonic octave errors, bin width, window length). The number ships either way.
- **Learn:** nearest neighbours, distance metrics, evaluation honesty. Q1: with leave-one-out, how many references does a raga with 3 recordings get? Q2: why is the "similarity" in the UI not a probability?

### M8 — Error analysis tied to the graph (45 min)
- **Do:** understand the misses.
- **How:** `ml/errors.py`: confusion-matrix heatmap; list top confusions; check each confused pair's swara distance with the same logic as `shared/similarity.ts` (ragas one swara apart should be confused more).
- **Verify:** prints the share of misses that land on pairs one swara apart or parent/child (for example kambhoji versus harikambhoji, bhairavi versus sindhubhairavi); you can say in one sentence why each of the top 3 confusions happens.
- **Learn:** what a histogram cannot see (note order, gamakas) and why TDMS exists. Q1: why would kambhoji versus harikambhoji be hard? Q2: what feature would separate them?

### M9 — Export for the app (60 min)
- **Do:** produce the files the UI reads.
- **How:** `ml/export.py` writes `data/raga-fingerprints.json` (4 decimals, window and recording entries, **no `stub` flag**), `data/demo-clips.json` (8 clips chosen by a fixed seed, stratified by raga; whatever misses result stay in), `data/ml-eval.json`, and `shared/__fixtures__/knn-parity.json` (20 random queries with expected top-3 and distances). Schemas live in `shared/contract.ts` (owned by `main`).
- **Verify:** the schema test in `shared/` passes on the real files; the fingerprints file is at most about 400 KB; every `ragaId` exists in the graph or is null; `stub` is absent or false.
- **Learn:** the Python/TypeScript seam. Q1: why export instead of running Python in the browser? Q2: why exclude a clip's own recording at demo time?

### M10 — README and freeze (30 min)
- **Do:** write the ML results section and tag.
- **How:** README "ML results": protocol, numbers with intervals, baselines, limitations, citations (Saraga paper, Gulati et al. 2016), CC BY-NC-SA credit. Tag `ml-mvp-v1`.
- **Verify:** the numbers in the README equal what `evaluate.py` printed equals `ml-eval.json`. The parity test itself runs in the Integration plan.

**Stretch only if the schedule allows:** TDMS 120×120 delay surface (0.3 s delay, power 0.5, smoothing sigma 2) compared with the histogram.
**Phase 2, not in the MVP:** browser microphone recording with shruti as the tonic, `yt-dlp` ingestion (needs `brew install ffmpeg`), the CMD dataset, deep models.

**ML time:** about 8 hours of focused work.
