# Spec 01 — Design

## Layer rule

`engine` ← `dom` ← `ui`. Nothing in `src/engine/**` may import from the DOM, React, or Node built-ins that are unavailable in a browser. `tools/ingest` runs at build time under Node only.

---

## Module designs

### `src/engine/rng/`

**`rng.ts`** — public API

```ts
// A seeded, counter-based stream. Identified by (seed, streamKey).
// All draws use 32-bit integer arithmetic; no Math.random().
interface RngStream {
  // Advance to the nth position and return a uint32 (counter-mode).
  atIndex(n: number): number
  // Sequential draw; advances internal counter.
  nextUint32(): number
  // Sequential draw mapped to [0, 1). Uses uint32 / 2^32.
  nextFloat(): number
  // Sequential integer in [0, count).
  nextInt(count: number): number
}

function makeStream(seed: number, streamKey: string): RngStream
```

**Algorithm:** xoshiro256** seeded by hashing (seed, streamKey) through SipHash-1-2 or a simple multiplicative hash. The counter-mode variant advances by computing the state at position *n* directly (no iteration from 0), which gives the prefix property: trial *i* is identical regardless of N.

**Constraints:**
- No `Math.random()` anywhere in this module.
- All intermediate values must be 32-bit integers (use bitwise ops and `Math.imul`).
- Exported `knownAnswers` array: at least 10 (seed, streamKey, index, expectedUint32) tuples computed by hand and committed.

---

### `src/engine/geometry/`

**`types.ts`** — shape and layout types

```ts
type Rect = { x: number; y: number; w: number; h: number }
type RoundedRect = Rect & { r: number }   // corner radius
type Circle = { cx: number; cy: number; radius: number }
type Shape = { kind: 'rect'; rect: Rect }
           | { kind: 'rounded'; rect: RoundedRect }
           | { kind: 'circle'; circle: Circle }

type ConsequenceTag = 'safe' | 'destructive' | 'neutral' | 'unknown'

interface Target {
  id: string
  label: string
  shape: Shape
  zIndex: number        // higher = on top
  consequenceTag: ConsequenceTag
  occluded: boolean     // true → excluded from experiment
}

interface LayoutSnapshot {
  id: string            // stable hash of the target list
  targets: Target[]     // in z-order ascending (last = topmost)
  viewportWidth: number
  viewportHeight: number
  createdAt: number     // Date.now() at snapshot time
}
```

**`containment.ts`** — pure geometry

```ts
// Returns true if (px, py) is inside shape, using half-open convention:
// left and top edges included, right and bottom edges excluded.
function containsPoint(shape: Shape, px: number, py: number): boolean
```

Edge convention must be documented in a comment and consistent across all three shape kinds.

**`snapshot.ts`** — snapshot utilities

```ts
function hashSnapshot(snapshot: LayoutSnapshot): string   // SHA-256 of JSON
function translateSnapshot(snapshot: LayoutSnapshot, dx: number, dy: number): LayoutSnapshot
function effectiveWidth(target: Target): number  // min(bounds width, bounds height)
```

---

### `src/engine/classify/`

**`classify.ts`**

```ts
type ClassifyResult =
  | { kind: 'hit'; targetId: string }
  | { kind: 'wrong-target'; targetId: string }
  | { kind: 'miss' }

// Classify a single endpoint against a snapshot.
// intended: the id of the target the user was aiming at.
// Returns the classification based on z-order and containment.
function classifyEndpoint(
  endpoint: { x: number; y: number },
  intendedTargetId: string,
  snapshot: LayoutSnapshot,
): ClassifyResult
```

**Algorithm:**
1. Iterate targets in descending z-order (topmost first).
2. Skip occluded targets.
3. For the first target that contains the endpoint:
   - If its id == intendedTargetId → `hit`
   - Otherwise → `wrong-target`
4. If no target contains the endpoint → `miss`

---

### `src/engine/model/`

**`interface.ts`**

```ts
interface ModelMeta {
  id: string
  description: string
  supportedWidthRangeCssPx: [number, number]  // e.g. [34, 82]
  requiresCalibration: boolean
  calibrationHash: string | null
}

interface SampleInput {
  intendedTarget: Target
  level: StimulationLevel       // 'none' | 'light' | 'medium' | 'strong'
  aimPoint: { x: number; y: number }
  rng: RngStream
}

interface Model {
  meta: ModelMeta
  sample(input: SampleInput): { x: number; y: number }
}
```

