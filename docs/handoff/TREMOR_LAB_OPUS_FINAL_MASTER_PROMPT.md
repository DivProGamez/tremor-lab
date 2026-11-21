# TREMOR LAB — CLAUDE OPUS FINAL IMPLEMENTATION MASTER PROMPT

You are **Claude Opus**, continuing my EXISTING **Tremor Lab** project for **Kiroween 2026 — Frankenstein category**.

**Windows workspace:** `C:\Users\WorkFire\Desktop\Kiro Projects Ai\Tremor Lab`

**APPROVED VISUAL REFERENCES:** `C:\Users\WorkFire\Desktop\Kiro Projects Ai\Tremor Lab\Screen App`

**MISSION:** Finish the complete, professionally designed, scientifically honest, genuinely functional application, preserving Fable's planning and Kiro's authentic implementation. **Do the implementation, testing, debugging, evidence collection, documentation and handoff; do not stop after another plan.** Work in the existing workspace; do not create a separate replacement project.

## 1 — Read the real project BEFORE editing

Inspect the actual workspace, including `planning/`, `docs/`, `.kiro/`, `src/`, `tools/`, `tests/`, `data/`, `Screen App/`, `package.json`, TS/Vite/Vitest/Playwright configs, `index.html`, all Kiro reports and any git state.

Read in priority order:
- `planning/PROJECT-VISION.md`
- `planning/ARCHITECTURE.md`
- `planning/KILL-TEST.md`
- `planning/RISKS-AND-TESTS.md`
- `planning/SCIENCE-AND-PRIOR-ART.md`
- `planning/UX-DESIGN.md`
- `planning/KIRO-HANDOFF.md`
- `docs/BUILD_LOG.md` and Kiro's actual handoff/report/status files if present.

The planning documents define the scientific scope, acceptance gates, safety boundaries and claims. The eight PNGs in `Screen App/` define the approved **visual identity and screen composition**. Where the mockups conflict with scientifically correct behaviour or the original plan, keep the *visual quality, palette and layout language* but implement truthful content from the documents and actual engine. Record each necessary deviation in `docs/design/SCREEN-MAPPING.md`.

Kiro's on-screen handoff previously reported 115 passing tests across 10 test files and a DOM-free RNG/geometry/classification/M0/statistics foundation, plus Kiro specs, steering and hooks. **Treat this only as a claim to verify**: rerun tests and audit production coverage. The visible report marks K1 BLOCKED because `data/raw/phone_data.zip` was absent. Do not pretend K1 has passed.

**Preservation / attribution:** preserve authentic `.kiro/` specs, steering, hooks, tests, logs and genuine build history. Preserve Fable planning unaltered. Do not remove original work merely because it is incomplete; document any necessary edits and preserve meaningful evidence. Append Opus work under your own attribution, never label it Kiro-authored. Keep project licensing/attribution honest and do not fabricate competition development evidence.

## 2 — The exact 8 SCREEN APP references (open EVERY image)

Use visual recognition in addition to filenames; Windows filenames are dated `ChatGPT Image Nov 21, 2026, 10_07_XX AM-N.png`. Match by suffix/content, **not accidental Windows listing order**:

