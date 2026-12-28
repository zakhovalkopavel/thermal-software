# Aqueous solution properties (A1–A6)

Status: Conde for LiCl/CaCl₂ VLE/SLE; Zemaitis γ± / a_w; multi-model transport
(density / η / λ / cp / σ) via compound-data → solution-data · Plan:
[`SOLUTION_PROPERTY_ALGORITHM.md`](../plans/SOLUTION_PROPERTY_ALGORITHM.md)

## Chain

`POST /api/v1/solutions/properties` takes a solute, mass fraction
\(\xi\), temperature and pressure. Each field of the result is always an
object with `flag` `in_range` or `refused`. A refused field sets `value` to
`null`. There is no guessed value outside a registered range. When the client
does not force a `model` and solution-data holds a measurement at the same
temperature and mass fraction, that measured value is returned in place of the
correlation. When the main value is calculated or refused, the object also
includes `measuredNearby`, the single closest stored point as temperature +
concentration (`null` when none exist). `measuredNearby` is omitted when
`value` is the measured point. The solutions API is separate from
`/api/v1/heat-treatment`
([`SOLUTIONS_API_SPEC.md`](../api/SOLUTIONS_API_SPEC.md)).

`GET /api/v1/solutions/salts` lists salts that a method covers, that have a
measured property, or that have a confirmed calculation-ready diagram.
`POST /api/v1/solutions/properties/mixture` takes
two or more of those salts. Matching mixture measurements are returned first.
Otherwise Laliberté 2009 evaluates density, viscosity, and heat capacity when
every salt has coefficients, and thermal conductivity uses Magomedov 1998, or
Mohamad 2022 when Magomedov does not cover every salt. Activity, boiling, and
saturation stay single-salt.


Dedicated endpoints evaluate **one** property and accept an optional `model`
id (see below).

1. **Activity.** Conde relative vapour pressure \(\pi(\xi, T/T_c)\) for LiCl
   and CaCl₂ when registered. Otherwise Zemaitis a_w from Pitzer/Bromley
   (compound-data → solution-data). Mean ionic activity γ± is always from
   Zemaitis when coefficients exist (Pitzer → Bromley → Meissner → Chen).
   Zemaitis is a water-activity method, not a separate result field.
   \(T_c\) and pure-water \(P_{\mathrm{sat}}\) come from
   `CompoundPropertyResolver.vaporPressure`.
2. **Boiling point.** LiCl and CaCl₂ keep the Conde / activity root
   \(a_w(\xi, T)\,P_{\mathrm{sat}}(T) - P\). Every other confirmed salt uses
   the stored boiling fit at atmospheric pressure. Other pressures keep the
   activity root when that path is in range. KN₃ and unconfirmed salts refuse.
3. **Saturation and freeze-out.** LiCl and CaCl₂ invert Conde. Other confirmed
   salts invert the stored freezing path: ice-limb freeze-out below the
   eutectic, salt/hydrate \(w_\mathrm{sat}(T)\) at or above it. MgCl₂ ice-limb
   freeze-out refuses until the confirmed file is repaired. Above the ice
   axis, activity and transport still run when salt saturation places the
   state inside the liquid window.
4. **Saturation at boiling.** `brentq` on
   \(w_{\mathrm{sat}}(T_b(w, P)) - w\). No root is reported as crystallisation
   before boiling.
   Transport, activity, sweeps, and solution HTC run only inside that
   homogeneous window and at or below boiling. The bundle also reports
   `liquidTmin_K` and `liquidTmax_K` for that composition and pressure. A property sweep plots the
   correlation on the grid and the stored measurements of that slice as
   unconnected points. A measured-point tooltip shows the literature `ref`.
5. **Transport.** Ranked multi-model evaluation (same as the per-property
   endpoints). First model that covers the solute and returns an in-range
   value wins.

## Per-property API and model selection

| Method | Path | Property |
|---|---|---|
| `POST` | `/solutions/properties/density` | ρ |
| `POST` | `/solutions/properties/viscosity` | η |
| `POST` | `/solutions/properties/thermal-conductivity` | λ |
| `POST` | `/solutions/properties/heat-capacity` | \(c_p\) |
| `POST` | `/solutions/properties/surface-tension` | σ |
| `POST` | `/solutions/properties/water-activity` | \(a_w\) |
| `POST` | `/solutions/properties/mean-ionic-activity-coefficient` | γ± |

Body: `solute`, `massFraction`, `temperatureK`, `pressurePa`, optional `model`
(e.g. `laliberte-2009`, `magomedov-1998`). Ranked defaults live in
`SOLUTION_PROPERTY_MODELS`. If `model` is set and the model does not cover the
solute or cannot evaluate the state → **HTTP 400**. If `model` is omitted, the
service walks the ranked list for that property.

NaCl, KCl and other salts without Conde still get Zemaitis γ± and, for 1–1
salts with a stored osmotic route, a_w and boiling. Density/η/λ/cp/σ use
Laliberté, Magomedov, Mohamad, Matubayasi, Li & Lu, Aseyev, or Wang–Anderko
when coefficients exist in solution-data.

## Laliberté density

The procedure, the sheet check, and the code map are in
[`LALIBERTE_DENSITY.md`](./LALIBERTE_DENSITY.md). Apparent specific volume, with
\(t\) in °C and \(w\) the mass fraction:

