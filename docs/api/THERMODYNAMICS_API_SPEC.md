# Thermodynamics API — Design Conventions

**Status:** Mandatory for all development on `/api/v1/thermodynamics/**` and `/api/v1/numeric/**`.

---

## 1. Unified Fluid Interface

Every endpoint that needs a fluid (dimensionless numbers, Nusselt, HTC, individual properties)
uses the **same flat fluid-identification fields** — never a nested object:

| Field | Type | Description |
|-------|------|-------------|
| `fluid` | `string` | Key of `FLUID_REGISTRY` (`common/thermal/compound/gas`) or `"gas_mix"`. |
| `compoundId` | `string` | Catalogue id from `GET /compounds/search` (alternative to `fluid`). |
| `composition` | `Record<Species, number>` | Mole fractions — required when `fluid = "gas_mix"` or `fluid` is absent. Must sum to 1. |
| `phase` | `'gas' \| 'liquid'` | Default `gas`. Catalogue `compoundId` gas/liquid use whichever of Cp/NASA/μ/λ/ρ are published; missing props stay unavailable (endpoint returns 400 for that property; Prandtl still returns `resolvedFluid` with the available fields). |
| `T_fluid_K` | `number` | Bulk temperature [K]. Always explicit; no magic defaults in DTOs (defaults only where documented). |
| `P_Pa` | `number` | Absolute pressure [Pa]. Default: `STANDARD_CONDITIONS.PRESSURE_PA` (101 325 Pa). |
| `densityModel` | `'auto' \| 'ideal' \| 'pengRobinson' \| 'helmholtz'` | Gas density on `POST /thermodynamics/fluid/density`. Default `auto`: ideal gas → Peng–Robinson → Helmholtz from \(T_r,P_r\). Ignored by other fluid endpoints. |

**Rule:** exactly one of `fluid` or `composition` must be provided; using both is allowed only
when `fluid = "gas_mix"`. With `phase: 'liquid'`, supply `compoundId` (or `fluid: water`/`H2O`);
mixtures are not supported for liquid. A liquid request is refused with HTTP 400 when
`(T_fluid_K, P_Pa)` lies outside that compound’s liquid window `[Tm, Tb(P)]`.
Condensation geometries keep the vapour temperature and skip this liquid-window check.

**Solids are not fluids.** Do not put `phase: 'solid'` on fluid or dimensionless DTOs.
Solid Cp / λ live under [`SOLID_PROPERTIES_API_SPEC.md`](./SOLID_PROPERTIES_API_SPEC.md)
(`/thermodynamics/solid/*`).

**Aqueous solutions are not a thermodynamics fluid identity.** Do not add a salt
or mass fraction to `DimensionlessInputDto`. Solution natural-convection HTC is
`POST /api/v1/solutions/htc` ([`SOLUTIONS_API_SPEC.md`](./SOLUTIONS_API_SPEC.md)).


### Single source of truth for named fluids

Named fluids are **real compounds** in `FLUID_REGISTRY` (built from `compound/gas`). There is no
separate allowlist. Swagger text and DTO `@IsIn` validation use `KnownFluids.allowedNames()` /
`KnownFluids.description()` (registry keys + `"gas_mix"`).

```typescript
import { KnownFluids } from '../utils/known-fluids';

@ApiPropertyOptional({
  description: `FLUID_REGISTRY key or "gas_mix": ${KnownFluids.description()}.`,
  example: 'air',
})
@IsIn(KnownFluids.allowedNames())
fluid?: string;
```

**Never hardcode the fluid list as a string literal in a DTO description.**
**Never maintain a parallel `KNOWN_FLUIDS` array.**

---

## 2. Geometry Dimensions Field

Geometry inputs use a single nested object named **`dimensions`** (never `dims`) of type
`GeometryDimsDto`. Required sub-fields depend on the `geometry` key; optional sub-fields
are always `@ApiPropertyOptional`.

```typescript
dimensions: GeometryDimsDto;   // ✅
dims: GeometryDimsDto;         // ❌ — old name, do not use
```