1. `...AM-1.png`: **SPLASH / LOADING** — centered fingerprint/touch-ripple + small waveform logo; large `Tremor Lab` wordmark, white “Tremor” and glowing cyan “Lab”; subtitle `Touch error simulation and layout safety analysis`; scientific waves, fine perspective measurement grid, small colored endpoint particles, upper-right finger approaching magenta target; restrained startup progress bar with real startup steps; lower Risk Scan / Repair Suggestions / Confidence Metrics feature panels.
2. `...AM-2.png`: **WORKSPACE / MAIN MENU** — fixed left navigation, top global bar, hero `Choose a workspace`, 4×2 grid of visually distinct feature cards (Experiments, Layouts & Scans, Repairs, Analysis, Sessions, Protocols, Participants, Settings), each with a unique luminous line/3D icon, gradient, short descriptive copy and arrow.
3. `...AM-3.png`: **HOME / DASHBOARD** — same shell, strong Tremor Lab hero with wave/fingertip visual; 4 primary action cards (New Experiment, Risk Scan, Repair Suggestions, Compare Before/After); lower compact cards for model/condition controls, actual experiment visualizations, recent run history, evidence/uncertainty and assumptions. Replace all illustrative run counts, “participant” totals, confidence scores and risk gauges with real session-derived data or clearly empty state.
4. `...AM-4.png`: **EXPERIMENT WORKSPACE** — full landscape scientific instrument. Left Protocol Setup and Experiment Parameters rail; central largest Experiment Bench with real rendered specimen, measured boundaries, sample endpoints, overlay mode segmented controls (Targets / Endpoint Dots / Density / Confusion); right Results Readout with computed hit/wrong-target/miss rates, consequences, matrix, BOTH uncertainty intervals, provenance/assumption flags; bottom Run / Pause-or-Cancel / Export / Compare actions. The bench must be the star.
5. `...AM-5.png`: **RISK SCAN RESULTS** — analytical page with an actual specimen (e.g. Confirm/Cancel/Delete dialog), highlighted danger neighbours in coral, layout geometry, calculated wrong-neighbour confusion table, real endpoints/heatmap, target-by-target findings, intervals, supported-range badges, geometry-only WCAG comparison, and an explicit assumptions/evidence drawer. Visual scan banner must truthfully say experimental estimate, NOT “safety certified”.
6. `...AM-6.png`: **REPAIR COMPARISON** — paired Before / After specimen views, identical seed and trial indices, overlaid endpoint dots and nearest-neighbour confusion, clear actual computed paired difference with interval, compact size/gap geometry diffs, CSS diff and three or fewer allow-listed candidate repair cards. Prominent `Apply in preview`, `Roll back`, `Copy CSS`, `Export Evidence`. If the difference interval crosses zero, display `No reliable change at this trial count` instead of a green success claim.
7. `...AM-7.png`: **SESSIONS / PROTOCOL HISTORY** — searchable/sortable sessions table, real dates and seeds, valid model IDs and status, per-session actions (open/replay/export/delete with confirmation), protocol snapshots/details, a compact *real* trend plot if data exists; empty state until sessions exist. Any “Participants” concept must be evidence data/virtual participants from a verified dataset if implemented, not invented user profiles or real clinical participants.
8. `...AM-8.png`: **SETTINGS / LAB PREFERENCES** — consistent shell and polished panels for appearance, theme/accent preference, accessible motion/contrast/focus controls, simulation defaults, experiment/export/replay preferences, scientific assumptions, data retention/local storage and reset; every control functional, saved and reflected in application behaviour. Remove fictitious cloud accounts, crash telemetry, “AES-256” and unsupported encryption labels.

Read the full 1672×941-ish references at high zoom; record the actual matching file paths, approximate pixel coordinates, spacing, hierarchy, typography, visual assets and visual differences in `docs/design/SCREEN-MAPPING.md`. Make 8 implemented screens or equivalent real navigation destinations, each separately navigable, using shared React components.

## 3 — Visual direction: premium NEON SCIENTIFIC INSTRUMENT

**DO NOT** replace the approved images with plain white enterprise tables, unrelated light pastels, a generic admin dashboard, horror art, or a stock chart template. Preserve the distinctive futuristic tactile-precision aesthetic.

**Primary visual language**: near-black graphite / midnight-teal lab surfaces; subtle deep-blue-violet underlighting; luminous phosphor teal/cyan for interaction; electric blue for information; violet for secondary analysis; coral/orange for wrong-target or destructive consequences; neutral silver/grey for misses and muted text. Fine hairline borders and dim glass panels with controlled glows. Fine technical measurement grid, radial touch rings, micro particle endpoints and waveform lines. Use the saturated palette with *discipline*: the central instrument/readout must remain legible. Never turn every panel into glowing decoration.

Start with provisional implementation tokens and sample actual references to refine:
- `--bg: #061321`; `--bg-deep: #04111d`; `--surface: #0c1d30`; `--surface-raised: #12263d`
- `--stroke: #264863`; `--text: #f2f8ff`; `--text-secondary: #abc1d2`; `--text-muted: #91a6bb`
- `--accent: #16e0dd`; `--cyan: #29d9f7`; `--blue: #258de8`; `--violet: #a36cff`
- `--wrong: #ff9060`; `--danger: #ff7188`; `--success: #49e6b7`; `--miss: #9ca9b9`
- use gradients only as contained accents; exact values should be adjusted against the PNGs, not treated as authoritative screenshots' measured colors.

**Logo & typography:** recreate a scalable, sharp **Tremor Lab** brand mark: concentric fingertip/touch rings, line-drawn index finger and short scientific waveform. Wordmark `Tremor` in near-white and `Lab` in bright cyan; preserve consistent proportions on splash/sidebar/top. Create original SVG/vector asset or CSS/SVG composition; do NOT paste a screenshot crop as an interactive component. Locally bundle a professional legible UI sans (Inter/Manrope or suitable open-license equivalent), plus JetBrains Mono/IBM Plex Mono for seeds, rates, ranges, hashes and intervals. Do not rely on a CDN.

