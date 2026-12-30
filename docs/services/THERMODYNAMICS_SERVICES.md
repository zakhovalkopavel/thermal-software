# Thermodynamics Module — Service Reference

**Base path:** `/api/v1/thermodynamics`, `/api/v1/numeric`  
**Last Updated:** December 2026  
**Status:** Implemented — tests partial (see [IMPLEMENTATION_STATUS.md](../migration/IMPLEMENTATION_STATUS.md))

For API input/output conventions (fluid interface, DTOs, Swagger rules) see
**[THERMODYNAMICS_API_SPEC.md](../api/THERMODYNAMICS_API_SPEC.md)**.  
Solid properties (not fluids): **[SOLID_PROPERTIES_API_SPEC.md](../api/SOLID_PROPERTIES_API_SPEC.md)**.  
This document covers the **actual computation** each service performs.

---

## Service Map

```
ThermodynamicsModule
├── FluidPropertyService          ← orchestration: resolves species/mixture, delegates maths
├── SolidPropertyService          ← solid Cp / optional λ (separate from fluid)
├── GasPropertiesService          ← Cp (NASA-7, DIPPR 107, polynomial), mixture Cp, enthalpy
├── TransportService              ← μ (def / CE), λ (Eucken + NISTIR8209), mix HE/Chung
├── DimensionlessCalculationService ← orchestration: re/pr/gr/ra/Nu/HTC from flat fluid input
├── FluidResolveService           ← tiny transport scalars vs rich validity pack
├── NusseltCompareService         ← fills allCorrelations; core Nu runs one correlation
├── DimensionlessNumbersService   ← pure formulas: Re, Pr, Gr, Ra, Nu (correlations), HTC
├── CondensationFilmService       ← hybrid film props for condensation Nu (water auto + overrides)
├── PoolBoilingFilmService        ← hybrid nucleate pool-boiling props (water auto + overrides)
├── FilmBoilingFilmService        ← hybrid film-boiling props (water auto + overrides)
├── DimensionlessPropsService     ← Re/Pr/Gr/Ra plus condensation / boiling film props
├── RadiationService              ← gas emissivity (Hottel–Mikheev), radiation HTC
├── AerodynamicsService           ← drag coefficient, terminal velocity
├── DiffusionService              ← binary D₁₂ (Chapman–Enskog / Poling form)
└── CompoundFluidPropsService     ← per-compound μ/λ/ρ with CE + Eucken fallbacks (fluids only)
```

---

## 1. GasPropertiesService

**File:** `services/gas-properties.service.ts`  
**Purpose:** Evaluate thermophysical properties of pure species and mixtures from
polynomial or NASA coefficient data stored in the compound registry.

### Public methods

#### `cpSpecies(species, T_K, T0_K?) → number`
Returns Cp [J/(mol·K)] for a pure species at temperature T_K using the compound's
default equation — NASA-9, else NASA-7, else `heatCapacity.def`. If T0_K is supplied, returns the mean Cp over [T0_K, T_K].

#### `cpSpeciesByIndex(species, equationIndex, T_K, T0_K?) → number`
As above, but selects a specific entry of `heatCapacityEntries(compound)` by index
(`heatCapacity.values[]`, then NASA-9, then NASA-7) — used to compare different approximations.

#### `cpCompare(species, T_K) → CpComparisonEntryDto[]`
Returns Cp from **every** entry of `heatCapacityEntries(compound)` (tabulated fits, NASA-9, NASA-7) for cross-checking.
Each entry reports `{ index, type, ref, value, rangeValid }`.

#### `cpMixture(composition: Record<Species, number>, T_K) → number`
Mole-fraction-weighted mean Cp [J/(mol·K)] for a gas mixture.  
`Σ xᵢ · Cpᵢ(T)` — mole fractions need not sum to exactly 1 (normalised internally).

#### `nasa7Properties(species, T_K) → GasPropertiesResultDto`
Evaluates all NASA-7 polynomial properties at T_K:
- `Cp_J_molK` — heat capacity at constant pressure
- `H_J_mol` — enthalpy (relative to 298.15 K)
- `S_J_molK` — entropy
- `G_J_mol` — Gibbs free energy

NASA-7 form (dimensionless, 7 coefficients per temperature range):
```
Cp/R = a1 + a2·T + a3·T² + a4·T³ + a5·T⁴
H/RT = a1 + a2T/2 + a3T²/3 + a4T³/4 + a5T⁴/5 + a6/T
S/R  = a1·ln(T) + a2·T + a3T²/2 + a4T³/3 + a5T⁴/4 + a7
```
Switch temperature (`Tswitch`) selects low/high coefficient set.

