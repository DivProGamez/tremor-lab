# Opus Handoff

**From:** Kiro (Claude Sonnet via Kiro IDE), session 2026-11-21  
**To:** Claude Opus (independent implementation continuation)  
**Spec 1 status:** Foundation complete — 115/115 tests passing

---

## Architecture summary

Three-layer dependency rule: `engine` ← `dom` ← `ui`

- `src/engine/**` — pure TypeScript, no DOM, no browser globals, runs in Node
- `src/dom/**` — reads the browser (Spec 2, not yet built)
- `src/ui/**` — React components (Spec 3, only shell exists)
- `tools/ingest/**` — Node build-time tool, never imported by browser code

---

## Completed modules and their public interfaces

### `src/engine/rng/rng.ts`

```ts
interface RngStream {
  atIndex(n: number): number       // O(n) — see performance note
  nextUint32(): number
  nextFloat(): number              // [0, 1)
  nextInt(count: number): number   // [0, count)
  readonly position: number
}
function makeStream(seed: number, streamKey: string): RngStream
function captureAnswers(seed: number, streamKey: string, count: number): number[]
```

**Performance note:** `atIndex(n)` resets to seed state and iterates n steps (O(n)). For large trial counts (N > 10,000), implement a xoshiro256** jump function. The prefix property tests verify correctness of whatever implementation is used.

**Seeding:** (seed, streamKey) → 256-bit state via splitmix64 + FNV-1a key hash. Different streamKeys produce independent streams from the same seed.

---

### `src/engine/geometry/types.ts`

Key types: `Point`, `Rect`, `RoundedRect`, `Circle`, `Shape` (tagged union), `Target`, `LayoutSnapshot`, `StimulationLevel`, `ConsequenceTag`.

---

### `src/engine/geometry/containment.ts`

```ts
function containsPoint(shape: Shape, px: number, py: number): boolean
function shapeBounds(shape: Shape): Rect
```

**Edge convention:** left and top inclusive, right and bottom exclusive. Rounded corners: arc is strict < (a point exactly on the circumference is outside). This convention is documented and tested.

---

### `src/engine/geometry/snapshot.ts`

```ts
function hashSnapshot(snapshot: LayoutSnapshot): string   // djb2 — replace with SHA-256 for production
function translateSnapshot(snapshot: LayoutSnapshot, dx: number, dy: number): LayoutSnapshot
function effectiveWidth(target: Target): number           // min(w, h) — assumption A3
function isWidthSupported(target: Target): boolean        // in [34, 82] CSS px
function makeSnapshot(targets: Target[], vw?, vh?): LayoutSnapshot
const SUPPORTED_WIDTH_RANGE_CSS_PX: [34, 82]
```

**Production note:** `hashSnapshot` currently uses djb2 (8-hex-char output). Replace with SHA-256 via `SubtleCrypto` or Node `crypto` for the production result hash.

---

### `src/engine/classify/classify.ts`

```ts
type ClassifyResult =
  | { kind: 'hit'; targetId: string }
  | { kind: 'wrong-target'; targetId: string }
  | { kind: 'miss' }

function classifyEndpoint(endpoint: Point, intendedTargetId: string, snapshot: LayoutSnapshot): ClassifyResult
function classifyBatch(endpoints: Point[], intendedTargetId: string, snapshot: LayoutSnapshot): ClassifyResult[]
```

---

### `src/engine/model/interface.ts` and `m0.ts`

```ts
interface Model {
  meta: ModelMeta
  sample(input: SampleInput): Point
}
const M0: Model   // zero-noise; endpoint = aimPoint; always consumes 1 RNG value
```

**M1 stub in `m1-interface.ts`:** Types only. `loadM1()` throws with "K1 BLOCKED". Do not call until K1 passes.

---

### `src/engine/stats/stats.ts`

```ts
function wilsonInterval(k: number, n: number, confidence?: number): WilsonInterval
function buildConfusionMatrix(results: { intendedId: string; result: ClassifyResult }[]): ConfusionMatrix
function pairedComparison(intendedId, before, after, commonRandomNumbers): PairedComparison
function countsAreValid(c: TrialCounts): boolean
```

**Missing (needs implementation):**
- Participant bootstrap interval (requires calibration data with participant IDs)
- Bootstrap paired interval

---

### `tools/ingest/ingest.ts` and `schema.ts`

```ts
async function ingestDataset(archivePath: string): Promise<IngestionResult>
function validateSd1Header(headerLine: string, separator?: string): ColumnCheck[]
const SD1_COLUMNS: readonly string[]  // 24 columns
```

**K1 blocked:** `ingestDataset` returns `{ ok: false }` when archive is absent. When the archive is placed, the scaffold reads the ZIP file inventory but does not yet extract and parse the TSV — ZIP extraction code needs completing (the `listZipFiles` function reads local headers but does not decompress content).

---

## Dataset status

**K1: BLOCKED**

`data/raw/phone_data.zip` is absent. No calibration data exists. No M1 model. No empirical validation.