\[
v_{\mathrm{app}}
  = \frac{w + c_2 + c_3 t}{(c_0 w + c_1)\,\exp\bigl(10^{-6}(t + c_4)^2\bigr)}.
\]

Solution density. Pure-water density is an argument; the dataset does not store
the sheet's water-density column:

\[
\rho = \left( \frac{1 - w}{\rho_{\mathrm{w}}} + w\, v_{\mathrm{app}} \right)^{-1}.
\]

`LaliberteDensity.densityForSolute` loads `shared/processed/solution/density/<formula>.json`.
The arithmetic does not clip to `validRange`. `withinFit` reports whether the
point lies in the published window.

## Laliberté 2009 workbook

Density, viscosity, and heat capacity use solution-data
`laliberte-2009` coefficients. Pure-water polynomials / Cp table are stored as
constants/data under heat-treatment (not read from `solution/laliberte2009/` at
runtime). Procedure: [`LALIBERTE_2009.md`](./LALIBERTE_2009.md).

## Wang–Anderko thermal conductivity

Wang–Anderko single-salt evaluation (fully dissociated ions; speciation in the
dataset is `closed: false`) is available as model `wang-anderko-2012`.
λ_H₂O comes from the catalogue liquid thermal-conductivity equation.
Procedure: [`WANG_ANDERKO_THERMAL_CONDUCTIVITY.md`](./WANG_ANDERKO_THERMAL_CONDUCTIVITY.md).

## Magomedov and Mohamad–Jawad

Magomedov formula (2) and Mohamad system formula (5) are models
`magomedov-1998` and `mohamad-2022` on the thermal-conductivity endpoint.
Procedures:
[`MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md`](./MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md),
[`MOHAMAD_JAWAD_2022_CONDUCTIVITY_VISCOSITY.md`](./MOHAMAD_JAWAD_2022_CONDUCTIVITY_VISCOSITY.md).
Author checkpoints:
[`AUTHOR_CHECKPOINT_TESTS.md`](../AUTHOR_CHECKPOINT_TESTS.md).

## Li & Lu / Matubayasi / Aseyev surface tension

Li & Lu (`lilu-2001`) uses stored Γ∞ / K with Zemaitis γ± → \(a_{\mathrm{MX}}\)
and Aseyev water σ. Matubayasi (`matubayasi-2013`) uses dγ/dm tables.
Aseyev Methods (`aseyev-methods`) uses eqs (5.4)–(5.5) with \(a_w\).

## Coverage table

`POST /api/v1/solutions/properties/report` writes
`tmp/reports/solutions/solution-property-coverage.md`

(property × salt × concentration range × stated uncertainty × evaluator).
Conde does not print a numeric uncertainty for these fits, so the column is
“not stated”. Verification examples are step D11 and are not used to change
coefficients.

## Code

| Piece | Path |
|---|---|
| Bundle orchestration | `heat-treatment/services/solution-property.service.ts` |
| Boiling / SLE / freeze-out | `solutions/services/solution-boiling-sle.service.ts` |
| Diagram store and curve fits | `solutions/utils/aqueous-diagram-store.ts`, `aqueous-curve.ts` |
| Property and HTC sweeps | `solutions/services/solution-property-sweep.service.ts`, `solution-sweep-measurements.ts`, `solution-htc.service.ts` |
| Electrolyte nucleate α | `solutions/services/solution-electrolyte-boiling.service.ts`, `utils/jamialahmadi-electrolyte-boiling.ts` |
| β from density | `solutions/utils/density-expansion.util.ts` |
| Per-property + model select | `services/solution-single-property.service.ts`, `constants/solution-property-models.constants.ts` |
| Model dispatch | `utils/solution-*-model-evaluate.ts`, `utils/solution-property-model-evaluate.ts` |
| Zemaitis activity | `services/zemaitis-solution-activity.service.ts`, `utils/solution-data-store.ts`, `utils/{bromley,meissner,pitzer,chen}-activity.ts` |
| Water Psat / λ | `services/water-saturation-pressure.service.ts`, `water-liquid-transport.service.ts` |
| Conde formulas | `utils/conde-relative-pressure.ts`, `conde-solubility.ts`, `conde-transport.ts` |
| Other formulas | `utils/laliberte-2009.ts`, `laliberte-density.ts`, `li-lu-surface-tension.ts`, `matubayasi-surface-tension.ts`, `magomedov-conductivity.ts`, `mohamad-conductivity.ts`, `wang-anderko-conductivity.ts`, `aseyev-*.ts` |
| Runtime catalog | `SolutionDataStore` / `SolutionDataCoverage`: compound-data → `shared/processed/solution-data/` |
| Salt picker | `SolutionSaltCatalog` / `GET /solutions/salts` |
| Mixtures | `SolutionMixturePropertyService`, Laliberté 2009 mixture rules, Magomedov (2), Mohamad (5) |
| Measurements | `utils/solution-measurements.ts`: flatten experimental tables to SI, match \(T\)+\(\xi\), attach `measuredNearby` unless the main value is measured |
| Source OCR / promote | `solution/<source>/` remains the promote input; `make solution-data-build` merges for runtime |

The Zemaitis map is pdftotext orientation: which pages hold numbered formulas and which pages hold the tables those formulas use. `make heat-treatment-zemaitis-datasets` stores the Surya parameter tables and the formula list; `make solution-data-build` merges them into `solution-data/models/…` and links compound-data. The single-salt steps are [`zemaitis/README.md`](./zemaitis/README.md).