**Correlations in registry:** DIPPR 107 (Aly–Lee), quartic polynomial (Yaws), NASA-7, NASA-9.
NASA-7/NASA-9 coefficients come from `shared/processed/NASA/*.json` via the compound's `nasa7Key` /
`nasa9Key`. Default for Cp, H, S and G is **NASA-9, NASA-7 second** (`compoundNasaThermo`); outside
the dataset range H and S are extrapolated with the boundary Cp. `enthalpy()` / `enthalpyMixture()`
return the sensible enthalpy H(T) − H(298.15 K); `absoluteEnthalpy()` the formation-referenced one.

---

## 2. TransportService

**File:** `services/transport.service.ts`  
**Purpose:** Viscosity, thermal conductivity, and density of pure gases.

### Public methods

#### `viscosity(species, T_K, P_Pa?) → number` [Pa·s]
`GasViscosity.forCompound`: dilute `def` / CE, plus CoolProp Δη(T,ρ) when an
evaluable `TRANSPORT.viscosity` residual exists. Mixture: Wilke + Chung Δη at
low Chung \(y\), full Chung dense μ at high \(y\)
([`COOLPROP_CHUNG_VISCOSITY.md`](../algorithms/thermodynamics/COOLPROP_CHUNG_VISCOSITY.md),
[`CHAPMAN_ENSKOG_VISCOSITY.md`](../algorithms/thermodynamics/CHAPMAN_ENSKOG_VISCOSITY.md)).

#### `thermalConductivity(species, T_K, Cp_J_molK, P_Pa?) → number` [W/(m·K)]
Dilute \(\lambda^0\): stored k(T) → CoolProp `ratio_of_polynomials` → Eucken from
\(\mu\) (CE \(\mu\) allowed). When CoolProp has a residual model, adds NIST IR 8209
\(\lambda^r(T,\rho)\) and simplified Olchowy–Sengers \(\lambda^{\mathrm{crit}}\)
with \(\rho\) from `GasDensity` and \(\mu\) from the viscosity selection
([`NISTIR_8209_THERMAL_CONDUCTIVITY.md`](../algorithms/thermodynamics/NISTIR_8209_THERMAL_CONDUCTIVITY.md)).

#### `thermalConductivityMix(mole, T_K, cpBySpecies, P_Pa?) → number` [W/(m·K)]
Mixture λ via density switch on Chung \(y = V_{c,m}/(6V)\) with
\(V=M/\rho\) from `GasDensity.forMixture`:
- **\(y < 0.01\)** — Hirschfelder–Eucken Form A (`HirschfelderEucken`: Mason–Saxena
  mix of \(\lambda_{\mathrm{tr}}\) and \(\lambda_{\mathrm{int}}\)).
- **\(y \ge 0.01\)** — Chung et al. 1988 (`ChungThermalConductivity`, Poling Eq. 10-5.5)
  with Chung mixing rules; \(\eta^0\) = Wilke \(\mu_{\mathrm{mix}}\) (`WilkeViscosity`);
  \(C_{v,m}=\sum y_i C_{p,i}-R\).

See `docs/algorithms/thermodynamics/MIXTURE_THERMAL_CONDUCTIVITY.md`.

Property algorithm utils are split by concern:
- `utils/density/` — `GasDensity` (ideal gas → Peng–Robinson → Helmholtz from \(T_r,P_r\))
- `utils/conductivity/` — CoolProp NIST IR 8209, Chung, HE, Eucken
- `utils/chapman-enskog/` — Neufeld Ω, LJ combining (shared by μ and D)
- `utils/viscosity/` — CoolProp dense μ, Chung μ, CE μ/D, Wilke, `GasViscosity`

Used by `FluidPropertyService`, `CompoundFluidPropsService`,
`getMixtureBasicProperties`, and dimensionless fluid resolution. Algorithms:
[`GAS_DENSITY.md`](../algorithms/thermodynamics/GAS_DENSITY.md),
[`HELMHOLTZ_DENSITY.md`](../algorithms/thermodynamics/HELMHOLTZ_DENSITY.md),
[`NISTIR_8209_THERMAL_CONDUCTIVITY.md`](../algorithms/thermodynamics/NISTIR_8209_THERMAL_CONDUCTIVITY.md),
[`CHAPMAN_ENSKOG_VISCOSITY.md`](../algorithms/thermodynamics/CHAPMAN_ENSKOG_VISCOSITY.md),
[`COOLPROP_CHUNG_VISCOSITY.md`](../algorithms/thermodynamics/COOLPROP_CHUNG_VISCOSITY.md).

