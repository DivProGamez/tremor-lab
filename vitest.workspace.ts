/**
 * Added by Opus (2026-11-21). Vitest 2.1 ignores `test.projects` in
 * vitest.config.ts (that key arrived in Vitest 3.2), so the engine/ui split
 * Kiro configured never took effect and `npm run test:engine` found no files.
 * A workspace file is the Vitest 2.1 mechanism for the same split.
 */
import { defineWorkspace } from 'vitest/config'

export default defineWorkspace([
  {
    extends: './vitest.config.ts',
    test: {
      name: 'engine',
      include: ['src/engine/**/*.test.ts', 'src/dom/**/*.test.ts', 'tools/**/*.test.ts', 'tests/engine/**/*.test.ts'],
      environment: 'node',
    },
  },
  {
    extends: './vitest.config.ts',
    test: {
      name: 'ui',
      include: ['src/ui/**/*.test.tsx', 'tests/ui/**/*.test.tsx'],
      environment: 'jsdom',
    },
  },
])
