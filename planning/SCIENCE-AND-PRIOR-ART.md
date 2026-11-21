# Science and Prior Art

Status labels: **VERIFIED** (read in a source this session) · **DOCUMENTED** (stated in docs, not confirmed against the files) · **ASSUMPTION** (ours, must be shown in the UI) · **UNSUPPORTED** (do not claim).

## The paper — VERIFIED

Dunlop, M. D. & MacKenzie, I. S. (2026). *Modelling and Correcting the Effects of Tremor on Touchscreen Interaction.* Sensors 26(18), 5981. <https://doi.org/10.3390/s26185981> · CC BY 4.0.
Read via the author's mirror (<https://www.yorku.ca/mack/sensors2026.html>); mdpi.com returned 403.

- 30 recruited, 24 analysed; no tremor condition; ages 18–55 (mean 25.2); university recruitment.
- Tremor induced by 4 Hz electrical stimulation through a glove on the **non-dominant, phone-holding hand**; taps made with the dominant hand, standing.
- Levels 0 / 15 / 19 / 23 mA ("none, light, medium, strong").
- Google Pixel 7a, modified FittsTouch, 2D ISO 9241-411 circular task, 17 targets per sequence.
- Amplitudes 213 / 425 / 850 px; widths 89 / 133 / 213 px; 14,688 trials.

| Level | Throughput (bps) | Movement time (ms) | Error rate |
|---|---|---|---|
| None | 5.43 | 471 | 3.9% |
| Light | 4.92 | 504 | 6.6% |
| Medium | 4.33 | 549 | 12.3% |
| Strong | 3.83 | 574 | 19.2% |

- Welford form `IDc = log2(A/(W − c) + 1)`, c between 65 and 74 px chosen per level by best R². It is a movement-time regression correction. **It is not an endpoint sampling model** and is not used by our simulator.
- Mean |Select − Target| was 36.0 px (SD 6.1 across participants). Slippage between finger-down and lift occurred in 2,669 taps (median 12 px).
- Authors' limitations: healthy participants, artificial tremor without bradykinesia, one hand stimulated, carry-over effects, regular circular pattern.

**Not published** (must be computed, cannot be quoted): error rate by width or amplitude, error direction, per-level endpoint spread, participant-level variability of error rate.

## The dataset — record VERIFIED, contents DOCUMENTED only

<https://doi.org/10.15129/57ebc225-4a0f-406a-b85a-4d7e2011b679> · University of Strathclyde · CC BY 4.0 · `phone_data.zip`, 13 MB.
Record text: FittsTouch sd1 and sd2 files, sd1 augmented with a `SensorT` column, plus `s_a` / `s_g` accelerometer and gyroscope files.

**The archive could not be opened in this session** (automated download blocked). Schema below is from the FittsTouch documentation, not from the files:

- **sd1, one row per trial**: Participant, Session, Block, Group, Condition, Mode, Trial, A, W, FromX, FromY, TargetX, TargetY, FingerDownX, FingerDownY, SelectX, SelectY, xDelta, FingerDownUpDelta, FingerDownUpTime, DistanceFromTargetCenter, Miss, MT (+ SensorT). Units are pixels and ms.
- **sd2, one row per sequence**: A, W, ID, Ae, We, IDe, MT, ErrorRate, TP, SequenceRepeatCount.

| Capability | Assessment if the schema holds |
|---|---|
| 2D touch-offset distribution (Select − Target) | Supported |
| Directionality (rotate offsets onto the From→Target axis) | Supported; our own exploratory analysis |
| Target-size effect | Three widths only; interpolation testable, extrapolation not |
| Participant-level variability, participant-separated hold-out | Supported (24 participants, ~153 trials per level each) |
| Stimulation level per row | **Unknown encoding** — first thing to confirm |
| Wrong-neighbour activation | UNSUPPORTED by data (one active target per trial) |
| Rectangular targets, crowded layouts | UNSUPPORTED by data |
| Desktop mouse, stylus | UNSUPPORTED |
| Clinical tremor, any diagnosis or population | UNSUPPORTED |

## Supported range (derived; confirm in kill test)

The paper states 48 dp ≈ 125 px, so about 2.6 device px per CSS px. Widths 89 / 133 / 213 px are therefore roughly **34 / 51 / 82 CSS px** (about 5–12 mm). **Nothing in the data is at or near 24 CSS px.** Results for targets under ~34 CSS px are extrapolation and must be flagged as such.

## Assumptions the simulator introduces

- **A1** One CSS px on the specimen equals one dp on the study phone.
- **A2** Users aim at the visual centre of the intended control (measured bias may refine this).
- **A3** A rectangular control's scatter is governed by its smaller dimension.
- **A4** Scatter measured on an isolated target is unchanged by nearby controls.
- **A5** Lift position (`Select`) decides activation; finger-down is a sensitivity analysis.
- **A6** Intended-target mix is chosen by the user (default equal).
- **A7** Scatter at untested widths is interpolated between measured widths.

A3, A4 and A7 are the weakest. None can be validated with this dataset alone except A7 in part (leave-one-width-out).

## WCAG 2.2 SC 2.5.8 Target Size (Minimum), AA — VERIFIED

Targets at least 24 × 24 CSS px, or undersized targets positioned so a 24 px circle centred on each bounding box intersects no other target or circle; further exceptions for equivalent, inline, user-agent and essential targets. The Understanding document names hand tremor among beneficiaries and states this is a minimum, not an ideal. We implement the size and spacing geometry only, labelled "geometry check, not conformance".

## Competitors

| Tool | What it does | Source status |
|---|---|---|
| Funkify "Trembling Trevor" | Browser-extension simulator that lets a person *experience* an unsteady pointer; adjustable; paid tiers; separate automated checker | Homepage content did not load; details from store and third-party listings only |
| CBrowser `empathy_audit` | Persona `motor-impairment-tremor`; qualitative "jitter"; WCAG mapping; 0–100 empathy score; weighting multipliers; text fix guidance; optional LLM journey | VERIFIED from its docs; not run |

Neither source documents a tremor amplitude or distribution, a research citation for the tremor model, seeding, a wrong-target metric, before/after comparison, or CSS patch generation. Absence from documentation is not proof of absence.

**Genuinely different:** dataset-derived scatter, explicit assumptions, confusion matrix, paired seeded reruns, reversible verified patches.
**Not better, just different:** Funkify gives first-person empathy; CBrowser covers many disabilities and whole journeys.
**Unproven:** that our numbers predict real wrong-activation rates for anyone.

## Wording rules

Say: "estimated under an exploratory model drawn from induced-tremor touchscreen data from 24 adults without a tremor condition."
Never say: predicts, diagnoses, patients, people with Parkinson's will, WCAG compliant/certified, validated (unless the kill test earns "held-out checked").