---

## 3. FluidPropertyService

**File:** `services/fluid-property.service.ts`  
**Purpose:** Orchestration layer for `/thermodynamics/fluid/*` endpoints.
Resolves "fluid" (named species or mixture) and delegates to `GasPropertiesService`
+ `TransportService`.

Supports three fluid modes:
- **Named species** — e.g. `fluid: "N2"` → looks up `GAS_REGISTRY[species]`
- **Air alias** — `fluid: "air"` → computed from `AIR_MOLE_COMPOSITION` mixture
- **Gas mixture** — `composition: { N2: 0.79, O2: 0.21 }` → mixture rules

### Public methods

#### `getCp(dto) → FluidCpResultDto`
Returns `{ Cp_J_kgK, Cv_J_kgK, gamma, molecularWeight_kg_mol, species, T_K }`.

#### `getViscosity(dto) → FluidViscosityResultDto`
Returns `{ mu_Pa_s, nu_m2s, species, T_K }`.

#### `getDensity(dto) → FluidDensityResultDto`
Returns `{ rho_kg_m3, molecularWeight_kg_mol, T_K, P_Pa }`.
Auto switch ideal gas → Peng–Robinson → Helmholtz from \(T_r,P_r\) (`utils/density/`).
Optional `densityModel` overrides the switch (`ideal` only inside the envelope).

#### `getThermalConductivity(dto) → FluidThermalConductivityResultDto`
Returns `{ lambda_W_mK, species, T_K }`.

#### `getFluidList() → FluidListEntry[]`
Lists all available named fluids from `GAS_REGISTRY` with molecular weights.

#### `getGeometryList() → GeometryListEntry[]`
Lists all available `geometry` keys with required `dimensions` subfields.
**Canonical reference** for which dimension fields each geometry requires — do not
duplicate this mapping in DTOs.

#### `getCorrelationList() → CorrelationListEntry[]`
Lists all Nusselt correlations with a literature `title` and validity ranges.  
Re/Pr ranges serialised as `[min, "Infinity"]` when unbounded (never `null`).

#### `getFlowModeList() → FlowModeEntry[]`
Lists forced/natural/mixed convection modes.

---

## 3a. SolidPropertyService

**File:** `services/solid-property.service.ts`  
**Controller:** `controllers/thermodynamics-solid.controller.ts`  
**API spec:** [`SOLID_PROPERTIES_API_SPEC.md`](../api/SOLID_PROPERTIES_API_SPEC.md)  
**Purpose:** Solid-phase Cp and optional λ for catalogue compounds.  
**Not a fluid service** — no Pr, μ, ν, fluid density, mixtures, or `phase` field.

Resolution: `SolidCompoundResolve.fromId` → `CompoundValueBuilder.forSolid` →
`CompoundPropertyResolver` (never `CompoundFluidPropsService`).

### Public methods

| Method | Endpoint |
|--------|----------|
| `getCp(dto)` | `POST /thermodynamics/solid/cp` |
| `getThermalConductivity(dto)` | `POST /thermodynamics/solid/thermal-conductivity` |
| `getRangeAverage(dto)` | `POST /thermodynamics/solid/range-average` |

Bounds for UI temperature windows: `GET /compounds/:id/solid-bounds` (`CompoundSolidBounds`).
Solid-λ catalogue for process pickers: `GET /compounds/solid-conductors` (includes `canComputeDiffusivity` when ρ and Cp exist for a = λ/(ρ·Cp)).

---

## 4. DimensionlessNumbersService

**File:** `services/dimensionless-numbers.service.ts`  
**Purpose:** Pure mathematical formulas for dimensionless numbers and Nusselt correlations.
No fluid resolution — accepts pre-resolved transport properties.

### Scalar dimensionless numbers

