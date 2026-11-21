/**
 * SD1 column schema for the Dunlop & MacKenzie (2026) FittsTouch dataset.
 *
 * Source: FittsTouch documentation + paper description.
 * Status: DOCUMENTED (not verified against the actual file — that happens in K1).
 *
 * SensorT is an extra column added to this dataset (not in vanilla FittsTouch).
 */

export const SD1_COLUMNS = [
  'Participant',
  'Session',
  'Block',
  'Group',
  'Condition',
  'Mode',
  'Trial',
  'A',
  'W',
  'FromX',
  'FromY',
  'TargetX',
  'TargetY',
  'FingerDownX',
  'FingerDownY',
  'SelectX',
  'SelectY',
  'xDelta',
  'FingerDownUpDelta',
  'FingerDownUpTime',
  'DistanceFromTargetCenter',
  'Miss',
  'MT',
  'SensorT',
] as const

export type SD1Column = typeof SD1_COLUMNS[number]

/**
 * Published aggregate error rates per stimulation level.
 * These are from the paper (Dunlop & MacKenzie, Sensors 2026, Table 1).
 * NEVER use these as model training targets or model outputs.
 * They are only used in K1 step 6 as an ingestion sanity check.
 */
export const PUBLISHED_ERROR_RATES: Record<string, number> = {
  none: 0.039,
  light: 0.066,
  medium: 0.123,
  strong: 0.192,
}

export const PUBLISHED_ERROR_RATE_TOLERANCE_PP = 1.0 // ±1 percentage point

/**
 * Published total trial count.
 * K1 step 4 reconciles the actual row count against this.
 */
export const PUBLISHED_TRIAL_COUNT = 14688

/**
 * Required minimum Miss column agreement rate (K1 step 5).
 */
export const MIN_MISS_AGREEMENT_RATE = 0.99