The mapping of geometry → required dimension fields lives in `fluid-property.service.ts`
→ `getGeometryList()`. **Do not duplicate it in DTOs** — refer users to
`GET /thermodynamics/geometry/list`.

`GeometryDimsDto.a` is a **radius** for pipes, cylinders and spheres. It is a **diameter**
for packed-bed and fluidized-bed particles, and the inner diameter of an annulus.
The HTC form shows fluidized-bed particle diameter in µm and still sends metres.
Characteristic lengths then use \(D=2a\) where the correlation needs a diameter.

---

## 3. Prandtl Is Geometry-Free

`Pr = μ·Cp / λ` is a pure thermophysical property of the fluid.
`PrandtlInputDto` **must not** contain `geometry` or `dimensions`.
Any endpoint computing Pr from fluid state should accept only `fluid`/`composition` + `T_fluid_K`.

---

## 4. HTC Uses Same Input as Nusselt

`POST /thermodynamics/dimensionless/htc` accepts `DimensionlessInputDto` — identical to
`/dimensionless/nusselt`. Nu is computed internally; the caller never supplies a
pre-calculated `Nu` or `lambda`. The tiny HTC point returns `{ h_W_m2K }` and
stays convection-only. `POST /thermodynamics/dimensionless/nusselt` returns
`{ Nu, correlation }` unless `compareAll: true`, which uses the compare provider
and returns the rich pack with `allCorrelations`. The UI pack stays
`POST /thermodynamics/dimensionless` (Re, Pr, Gr, Ra, Nu, h, optional
`allCorrelations`). That pack also returns `transferSide`, an advisory
`regimeHint` (including \(T_\mathrm{sat}\), Kobasko \(T_\mathrm{II}\) and
\(T_\mathrm{I}\), CHF wall temperature, Leidenfrost, \(q_\mathrm{crit}\) and
\(q_\mathrm{min}\), and the method of each of those four), ranked `correlations[]`, and, for a radiating gas, `h_conv_W_m2K`,
`h_rad_W_m2K`, combined `h_W_m2K`, shares, and `meanBeamLength_m`, or
`radiationSkippedReason`.

`GET /thermodynamics/correlations` returns each key with a literature `title`.
The HTC calculator shows that title in the form and results.

`GET /thermodynamics/geometry/list` includes `transferSide`: `internal` or
`external`. Descriptions name the object form. A vertical plate, vertical
cylinder, sphere, horizontal cylinder, horizontal plate, inclined plate, or
circular pipe keeps that form on the request; the calculation maps natural,
mixed, or forced keys from flow velocity, surface temperature, and
\(\mathrm{Gr}/\mathrm{Re}^2\) (Incropera 9.64 gates \(0.1\) and \(10\)).
Optional `transferSide` on the dimensionless input must match the
geometry; a mismatch returns 400. `compareKeys` selects a comparison subset;
`compareAll` still evaluates every applicable key. Ranking order is the
form-selected key or Auto, then in-range keys best for the fluid, then
out-of-range keys. Auto stays `CorrelationSelectorHelper.best`. Optional nested `surface` takes a
catalogue material or a scalar emissivity. External gas radiation takes nested
`gasRadiation` (`bodyGeometry` + dimensions, or `volume_m3` and `area_m2`).
Internal ducts use the duct as the enclosure. HTC calculator orchestration:
[`THERMODYNAMICS_HTC_SERVICES.md`](../services/THERMODYNAMICS_HTC_SERVICES.md).

### Condensation film overrides