| Method | Formula |
|--------|---------|
| `reynolds(ρ, w, L, μ)` | Re = ρ·w·L / μ |
| `reynoldsKinematic(w, L, ν)` | Re = w·L / ν |
| `prandtl(μ, Cp, λ)` | Pr = μ·Cp / λ |
| `grashof(T_hot, T_cold, L, ν, g?)` | Gr = g·β·ΔT·L³ / ν²; β = 2/(T_hot+T_cold) |
| `grashofFromBeta(T_s, T, L, ν, β, g?)` | Same Grashof with a caller-supplied β. Solution HTC and catalogue-liquid natural convection use β from the density model. Gas Grashof keeps the ideal-gas β. |
| `rayleigh(T_hot, T_cold, L, ν, Pr, g?)` | Ra = Gr · Pr |
| `htc(Nu, λ, L)` | h = Nu·λ / L  [W/(m²·K)] |

All `g` parameters default to `STANDARD_GRAVITY_M_S2 = 9.80665 m/s²`; supply override for non-Earth conditions.

### Nusselt number correlations

`nusselt(dto, props) → NusseltResult`

Runs only the selected (or auto-picked) correlation. `compareAll` is handled by
`NusseltCompareService`, not by a loop over every geometry correlation.

Selects correlation based on `geometry` + flow regime (forced forced/natural/mixed):

| Geometry key | Regime | Correlation |
|---|---|---|
| `pipe_forced` | forced, Re < 2300 | Sieder-Tate (laminar) |
| `pipe_forced` | forced, Re > 10 000 | Dittus-Boelter (turbulent) |
| `pipe_natural` | natural | Churchill-Chu |
| `flat_plate_forced` | forced | Average flat-plate correlation |
| `sphere_forced` | forced | Whitaker sphere correlation |
| `cylinder_forced` | forced | Churchill-Bernstein |
| `annulus_forced` | forced | Dittus-Boelter with hydraulic diameter |

Core result: `{ Nu, h_W_m2K, correlation, regime, rangeValid, warning? }`.

### Characteristic length

`characteristicLength(geometry, dimensions) → number`  
Maps geometry key to the correct dimension from `GeometryDimsDto`
(pipe, cylinder and sphere → `a` = radius, characteristic length \(2a\);
packed-bed and fluidized-bed particle → `a` = diameter).

---

## 5. DimensionlessCalculationService

**File:** `services/dimensionless-calculation.service.ts`  
**Purpose:** Orchestration layer for `/thermodynamics/dimensionless/*` endpoints.
Resolves fluid properties from the flat fluid interface, then delegates to
`DimensionlessNumbersService`.

Implements **Mode B** fluid resolution: given `{fluid|compoundId, T_fluid_K, P_Pa, phase?}`,
obtains `{ρ, μ, Cp, λ, ν}` via `CompoundFluidPropsService` (gas EOS / mixture path, or liquid
equation buckets when `phase: 'liquid'`) before passing them to the pure-math service.
Solids are not resolved here — see **SolidPropertyService** below.

**Condensation geometries** (`condensation_vertical_plate` / `condensation_horizontal_tube` / `condensation_sphere` / `condensation_in_tube` / `condensation_horizontal_tube_bundle` / `condensation_finned_tube`):
injects `CondensationFilmService` for hybrid film props (water auto from \(T_\mathrm{sat}/P\) plus
optional nested `condensation` overrides). Vertical plate auto-picks Nusselt (10.32) /
Kutateladze wavy (10.39) / Labuntsov turbulent (10.40) by \(\mathrm{Re}_\delta\). Horizontal tube uses
Nusselt (10.46) with \(C = 0.729\). Bundle Auto is `nusselt_condensation_bundle`. Finned-tube Auto is `beatty_katz_condensation`. It uses `condensation.eta_f` when supplied; otherwise it computes \(\eta_f\) from `condensation.lambda_f` with Incropera (3.96).
**Refs** ([REFERENCES](../REFERENCES.md)): `Incropera2011`.
Plate
*[Incropera2011, p. 678, eq. 10.32]*
Wavy film
*[Incropera2011, p. 680, eq. 10.39]*
Turbulent film
*[Incropera2011, p. 680, eq. 10.40]*
Horizontal tube, \(C = 0.729\)
*[Incropera2011, p. 684, eq. 10.46]*
Algorithm:
[`HTC_04_FILM_CONDENSATION.md`](../algorithms/heat-transfer-coefficient/HTC_04_FILM_CONDENSATION.md).

