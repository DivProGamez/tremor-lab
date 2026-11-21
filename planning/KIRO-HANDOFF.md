# Kiro Handoff

Kiro does the implementation. These are **seeds**: Kiro writes and reviews its own `requirements.md`, `design.md` and `tasks.md` for each Full Spec. Finish and commit one spec before opening the next.

## Before Spec 1 (human, 15 minutes)

1. Download `phone_data.zip` from <https://doi.org/10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679> into `data/raw/` (git-ignored). Record its SHA-256 in the build log.
2. `git init`, add an open-source licence, confirm `/.kiro` is **not** in `.gitignore`.
3. Create the steering files below.

## Steering (keep each under one page)

| File | Inclusion | Content |
|---|---|---|
| `product.md` | always | One-paragraph vision, MVP list, excluded list |
| `tech.md` | always | Stack, layer rule (engine is DOM-free), determinism rules, no synthesized input, patch allow-list |
| `structure.md` | always | Folder layout and module names from `ARCHITECTURE.md` |
| `science-claims.md` | always | Allowed and forbidden wording, the seven assumptions, supported range, status labels |
| `testing.md` | file-match on tests | Invariant / expectation / empirical distinction; when to use fast-check |

Do not paste the planning documents into steering. Point to them.

## Hooks (shell commands where possible; they cost no agent credits)

| Trigger | Action |
|---|---|
| Save under `src/engine/**` | Run the related Vitest files only |
| Save of UI copy, README or docs | Run a claims-check script that fails on forbidden terms from `science-claims.md` |
| Manual, before each commit | Compare the README capability table with the test manifest and list anything claimed but untested |
| Manual, end of session | Agent appends a factual entry to `docs/BUILD_LOG.md` from the git diff and test output |

No MCP servers are needed. Check current Kiro documentation for exact hook trigger names.

## Spec sequence

### Spec 1 — Scientific kill test and deterministic core (days 1–2)

- **Intent:** decide GO / CONDITIONAL / NO-GO with evidence before any UI.
- **Acceptance:** ingestion report produced; K1–K8 from `KILL-TEST.md` executed; `docs/kill-test-report.md` states the gate outcome with numbers; engine runs in Node with no DOM imports; `calibration.json` committed with attribution and source hash.
- **Tests:** RNG, model, classify and stats unit tests; property tests for determinism, partition, translation invariance, isolated target, paired zero difference.
- **First task:** dataset inventory and schema validation only (K1 steps 2–6). Nothing else until its report is read.

### Spec 2 — Target geometry and hit testing (days 3–4)

- **Intent:** turn a real rendered specimen into a trustworthy layout snapshot.
- **Acceptance:** three specimens; extraction of bounds, shape, z-order, occlusion, consequence tags; snapshot hash stable across reloads; geometric classifier agreement with `elementsFromPoint` measured and reported; zero input events reach the specimen.
- **Tests:** snapshot fixtures; Playwright grid oracle; transform, scroll and zoom fixtures; no-input-events test.

### Spec 3 — Metrics and risk visualisation (days 5–6)

- **Intent:** show real results legibly, with uncertainty.
- **Acceptance:** protocol, bench and readout zones; endpoint, density and confusion views driven only by computed trials; both interval types; geometry check; range flag; assumptions drawer; table equivalents; keyboard operable.
- **Tests:** rendered numbers equal engine output; reduced-motion; accessibility scan; empty and error states.

### Spec 4 — CSS repair preview and paired verification (day 7)

- **Intent:** propose, preview, verify and undo a minimal fix.
- **Acceptance:** rule-based candidates from the allow-list; scoped apply; rollback restores baseline hash; paired comparison with common random numbers; "not paired" and "no reliable change" states; copyable CSS.
- **Tests:** allow-list enforcement; apply/rollback property test; identical layouts give zero difference; full-flow Playwright test.

### Spec 5 — Demo and delivery (days 8–9)

- **Intent:** a judge understands the value in 30 seconds and can verify it.
- **Acceptance:** first-screen experiment preloaded; evidence export and replay; README with capability table, limitations, attribution and Kiro usage write-up; deployed static build; cross-browser hash test green; video script matches what the app does.
- **Tests:** export/import replay; three-engine determinism; final claims check.

## Milestones

| Day | Exit condition |
|---|---|
| 2 | Kill-test report with a gate decision |
| 4 | Snapshot and classifier agree with the browser on all specimens |
| 6 | A seeded run is readable end to end |
| 7 | Before/after loop works with rollback |
| 9 | Deployed, recorded, submitted with buffer before 2026-12-04 14:00 Pacific |

## Credit-saving guidance

- One spec open at a time; keep task lists short and run tasks individually.
- Ask for tests first on engine modules; they are cheap and stop regressions.
- Prefer shell hooks to agent hooks.
- Run Vitest and Playwright yourself; paste only the failing output back.
- Never ask Kiro to re-read all planning documents; cite the one section needed.
- Do not regenerate working files to restyle them; request targeted edits.
- Defer M2, the density view and the print view until the core flow is green.

## STOP conditions

- K1 fails (no coordinates, levels undecodable): stop and switch to the what-if MVP before writing more engine code.
- Kill test returns NO-GO for the concept: stop the project.
- Any spec runs more than one day over: apply the cut order in `RISKS-AND-TESTS.md`.
- A test requires weakening an invariant to pass: stop and ask for review.
- Any copy needs a forbidden claim to sound convincing: rewrite the copy, not the rule.
- Day 8 arrives without a working before/after loop: ship the single-run lab with honest scope.

## Leave for Opus (independent review, logged as such)

- Audit of the kill-test statistics: split hygiene, bootstrap validity, interval choice, circularity.
- Second opinion on the gate decision and on assumptions A3, A4, A7.
- Line-by-line claims audit of UI copy, README, Devpost text and video script.
- Review of the repair search for misleading "improvements".
- Final accessibility and visual polish suggestions; Kiro applies them.

Opus reviews and advises. If Opus writes any code, record it in the build log.