For `condensation_vertical_plate` / `condensation_horizontal_tube` / `condensation_sphere` /
`condensation_in_tube` / `condensation_horizontal_tube_bundle` / `condensation_finned_tube`,
optional nested `condensation: CondensationFilmInputDto` may supply film props (`rho_l`,
`rho_v`, `mu_l`, `lambda_l`, `Cp_l`, `h_fg`, `T_sat_K`). In-tube condensation also needs
`G_kg_m2s` and `x`. Bundle condensation needs `N_L`. Finned-tube condensation uses `eta_f`
when given; otherwise `lambda_f` is required and \(\eta_f\) comes from Incropera (3.96).
Water auto-fills missing fields from \(T_\mathrm{sat}/P\);
incomplete non-water props return 400. Sphere Auto stays Incropera \(0.826\).
**Refs** ([REFERENCES](../REFERENCES.md)): `Incropera2011`, `RohsenowHartnettCho1998`.
Plate Nu is Nusselt
*[Incropera2011, p. 678, eq. 10.32]*
Tube Nu is Nusselt with \(C = 0.729\)
*[Incropera2011, p. 684, eq. 10.46]*
See [`HTC_04_FILM_CONDENSATION.md`](../algorithms/heat-transfer-coefficient/HTC_04_FILM_CONDENSATION.md).

### Nucleate pool-boiling overrides

The HTC form keeps the object geometry. When the regime is nucleate boiling,
the calculator sends `pool_boiling`. For `pool_boiling`, optional nested
`poolBoiling: PoolBoilingInputDto` may supply
saturation props and correlation constants (`Csf`, `n`, `Rp_um`, `copperCylinder`,
`alpha0_W_m2K`, `Ra_um`, `stephanClass`, `wallLambda_W_mK`, `wallRho_kg_m3`,
`wallCp_J_kgK`). \(T_\mathrm{sat}\) is `poolBoiling.T_sat_K` when given,
otherwise the boiling point at \(P\), otherwise `T_fluid_K`. A subcooled bath
stays `T_fluid_K`; wall superheat is \(T_\mathrm{surface}-T_\mathrm{sat}\).
Water auto-fills missing fields from the saturation
line at \(T_\mathrm{sat}/P\): saturated liquid, and vapour density at that
\(T_\mathrm{sat}\) and \(P\). Incomplete non-water props return 400. Auto
correlation is `rohsenow`.
Preferred names: `rohsenow`, `tolubinsky_kobasko`, `cooper`, `stephan_abdelsalam`,
`gorenflo_pool`. Gorenflo needs \(\alpha_0\); water uses VDI Table 1 \(5.6\,\mathrm{kW/m^2K}\).
Other fluids use Gorenflo (6a) and (7a). Missing wall material uses the copper ratio \(1\).
Water Auto of `stephan_abdelsalam` stays eq. (6). A non-water request without a class uses eq. (10).
Printed calculated nucleate HTC used by the checkpoint tests is listed in
[`HTC_03_NUCLEATE_BOILING.md`](../algorithms/heat-transfer-coefficient/HTC_03_NUCLEATE_BOILING.md) §13.
Wall \(T_\mathrm{surface}\) must be above \(T_\mathrm{sat}\).
When \(q=\alpha(T_\mathrm{surface}-T_\mathrm{sat})\) exceeds CHF, the pack keeps
the nucleate \(h\) and sets `rangeValid` false. Pool boiling reports
`regime: nucleate` and `isNatural: false`. Film boiling reports `regime: film`.
See [`HTC_03_NUCLEATE_BOILING.md`](../algorithms/heat-transfer-coefficient/HTC_03_NUCLEATE_BOILING.md).

### Film-boiling overrides

For `film_boiling_horizontal_cylinder` / `film_boiling_sphere` / `film_boiling_vertical_plate` /
`film_boiling_horizontal_plate`, optional nested `filmBoiling: FilmBoilingInputDto` may supply
film props. \(T_\mathrm{sat}\) follows the same override / pressure boiling-point
rule as pool boiling. Water auto-fills missing fields, including \(\sigma\) for Berenson. Auto: Bromley
cylinder / Bromley sphere / Isachenko or Hsu–Westwater vertical / Berenson plate.
A water \(\Delta T\) below \(120\,\mathrm{K}\) still computes and attaches a Leidenfrost warning.
See [`HTC_02_FILM_BOILING.md`](../algorithms/heat-transfer-coefficient/HTC_02_FILM_BOILING.md).

### Flow boiling and fluidized bed

