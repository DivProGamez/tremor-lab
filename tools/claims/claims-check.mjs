#!/usr/bin/env node
/**
 * Claims check (Opus). Same forbidden list as Kiro's .kiro/hooks, matched on
 * WORD BOUNDARIES (Kiro's hook uses substrings, so "provenance" trips "proven").
 * Scans README.md, docs/ (Markdown) and src/ui (TSX copy). Exit 2 on any hit.
 *   node tools/claims/claims-check.mjs
 */
import fs from 'node:fs'
import path from 'node:path'

const TERMS = ['predicts', 'diagnoses', 'patients', 'Parkinson', 'WCAG compliant', 'WCAG certified', 'validated', 'confirmed', 'proven', 'risk score']
const re = new RegExp(String.raw`\b(` + TERMS.map(t => t.replace(/ /g, String.raw`\s+`)).join('|') + String.raw`)\b`, 'i')
const roots = ['README.md', 'docs', 'src/ui']
// docs/handoff holds the user's verbatim instruction prompts (not product claims).
const skip = /legacy|actual-screenshots|handoff|evidence[\/].*\.txt$|\.json$/
// Kiro's preserved session reports: kept verbatim for attribution; their wording concerns test
// invariants, not scientific claims. Reported, not failed.
const HISTORICAL = ['KILL-TEST-STATUS.md', 'KIRO-IMPLEMENTATION-REPORT.md', 'OPUS-HANDOFF.md']
const hits = []
const historical = []
function scan(p) {
  if (!fs.existsSync(p) || skip.test(p)) return
  const st = fs.statSync(p)
  if (st.isDirectory()) return fs.readdirSync(p).forEach(e => scan(path.join(p, e)))
  if (!/\.(md|tsx?|html)$/.test(p)) return
  fs.readFileSync(p, 'utf8').split('\n').forEach((line, i) => {
    const m = re.exec(line)
    if (m) (HISTORICAL.includes(path.basename(p)) ? historical : hits).push(`${p}:${i + 1}: "${m[1]}" — ${line.trim().slice(0, 140)}`)
  })
}
roots.forEach(scan)
if (historical.length) console.log(historical.length + ' term(s) in preserved Kiro reports (not failed): ' + HISTORICAL.join(', '))
if (hits.length) {
  console.log('Forbidden claim terms found:')
  hits.forEach(h => console.log('  ' + h))
  process.exit(2)
}
console.log('Claims check: no forbidden terms in README, docs/ or src/ui.')
