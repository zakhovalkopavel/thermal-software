# Plan: audit of extracted heat-transfer data

Date: 30 December 2026 · Status: 🟡 in progress

Two questions: is every extracted value in a dataset, and can every value read from a graphic be
seen on the Figures screen (`/source-extractor/figures`)?

## 1. Found so far

| Finding | Where | Action |
|---|---|---|
| Stored figure without page or config, so not on the screen | Tolubinsky Figs. 56, 57, 58, 59, 63 | Add page image and config, load the stored marks, compare |
| Values without real units | Kutateladze Fig. 21.10, Tolubinsky Fig. 68 | Read the axis scale from the page image and store SI |
| No liquid or conditions | Tolubinsky Figs. 60, 61, 65–69; Price & Fletcher Fig. 10 | Add from the caption |
| Read but not stored | Elkassabgi & Lienhard Figs. 3–6 | Put on the Figures screen as candidates; store after confirmation |
| Printed but not stored | Elkassabgi & Lienhard Table 1 | Store as `printed.json` with a test |
| Checklist older than the datasets | [`HTC_HEAT_FLUX_FIGURE_CHECKLIST.md`](HTC_HEAT_FLUX_FIGURE_CHECKLIST.md) | Update states |

Buried work in `tmp/` and in the OCR caches has not been searched yet. That is step A1.

## 2. Coverage by regime

| Regime | Stored now | Gap |
|---|---|---|
| Nucleate | Tolubinsky, Kutateladze Fig. 21.10 | Kutateladze 21.1, 21.11, 22.1; VDI H2; Borishansky 12-3 |
| Peak flux | Peaks inside the boiling curves | Elkassabgi & Lienhard; Kutateladze 22.5–22.25 |
| Transition | Bui–Dhir, Kalinin Fig. 47, Hesse, Ramilison | — |
| Film | Film ends of the curves, Dhir–Purohit Table 1 and 2 | Kutateladze 21.22, 21.23; Mikheev 4-18 to 4-20 |
| Convection | No measured set found so far | Search the sources in A1 |

## 3. Steps

| Step | Content | Done when |
|---|---|---|
| A1 | Search `tmp/reports`, `tmp/sources/**/OCR` and the checklist for reads that are not stored | A list with one decision per item |
| A2 | Figures screen entries for the five Tolubinsky figures | Each opens and shows its stored marks |
| A3 | Units, liquids and conditions | No table in `heat-transfer/` without them, checked by a test |
| A4 | Elkassabgi & Lienhard: Table 1 stored, Figs. 3–6 as candidates | Waiting for confirmation on the screen |
| A5 | New figures from section 2, film and convection first | Each confirmed on the screen before it is stored |
| A6 | Test: a figure read must have its page and config | Runs with the backend tests |

A confirmation on the Figures screen is always made by the user. A read stays a draft until then.
