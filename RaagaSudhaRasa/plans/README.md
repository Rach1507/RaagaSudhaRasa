# Plans for the 2-day demo MVP

| File | For | Where it runs |
|---|---|---|
| `OVERVIEW.md` | everyone: context, worktrees, schedule, risks | read first |
| `ui.md` | UI session | `~/Desktop/RSR-ui`, branch `ui-kolam` |
| `ml.md` | ML session (teaching mode) | `~/Desktop/RSR-ml`, branch `ml-track` |
| `integration.md` | integration session | `~/Desktop/RSR-ui`, after UI step U5 and tag `ml-mvp-v1` |
| `HANDOFF_PROMPTS.md` | prompts to paste into each session | |

## Setup status (25 Oct 2026, done on `main` before the worktrees were created)

- Today's design handoff is extracted at `design_handoff_kolam_home/` (the 3.7 MB reference photo `uploads/lotus-source.png` is gitignored; the traced strokes in `kolam-lotus.js` are all the app needs).
- `shared/contract.ts` defines the schemas for the three ML output files and the parity fixture. **Owned by `main`.**
- `data/raga-fingerprints.json`, `data/demo-clips.json`, `data/ml-eval.json` are **synthetic stubs** with `"stub": true`. The UI must show `STUB_BANNER` ("STUB, not real results") whenever `isStub(file)` is true. The ML export replaces them and omits the flag.
- `shared/identify.ts` (k-NN over fingerprints, with `excludeRecordingId`) and its tests are **already on `main`**. Integration step I1 therefore reduces to wiring it into the Listen card. The Python side must match its definition exactly (see the header comment in that file): nearest-reference distance per raga, ties broken by raga key.
- `shared/identify.test.ts` and `shared/contract.test.ts` skip the parity checks until `shared/__fixtures__/knn-parity.json` exists; they switch on automatically.
