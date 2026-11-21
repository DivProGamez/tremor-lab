/**
 * ESLint 9 flat config (Opus, 2026-11-21). ESLint 9 no longer reads Kiro's
 * .eslintrc.json (kept for the record), so `npm run lint` could not run.
 * This file carries Kiro's rules over and adds the planned "no synthesized
 * input" rule for engine/ and dom/ (ARCHITECTURE.md, Security boundaries).
 */
import tsParser from '@typescript-eslint/parser'
import tsPlugin from '@typescript-eslint/eslint-plugin'

const NO_INPUT_SYNTHESIS = [
  { selector: "CallExpression[callee.property.name='click']", message: 'No .click() in engine/dom: the simulation is geometric only.' },
  { selector: "CallExpression[callee.property.name='dispatchEvent']", message: 'No dispatchEvent in engine/dom.' },
  { selector: "NewExpression[callee.name=/^(MouseEvent|PointerEvent|TouchEvent|KeyboardEvent|Event|CustomEvent)$/]", message: 'No synthetic events in engine/dom.' },
]

export default [
  { ignores: ['dist/**', 'node_modules/**', 'test-results/**', 'playwright-report/**', 'src/ui/legacy/**'] },
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parser: tsParser, parserOptions: { ecmaVersion: 2022, sourceType: 'module', ecmaFeatures: { jsx: true } } },
    plugins: { '@typescript-eslint': tsPlugin },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/no-explicit-any': 'warn',
    },
  },
  {
    files: ['src/engine/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'Engine must be DOM-free.' },
        { name: 'document', message: 'Engine must be DOM-free.' },
        { name: 'navigator', message: 'Engine must be DOM-free.' },
      ],
      'no-restricted-syntax': [
        'error',
        { selector: "CallExpression[callee.object.name='Math'][callee.property.name='random']", message: 'Math.random() is forbidden in engine code. Use the seeded RNG.' },
        ...NO_INPUT_SYNTHESIS,
      ],
    },
  },
  { files: ['src/dom/**/*.ts'], rules: { 'no-restricted-syntax': ['error', ...NO_INPUT_SYNTHESIS] } },
]
