// Preserved verbatim from Kiro (2026-11-21): the original placeholder shell. Not imported; superseded by src/ui/App.tsx (Opus).
/**
 * App shell — minimal placeholder zones.
 *
 * Final layout: Protocol (left) · Bench (centre) · Readout (right).
 * Comparison strip docks below after repair preview.
 * Evidence drawer accessible from persistent chip.
 *
 * This is the minimum safe shell for Opus to extend.
 * No visual polish, no chart libraries, no animations.
 * See planning/UX-DESIGN.md for the full design specification.
 */

import type { ReactNode } from 'react'

function ZonePlaceholder({ name, children }: { name: string; children?: ReactNode }) {
  return (
    <div
      style={{
        border: '1px dashed var(--color-rule)',
        borderRadius: 'var(--radius-md)',
        padding: 'var(--space-4)',
        display: 'flex',
        flexDirection: 'column',
        gap: 'var(--space-2)',
      }}
    >
      <span
        style={{
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          color: 'var(--color-rule)',
          letterSpacing: '0.1em',
          textTransform: 'uppercase',
        }}
      >
        {name}
      </span>
      {children}
    </div>
  )
}

export default function KiroAppShell() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        gap: 0,
      }}
    >
      {/* Header */}
      <header
        style={{
          borderBottom: '1px solid var(--color-rule)',
          padding: 'var(--space-3) var(--space-6)',
          display: 'flex',
          alignItems: 'baseline',
          gap: 'var(--space-4)',
        }}
      >
        <span style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, letterSpacing: '0.05em' }}>
          TREMOR LAB
        </span>
        <span
          style={{
            fontSize: 11,
            color: 'var(--color-miss)',
            fontFamily: 'var(--font-mono)',
          }}
        >
          Estimates from induced-tremor touchscreen data. Exploratory. Not a clinical or compliance tool.
        </span>
      </header>

      {/* Three-zone layout */}
      <div
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'var(--width-protocol) 1fr var(--width-readout)',
          gap: 0,
          minHeight: 0,
        }}
      >
        {/* Protocol zone */}
        <aside
          style={{
            borderRight: '1px solid var(--color-rule)',
            padding: 'var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
          }}
        >
          <ZonePlaceholder name="Protocol">
            <p style={{ margin: 0, fontSize: 12, color: 'var(--color-miss)' }}>
              Specimen picker, condition, trials, seed, intent mix, Run button.
            </p>
            <p style={{ margin: 0, fontSize: 11, color: 'var(--color-rule)' }}>
              Opus: implement from UX-DESIGN.md
            </p>
          </ZonePlaceholder>
        </aside>

        {/* Bench zone */}
        <main
          className="measurement-grid"
          style={{
            borderRight: '1px solid var(--color-rule)',
            padding: 'var(--space-6)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
            minHeight: 480,
          }}
        >
          <ZonePlaceholder name="Bench — specimen + overlay canvas">
            <p style={{ margin: 0, fontSize: 12, color: 'var(--color-miss)' }}>
              Real rendered specimen with seeded endpoint overlay.
              Scale bar in CSS px and mm.
            </p>
            <p style={{ margin: 0, fontSize: 11, color: 'var(--color-rule)' }}>
              Opus: implement from UX-DESIGN.md + Spec 2 (dom/extract)
            </p>
          </ZonePlaceholder>
        </main>

        {/* Readout zone */}
        <aside
          style={{
            padding: 'var(--space-4)',
            display: 'flex',
            flexDirection: 'column',
            gap: 'var(--space-4)',
          }}
        >
          <ZonePlaceholder name="Readout">
            <p style={{ margin: 0, fontSize: 12, color: 'var(--color-miss)' }}>
              Headline finding, confusion matrix, intervals, geometry check, range flag.
            </p>
            <p style={{ margin: 0, fontSize: 11, color: 'var(--color-rule)' }}>
              Until Run is pressed: show dashes, never placeholder numbers.
            </p>
            <p style={{ margin: 0, fontSize: 11, color: 'var(--color-rule)' }}>
              Opus: implement from UX-DESIGN.md
            </p>
          </ZonePlaceholder>

          {/* Assumptions chip — persistent */}
          <button
            style={{
              marginTop: 'auto',
              background: 'none',
              border: '1px solid var(--color-rule)',
              borderRadius: 'var(--radius-sm)',
              color: 'var(--color-miss)',
              fontFamily: 'var(--font-mono)',
              fontSize: 11,
              padding: 'var(--space-2) var(--space-3)',
              cursor: 'pointer',
              textAlign: 'left',
              minHeight: 'var(--min-touch-target)',
            }}
            aria-label="Open assumptions and evidence drawer"
          >
            Assumptions (7) · Evidence drawer
          </button>
        </aside>
      </div>

      {/* Footer */}
      <footer
        style={{
          borderTop: '1px solid var(--color-rule)',
          padding: 'var(--space-2) var(--space-6)',
          fontFamily: 'var(--font-mono)',
          fontSize: 10,
          color: 'var(--color-rule)',
          display: 'flex',
          gap: 'var(--space-6)',
        }}
      >
        <span>Dataset: Dunlop &amp; MacKenzie (2026) · CC BY 4.0 · doi:10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679</span>
        <span style={{ marginLeft: 'auto' }}>K1: BLOCKED — dataset absent</span>
      </footer>
    </div>
  )
}