**Nucleate `pool_boiling`:** `PoolBoilingFilmService` resolves water auto / overrides
on the saturation line: saturated liquid at \(T_\mathrm{sat}\), vapour density at
\(T_\mathrm{sat}\) and \(P\). \(T_\mathrm{sat}\) is the override, else the boiling
point at \(P\), else `T_fluid_K`. Auto Nu is Rohsenow (`Incropera2011` 10.5). Optional:
Tolubinsky–Kobasko, Cooper, Stephan–Abdelsalam eqs. (6)–(10) by fluid class
with the 1980 kJ groups \(X_3\) and \(X_4\), Gorenflo VDI H2 including
other-fluid \(n\) and \(F(p^*)\) and wall factor (9c).
Printed calculated HTC checkpoints: [`HTC_03_NUCLEATE_BOILING.md`](../algorithms/heat-transfer-coefficient/HTC_03_NUCLEATE_BOILING.md) §13.
`PoolBoilingRangeService` sets `rangeValid` false when \(q=\alpha\Delta T_\mathrm{sat}\) exceeds CHF.
Pool boiling reports `regime: nucleate`; film boiling reports `regime: film`.
Algorithm: [`HTC_03_NUCLEATE_BOILING.md`](../algorithms/heat-transfer-coefficient/HTC_03_NUCLEATE_BOILING.md).

**Film boiling:** `FilmBoilingFilmService` evaluates vapour at \(T_\mathrm{film}\).
Auto: Bromley cylinder \(C=0.62\), Bromley sphere \(C=0.67\), Isachenko vertical \(c=0.943\)
or Hsu–Westwater when \(800<\mathrm{Re}_f<5000\), Berenson horizontal plate \(C=0.425\).
Algorithm: [`HTC_02_FILM_BOILING.md`](../algorithms/heat-transfer-coefficient/HTC_02_FILM_BOILING.md).

**Flow boiling / fluidized bed / CHF:** `FlowBoilingFilmService`, `FluidizedBedFilmService`,
and `ChfService` (`POST /thermodynamics/chf`). `ChfFilmService.isPureWater` tells `ChfService`
whether to leave the subcooling ratio unlimited; other liquids stay at 2.5 or below.
`HtcRegimeHintService` copies the CHF warnings to its notes when the surface is above boiling. Fluidized-bed resolve computes \(U_{mf}\),
\(U_t\), voidage and regime. `FluidizedBedFilmService.limits` returns \(U_{mf}\),
\(U_t\) and the velocity of the highest wall \(h\) (`FluidizedBedOptimum`) without a flow velocity (`POST /thermodynamics/fluidized-bed/limits`). When `particleCompoundId` is set, `SolidPropertyService`
supplies particle \(C_p\) and optional \(\lambda\), and the published solid density
supplies \(\rho_p\). A particle outside its solid window is refused. Gas Auto stays
Molerus. VDI M5 gas and liquid keys are preferred or liquid Auto. Concentric \(h\)
refers to the inner surface.
A rough plate returns a warning and uses the smooth-plate Nu.

### Public methods

| Method | Endpoint |
|--------|---------|
| `reynolds(dto)` | `POST /thermodynamics/dimensionless/reynolds` |
| `prandtl(dto)` | `POST /thermodynamics/dimensionless/prandtl` |
| `grashof(dto)` | `POST /thermodynamics/dimensionless/grashof` |
| `rayleigh(dto)` | `POST /thermodynamics/dimensionless/rayleigh` |
| `nusselt(dto)` | `POST /thermodynamics/dimensionless` — rich pack |
| `nusseltTiny(dto)` | `POST /thermodynamics/dimensionless/nusselt` — `{ Nu, correlation }` or compare pack |
| `htc(dto)` | `POST /thermodynamics/dimensionless/htc` — `{ h_W_m2K }` |

`FluidResolveService.scalars` returns ρ, μ, Cp, λ, ν. `rich` adds validity for API packs.
A liquid resolve refuses `(T, P)` outside the compound liquid window.
`NusseltCompareService.nusseltCompare` fills `allCorrelations`. Process callers
(`RecuperatorHtcService`, `MultilayerWallService`) use tiny `htc()`.
`POST /thermal-exchange/recuperator-htc` returns `{ alphaOverall_Wm2K }`.
The Processes HTC UI pack (`HtcSectionService`) is documented in
[`THERMODYNAMICS_HTC_SERVICES.md`](THERMODYNAMICS_HTC_SERVICES.md).

---

## 6. RadiationService

**File:** `services/radiation.service.ts`  
**Purpose:** Radiation heat transfer for participating gas mixtures (CO₂ + H₂O)
and surface-to-surface radiation.

### Public methods

