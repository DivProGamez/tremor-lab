# Screen mapping — approved references → implemented routes

Author: Opus (Claude Opus 5.5), 2026-11-21. Reference images live once, unmodified, in `Screen App/` (8 PNGs, ≈1672 × 941 px each, matched by suffix and by content, not by listing order). Real screenshots of the production build are in `docs/design/actual-screenshots/<viewport>/`.

Every route below is a separate, navigable destination built from shared React components (`src/ui/components`, `src/ui/bench`, `src/ui/shell`). Nothing is a screenshot background: the brand mark, hero art, cards and charts are SVG/CSS/Canvas; specimens are real DOM.

## Global shell (all references except AM-1)

| Reference element | Implementation | Deviation and reason |
|---|---|---|
| Left rail ≈ 225 px, logo lockup top, teal active item, dotted wave at bottom | `AppShell` sidebar, 240 px; `BrandLockup`; `DotWave` | Rail lists 9 destinations + “All workspaces”. “Participants” is replaced by **Evidence** (no participant data exists). |
| Top search pill “Search sessions, experiments, layouts…  ⌘K” | `SearchBox` (combobox, Ctrl/⌘ K) searching pages, layouts, saved sessions, protocols and settings | Searches only real local data. |
| Status pill “Lab Online · Touch Sim: Ready · 12 Participants · 3 Active Sessions” | `StatusStrip`: “Local laboratory · Engine: self-test passed · Calibration: loaded · inferred level coding · Mode: dataset (exploratory)” | Every chip states a fact computed at start-up. No participant or session counts were real. |
| Bell icon, avatar “Dr. Kim, Research Lead” | Theme toggle only | No accounts, no notification service exist; showing them would be fictitious. |
| Hero title with cyan second word, waveform, finger + glowing target ring (upper right) | `page-hero` + `Waveform` + `HeroArt` (original SVG: perspective grid, rings, line-drawn finger, glow motes) | The photographic hand is replaced by an original vector line drawing. Motes are decorative (aria-hidden), soft round glows in violet/magenta — never the hit/wrong/miss marker shapes. |

## AM-1 — Splash / loading → `#/splash` (`SplashPage`)

`ChatGPT Image Nov 21, 2026, 10_07_13 AM-1.png`. Centered logo (≈ x 690–1010, y 80–300), wordmark (y 310–400), subtitle (y 430), progress card (x 430–1240, y 545–660), three feature panels (y 715–840).

| Reference | Implemented | Difference forced by truth |
|---|---|---|
| “Initializing simulation engine… 72%” | Current real step name, “n / 6 steps” and a step list with ✓/⚠ | No invented percentage. Steps: fonts, Philox KAT, SHA-256 KAT, local storage, specimen geometry, calibration (⚠ K1 blocked). |
| Subtitle “Touch error simulation and layout safety analysis” | “Touch-error simulation and layout geometry analysis” | “Safety analysis” implies a certification the tool cannot give. |
| Panels: Risk Scan / Repair Suggestions / **Confidence Metrics** (gauge icon) | Wrong-neighbour scan / Repair previews / **Uncertainty intervals** (Σ icon) | Gauges and “confidence gain” are banned by `planning/UX-DESIGN.md`. |
| Auto-advance | Advances after the real steps finish (+ a documented ≈1.1 s minimum dwell, skipped under reduced motion); “Skip” always available; can be disabled in Settings | Deep links skip the splash; the self-test still runs. |

## AM-2 — Main menu → `#/workspaces` (`WorkspacesPage`)

4 × 2 feature cards (each ≈ 335 × 285 px at 1672 px width), luminous line icons, wave texture, arrow button bottom-right. Implemented with the same grid, per-card gradients (teal, violet, coral, blue / blue, violet, green, indigo), Lucide line icons at 84 px with glow, `DotWave` texture, real navigation. Card 7 “Participants — manage participant profiles, assignments and eligibility” → **Evidence — dataset status, kill-test gates, assumptions and replay**; the only “participants” are the 24 anonymised study participants as recorded offsets (virtual participants), with no profiles. Small mono counters show real values (sessions saved, protocols available, K1 status).

## AM-3 — Home → `#/home` (`HomePage`)