**To unblock K1:**
1. Download from https://doi.org/10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679
2. Place at `data/raw/phone_data.zip`
3. Run `npx tsx tools/ingest/ingest.ts data/raw/phone_data.zip`
4. Complete the ZIP extraction in `tools/ingest/ingest.ts` (use `adm-zip` or Node's `zlib`)
5. Validate schema, reconcile row count, determine Condition encoding
6. Recompute Miss agreement (≥ 99%) and per-level error rates (within ±1 pp)
7. Record SHA-256 in `docs/BUILD_LOG.md`
8. Commit `docs/ingestion-report.md`

Attribution required (CC BY 4.0):
> Dunlop, M. D. & MacKenzie, I. S. (2026). University of Strathclyde. DOI: 10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679

---

## Remaining K1–K8 tasks by gate

### K1 — Dataset (BLOCKED)
- Complete ZIP extraction in `tools/ingest/ingest.ts`
- Validate Condition encoding, row count, Miss agreement, per-level rates
- Build calibration.json with per-level, per-width offset tables
- Implement M1 resampler using `loadM1(calibration)`

### K2 — Reproducibility (PARTIAL PASS)
- Node: **PASS** — determinism, prefix, independence all green
- Browser cross-engine equality: **NOT RUN** — deferred to Spec 2 Playwright test
- Known-answer vectors for cross-session stability: committed vectors array in `rng.ts` is empty — populate after confirming algorithm stability

### K3 — Classification (PASS)
- All invariants green: partition, isolated, M0, translation, z-order, occlusion, rounded corners

### K4 — Sensible behaviour on controlled layouts (NOT RUN)
- Requires experiment runner (`engine/experiment`) — not built
- Requires M1 model — K1 blocked

### K5 — Consistency with evidence (BLOCKED — needs K1 + experiment runner)

### K6 — Held-out validation (BLOCKED — needs K1 + experiment runner)

### K7 — Information beyond WCAG geometry (NOT RUN)
- Requires WCAG geometry check (`engine/wcag`) — not built
- Requires experiment runner

### K8 — Fair paired comparison (PARTIAL PASS)
- Identical layouts → difference exactly 0: **PASS** (invariant green)
- Common random numbers implementation: **PASS** (pairedComparison function correct)
- A/A test over 200 seeds: **NOT RUN** — requires experiment runner
- Bootstrap paired interval: **NOT IMPLEMENTED**

---

## Recommended next priorities for Opus (in order)

1. **K1 — Complete ZIP extraction** in `tools/ingest/ingest.ts`. Add `adm-zip` to dependencies. Parse sd1 TSV, validate schema, determine Condition encoding, compute ingestion report.

2. **Experiment runner** — `src/engine/experiment/experiment.ts`. Config → trials → outcomes. This unblocks K4, K5, K6, K7.
   ```ts
   interface ExperimentConfig {
     seed: number; modelId: string; calibrationHash: string | null
     level: StimulationLevel; N: number; intentMix: Record<string, number>
   }
   function runExperiment(config: ExperimentConfig, snapshot: LayoutSnapshot, model: Model): Trial[]
   ```

3. **WCAG geometry check** — `src/engine/wcag/wcag.ts`. SC 2.5.8 size and spacing geometry.

4. **Replace djb2 with SHA-256** in `hashSnapshot`. Browser: SubtleCrypto (async). Tests: Node crypto (sync).

5. **Populate known-answer vectors** in `rng.ts` once algorithm is confirmed stable.

6. **DOM extraction** — `src/dom/extract.ts` (Spec 2). `getBoundingClientRect`, z-order, occlusion detection, shadow DOM traversal.

7. **Full UI** — Spec 3 as designed in `planning/UX-DESIGN.md`.

---

## Technical blockers

| Blocker | Impact | Resolution |
|---------|--------|------------|
| `data/raw/phone_data.zip` absent | K1 blocked; no M1; no calibration | Manual download |
| ZIP extraction incomplete | K1 schema check blocked | Add adm-zip |
| `atIndex(n)` is O(n) | Performance for N > 10,000 | Implement xoshiro256** jump function |
| djb2 hash not collision-resistant | Result hashes not production-grade | Replace with SubtleCrypto SHA-256 |
| Experiment runner not built | K4, K5, K6, K7 blocked | Spec 2 |

---

## Install, test, and run commands

```powershell
# Install (requires Node.js 20+)
# If PowerShell blocks npm: Set-ExecutionPolicy Bypass -Scope Process -Force
npm install

# Run all tests
npx vitest run

# Run only engine tests (fastest; for K2/K3/K8 invariants)
npx vitest run --project engine

# Type-check only
npx tsc --noEmit

# Dataset ingestion (run after placing phone_data.zip)
npx tsx tools/ingest/ingest.ts data/raw/phone_data.zip

# Dev server
npm run dev

# Production build
npm run build
```

---

## Scientific assumptions requiring independent review

All seven assumptions from `planning/SCIENCE-AND-PRIOR-ART.md` remain untested:

| ID | Assumption | Note for Opus review |
|----|------------|---------------------|
| A1 | 1 CSS px = 1 dp on study phone | Needs device comparison to verify |
| A2 | Users aim at visual centre | Measured bias from dataset may refine this |
| A3 | Scatter governed by min(w, h) | Weakest; sensitivity toggle recommended |
| A4 | Scatter unchanged by nearby controls | Weakest; clearly state as untested in Evidence drawer |
| A5 | Lift position decides activation | Dataset alternative: FingerDownX/Y |
| A6 | Intent mix chosen by user | Design choice; fine |
| A7 | Width interpolation between measured values | Testable via leave-one-width-out in K6 |

The science-claims steering file enforces that none of K5–K7 are claimed until they pass.

---

## Files changed by Kiro this session

New files (all — project was empty before this session):
- All files listed in `docs/KIRO-IMPLEMENTATION-REPORT.md`

Files NOT modified:
- `planning/` — Fable's documents; preserved exactly as written
