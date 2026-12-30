# Plan: HTC section improvements

Status: ✅ implemented · Implements [`HTC_SECTION.md`](HTC_SECTION.md). Quench
stitching, piecewise \(h(T_s)\), and Kobasko \(\tau_{nb}\) stay in
[`QUENCH_ENGINE.md`](QUENCH_ENGINE.md). Body heating is
[`BODY_HEATING.md`](BODY_HEATING.md). Algorithm formulas stay in
[`../algorithms/heat-transfer-coefficient/`](../algorithms/heat-transfer-coefficient/HTC_00_REGIMES_OVERVIEW.md).

## 1. Goal

Change the Processes **HTC** calculator so it follows the section contract:
medium first, then transfer side and geometry, then surface and surface
temperature; a probable-regime hint; ranked correlations with a chosen
comparison set; and, for radiating gases, convective, radiative, and combined
\(h\).

Do not add a quench module, heating solver, or furnace-wall radiation here.

## 2. Decisions locked for review

| Topic | Decision |
|---|---|
| Contract | [`HTC_SECTION.md`](HTC_SECTION.md) remains the product contract. This file is the implementation plan |
| Form order | Medium and medium state first. Then internal / external. Then geometry, dimensions, surface, surface temperature |
| Transfer side | `GET /thermodynamics/geometry/list` gains `transferSide`: `internal` or `external`. Existing geometry keys stay. Internal / external is a filter, not a second geometry name |
| Regime | The form preselects the predicted regime and keeps the object geometry. Nucleate calculation uses `pool_boiling`. The user can still change the regime |
| Auto correlation | `CorrelationSelectorHelper.best` stays the Auto switch. Ranking does not replace documented Auto |
| Leidenfrost | The hint calls [`HTC_01_LEIDENFROST_GATE.md`](../algorithms/heat-transfer-coefficient/HTC_01_LEIDENFROST_GATE.md). Missing wall properties, an oil curve, or a salt model leave nucleate versus film unnamed. The Incropera \(\Delta T_{e,D} \approx 120\,\mathrm{K}\) marker stays a water film-boiling warning |
| CHF tab | Keep the CHF / MHF tab as the detailed calculator. The hint reuses `ChfService` |
| Salt threshold | No universal cutoff. Hint reports “threshold unknown” until a registered salt-specific source exists |
| Solution film boiling | `/solutions/htc` keeps refusing film boiling |
| Kobasko \(\tau_{nb}\) | Remove from the HTC form and HTC results. Keep the optional `part` path on `/solutions/htc` until Quenching consumes it |
| Gas radiation | Existing `RadiationService` Hottel–Mikheev model. Species: \(\mathrm{H_2O}\) and \(\mathrm{CO_2}\), alone or together |
| Mean beam length | \(L\) belongs to the **gas enclosure**, not to the solid body. Internal ducts use the duct as enclosure. External flow needs an enclosure: body-geometry shape, or \(V\) and \(S\) |
| Out of this plan | Quench, piecewise \(h\), Dirichlet / Robin stitching, body heating, furnace-wall re-radiation, open-space ambient radiation |

### 2.1 Transfer-side map

| Side | Geometries |
|---|---|
| Internal | `pipe_*`, `duct_*`, `parallel_plates`, `helical_coil`, `corrugated_pipe`, `ribbed_channel`, `concentric_*`, `*_cavity`, `mixed_pipe_vertical`, `packed_bed*`, `fluidized_bed`, `condensation_in_tube`, `flow_boiling_in_tube` |
| External | plates, cylinders and spheres in forced or natural flow, tube banks, cone, elliptical cylinder, `mixed_plate_vertical`, `pool_boiling`, `film_boiling_*`, remaining `condensation_*`, rotating bodies, impinging jets |

A request whose geometry disagrees with a supplied `transferSide` returns 400.

### 2.2 Ranking rule

Order applicable keys:

1. The form-selected key, or the documented Auto key when it is range-valid
2. Other keys whose Re / Pr / Ra sit inside the printed validity range, with
   keys whose printed Pr window contains the fluid first
3. Keys outside that range

Ties keep the catalogue order already returned by `GET /thermodynamics/correlations`.
The ranked list marks the Auto key. Compare results follow the same order.

## 3. Live gaps this plan closes

| Surface | Live now | After this plan |
|---|---|---|
| `HtcCalculator` | Regime switch, then geometry, then fluid | Medium, side, geometry, surface, \(T_s\) |
| Geometry list | `key`, `description`, dims | Also `transferSide` |
| Surface | Pool \(R_a\), duct \(e\), film-boiling emissivity override | Searchable list of 21 walls: the measured liquid walls, mild steel, aluminum, phosphor gear bronze, chamotte, mullite, silica, corundum and silicon carbide; roughness only when the active correlation uses it |
| Regime | User picks convection / nucleate / film / condensation | Predicted regime preselected; user can change it |
| Correlations | Auto, one preferred key, compare all | Ranked list, preferred, compare selected or all |
| Solution HTC | Kobasko duration checkbox | Duration gone from HTC |
| Gas HTC | Convection \(h\) only | \(h_\mathrm{conv}\), \(h_\mathrm{rad}\), \(h\), shares, \(L\) |

`HtcCalculator.tsx` is 295 lines. Split the form before adding fields.
`DimensionlessNumbersService` (243), `DimensionlessCalculationService` (246),
`thermodynamics.controller.ts` (288) and `DimensionlessInputDto` (251) must not
grow past 300. New orchestration goes in new services.