**`m0.ts`** — Zero-noise reference model

```ts
// Endpoint equals aim point exactly. No randomness drawn.
// Use for K3 invariant tests: interior aim → always hit.
const M0: Model = { ... }
```

**M1 interface (stub only — calibration blocked):**
```ts
// Placeholder type for the empirical resampler.
// loadM1(calibration: CalibrationData): Model
// Not implemented until K1 passes and calibration.json exists.
```

---

### `src/engine/stats/`

**`stats.ts`**

```ts
interface TrialCounts {
  hits: number
  wrongTarget: number
  miss: number
  total: number      // must equal hits + wrongTarget + miss
}

interface WilsonInterval {
  lower: number
  upper: number
  pointEstimate: number
  n: number
  confidence: number
}

interface ConfusionCell {
  intendedId: string
  activatedId: string
  count: number
  rate: number
  interval: WilsonInterval
}

interface ConfusionMatrix {
  cells: ConfusionCell[]
  missRates: Record<string, WilsonInterval>  // keyed by intendedId
}

function wilsonInterval(k: number, n: number, confidence?: number): WilsonInterval
function buildConfusionMatrix(trials: Trial[], targets: Target[]): ConfusionMatrix
```

---

### `tools/ingest/`

**`ingest.ts`** — build-time only (Node)

```ts
interface IngestionReport {
  archivePath: string
  sha256: string
  fileInventory: string[]
  sd1ColumnCheck: { column: string; present: boolean }[]
  conditionValues: string[]      // raw unique values of Condition column
  rowCount: number
  rowCountMatch: boolean         // matches 14688 ± documented exclusions
  missAgreementRate: number      // fraction where our recomputed Miss matches stored
  perLevelErrorRates: Record<string, number>  // level → computed error rate
  passed: boolean
  blockers: string[]
}

type IngestionResult =
  | { ok: true; report: IngestionReport }
  | { ok: false; errors: string[] }

async function ingestDataset(archivePath: string): Promise<IngestionResult>
```

**Schema constants** — required sd1 columns are enumerated in a constant array (not hardcoded throughout); schema checks diff against this list.

---

## Test fixtures

Located in `tests/engine/fixtures/`.

- `rng-known-answers.ts`: typed array of `{ seed, streamKey, index, expectedUint32 }`.
- `geometry-fixtures.ts`: typed array of `{ shape, point, expected }` covering all shape kinds and edge cases.
- `classify-fixtures.ts`: typed array of `{ snapshot, endpoint, intended, expected }`.
- `stats-fixtures.ts`: Wilson interval reference values from a published table.

---

## File layout

```
src/engine/
  index.ts                 ← re-exports public API
  rng/
    rng.ts
    rng.test.ts
  geometry/
    types.ts
    containment.ts
    snapshot.ts
    geometry.test.ts
  classify/
    classify.ts
    classify.test.ts
  model/
    interface.ts
    m0.ts
    model.test.ts
  stats/
    stats.ts
    stats.test.ts
tools/ingest/
  ingest.ts
  ingest.test.ts
  schema.ts                ← SD1_COLUMNS constant
tests/engine/
  fixtures/
    rng-known-answers.ts
    geometry-fixtures.ts
    classify-fixtures.ts
    stats-fixtures.ts
  rng.property.test.ts
  classify.property.test.ts
  stats.property.test.ts
  paired.property.test.ts
  dom-free.test.ts
```

---

## Assumptions inherited from planning

- **A1** 1 CSS px = 1 dp on the study phone (not verified without the dataset).
- **A3** Effective width = min(w, h) of the bounding box.
- **A5** Lift position (SelectX/Y) is the activation point.
- None of A1–A7 are tested in this spec; they are stated in the evidence drawer.

---

## What this design does not contain

- Empirical model M1 (requires `calibration.json` from K1)
- Bootstrap intervals (requires participant-level data)
- Experiment runner (Spec 1 tests use classify + stats directly)
- DOM extraction
- UI components
- Repair search
