# Slag viscosity models — remaining set + Slag Atlas examples

**Status:** 🔵 planned (OCR / inventory done; Iida + Nakamoto 2009 shipped)  
**Roadmap:** step **2** in [`PROJECT_ROADMAP.md`](../PROJECT_ROADMAP.md) (can run beside database step 1; former recuperator legacy-gap step is done)  
**Inventory:** [`tmp/reports/slag-viscosity-models/INVENTORY.md`](../../tmp/reports/slag-viscosity-models/INVENTORY.md)  
**Coeffs:** [`tmp/reports/slag-viscosity-models/coeffs/`](../../tmp/reports/slag-viscosity-models/coeffs/)

## Goal

1. Finish the slag viscosity catalogue already extracted from Kekkonen 2012 / Kalicka 2009 / Liu 2019, with the same docs → code → CMS order used for Iida and Nakamoto 2009.
2. Add **melt viscosity examples** from *Slag Atlas* (measured η vs composition / T, plus published Riboud / Urbain method and performance pages) for validation, CMS demos, and regression checks.

## Already done

| Model | Status |
|---|---|
| Iida A(T)/E(T)+Bi* (Table 9) | ✅ backend + CMS |
| Nakamoto 2009 (extends 2007 structural α) | ✅ backend + CMS |
| Mills/NPL liquidus guard | ✅ used by slag paths |

## Remaining models (parsed, not implemented)

| Model | Source / coeffs | Notes |
|---|---|---|
| Classic Urbain | Kekkonen §3.1 Tables 3–4 | Weymann–Frenkel; −ln A = 0.29 B + 11.57 |
| Modified Urbain / Kondratiev | Kekkonen Table 5 → `urbain-riboud-npl-inventory.json` | Al₂O₃–SiO₂–CaO–‘FeO’; eq. 15 α / B polynomials |
| Riboud | Kekkonen eqs 18–19 | Five oxide groups; good for mould fluxes |
| NPL Mills–Sridhar | eqs 21–23 + optical basicity Table 7 | |
| Ray–Pal | eqs 24–26 | Optical basicity + Weymann–Frenkel |
| KTH / THERMOSLAG subset | Table 10 | CaO–FenO–MgO–MnO–SiO₂ only (partial) |
| Kalicka family Iida (optional) | a(T), b(T), Bcorr | Narrow family — not industrial default |
| Liu stainless α* (optional) | Table 7 a,b,c | 1600 °C only |

Out of scope unless revisited: Herschel–Bulkley solid-bearing slag; Cr₂O₃-amphoteric Iida (Liu: still needed).

## Slag Atlas pages to process (melt viscosity)

Printed page numbers in *Slag Atlas* (viscosity chapter). Process with the usual ladder: pdftotext/Tesseract for maps → Modal Surya (`page-ocr`) for final tables → structured coeffs / example JSON under `tmp/reports/`.

| Pages | Content |
|---|---|
| **353–354** | Riboud and Urbain methods (formulas / description) |
| **358, 361** | Viscosity data tables (compositions) |
| **375–380** | Viscosity data tables (compositions) |
| **382–387** | Viscosity data tables (compositions) |
| **389** | Viscosity data tables (compositions) |
| **391–393** | Viscosity data tables (compositions) |
| **395–396** | Viscosity data tables (compositions) |
| **397** | Performance of Riboud and Urbain models |

Use these tables as:

- regression / validation cases for Urbain and Riboud (and cross-checks vs Iida / Nakamoto where compositions overlap);
- Glasses calculator / CMS **example melts** (composition + η(T) or η at stated T).

## Work order

**Models (each):**

1. Algorithm doc in `docs/algorithms/glass-viscosity/` (or Ch. 13 extension) with RefKeys.
2. `viscosity-parameters.data.ts` + util class; wire `ViscosityModel` / selection only when routing rules are decided.
3. Docker unit tests ≥ 80 % for the new path.
4. CMS overflow page + glasses / viscosity-models links; `make db-install`.
5. Tick items in [`docs/migration/IMPLEMENTATION_STATUS.md`](../migration/IMPLEMENTATION_STATUS.md).

**Slag Atlas examples:**

1. Page-map + Surya OCR of the pages above.
2. Parse composition / η tables into `tmp/reports/…` JSON (units and T noted per row).
3. Wire selected rows as fixture tests and as published CMS / UI examples.

## Suggested first implementable

**Modified Urbain / Kondratiev (Table 5)** — full coefficient pack already in JSON; clear quaternary scope; Kekkonen ranks it with Iida for BOF-type slags. Forsbacka Mg/Cr Table 6 is a follow-on extension, not required for the first cut. Pair early with Slag Atlas **353–354** + **397** and a few composition tables for Urbain/Riboud checks.

## Risks

- Selection ladder: when to prefer Urbain/Riboud/NPL vs Iida/Nakamoto (composition + CaF₂).
- Units (P / dPa·s / Pa·s) and Weymann `A T exp(B/T)` vs Arrhenius forms must match the paper page, not secondary summaries.
- KTH full THERMOSLAG parameter set is **not** in this OCR dump — subset only.
- Slag Atlas table layouts are dense; Surya final OCR is mandatory for numeric fidelity (`docs/scripts/OCR_POLICY.md`).