| Reference | Implemented |
|---|---|
| Hero + four quick chips | Same; chips describe real capabilities |
| 4 action cards (New Experiment, Risk Scan, Repair Suggestions, Compare Before/After) | Same four, routed; “Risk Scan” renamed “Layout Scan” |
| Experiment Presets (Mild/Moderate/High tremor, σ ranges, described as checked touch models) | Built-in **protocols** (what-if σ values) — loading one fills the bench. No tremor-level names: σ is not a measured level. |
| Touch Analysis (current session) with “n = 1,248”, 92.6 % etc. | **Current run**: the real headline sentence and totals of the run in this tab, or an empty state |
| Accidental-Tap Risk gauge 7.4 %, “Risk Level Moderate”, “−36 %” | Removed (banned composite gauge). The real pair rate with interval is on Current run / Scan. |
| Recent Sessions with Risk/Confidence columns | Real saved sessions: headline-pair rate + Monte Carlo interval, model, timestamp; empty state until a run completes |
| Active Protocol “Running, Participants 12/24, Elapsed” | Removed (no participants, no background protocols) |
| Confidence 0.94 ring | **Evidence status** card (K1 blocked, what-if, MC only, gate) |
| Safety Notes with fixed rules (“Keep targets ≥ 44 × 44”) | Safety notes stating the tool’s actual limits; no unsupported design rules |

## AM-4 — Experiment workspace → `#/experiment` (`ExperimentPage`)

Reference columns ≈ 400 / 790 / 440 px; bottom action dock ≈ y 830–900.

| Reference | Implemented |
|---|---|
| Protocol Setup: Protocol, Layout, Touch Model “Moderate Tremor (σ = 4–8 px)” | Layout select (4 real specimens), Model: **Dataset (M1)** with stimulation none / light / medium / strong (0 / 15 / 19 / 23 mA, inferred coding), What-if spread (presets + σ slider) or Zero-noise |
| Experiment Parameters: Seed + refresh, Target size, Spacing, Trials per target, Comparison mode | Seed (range-checked, random-seed and reset buttons), Trials, Headline pair, Intent mix (A6). Target size / spacing are **measured from the DOM**, not typed — changing them is what the Repair page does. |
| Bench: 3 × 2 icon grid, heat clouds, crosshairs, dispersion circles, dimension lines “3 × 62 px” | Real specimen (default: Delete-account action sheet) with Canvas endpoints (cyan dot / orange cross / grey ring), density, confusion arrows, crosshairs at aim points (A2), 1σ/2σ rings labelled “your what-if parameter, not results”, measured gap annotation, scale bar |
| Overlay tabs Tested Layout / Endpoint Dots / Heatmap / Crosshairs | Targets / Endpoint dots / Density / Confusion (+ σ-ring switch) |
| Live Metrics: 95.6 % hit ring, wrong 2.6 %, miss 1.8 %, Accidental-tap Risk gauge, Confidence 0.94 | Results readout: dashes until a run completes; then the required headline sentence, the headline pair rate with Wilson interval bar, hit/wrong/miss totals with k/n, confusion matrix, uncertainty policy (participant interval “unavailable”), hashes, input-event count, compute time |
| Notes (Edit) | Session notes live on the Sessions page (saved locally) |
| Run Simulation / Pause / Export ▾ / Compare ▾ | Run experiment / Pause–Resume / Cancel / Export evidence (+ CSV) / Propose a repair |

## AM-5 — Risk scan results → `#/scan` (`ScanPage`)

| Reference | Implemented |
|---|---|
| “FAILS Safety Threshold … threshold ≤ 5.0 %, observed 7.4 %” banner | **“Experimental estimate — not a safety certification”** banner with the computed headline, the number of pairs at/above *your* exploratory flag rule (Settings), and how many controls meet SC 2.5.8 geometry |
| Phone “Settings” mock with coral High/Moderate Risk callouts | Real specimen (any of the four; the phone **Settings panel** specimen reproduces this mock as live DOM) with destructive-neighbour callouts showing rate + interval |
| Accidental-Tap Probability gauge with Δ abs/rel | Wrong-activation estimate: rate, k/n, interval bar, MC vs participant interval (unavailable), user flag rule |
| Top Risky Targets with High/Moderate/Low levels | Top wrong-neighbour pairs: k/n, rate [95 % MC], consequence tag, flag badge “(your rule)”, “Repair this pair” |
| Confusion matrix with accuracy / precision / recall / F1 | Full intended × activated + Miss matrix (keyboard navigable). Classification metrics removed: there is no ground-truth label set to score. |
| Nearest-neighbour heatmap | Endpoint density, binned from the same computed endpoints |
| Confidence interval bell curve, “n = 12 participants, 3,248 touch samples” | Removed; the interval bar uses the real Wilson bounds. No participants. |
| Explanatory notes with ✓ list | Notes written from the computed run + geometry comparison table (SC 2.5.8, “geometry only”) |

