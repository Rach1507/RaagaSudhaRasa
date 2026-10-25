# HANDOFF PROMPTS
*Saved as `RaagaSudhaRasa/plans/HANDOFF_PROMPTS.md`. Paste each into a new Claude Code session started in the stated folder.*

### ML session — start in `~/Desktop/RSR-ml`, plan mode on
```
Read RaagaSudhaRasa/plans/ml.md, MISSION.md, explainers/02-answers-session-1.md and RESOURCES.md.

We are doing the ML track of RaagaSudhaRasa in TEACHING MODE: I am a strong engineer and an ML beginner who wants to re-derive the basics. Follow ml.md exactly, ONE STEP AT A TIME, starting at M0. For each step:
1. In 5 lines, say what we will do and why, then wait for me.
2. Write the tests and scaffolding. I will write the functions marked with the pencil symbol myself; review my code, do not replace it.
3. Run the Verify checks and show me the output. If a Verify fails, stop and debug with me. Do not continue past a failed gate.
4. Ask me the two check questions, then write learning-records/000N-*.md from my answers.
5. Commit with a clear message, then wait for me to say "next".

Rules: touch only ml/, data/raga-fingerprints.json, data/demo-clips.json, data/ml-eval.json, shared/__fixtures__/, learning-records/ and explainers/. Never edit shared/contract.ts; if the schema must change, tell me and I will change it on main. Never invent numbers: every figure in a README or JSON must come from a script run. Report whatever accuracy the honest protocol produces. No audio decoding and no ffmpeg in the MVP. Verify any URL you cite before giving it to me. Respond in short plain sentences.
```

### UI session — start in `~/Desktop/RSR-ui`
```
Read RaagaSudhaRasa/plans/ui.md, design_handoff_kolam_home/README.md, RaagaSudhaRasa/DECISIONS.md and RaagaSudhaRasa/CLAUDE.md.

Build the UI plan in ui.md, steps U1 to U5 in order (U6 only if time remains). Follow the Block Protocol briefly: state the goal and the options only when a choice has a real trade-off, decide, log it in DECISIONS.md, build, verify.

Rules: reuse the files listed under "Reuse, do not rewrite". The prototype HTML is a reference; reuse the traced stroke data (kolam-lotus.js) and port the logic into TypeScript. Style with the Organic tokens from the README: Caprasimo headings, Figtree body, Caveat for notes and handwritten text. Do not edit shared/contract.ts or the data/*.json files that the ML branch owns; build against the stub data and never hand-write result numbers into the UI. The Listen card shows a visible "STUB, not real results" banner whenever the data has stub set to true. No microphone code in this phase.

After each step run npx tsc --noEmit and npx vitest run, check the result in the browser with Playwright, save a screenshot under RaagaSudhaRasa/plans/screenshots/ui/, and commit. Stop after U5 and tell me; the integration plan (RaagaSudhaRasa/plans/integration.md) runs in this same worktree once the ML branch is ready. Respond in short plain sentences.
```

### Integration session — start in `~/Desktop/RSR-ui`, after U5 and after `ml-mvp-v1` exists
```
Read RaagaSudhaRasa/plans/integration.md. Merge ml-track into this branch, replace the stub data with the real files, wire the Listen card to shared/identify.ts, and run the full verification matrix (I4) and the demo script (I5). Report the exact numbers from ml-eval.json next to what the card shows. Do not push until I confirm.
```
