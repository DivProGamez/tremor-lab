import { defineConfig } from 'vitest/config'
import { resolve } from 'path'

export default defineConfig({
  resolve: {
    alias: {
      '@engine': resolve(__dirname, 'src/engine'),
      '@dom': resolve(__dirname, 'src/dom'),
      '@ui': resolve(__dirname, 'src/ui'),
    },
  },
  test: {
    projects: [
      {
        // Engine tests: pure Node environment, no DOM globals
        test: {
          name: 'engine',
          include: [
            'src/engine/**/*.test.ts',
            'tools/ingest/**/*.test.ts',
            'tests/engine/**/*.test.ts',
          ],
          environment: 'node',
        },
      },
      {
        // UI tests: jsdom environment
        test: {
          name: 'ui',
          include: ['src/ui/**/*.test.tsx'],
          environment: 'jsdom',
        },
      },
    ],
  },
})
