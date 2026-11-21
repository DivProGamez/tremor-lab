# Tremor Lab design system

Author: Opus, 2026-11-21. Source of truth: `src/ui/styles/theme.css`, `components.css`, `pages.css`, `src/ui/brand/Brand.tsx`. Visual direction from the eight approved references in `Screen App/`; scientific display rules from `planning/UX-DESIGN.md`.

## Direction

Neon scientific instrument: graphite/midnight-teal surfaces, dim glass panels with a hairline top highlight, a faint 24 px measurement grid, phosphor teal for interaction, cyan for data, violet for secondary analysis and model parameters, coral/orange for wrong-target and destructive consequences, silver-grey for misses. Glow is reserved for the brand, selected navigation, primary actions and focus. Data areas stay calm and legible.

## Tokens (dark, default)

| Token | Value | Use |
|---|---|---|
| `--bg` / `--bg-deep` | `#061321` / `#04111d` | page background gradient |
| `--surface` / `--surface-raised` / `--surface-sunken` | `#0c1d30` / `#12263d` / `#08182a` | panels, popovers, inputs |
| `--stroke` / `--stroke-soft` | `#264863` / `rgba(38,72,99,.55)` | 1 px hairlines |
| `--text` / `--text-2` / `--text-muted` | `#f2f8ff` / `#abc1d2` / `#91a6bb` | type ramp (all ≥ 4.5:1 on `--surface`) |
| `--accent` | `#16e0dd` (selectable: cyan `#29d9f7`, blue `#4aa6ff`, violet `#b48bff`, green `#49e6b7`) | interaction |
| `--cyan` `--blue` `--violet` `--magenta` | `#29d9f7` `#258de8` `#a36cff` `#ff4fd8` | information, analysis, decorative glow |
| `--hit` / `--wrong` / `--miss` | `#29d9f7` / `#ff9060` / `#9ca9b9` | outcome encoding (fixed, never themed away) |
| `--danger` / `--success` | `#ff7188` / `#49e6b7` | destructive / reduced |
| Glass | `linear-gradient(180deg, rgba(20,42,66,.82), rgba(9,25,42,.78))`, edge `rgba(56,108,146,.42)` | `.card` |
| Shadow | `0 18px 40px rgba(0,0,0,.38)` + inset top highlight | cards |

Light theme, high-contrast and accent variants are attribute overrides on `:root` (`data-theme`, `data-contrast`, `data-accent`), set from Settings. Light theme darkens accent/outcome colours for AA contrast on white.

## Typography

- UI: **Manrope Variable** (OFL-1.1), self-hosted via `@fontsource-variable/manrope`. Headings 750–800 weight, −0.02 em tracking; hero titles `clamp(1.9rem, …, 2.75rem)`.
- Numbers, seeds, hashes, intervals: **JetBrains Mono** 400/600 (OFL-1.1), `font-variant-numeric: tabular-nums`.
- No CDN; Vite emits font files (`assetsInlineLimit: 0` so the CSP `font-src 'self'` covers them).

## Logo construction (`LogoMark`, `Wordmark`)

Original vector, 96 × 78 viewBox: three concentric touch arcs open at the bottom (radii 26/18/10, stroke 3.4), a line-drawn index finger and curled knuckles (stroke 3.2), and a short ECG-style signal wave to the right (stroke 3). Stroke gradient `#2ff5ec → #29d9f7 → #a36cff` with a 1.6 px Gaussian glow. Wordmark: “Tremor” near-white, “Lab” in `--accent` with a soft cyan text glow, weight 800, −0.03 em. Lockup stacks mark over wordmark in the sidebar and splash; `favicon.svg` reuses the mark. On the splash the arcs pulse (disabled under reduced motion).

## Shell and spacing

Sidebar 240 px (76 px icon rail below 1100 px; horizontal bar below 760 px). Topbar 64 px, sticky, blurred. Page padding 20/28 px. Spacing scale 4-8-12-16-20-24-32 (`--sp-*`). Radii: controls 10–12 px, cards 16 px, feature/action cards 18–20 px, pills 999 px. Controls are 40 px (48 px with “Larger touch targets”); every navigational/touch control is ≥ 44 px tall.

## Components

`AppShell` (Sidebar, SearchBox combobox, StatusStrip), `BrandLockup`, `LogoMark`, `Waveform`, `HeroArt`, `DotWave`, `Card`/`CardHead` (GlassCard), feature and action cards, `Segmented`, `Switch` (native checkbox with `role=switch`), selects/inputs/sliders (native), `Chip`, `Badge`, `Notice` (info/warn/danger/ok), `Empty`, `Progress` (`role=progressbar`), `Modal` and `ConfirmDialog` (native `<dialog>`), `Drawer` (EvidenceDrawer), `Toasts` + live region, `Skeleton`, `SpecimenStage` (real specimen + Canvas overlay + SVG annotations), `ConfusionMatrix` (arrow-key navigation, per-cell aria-label), `IntervalBar`, `RateText`, `RangeChip`, `ModelChip`, `PairTable`, `ControlTable`, `GeometryTable`, `PairedReadout`, `KillTestList`, `LineChart` (SVG with band), `SessionsPage` table with sort/filter/pagination.

States implemented: not run (dashes), running (progress + endpoints in trial order), paused, cancelled (no results reported), completed, invalid config, calibration missing (model option explained), extrapolated control (chip + table badge), occluded control (excluded, note), no controls, approximate bounds (rotated/skewed), interval too wide, patch has no effect, patch changes control set (“not paired”), replay mismatch, import errors, empty sessions/protocols, storage unavailable.

## Data marks and charts

- Hit = filled cyan dot (r 1.5), wrong target = orange cross (6 px, 1.8 stroke), miss = grey open ring (r 2.3). Legends always show shape + label; tables give the same numbers.
- Density: 4 px bins of the same endpoints, ramp cyan → violet → magenta → orange, √-scaled alpha.
- Confusion arrows: width ∝ rate, label with %.
- σ rings are dashed violet and labelled “your what-if parameter, not results”.
- Decorative particles (`HeroArt`, `DotWave`) are blurred round glows outside any data area, `aria-hidden`, never cyan dots/crosses/rings on a specimen.
- Banned and absent: gauges, composite scores, pulsing alerts, numbers without intervals, decorative charts.

## Motion

Endpoints accumulate in trial order during a run (timer-driven chunks; works in background tabs). Card hover lift 2 px; drawer slide 220 ms; logo arc pulse on the splash. `prefers-reduced-motion` (or Settings → Motion → Reduce) collapses all animation and computes the run in one pass.

## Responsiveness

Verified viewports: 1920 × 1080, 1440 × 900, 1280 × 720, 390 × 844 (see `actual-screenshots/`). The Experiment grid is three columns ≥ 1361 px, two columns to 901 px, and one column below, ordered **Bench → Run → Readout → Protocol** (Playwright asserts this order and no horizontal page overflow at 640 px ≈ 200 % zoom of 1280 px). Specimens are never scaled with CSS transforms (that would change the measured geometry); narrow screens scroll the stage.