`flow_boiling_in_tube` needs `flowBoiling` mass flux, quality and heat flux. Auto is
`gungor_winterton`. `fluidized_bed` needs `fluidizedBed.alpha_mf` and either `particleCompoundId` or
numeric particle density. When `particleCompoundId` is set, \(\rho_p\), \(C_{p,p}\)
and optional \(\lambda_p\) come from the solid at \(T_\mathrm{fluid}\). The particle
must stay solid at that temperature. \(U_{mf}\) is optional and is computed from
VDI M5 eq. (2a) when omitted. Gas Auto is `molerus_fluidized`. Preferred gas key
`vdi_m5_gas_fluidized`. Liquid Auto is `vdi_m5_liquid_fluidized`. The pack reports
limits, voidage, regime, wall \(h\) and particle \(h\). The HTC form uses a
Fluidized bed medium tab after Solution: default gas air, fluidizing velocity,
one Particles section after the gas, particle diameter in µm on the form, and
`dimensions.a` still in metres. \(\alpha_{mf}\) is the void fraction at minimum
fluidization. \(U_{mf}\) is the minimum fluidization velocity.

`POST /thermodynamics/fluidized-bed/limits` takes the same body and returns
`U_mf_m_s`, `U_t_m_s` and `U_hmax_m_s`, the velocity of the highest wall \(h\) for
`preferredCorrelation` or Auto. When \(h\) stays flat up to \(U_t\), `U_hmax_m_s` is the
lowest velocity that reaches 99 % of the maximum. It does not use `w_m_s`. The bed is fluidized when
\(U_{mf}<U<U_t\). The form shows both values read-only beside the flow velocity.

`GET /compounds/search?solidsOnly=true` returns
solids with heat capacity and published density.
See [`HTC_06_FLOW_BOILING_AND_FLUIDIZED.md`](../algorithms/heat-transfer-coefficient/HTC_06_FLOW_BOILING_AND_FLUIDIZED.md).

### CHF

`POST /thermodynamics/chf` returns Lienhard–Dhir \(q_\mathrm{crit}\), Ivey–Morris subcooling,
and Berenson \(q_\min\). The subcooled to saturated ratio is limited to 2.5, except for pure water,
which returns a `warning` above 72 K subcooling. A subcooled plate, or a cylinder outside 1.22–2.67 mm
in diameter, also returns a `warning`. `regimeHint.notes` repeats them above the boiling point. See [`HTC_01_CRITICAL_FLUX.md`](../algorithms/heat-transfer-coefficient/HTC_01_CRITICAL_FLUX.md).

### Boiling curve

`POST /thermodynamics/boiling-curve` takes the Leidenfrost inputs plus optional `bathSubcooling_K`
(replaces `T_fluid_K`), `diameter_m`,
`peakSuperheat_K`, `rohsenowCsf`, `wallRough`, `T_wall_max_K` and `pointCount`. It returns `onset`
(start of boiling; absent when it is saturation), `peak`, `minimum`, `points` (`T_wall_K`, `q_W_m2`, `h_W_m2K`, `regime`: `convection`, `nucleate`, `transition` or `film`) and `warnings`, or `reason` and no
points. `peak` and `minimum` name the superheat method and the flux method. The peak-flux method is
`lienhard-dhir`, or `kalinin-1987-flux` for a vertical copper plate in boiling water. See [`HTC_07_BOILING_CURVE.md`](../algorithms/heat-transfer-coefficient/HTC_07_BOILING_CURVE.md).
`regimeHint.regime` can be `transition`, and `regimeHint.boilingCurve` holds the curve state at the wall.
The HTC over T chart opens on the form `T_fluid_K` and `P_Pa` and recalculates when either value changes.
A measured test from the Conditions list uses that test's pressure and bath until the form temperature or
pressure changes.

### Measured data

`GET /thermodynamics/htc-data` lists the liquids with measured heat-transfer data: names, sets per kind and
point count. `GET /thermodynamics/htc-data/:compoundId` returns the sets of one liquid, or 404. Fields:
[`HTC_DATA.md`](../scripts/HTC_DATA.md).

### Leidenfrost