**Geometry and finish:** 16:9 landscape-first 1920×1080 and 1280×720, verify 1440×900 and tablet/mobile. Sidebar roughly 220–260 px desktop; topbar roughly 60–72 px; compact 8 px spacing rhythm, panel radii about 12–18 px, hairline 1 px strokes, high-quality focus rings. Preserve the reference's information density at full HD without clipped labels. The bench gets priority, charts stay crisp in CSS pixels. Avoid large empty gaps, microtype, overlapping cards, or horizontal overflow. On narrow screens stack Bench → Run → Readout → Protocol, as Fable specified.

**Navigation shell:** left brand sidebar with Home, Experiments, Layouts & Scans, Repairs, Analysis, Sessions, Protocols, and Settings. Add Participants only if the real verified data/protocol functionality justifies it; otherwise make that route an evidence/source study panel or omit it with a documented mapping. Active item highlighted teal; consistent icons (Lucide React or equivalent), small section dividers, keyboard focus. Top search must actually search supported sessions/layouts/protocols (or explain that a scope is unavailable); top status must accurately say `Local laboratory / Ready / Model unavailable`, not pretend cloud connectivity or live participants. No fictional Dr. Kim account or notification service. User-facing app works fully locally.

**Components:** AppShell, Sidebar, Topbar, BrandLockup, Logo, ScientificHero, GlassCard, FeatureCard, SpecimenBench, EndpointOverlayCanvas, OverlayToggle, ProtocolControls, ExperimentForm, SegmentedTabs, ScientificStat, ConfusionMatrix, ConfidenceInterval, DensityMap, GeometryBadge, RangeWarning, EvidenceDrawer, RiskPairRow, CssDiff, RepairCandidate, BeforeAfterPanel, SessionTable, ProtocolDetails, EmptyState, ErrorState, ConfirmationDialog, ExportPanel, SettingsPanel, Toast, Tooltip, Skeleton, AccessibleDataTable.

**Visual effects:** sparingly animate touch ripple and computed endpoint emergence after a run; glow only interactive focus/selected cards, animate real progress, subtle wave/grid in hero, moderate vignette. Use CSS transforms/opacity and Canvas 2D for results, not CPU-heavy animation of thousands of DOM nodes. Respect `prefers-reduced-motion`; support keyboard, color-blind-safe outcomes differentiated by symbols (hit=circle/cyan, wrong=cross/orange, miss=ring/gray), descriptive text and table equivalents. Every chart must be backed by a real engine output; decorative particles must never be presented as measured endpoint dots.

**ABSOLUTE SCIENTIFIC VISUAL RULES:** Fable's `UX-DESIGN.md` explicitly bans standalone “risk gauges”, composite safety/risk scores, pulsing alerts, fake confidence, decorative charts and numbers without uncertainty. The approved PNGs contain such *illustrative* content. KEEP their exquisite panel style, grid, glow, sidebars and general composition, but REPLACE fake risk dial/gauge with **per-target wrong-activation probability + confidence interval + plain-language consequence** and a real matrix. Do not print `7.4%`, `0.94 confidence`, `12 participants`, `3 active sessions`, or synthetic timestamps as if factual. No `PASS safety threshold` unless it is an explicitly user-selected exploratory rule, NEVER compliance. Do not conflate visual polish with scientific evidence.

## 4 — Complete K1 scientific-data gate FIRST

Check whether `data/raw/phone_data.zip` actually exists. The original research data record documented in the planning is DOI `10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679` (University of Strathclyde, CC BY 4.0). Fable did NOT inspect its contents. On-screen Kiro report indicated K1 BLOCKED.

- If the archive exists: hash it, inventory it, decode the actual participant/trial TSV schema and stimulation conditions, validate the published trial count and recompute the documented checks of K1. Implement the production ingest pipeline to produce calibration with citation/source checksum. Never fabricate missing per-trial data or conditional levels. Keep raw personal/research data out of Git; follow the source licence and privacy terms.
- If it is unavailable: clearly mark `K1 BLOCKED`, complete architecture that can receive genuine data later, and implement the **explicit what-if spread explorer** fallback authorized in `KILL-TEST.md`. Call it exploratory synthetic geometry sensitivity, not dataset-calibrated induced tremor; do not expose unsupported empirical model choices. Do not claim M1 validated or K5–K7 passing. Do not stop the whole UI build unnecessarily, but do not promote the scientific product to GO without its gate.
- On obtaining real data later: build M1 empirical resampling; handle measured width conversion, level 0/15/19/23mA only if confirmed from data, participant hold-out and all scientific assumptions A1–A7. M0 is the known zero-noise test reference. M2 is optional and should not consume effort ahead of evidence.