## AM-6 — Repair comparison → `#/repair` (`RepairPage`)

| Reference | Implemented |
|---|---|
| Before / After panels with endpoint clouds and hotspot markers; Risk Level badges | Two **real specimen instances** (“before” untouched; “after” carries the scoped preview stylesheet) with the paired runs’ endpoints; badges show the pair rate, not a level |
| Overlay checkboxes (Endpoint cloud / Risk hotspots / Target bounds) | Segmented overlay: Endpoint cloud / Density / Confusion arrows / Target bounds |
| Risk Reduction −68.4 %, Confidence Gain +27.9 %, Target size +42.9 %, Spacing +120 % | Wrong-activation change (paired difference + 95 % paired-bootstrap interval), before → after rates with k/n, intended control size (measured), gap to neighbour (measured) |
| “Summary Recommendation … meets safety and usability targets” + Apply Repair | Computed verdict: “Fewer wrong activations… interval excludes zero” or **“No reliable change at this trial count.”**; Roll back (verifies the geometry hash), Copy CSS, Export evidence |
| Actionable suggestions (3 cards) | ≤ 3 ranked allow-listed candidates with CSS diff, geometric change and simulated paired effect; **Apply in preview**; skipped candidates listed with reasons; custom allow-listed patch editor |

## AM-7 — Sessions / protocol history → `#/sessions` (`SessionsPage`) and `#/protocols` (`ProtocolsPage`)

| Reference | Implemented |
|---|---|
| 4 tab cards (All Sessions, All Protocols, Linked View, Export & Reports) | All sessions / All protocols / Import & replay / Export all |
| Filters: date, participant, protocol, touch model, risk, status, Reset | Date, layout, model, status, Reset (no participant filter: there are none) |
| Table of 183 sessions (S-0427…) with Risk, Confidence | Only sessions this browser actually saved (S-0001…), empty state before; columns: id, layout, model, seed, headline pair rate [MC], date, status (completed / replay verified / replay mismatch); actions Open / Replay / Export / Delete (confirmation) |
| Protocol Details panel | Session details (config snapshot, hashes, notes editor) and a separate Protocols page with details, load, duplicate, rename, delete, export |
| Session trend (30 days), Participant Summary donut, Recent Protocol Performance | Headline-pair trend over real saved sessions with interval band (needs ≥ 2; labelled as a log of differing configurations); Storage summary (real counts and bytes). Participant summary removed. |

## AM-8 — Settings → `#/settings` (`SettingsPage`)

Same 4 × 2 card grid and bottom save bar. Every control edits a draft applied by **Save changes** and persisted in localStorage.

| Reference card | Implemented | Removed / changed |
|---|---|---|
| Appearance (scale, font size, density, animations, advanced metrics) | Interface scale 80–120 %, density, open tables by default | Font size merged into scale; animation toggle moved to Accessibility → Motion |
| Theme mode + accent + preview | Light / Dark / System, 5 accents, live preview | — |
| Simulation defaults (tremor model, variability, frequency, amplitude, noise) | Default layout, default what-if σ, trials, seed, seed policy | Frequency/amplitude/“1/f process” describe a model that does not exist here |
| Model assumptions (temporally correlated 1/f…) | The real assumptions A1–A7 | Reference text described an unimplemented model |
| Safety disclaimers | Disclaimers card | Reworded to the actual scope |
| Accessibility | High contrast, motion (system/reduce/full), larger targets, focus outline style | “Screen reader support” / “Keyboard navigation” toggles removed: both are always on |
| Data export | CSV endpoint toggle, export all sessions | “Anonymize participant data” removed (no participant data) |
| Privacy (usage analytics, crash reports, cloud sync, AES-256) | **Local data**: retention, auto-save, storage used, delete sessions / delete all (each asks first) | No analytics, crash reports, cloud or encryption exist; the card says so explicitly |
| Lab preferences | Start screen, show start-up screen, exploratory flag rule %, repair target % | Labelled as the user’s own rules, not standards |

## Additional destinations (no reference image)

- `#/analysis` — spread and gap sweeps (real engine reruns, SVG charts with Monte Carlo bands, table equivalents) and the K7 what-if battery from `docs/kill-test-results.json`.
- `#/evidence` — replaces “Participants”: K1 status and ingestion command, kill-test table, assumptions, import & replay, DOM hit-test oracle on a live specimen.
