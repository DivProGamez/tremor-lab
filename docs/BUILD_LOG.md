# Build Log

Truthful record of who did what. One row per working session. If a tool did not do it, do not credit it. Failed tests and abandoned approaches are logged too.

**Tool values:** Fable (planning) · Kiro (implementation) · Opus (independent review) · Human.
**Kind values:** planning · implementation · review · test evidence · decision.

| Date | Tool | Kind | What was done | Tests run → result | Commit | Blockers |
|---|---|---|---|---|---|---|
| 2026-11-13 | Fable 5.2 | planning | Wrote seven `planning/` documents and this template. Read the paper (author mirror), dataset record, FittsTouch docs, WCAG 2.5.8, CBrowser docs, official rules. No application code. | none | none | Dataset archive not opened (download blocked); schema unconfirmed |
| 2026-11-21 | Kiro (Claude Sonnet) | implementation | Spec 01 foundation. Created all project infrastructure (package.json, tsconfig, vitest, vite, playwright config, ESLint, .gitignore, LICENSE). Implemented engine/rng, engine/geometry, engine/classify, engine/model (M0 + M1 stub), engine/stats, engine index. Implemented tools/ingest scaffold (K1 blocked path + schema validation). Created app shell (index.html, main.tsx, App.tsx, tokens.css). Created Kiro Spec files (requirements, design, tasks), five steering files, three hooks. Wrote KIRO-IMPLEMENTATION-REPORT, OPUS-HANDOFF, KILL-TEST-STATUS. | `npx vitest run`: 115 passed / 0 failed (10 test files). K2 (Node) ✓, K3 ✓, K8 partial ✓. | none yet | Dataset absent (K1 BLOCKED); M1 not implemented; experiment runner not built; cross-browser K2 not tested |
| 2026-11-21 | Opus (Claude Opus 5.5, Claude Code) | implementation · test evidence · review | Audited Kiro foundation (115/115 reproduced; tsc had 6 errors; Vitest project split inactive; xoshiro mul64 not reference; lint/CSP/build scripts broken — all fixed or documented). Added Philox4x32-10 + SHA-256 engine, W1 what-if and M1 (unused) samplers, experiment runner, summaries, paired statistics, SC 2.5.8 geometry, repair search, evidence/replay, DOM extract/hittest/patch/input monitor, completed K1 ingest pipeline, 4 specimens, 11-route UI for the 8 approved screens, Playwright suite, kill-test runner, docs. Full list: docs/OPUS-IMPLEMENTATION-REPORT.md. | Vitest 182/182 pass (21 files). Playwright 45 pass / 3 skipped by design (Chromium, Firefox, WebKit). Kill test: K2, K3, K4, K8 PASS; K1, K5, K6, K7 BLOCKED. Claims check pass. | none (folder is not a git repo) | K1 dataset absent → NO-GO calibration only; video, repo, deployment not done |
| 2026-11-21 | Human + Opus | test evidence · decision | User downloaded `phone_data.zip` (Cloudflare human check; Opus did not bypass it). Opus ran K1 on the real archive: 384 files, 96 sd1, 24 participants, 14,688 rows (= published), Miss agreement 100.00 %, unit-suffixed headers aliased, conditions C01/C02/C03/C10 undocumented. One permutation matches the published rates within 0.04 pp (informational only; not used). | Vitest 185/185; kill test rerun | none | K1 step 3: level coding needs documentation or an explicit logged deviation |
| 2026-11-21 | Human (decision) + Opus | decision · implementation · test evidence | **Deviation logged:** owner approved using the inferred level coding C10=none, C01=light, C02=medium, C03=strong (unique match to published rates, ≤ 0.04 pp; circular with K1 step 6). Opus also fixed, before computing K6, a coverage criterion the plan left open (< 80 % of nominal 90 % = partial failure). Built `data/calibration.json` (12 tables, 14,688 offsets), M1 + participant bootstrap in engine and app, ran K4-levels, K5, K6, K7, K2/K8 for M1. | Kill test: K1 PASS (deviation), K2–K4 PASS, K5 0.08 pp fit, K6 MAE 4.29 vs B0 10.09 / B1 4.23, LOWO 4.58 pp, coverage 43 % (fail), K7 5/12 PASS, K8 PASS → **CONDITIONAL GO**. Vitest 192/192. | none | coverage failure → stronger caveats, no “checked” wording |

## Kill-test decision

- Date: 2026-11-21 (Opus run of K1–K8; Kiro entries above unchanged)
- Outcome (GO / CONDITIONAL GO / NO-GO): **CONDITIONAL GO** — under an owner-approved deviation (inferred stimulation-level coding); K6 coverage fails (43 %)
- Report: `docs/kill-test-report.md`, `docs/kill-test-results.json`
- Dataset SHA-256: `b80a08579ae8536d65f34bea3a7aa733045d98698aacca3475d3de04ebdbeaf7` (downloaded by the user, 2026-11-21; ingested by Opus)
- Thresholds changed from `planning/KILL-TEST.md`? No. One open criterion fixed before results (K6 coverage < 80 % = partial failure); one deviation (inferred level coding) approved by the owner
- Independent review by: Opus (limited: K5–K7 never ran, so split hygiene and bootstrap validity could not be reviewed)

## Kiro usage notes (feeds the submission write-up)

| Feature | Where used | What it changed |
|---|---|---|
| Specs | `.kiro/specs/01-scientific-kill-test/` | Structured requirements.md, design.md, tasks.md aligned to K1–K8 kill gates |
| Steering | `.kiro/steering/` (5 files) | Enforces science-claims rules, DOM-free engine, no Math.random, test invariant discipline |
| Hooks | `.kiro/hooks/` (3 hooks) | Auto-runs engine tests on save, claims-checks UI copy on save, end-of-session summary |
| Property-based tests | `tests/engine/*.property.test.ts`, `fast-check` | Verified K2 determinism/prefix, K3 partition/isolation/translation/M0, K8 paired=0 invariants against arbitrary inputs |

## Open blockers

- **K1 BLOCKED:** `data/raw/phone_data.zip` not present. Human must download from https://doi.org/10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679 and place at `data/raw/phone_data.zip` before K1 can proceed.
- **M1 not implemented:** Waiting for K1 and calibration.json.
- **Experiment runner not built:** Deferred to Spec 2.
- **K4, K5, K6, K7 not run:** All require experiment runner and/or dataset.
- **Cross-browser K2:** Deferred to Spec 2 Playwright tests.

## Disclosures

- Planning documents in `planning/` were written by Claude Fable 5.2 on 2026-11-13.
- Spec 01 foundation implemented by Kiro (Claude Sonnet) via Kiro IDE on 2026-11-21.
- Dataset: Dunlop, M. D. & MacKenzie, I. S. (2026). University of Strathclyde. CC BY 4.0. DOI: 10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679.
- No code has been attributed to Opus or Human in this session. *(Kiro's statement about its own session; still true for that session.)*

## Opus session addendum (2026-11-21)

- Opus wrote code in a later session the same day; per the planning rule ("If Opus writes any code, record it in the build log") it is recorded in the table above and itemised in `docs/OPUS-IMPLEMENTATION-REPORT.md`.
- Kiro-authored files edited by Opus are listed in section 6 of that report; Kiro's placeholder shell is preserved at `src/ui/legacy/KiroAppShell.tsx`.
- Open blockers now: K1 dataset; video; git repository and public GitHub; static deployment; confirmation of publishing rights for the `Screen App/` images.