## 5 — Finish the ACTUAL product specified by Fable

Build the fully working browser-only touch-error **estimation** lab, using the existing strict TypeScript / React / Vite / Vitest / fast-check / Playwright stack. Pure `engine` must not import DOM; `dom` reads/patches real rendered specimen; `ui` presents the results.

Implement/finalize:
1. `engine/rng`: counter-keyed deterministic random streams and cross-browser stable draw math.
2. `engine/geometry` and `classify`: rect/rounded/circle hit regions, half-open edges, z-order, occlusion, transformations, scroll and browser zoom; single hit/wrong-target/miss classification.
3. `engine/model`: honest M0/M1 interfaces, supported-range metadata and verified calibration loading.
4. `engine/experiment`: seed + intent mix + actual model + specimen DOM geometry → real per-trial endpoints, outcomes and hashes.
5. `engine/stats`: per-target and pairwise rates, confusion matrix, Wilson MC intervals and participant-bootstrap model uncertainty if actual participant data exists. Keep these separate and lead with participant uncertainty if available.
6. `engine/wcag`: explicitly labelled **SC 2.5.8 geometry only, NOT WCAG compliance**.
7. `dom/extract`, `dom/hittest`, `dom/patch`: read real rendered elements and never trigger them; snapshot hashes, oracle comparison, scoped reversible allow-listed CSS changes.
8. `engine/repair`: deterministic small-grid minimal repair candidates drawn only from `gap`, `margin`, `padding`, `min-width`, `min-height`, `width`, `height`, `flex-direction`, `order`; show copyable CSS diffs and justified evidence, no arbitrary redesign.
9. three inert specimens: Delete-account/Cancel dialog first, icon toolbar, list row with trailing Delete. Give each a real DOM geometry and measured overlay; no destructive side effects.
10. experimental flow: select specimen/model/condition/seed/trials/intent → run → endpoint overlay → wrong-neighbour matrix → explain assumptions → propose patch → apply preview → rerun EXACT SAME seed and trial indices → paired absolute/delta intervals → rollback restoring baseline hash → export/reimport/replay verifying result hash.

Avoid unsupported whole-web-site scanning, extension/bookmarklet, desktop mouse, clinical diagnosis, WCAG certification, runtime LLM, accounts, telemetry or cloud. Never generate `.click()`, `dispatchEvent()`, synthetic pointer/touch/click events against specimen controls; the simulation is geometric only. Apply strict CSP and local assets.

## 6 — Exact UI behaviour, not a static mockup

Every visible button, chip, search box, sidebar link, modal, slider, switch, menu and table action must have a truthful functional destination or be explicitly disabled with a reason. Provide states for `not run`, `loading`, `running`, `paused/cancelled`, `completed`, `invalid config`, `missing calibration`, `extrapolated target`, `occluded target`, `no controls found`, `unsupported geometry`, `interval too wide`, `patch has no effect`, `patch changes control set`, `replay mismatch` and `import/export errors`.

Initial load must show the real Delete-account/Cancel specimen, seeded strong condition and a clear `Run experiment` call to action; NO fabricated results before execution, no blocking welcome modal. The primary finding after running should be phrased as: `Of N attempts aimed at Cancel, k were classified as activating Delete account (x%, interval a–b) under the selected exploratory model.` Only use such wording with actual computed counts. Include assumptions and supported-range chip directly beside each number.

Save legitimate local preferences and user-created session snapshots where required. Session history is local, persisted and searchable; no fictional cloud syncing or enrolment system. If the dataset is absent, disabled empirical modes must say why, while safe exploratory alternatives remain usable. Respect a user-controlled reset/export/delete flow.

## 7 — Kill Test K1–K8: NEVER manufacture PASS

Follow `planning/KILL-TEST.md` verbatim for acceptance and gate decisions:
- K1 ingestion/schema/conditions, geometry recomputation and level checks.
- K2 deterministic hashes/prefix in Node, Chromium, Firefox and WebKit (run actual engines; never substitute one browser for three).
- K3 geometry/classification invariants and DOM oracle.
- K4 controlled-layout sweeps with invariants distinct from statistical expectations.
- K5 in-sample data consistency only, clearly not independent validation.
- K6 6-fold participant-held-out empirical comparison B0/B1, leave-one-width-out and interval coverage IF REAL DATA EXISTS.
- K7 at least three geometry-passing layout pairs with differing wrong-target estimates and non-overlapping **participant-bootstrap** 95% intervals IF REAL DATA EXISTS; label assumptions and never call model validated for crowded layouts.
- K8 common-random-numbers paired comparison, zero delta for identical layouts, A/A expectation and genuine paired intervals.

