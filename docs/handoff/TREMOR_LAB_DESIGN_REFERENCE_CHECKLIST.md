# Tremor Lab — Approved Visual Reference Checklist

**Use as implementation QA alongside the main Opus prompt.** Source assets are already in the user's Windows project folder `Screen App/`; this file does not contain or replace those assets.

## The eight screens to inspect

| Reference suffix | Screen | Visual anchor | Mandatory actual functionality |
|---|---|---|---|
| `AM-1.png` | Splash | Concentric touch logo, white/cyan title, neon fingerprint/finger-wave hero, grid, startup progress, 3 cards | Actual startup states; no fake percentage |
| `AM-2.png` | Main menu | Teal active navigation, 4 × 2 vibrant feature cards, top status/search | Real navigation; disable unbuilt modules |
| `AM-3.png` | Home | Animated fingertip hero, main actions, compact evidence/session cards | Actual state, meaningful empty state, no fake participant counts |
| `AM-4.png` | Experiment workspace | Three columns: protocol, large bench, scientific readout | Real DOM specimen, seeded endpoints, classification, intervals |
| `AM-5.png` | Risk scan | Real UI specimen and coral wrong-neighbour markings, charts and matrix | True per-control rates, interval and model caveat |
| `AM-6.png` | Repair comparison | Before and after specimens, visual endpoint clouds, CSS cards | True same-seed paired comparison, CSS diff, rollback |
| `AM-7.png` | Sessions/protocols | Search/filter table, detail panel, compact trend | Real saved run data, replay/export, no imaginary 183 sessions |
| `AM-8.png` | Settings | Multi-panel glass-like switches/sliders/cards | Functional local preferences and evidence disclaimers |

## Brand and tokens

- Brand: finger touch concentric rings + short signal-wave glyph; `Tremor` bright white and `Lab` cyan, SVG or vector, consistent on splash and sidebar.
- Aesthetic: graphite laboratory, precision instrument, glowing teal/cyan/phosphor, selective violet and coral; scientific grid and fine rules. No stock horror motifs.
- Proposed theme token starting values: `#061321`, `#04111D`, `#0C1D30`, `#12263D`, `#264863`, `#F2F8FF`, `#ABC1D2`, `#16E0DD`, `#29D9F7`, `#258DE8`, `#A36CFF`, `#FF9060`, `#FF7188`, `#49E6B7`.
- Cards: subdued glass panels, subtle edge glow, crisp top header, intentional grid alignment, 12–18 px corners, 8 px spacing scale, strong contrast.
- Navigation: fixed left rail; top search and status without fictitious accounts; all icons part of one consistent licensed set.
- Type: local humanist sans UI + local mono for measured values and hashes; 200% zoom usable.
- Motion: only computed endpoints may appear as endpoint points; decorative hero particles must be distinguishable; reduced-motion supported.
- Outcome shapes: hit cyan dot, wrong orange cross, miss grey open ring; all have matching labels/tables.

## Image-versus-science conflicts that MUST be resolved honestly

The planned app explicitly prohibits a composite risk score, “confidence gauge,” unspecified threshold-pass banners, and decorative quantified dashboards. Keep the pictures' physical panel shapes and glow, but replace these elements with accurate **wrong-neighbour outcomes**, counts, percentages and separate uncertainty intervals. Hide numbers until the engine has produced them. No fake users, participants, accounts or live cloud status. Fable's K1 status requires genuine raw data before any dataset-calibrated claims. If data is absent, label the tool a synthetic **what-if** sensitivity explorer. No clinical/diagnostic or WCAG certification claims.

## Screenshot acceptance checklist

- Same brand asset, colors, card radius, typography scale, control styles, icons and grid on all eight routes.
- Desktop at 1920×1080 and 1280×720, intermediate 1440×900, compact screen with Bench-first stacking.
- Real native form controls and real accessible DOM specimen; no screenshot backgrounds as buttons.
- All visible controls active or explicitly disabled and explained.
- Empty/loading/blocked/extrapolated/error/complete/preview/rollback states.
- Risks and uncertainty expressed by text, shape and interval—not color alone.
- Actual screenshots captured from production build and compared side by side with the 8 PNGs.
- Design choices documented in `docs/design/TREMOR-LAB-DESIGN-SYSTEM.md`; route mappings in `docs/design/SCREEN-MAPPING.md`.
