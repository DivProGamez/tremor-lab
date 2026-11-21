# UX Design

## Direction

A precision instrument, not a dashboard. Graphite surfaces, hairline rules, a faint measurement grid, tabular monospace numerals, one phosphor accent. Panels are joined by a thin "suture" line that labels where each discipline hands off to the next (data → simulation → geometry → repair). That is the only Frankenstein reference.

- **Type**: a humanist sans for prose and a monospace for every number (open-licence, self-hosted).
- **Outcome encoding** (colour plus shape, colour-blind safe): hit = cyan dot · wrong-target = orange cross · miss = grey ring.
- **Motion**: endpoints appear in trial order; every dot is a real computed trial. Honour `prefers-reduced-motion` by rendering the final state at once.
- **Banned**: gauges, single risk scores, pulsing alerts, numbers without an interval, decorative charts.

## Single screen, three zones

| Zone | Content |
|---|---|
| **Protocol** (left rail) | Specimen picker, condition (none / light / medium / strong with mA), trials, seed, intent mix, Run |
| **Bench** (centre) | The real rendered specimen with an overlay canvas; scale bar in CSS px and mm |
| **Readout** (right) | Headline finding, confusion matrix, intervals, geometry check, range flag |

A **Comparison strip** docks below after a repair is previewed. An **Evidence drawer** opens from a persistent "Assumptions (7)" chip.

Below 900 px the zones stack: Bench, Run, Readout, then Protocol in a disclosure.

## First 30 seconds

1. Page loads with the Delete-account specimen already on the bench, strong condition, a fixed seed, and one primary button: **Run experiment**. No modal, no tour.
2. One line under the title: "Estimates from induced-tremor touchscreen data. Exploratory. Not a clinical or compliance tool."
3. On Run, endpoints accumulate and the headline writes itself from the result: "Of N attempts on **Cancel**, k activated **Delete account** (x%, interval a–b)."
4. A second button appears: **Propose a repair**.

Until Run is pressed the readout shows dashes, never placeholder numbers.

## Bench

- Overlay modes: endpoints · density (binned from the same endpoints) · confusion arrows between controls.
- Hover or focus a control: its outline, measured size, effective width, nearest-neighbour gap, and row of the confusion matrix.
- Consequence tags (safe / destructive) shown as small labels, editable by the user.
- Keyboard: Tab moves through controls in the specimen list (not the specimen itself, which is never activated); arrow keys move through matrix cells; every canvas view has an equivalent table.

## Readout

- **Headline finding**: plain sentence, with consequence tag.
- **Confusion matrix**: intended rows, activated columns, plus a Miss column; cells show rate and interval.
- **Uncertainty**: participant-bootstrap interval first; Monte Carlo interval on demand, with a one-line explanation of the difference.
- **Geometry check**: SC 2.5.8 size and spacing result per control, labelled "geometry only, not conformance".
- **Range flag**: "within measured range" or "extrapolated: target under 34 CSS px".

## Repair and comparison

1. Propose a repair lists up to three candidates with a CSS diff, the geometric change in px, and the simulated effect.
2. **Apply in preview** renders before and after side by side, same seed, same trial indices.
3. Comparison strip: before rate, after rate, paired difference with interval, and "same seed · same trials · same assumptions".
4. **Roll back** restores the baseline and shows the matching snapshot hash.
5. **Copy CSS** and **Export evidence** (JSON and print view).

If the difference interval includes zero, say so plainly: "No reliable change at this trial count."

## Evidence drawer

Dataset citation and licence, study conditions, model description, the seven assumptions each marked tested or untested, supported range, kill-test outcome with a link to the report, and a "What this cannot tell you" list.

## Empty and error states

| Situation | Message and action |
|---|---|
| Calibration missing or hash mismatch | "Calibration data did not load. Results are disabled." Reload |
| No interactive controls found | "No controls detected in this specimen." Pick another |
| Target outside measured range | Inline flag on the control; results shown with an "extrapolated" label |
| Occluded control | "Covered by another element; excluded from the experiment." |
| Rotated or skewed control | "Bounds approximated." |
| Patch has no geometric effect | "This change did not move any control." |
| Patch changes the control set | "Controls were added or removed; comparison is not paired." |
| Imported file fails replay | "Replay hash differs." Show which field differs |
| N too small for a stable estimate | "Interval is wide; increase trials." |

## Own accessibility

All controls at least 44 CSS px, visible focus, contrast at AA or better, live-region summary after each run, no information by colour alone, usable at 200% zoom.