Use the *pre-registered* GO / CONDITIONAL GO / NO-GO thresholds. Never weaken gates after inspecting results without documenting it as exploratory deviation. If NO-GO, follow the stated smaller what-if MVP or stop if the conceptual invariants fail; do not claim a full empirical lab exists.

Run genuine unit/property and Playwright tests, real rendered specimen geometry vs `elementsFromPoint`, cross-browser determinism where browsers are installed, zero-generated-events check, keyboard-only flow, AA readability, 200% zoom, reduced motion, screenshot visual comparison and full export/replay. Do not call test counts proof unless raw logs, commands and artifacts are saved. Do not claim real clinical validation, actual participants, hardware touch tests or cross-browser tests without performing them.

## 8 — Documentation, real screenshots, and design fidelity audit

Create/update:
- `docs/OPUS-IMPLEMENTATION-REPORT.md` — exact changes, rationale, preserved Kiro/Fable artifacts, failures corrected.
- `docs/kill-test-report.md` plus reproducible machine-readable results — K1–K8 and justified gate verdict.
- `docs/FINAL-AUDIT.md` — functional, science, security, accessibility, visual and demo gates PASS/FAIL/BLOCKED with evidence.
- `docs/design/TREMOR-LAB-DESIGN-SYSTEM.md` — measured/refined tokens, fonts, logo construction, palette, gradients, shadows, icon family, shell dimensions, all component states, motion and responsiveness.
- `docs/design/SCREEN-MAPPING.md` — explicit mapping of each 8 original PNG reference to the real route, components, assets and differences forced by scientific truth.
- `docs/design/actual-screenshots/` — real app screenshots captured at 1920×1080, 1280×720, 1440×900 and relevant narrow viewport; not mockups.
- `docs/DEMO-VIDEO-HANDOFF.md` — camera-ready under-three-minute demo sequence, exact interactions, reproducible seed, honest narration and recording checklist.
- `README.md` and append to `docs/BUILD_LOG.md` — install/build/run, architecture, scientific caveats, CC BY 4.0 attribution, Kiro details, licensing, reproduction steps.

Use one canonical copy of the design images in `Screen App/`; do not delete them or add needlessly large generated versions. Confirm image publishing rights before making a public repo. No raw dataset with participants, no secrets, no machine-specific absolute paths or personal identifiers in public material. Honor existing `LICENSE` if legitimate, verify it rather than overwrite it. Keep `.kiro/` at the repo root.

## 9 — The judge-facing demo must PROVE the unique value

Follow the project vision's under-three-minute storyboard: 0:00 Delete/Cancel specimen, 0:15 same-seed condition run and actual Cancel→Delete confusion, 0:45 provenance + limitations, 1:10 preview a CSS change and rerun with paired interval, 1:50 rollback + export/replay hash, 2:10 authentic Kiro specs/hooks/property tests and scientific limits. Rehearse the workflow in a real browser twice and document timings. Choose truthful lines depending on empirical GO/CONDITIONAL/NO-GO. If calibration is blocked, the demo must explicitly call the output a synthetic what-if exploration, never pretend it is evidence from actual tremor participants.

## 10 — Finish, test, then stop with honest readiness

Priority order: (1) audit Kiro/foundation; (2) real data gate K1; (3) deterministic engine and scientific tests; (4) real end-to-end simulation+repair+replay; (5) 8 high-fidelity landscape screens; (6) actual screenshot comparison and functional UX; (7) cross-browser/end-to-end tests; (8) docs/deployment preparation/demo; (9) final source and claims audit.

Work directly in the existing folder until a genuinely working and professionally finished application is produced as far as the available scientific data and environment permit. **Do not stop at a plan, a set of UI mockups or 100 passing placeholder tests.** Do not silently replace Kiro's code or tests. Never claim the empirical product complete when K1 or mandatory gates are blocked.

Finish with a concise factual report: actual code/modules, what changed from Kiro, visual screens implemented, exact tests and evidence paths, dataset/K1 status, K1–K8 statuses, GO decision, local preview command, packaging/deployment blockers, authentic Kiro preservation and exact next user actions.
