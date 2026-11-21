# Demo video handoff (under 3 minutes)

Prepared by Opus, 2026-11-21. Follows the storyboard in `planning/PROJECT-VISION.md`, adapted to the actual gate outcome: **CONDITIONAL GO with a logged deviation** (stimulation-level coding inferred). Numbers come from recorded touch offsets of 24 adults *without* a tremor condition under induced tremor. Never say they predict anything for people with a tremor condition, and never say “checked on held-out participants”.

## Setup (before recording)

1. `npm ci && npm run build && npm run preview` → open `http://localhost:4173/` in Chrome, 1920 × 1080, browser zoom 100 %.
2. Settings → Lab preferences: keep **Show start-up screen** on for the first take. Settings → Local data → *Delete all local data* so the session list starts empty (S-0001 will be the demo run).
3. Defaults (already shipped): layout *Delete-account action sheet*, model *Dataset (M1)*, stimulation **strong (23 mA)**, seed **20261204**, **2,000** trials. These reproduce the same numbers on every machine and engine (see `docs/kill-test-report.md`, K2).
4. Have `.kiro/` (specs, steering, hooks) and `docs/kill-test-report.md` open in an editor tab for the last beat.

## Script and timings

| Time | On screen | Narration (honest wording) |
|---|---|---|
| 0:00–0:12 | Splash: real start-up steps tick (Philox and SHA-256 self-tests, geometry, “K1 blocked”). | “Tremor Lab checks its own random-number and hashing engine against published test vectors before it shows anything.” |
| 0:12–0:25 | Experiment workspace: the *Delete account?* sheet, Delete stacked 8 px above Cancel. Hover the controls list: 280 × 44 px, SC 2.5.8 geometry met. | “A size checker says these buttons are fine. The question is how often an aimed touch on Cancel lands on Delete.” |
| 0:25–0:50 | Press **Run experiment**. Endpoints accumulate in trial order. Headline appears. | Read the headline exactly as displayed: “Of N attempts aimed at Cancel, k were classified as activating Delete account (x %, interval a–b) under the selected exploratory what-if spread (σ = 16 px).” Then: “These endpoints are resampled from recorded taps of 24 adults under electrically induced tremor. Which code is which stimulation level isn’t documented, so that mapping is inferred — and the app says so next to every number.” |
| 0:50–1:10 | Click **Assumptions (7)** → evidence drawer. Point at “CONDITIONAL GO, with a logged deviation”, A1–A7, and the K6 coverage note. | “Every assumption is listed. The interval comes from resampling the 24 people — and on held-out people it was too narrow, so we say that too.” |
| 1:10–1:50 | **Propose a repair** → Repair page. Candidates appear with CSS diffs. Apply the top one (e.g. *Increase button gap to 24px*). Before/after specimens, paired difference card. | “Only allow-listed CSS — gap, size, padding, order. The same seed and the same trial indices run again on the patched layout, so the difference is paired.” Read the summary verdict as shown; if it says “No reliable change at this trial count”, say exactly that. |
| 1:50–2:10 | **Roll back** → “rollback verified” with matching hashes. **Export evidence** → Evidence page → *Choose evidence file* → “Replay hash matches”. | “Rolling back restores the measured geometry hash. The exported file replays to the same SHA-256 result hash.” |
| 2:10–2:50 | Editor: `.kiro/specs/01-scientific-kill-test/`, `.kiro/steering/science-claims.md`, `.kiro/hooks/`, a property test; then `docs/kill-test-report.md` gate line. | “Kiro built the deterministic core from specs, with steering that bans overclaiming and hooks that run tests and a claims check. The kill test decides what the app may say: here, CONDITIONAL GO — useful, exploratory, and not yet shown to hold for new people.” |

## Lines to avoid

Anything implying prediction for real people, clinical relevance, WCAG conformance, data-derived tremor levels, model checking against held-out people, or a safety verdict. Do not show the reference mockups as if they were the app.

## Rehearsal record

Two scripted rehearsals of the full flow were executed by Playwright in Chromium, Firefox and WebKit (`tests/playwright/flow.spec.ts`, log in `docs/evidence/`). A human voice-over rehearsal has **not** been recorded; timings above are planned, not measured on a recording.

## Recording checklist

- [ ] 1920 × 1080, 100 % zoom, notifications off, cursor highlighting on.
- [ ] Local data cleared; defaults unchanged (seed 20261204, σ 16 px, 2,000 trials).
- [ ] Headline read verbatim from the screen.
- [ ] Assumptions drawer shown for at least 5 s.
- [ ] Rollback hash match and replay hash match both visible.
- [ ] Final card: “Exploratory · what-if · not clinical · not a compliance check · dataset CC BY 4.0 (not used in this build)”.
- [ ] Video < 3:00; upload to YouTube; link in README and Devpost.