`POST /thermodynamics/leidenfrost` returns the gate temperature, model and
warnings. Omit `method` to use the gate in
[`HTC_01_LEIDENFROST_GATE.md`](../algorithms/heat-transfer-coefficient/HTC_01_LEIDENFROST_GATE.md).
Set `method` to force one model: `berenson`, `henry`, `iloeje`,
`groeneveld-stewart`, `peterson-bajorek`, `carbajo`, `carbajo-general`,
`kalinin-1975`, `kalinin-1987`,
`baumeister-simon`, `ahmad-2024`, `spiegler`, `lienhard-1976`, `dhir`,
`de-salve-panella`, `water-droplet` or `measured-curve`. A forced method
outside its printed boundary still returns a value and warns. A missing input
returns no temperature.

The HTC calculator reports an advisory regime hint from medium, surface
temperature, CHF and Leidenfrost. Leidenfrost comes from the same gate.
Optional `surface` fields supply the cooling curve, contact, liquid kind,
wall inputs, and optional `leidenfrostMethod`. `surfaceMaterial` is one of the
21 HTC form walls: a measured liquid wall, mild steel, aluminum, phosphor gear
bronze, chamotte, mullite, silica, corundum or silicon carbide. When Carbajo \(\gamma\) is omitted the gate takes it
from Carbajo Table 6 for the wall metal. `contactAngle_deg` has a default for water only. The user applies a regime; the
calculator does not change geometry by itself. CHF remains a separate tab.
Solution `/htc` offers convection and nucleate only and returns the same hint.

Convection Auto: laminar pipe uses Hausen (`mills`); laminar square, rectangular,
triangular, annulus and parallel-plate ducts use `duct_laminar_developed`.
Laminar trapezoidal and scalene Auto use Hausen on the equivalent diameter \(D_h=4A/P\).
`wallCondition` defaults to `uniform_T`. Annulus `heatedWall` defaults to `inner`
and warns when omitted. Parallel plates default to both walls heated.
Fully developed laminar duct \(\mathrm{Nu}\) does not depend on \(\mathrm{Re}\) or \(\mathrm{Pr}\).
The calculator returns \(h=\mathrm{Nu}\,\lambda/D_h\). Square-duct uniform \(T\) uses the
Table 5.30 row \(\mathrm{Nu}_T=2.970\); the coded polynomial returns \(2.979\).
Ellipse laminar Auto refuses. \(2300\le\mathrm{Re}<3000\) uses
`gnielinski_turbulent` and needs `dimensions.L`; Re ≥ 3000 uses `gnielinski`.
The former key `vdi_g1_transitional` is accepted as an alias.
Pipe Auto with \(0.004<\mathrm{Pr}<0.1\) and \(10^4<\mathrm{Re}<10^6\) uses `notter_sleicher`.
`inclined_cavity` Auto is `inclined_cavity` and needs `angle_deg` from horizontal.
Turbulent ducts keep Gnielinski on \(D_h\); sharp corners make that length weak.
Packed-bed Auto is `vdi_g9_packed_bed`. Coil Auto is `vdi_g3_coil`. Jet Auto keeps
`martin_jet_*` and reads `d_jet`. `opposingFlow` selects the mixed minus branch.
Unsourced Auto geometries (`elliptical_cylinder`, `cone_crossflow`, corrugated /
ribbed, rotating disk / cylinder, sphere `isDiffusion`) return 400.
A preferred unsourced key still evaluates. The HTC form hides the six unsourced
object shapes until a later revision; see
[`HTC_HIDDEN_FORMS_REVISION.md`](../plans/HTC_HIDDEN_FORMS_REVISION.md).

---

## 5. Gravity Override in Natural-Convection Endpoints

All endpoints that compute Gr or Ra accept an optional `g_m_s2` field
(default `STANDARD_GRAVITY_M_S2 = 9.80665 m/s²`). This allows simulation of non-standard
gravitational conditions without creating separate endpoint variants.

---

## 6. Correlation Validity Ranges — "Infinity" Not null

When a correlation has no upper bound on Re, Pr, or Ra, the range is serialised as
`[min, "Infinity"]` (the string `"Infinity"`, **not** `null` and **not** the JS `Infinity`
value which serialises as `null` in JSON).