#### `gasEmissivity(pH2O, pCO2, L, T_K) → number`
Effective emissivity of a CO₂/H₂O gas mixture — **Hottel–Mikheev** correlation:
```
pSum = pCO₂ + pH₂O
k    = (0.78 + 1.6·pH₂O − 0.1·pSum^(L/2)) · (1 − 0.37·T/1000)
ε    = 1 − exp(−k · √(pSum · L))
```
Partial pressures in [atm], mean beam length L in [m].  
Source: [21] Mikheev 1977; ported from legacy `recuperator.js` lines 1120–1145.

#### `gasRadiationHtc(pH2O, pCO2, L, T_gas_K, T_wall_K) → number`
Radiation heat transfer coefficient `α_rad` [W/(m²·K)]:
```
α_rad = ε · σ · (T_gas⁴ − T_wall⁴) / (T_gas − T_wall)
```
Returns 0 when |T_gas − T_wall| < 0.01 K.

#### `surfaceRadiation(T_hot_K, T_cold_K, emissivity, area?) → number`
Stefan-Boltzmann surface radiation: `q = ε · σ · (T_hot⁴ − T_cold⁴)`.

#### `linearisedRadiationCoefficient(T_hot_K, T_cold_K, emissivity) → number`
Linearised form for combined convection-radiation: `α_lin = ε·σ·(T_h²+T_c²)·(T_h+T_c)`.

---

## 7. DiffusionService

**File:** `services/diffusion.service.ts`  
**Purpose:** Binary mass diffusion coefficient for gas pairs.

#### `binaryDiffusion(A, B, T_K, P_atm?) → number` [m²/s]
Delegates to `ChapmanEnskogDiffusion.binary` (Poling atm form, M in g/mol,
σ in Å, Neufeld \(\Omega_D\)):
```
D_AB [cm²/s] = 1.858e-3 · T^(3/2) · √(1/M_A + 1/M_B)
               / (P_atm · σ_AB² · Ω_D(T*))
```
then ×10⁻⁴ → m²/s. Combining rules and Ω shared with CE viscosity
([`CHAPMAN_ENSKOG_VISCOSITY.md`](../algorithms/thermodynamics/CHAPMAN_ENSKOG_VISCOSITY.md)).

---

## 8. AerodynamicsService

**File:** `services/aerodynamics.service.ts` (40 lines — thin, likely incomplete)

#### `dragCoefficient(Re) → number`
Sphere drag coefficient from Re:
- Stokes: Re < 1 → `Cd = 24/Re`
- Intermediate: 1–1000 → `Cd = 24/Re + 6/(1+√Re) + 0.4`
- Newton: Re > 1000 → `Cd ≈ 0.44`

#### `terminalVelocity(d, rho_particle, rho_fluid, mu) → number` [m/s]
Iterative solution for settling velocity in fluid.

> ⚠️ Implementation is thin (40 lines). Review before relying on complex cases.

---

## Numeric Endpoints (`/api/v1/numeric`)

Controller: `numeric.controller.ts`  
DTOs: `backend/src/modules/thermodynamics/dto/` — all exported from `dto/index.ts`  
Response formatting: `backend/src/common/utils/numeric-format/`

| Endpoint | Method / Algorithm | Response shape |
|---|---|---|
| `POST /numeric/brentq` | Brent bracketed root-finding | `{ root, iterations, converged }` |
| `POST /numeric/nelder-mead` | Nelder-Mead simplex (named variables) | `{ variables: {x1, x2, …}, fval }` |
| `POST /numeric/regression/linear` | Least squares | `{ slope, intercept, r2, formula }` |
| `POST /numeric/regression/polynomial` | Polynomial (degree n) | `{ coefficients: {c0…cn}, r2, formula }` |
| `POST /numeric/regression/exponential` | `y = A·e^(B·x)` | `{ A, B, r2, formula }` |
| `POST /numeric/regression/power` | `y = A·x^B` | `{ A, B, r2, formula }` |
| `POST /numeric/regression/levenberg-marquardt` | Non-linear LM | `{ parameterValues, parameterError, iterations, formula }` |

**Nelder-Mead variable naming:** uses named-variable object (`{ x1: 0, x2: 0 }`) — not index arrays.  
**Polynomial coefficients:** ascending order (`c0` = constant, `c1` = linear, …).  
**Formula strings:** always built by helpers in `numeric-format.util.ts` — never constructed inline.

See [THERMODYNAMICS_API_SPEC.md 8](../api/THERMODYNAMICS_API_SPEC.md) for full DTO format.

