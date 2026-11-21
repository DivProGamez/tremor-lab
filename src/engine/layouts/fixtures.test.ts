import { describe, it, expect } from 'vitest'
import { dialogPair } from './fixtures.js'
import { snapshotHash } from '../geometry/snapshotHash.js'

describe('fixture ↔ rendered specimen', () => {
  it('dialogPair(8) hashes to the snapshot the browsers measured from the real DOM', () => {
    // Value recorded by tests/playwright/determinism.spec.ts in Chromium, Firefox and WebKit
    // (docs/evidence/k2-*.json). If the specimen CSS changes, both must change together.
    expect(snapshotHash(dialogPair(8))).toBe('60de4c6f6066e6a1f955b6355135c80b20417c34c996f0227669708db0101030')
  })
})