Implementation lives in `fluid-property.service.ts` → `getCorrelationList()`.

---

## 7. Swagger Annotation Standards

### Required vs optional
- Required fields: `@ApiProperty` (no `Optional` suffix).
- Optional fields: `@ApiPropertyOptional`.
- Every field must have a `description`. Every field that accepts a specific
  value set must list it (derived from constants/enums, not typed manually).

### Examples
- Every `@Post` endpoint must have `@ApiBody({ examples: { … } })` with at least one
  minimal realistic example per logical variant (e.g. one per relevant geometry type
  for dimensionless endpoints).
- Example values must be physically realistic (real temperatures, real geometries,
  real fluid names) — never zero-filled placeholders.

### Minimal examples
Examples show only the fields required for that scenario:
```typescript
// ✅ sphere — only radius needed
{ geometry: 'sphere_forced', dimensions: { a: 0.03 }, fluid: 'N2', T_fluid_K: 800, w_m_s: 20 }

// ❌ over-specified — don't include unused fields
{ geometry: 'sphere_forced', dimensions: { a: 0.03, b: 0, c: 0 }, fluid: 'N2', T_fluid_K: 800, w_m_s: 20 }
```

---

## 8. Numeric Endpoints

All numeric endpoints (`/numeric/**`) are stateless pure-math wrappers.

### DTO location
Input DTOs live in the shared `dto/` folder and are exported from `dto/index.ts`:

| DTO file | Used by |
|---|---|
| `brentq-input.dto.ts` | `POST /numeric/brentq`, `POST /numeric/brent` |
| `nelder-mead-input.dto.ts` | `POST /numeric/nelder-mead` |
| `xy-input.dto.ts` | `POST /numeric/regression/linear`, `…/exponential`, `…/power` |
| `polynomial-fit-input.dto.ts` | `POST /numeric/regression/polynomial` |
| `levenberg-marquardt-input.dto.ts` | `POST /numeric/regression/levenberg-marquardt` |

Response shaping (formula strings, coefficient objects) is handled in
`src/common/utils/numeric-format/` — import helpers from there, **never**
build formula strings directly in the controller.

### Nelder-Mead — named variables

`POST /numeric/nelder-mead` accepts a **named-variable object** instead of an index-based
array. Variable names are defined as keys in `variables`; the same names are used in
`expression`.

```json
{
  "expression": "(x1-2)**2 + (x2-3)**2",
  "variables": { "x1": 0, "x2": 0 }
}
```

Keys are sorted alphabetically to produce a stable index mapping.  
The response mirrors the same named-variable format:

```json
{ "variables": { "x1": 2.0, "x2": 3.0 }, "fval": 0.0 }
```

**Never use `x[0]`, `x[1]` notation** in expressions sent to this endpoint.
The internal `nelderMead` wrapper in `common/utils/optimization/nelder-mead.util.ts` still takes a plain array — the
name↔index mapping is performed in the controller and is transparent to the utility.

### Regression responses — formula and named coefficients

All regression endpoints include a `formula` string in the response, built by the helpers
in `numeric-format.util.ts`. The polynomial endpoint additionally returns coefficients as a
**named object** instead of an array:

| Endpoint | Response shape |
|---|---|
| `regression/linear` | `{ slope, intercept, r2, formula }` |
| `regression/polynomial` | `{ coefficients: { c0, c1, …, cn }, r2, formula }` |
| `regression/exponential` | `{ A, B, r2, formula }` |
| `regression/power` | `{ A, B, r2, formula }` |
| `regression/levenberg-marquardt` | `{ parameterValues, parameterError, iterations, formula }` |

The `formula` field for `levenberg-marquardt` is produced by substituting the fitted
parameter values into the `modelExpression` string (see `lmFormula()` in
`numeric-format.util.ts`).

Polynomial `coefficients` are in **ascending degree order**: `c0` is the constant term,
`c1` is the coefficient of `x`, etc. (opposite to `numpy.polyfit` which returns descending
order).
