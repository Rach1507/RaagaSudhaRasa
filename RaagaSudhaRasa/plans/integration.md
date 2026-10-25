# DOCUMENT 3 — Integration plan
*Saved as `RaagaSudhaRasa/plans/integration.md`. **Runs in the UI worktree `~/Desktop/RSR-ui` after UI steps U1–U5 are done.***

## Goal
Make the UI branch and the ML branch snap together, prove it end to end, and ship.

## Inputs
`ui-kolam` with U1–U5 done on stub data; `ml-track` at tag `ml-mvp-v1` with real `data/*.json` and the parity fixture.

## Steps

### I0 — Contract (already on `main` from setup step 0)
`shared/contract.ts` defines the three file schemas; stub data has `"stub": true`. A vitest fails if a non-stub file violates the schema.

### I1 — `shared/identify.ts`
Cosine k-NN over fingerprints; options `excludeRecordingId`; returns top-3 with `similarity` and `margin` over the next raga. Tests on the stub. The parity test against `shared/__fixtures__/knn-parity.json` activates automatically once that file exists. (This file is written early in the UI worktree, because U4 imports it.)

### I2 — Merge in the UI worktree
`git merge ml-track` into `ui-kolam`. Expected conflicts: none (data and fixtures only). Replace the stub files with the real ones.
- **Verify:** `git diff --stat main...ml-track` shows changes only under `ml/`, the three `data/*.json` files, `shared/__fixtures__/`, `learning-records/`, `explainers/`.

### I3 — Wire and prove
Listen card now reads real fingerprints, clips and eval. Run: parity test (TypeScript top-3 and distances equal the Python fixture within 1e-6), schema test on real files, `tsc`, `vitest`, `npm run build`.

### I4 — End-to-end verification matrix
1. `ml/venv/bin/python -m pytest ml/tests -q` green.
2. The number printed by `evaluate.py` equals `data/ml-eval.json` equals the on-screen accuracy card.
3. Parity test green.
4. Playwright demo script passes from a clean load (below).
5. No `stub` flag in any shipped data file.
6. Console clean.

### I5 — Demo script and rehearsal
1. Home: kolam draws; tap a petal; six melakartas listed; tap one → focus graph.
2. Tap the mic → "Try a demo clip" → top-3 with similarity and the true raga revealed.
3. "Open raga" lands on the node, or the chip says "not on the map yet".
4. Accuracy card shows the real numbers, intervals and baselines.
5. Press N, write a note in Caveat, drag it, reload: it stays.
Run it twice; fix anything; record a short screen capture as a fallback.

### I6 — Ship
Merge `ui-kolam` into `main` (fast-forward if possible), `git push` (GitHub Pages deploys on push to main), open the live URL, re-run the demo script there.