## 4. Backend

Keep controllers thin. Property calculations stay on existing resolvers.
Radiation stays on `RadiationService`. CHF stays on `ChfService`.

| New or changed construct | Role |
|---|---|
| Geometry list `transferSide` | Filter and 400 on mismatch |
| `HtcRegimeHintService` | Condensation / convection / nucleate / film hint from medium, \(T_s\), CHF / Leidenfrost, solution concentration |
| Correlation rank on the HTC result | Rank, `rangeValid`, Auto mark |
| `compareKeys` on the dimensionless input | Selected comparison set; `compareAll` remains |
| `HtcGasRadiationService` | Calls convection HTC, then `gasRadiationHTC` / `totalGasHTC`; returns the split |
| Surface fields | `surfaceMaterial` or scalar \(\varepsilon\); roughness already used by Gorenflo / Cooper / rough ducts |

Orchestration injects services. Do not pass `RadiationService` or `ChfService`
as function arguments.

Gas radiation inputs:

- radiating mole fractions from named \(\mathrm{H_2O}\) / \(\mathrm{CO_2}\) or from `composition`
- \(T_\mathrm{gas}\), \(T_s\), \(\varepsilon_s\)
- enclosure: `bodyGeometry` + dimensions, or \(V\) and \(S\), or the internal-flow duct itself

If \(\varepsilon_s\) or \(L\) is missing, return \(h_\mathrm{conv}\) and
`radiationSkippedReason`. Named non-radiating gases skip radiation with that
reason.

CHF geometry for the hint: large plate, unless the flow geometry is a
horizontal cylinder, in which case use the existing cylinder CHF path and its
radius.

## 5. Frontend

Split `HtcCalculator` into form sections that match the contract order:

1. `HtcFluidSection` — medium, salt / mixture, \(T\), velocity, pressure
2. Transfer side, then filtered geometry and dimensions
3. Surface fields that the current correlation or radiation path uses
4. Surface temperature
5. Ranked preferred list, compare-selected checkboxes, optional force regime
6. Results: hint, \(h\) split, rank, comparison table, existing charts

Keep tabs: HTC, CHF / MHF, Body geometry. Body geometry remains the enclosure
helper; the gas HTC path may reuse its \(L\).

Hide unused surface fields. Solution mode still offers convection and nucleate
only. Remove the Kobasko part fields from `HtcFluidSection`.

## 6. Outputs

Unchanged convection outputs stay. Add:

- `regimeHint` with named regime, boundaries used, and missing-boundary reasons
- `transferSide`
- ranked `correlations[]` with rank and Auto mark
- comparison rows for `compareKeys` or all applicable keys
- for radiating gas: `h_conv_W_m2K`, `h_rad_W_m2K`, `h_W_m2K` as the sum,
  `shareConv`, `shareRad`, `meanBeamLength_m`, or a skip reason

Solution `/htc` adds the same hint. It does not add film-boiling \(h\).

## 7. Tests and docs

Docker only: `npm run test`, `npx tsc -p tsconfig.json --noEmit`, conventions
file-length check.

Unit tests, ≥ 80 % coverage on new services:

- transfer-side filter and mismatch 400
- hint: condensation; convection; water nucleate; water film; Leidenfrost
  unavailable; solution threshold unknown
- rank order and compare-selected subset
- gas split for \(\mathrm{H_2O}\), \(\mathrm{CO_2}\), and a mixture; skip when
  \(\varepsilon\) or \(L\) is missing; \(L\) from \(3.6 V/S\) and from
  sphere / cylinder / cube
- HTC UI mapper no longer sends `part`

Docs in the same change: `THERMODYNAMICS_API_SPEC.md` (split by topic if it
would pass 500), `SOLUTIONS_API_SPEC.md`, `THERMODYNAMICS_SERVICES.md` (same
limit), `INTERFACES_IMPLEMENTATION_INDEX.md` if a DTO or interface is added,
`IMPLEMENTATION_STATUS.md`. Algorithm notes change only where the hint
boundaries need a calculator-facing sentence.

## 8. Work breakdown

Do these steps only after this plan is reviewed.

| Step | Content | Done when |
|---|---|---|
| I1 | This plan reviewed | decisions in §2 agreed |
| I2 | Split the HTC form; remove Kobasko duration from the HTC UI | form follows medium → geometry; duration absent from HTC results |
| I3 | `transferSide` on the geometry list; form filter; surface fields | unused fields hidden; used fields reach the correlation or radiation path |
| I4 | Regime hint on fluid and solution HTC results | cases in §7 each have a test |
| I5 | Ranked list, preferred key, compare selected | API and UI return rank and the chosen comparison set |
| I6 | Gas \(h_\mathrm{conv}\), \(h_\mathrm{rad}\), \(h\) | \(\mathrm{H_2O}\), \(\mathrm{CO_2}\), mixture, skip, and \(L\) cases pass |
| I7 | Docs, tests, `IMPLEMENTATION_STATUS.md` | Docker tests and typecheck |

## 9. Risks

| Risk | Handling |
|---|---|
| Leidenfrost missing for the named liquid and wall | Hint states the missing boundary; no guessed regime |
| Salt film-suppression concentration unknown | Hint says threshold unknown; solution path still refuses film |
| External-flow \(L\) needs an enclosure the user may omit | Skip radiation and say why; convection \(h\) still returns |
| File-length limits | Split calculator, DTOs, and docs before appending |
| Auto change would break documented switches | Ranking is advisory; Auto stays `best` |
