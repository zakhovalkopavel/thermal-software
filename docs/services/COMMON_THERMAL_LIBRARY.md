# Common Thermal Library — Reference

**Path:** `backend/src/common/thermal/`  
**Last Updated:** November 2026  

**Purpose:** Shared, framework-agnostic thermophysical data and utilities used by
the thermodynamics module and any future modules that need gas-phase property data.

---

## Structure

```
shared/processed/NASA/
├── nasa7.json                  ← NASA-7 database, read at runtime
└── nasa9.json                  ← NASA-9 database, read at runtime

backend/src/common/thermal/
├── index.ts                    ← barrel export
├── compound/
│   ├── gas/                    ← 24 pure-species CompoundValue objects from compound-data
│   │   ├── registry.ts         ← GAS_REGISTRY: Record<Species, CompoundValue>
│   │   ├── gas-compound-binding.ts
│   │   ├── air.ts
│   │   └── index.ts
│   └── composition/
│       ├── air.composition.ts  ← AIR_MOLE_COMPOSITION (dry air mole fractions)
│       └── index.ts
├── interfaces/
│   └── equation.interface.ts   ← Equation<T> (behavioural contract only)
├── types/                      ← data shapes (CompoundValue, EquationValue, EquationValidity, …)
├── type/                       ← coefficient type aliases (one per file; legacy singular)
│   ├── nasa7-equation.ts
│   ├── nasa9-equation.ts
│   ├── dippr-n107-equation.ts
│   ├── quartic-equation.ts
│   └── …
├── enum/
│   └── ref-key.enum.ts         ← RefKey enum — all literature keys
├── dto/
│   ├── equation-type.dto.ts    ← EquationTypeDto enum
│   └── ref-key.dto.ts          ← (legacy path, kept for compat)
├── constants/
│   ├── physical.constants.ts           ← PHYSICAL_CONSTANTS (R, k_B, N_A, σ, g)
│   ├── standard-conditions.constants.ts ← STANDARD_CONDITIONS (p, T, T_ref)
│   └── index.ts
└── utils/                      ← one export per file, each folder has an index.ts
    ├── common.ts               ← Common helper methods (static)
    ├── equation-validity.ts    ← EquationValidity (warn-and-clamp boundary helpers)
    ├── equation-methods/       ← one class per correlation (NASA-7/9, DIPPR, …)
    ├── nasa/                   ← loader + NasaThermo/NasaMethod interfaces; species shapes in types/
    ├── compound-properties/    ← CompoundPropertyResolver, heatCapacityEntries
    └── compound-data/          ← loaders + static helper classes (CompoundText, CompoundValueBuilder,
                                   CompoundSearch, CompoundGasBounds, CompoundGasConstants); JSON shapes in types/

backend/src/common/chemistry/   ← elements, formulas, compound molar masses (see below)
backend/src/common/utils/       ← numerics: bessel/, root-finding/, optimization/, regression/,
                                   linear-algebra/, quadrature/, interpolation/, math/, numeric-format/
```

---

## Gas Compound Registry (`GAS_REGISTRY`)

**File:** `compound/gas/registry.ts`  
**Type:** `Record<Species, CompoundValue>`

Twenty-four pure-species compounds, keyed by the `Species` enum from the thermodynamics module:

| Key | Name | Mr [kg/mol] | Data sources |
|-----|------|-------------|--------------|
| `N2` | Nitrogen | 0.028014 | NASA-7 (GRI-Mech), Yaws quartic Cp, Sutherland μ (White 2006) |
| `O2` | Oxygen | 0.031999 | NASA-7, Yaws quartic Cp, Sutherland μ |
| `CO2` | Carbon dioxide | 0.044010 | NASA-7, DIPPR 107 Cp (Perry 7th ed.) |
| `H2O` | Water vapour | 0.018015 | NASA-7, polynomial Cp |
| `CO` | Carbon monoxide | 0.028010 | NASA-7, polynomial Cp |
| `H2` | Hydrogen | 0.002016 | NASA-7, polynomial Cp |
| `OH` | Hydroxyl | 0.017007 | NASA-9/NASA-7 (`OH`); formula `HO`; Svehla transport tables, no fitted μ/λ |
| `H` | Atomic hydrogen | 0.00100794 | NASA-9/NASA-7; bound by compound id `atomic_hydrogen` |
| `O` | Atomic oxygen | 0.0159994 | NASA-7 only |
| `CH4` | Methane | 0.016043 | NASA-7, DIPPR 107 Cp |
| `NH3` | Ammonia | 0.017031 | Polynomial Cp |
| `NO` | Nitric oxide | 0.030006 | NASA-7 |
| `NO2` | Nitrogen dioxide | 0.046006 | Polynomial Cp |
| `SO2` | Sulphur dioxide | 0.064065 | Polynomial Cp |
| `SO3` | Sulphur trioxide | 0.080064 | Polynomial Cp |
| `AR` | Argon | 0.039948 | Monatomic: Cp = 5R/2M; Sutherland μ |
| `C2H6`, `C3H8`, `C4H10`, `iC4H10`, `C2H2`, `C3H4`, `aC3H4`, `C3H6` | Fuel gases | IUPAC 2021 sums | Cp NASA-9/NASA-7 only (no tabulated Cp); ΔHf, ΔGf Perry 9th ed. Table 2-95 (DIPPR 801); μ, λ DIPPR 102 (Perry 8th ed. Tables 2-312 / 2-314); LJ Poling 5th ed. App. B (none for allene); Sutherland μ only for C2H6, C3H8, C4H10 (Eakin & Ellington 1963) |
| `air` | Dry air (alias) | 0.028951 | Mixture over `AIR_MOLE_COMPOSITION` |

Each compound object (`CompoundValue`) carries:
- `Mr` — molar mass [kg/mol]
- `enthalpyFormation298?`, `gibbsEnergy298?` — formation data [J/mol]; optional with a NASA key
- `collisionDiameter?` [Å], `epsilonToKb?` [K] — Lennard-Jones parameters for Chapman–Enskog; absent when
  no published value exists (`DiffusionService` / CE \(\mu\) then throw)
- `stockmayerDelta?` [-] — Stockmayer polar parameter when published (CE Stockmayer branch)
- `viscosity: { def, values }` — gas viscosity equations; `def` is the Huber2019 MAPE winner when that
  table covers the species (else the Perry8 → Yaws1999 → VDI2010 → White3 list head). Sutherland is a
  normal `EquationValue` row, used only when it is `def`.
- `nasa7Key?` — exact species key in `shared/processed/NASA/nasa7.json` (e.g. `"N2"`, `"C4H10,isobutane"`)
- `nasa9Key?` — exact species key in `shared/processed/NASA/nasa9.json` (e.g. `"N2"`, `"Air"`)
- `heatCapacity?: { def, values: EquationValue[] }` — tabulated Cp correlations; optional when a NASA key is given

NASA coefficients are **not** stored in the compound files. Every registry species has a `nasa7Key`;
all except CO2, O2 and NO2 have a `nasa9Key` (in `nasa9.json` those keys hold other species — see below).

---

## CompoundValue

**File:** `types/compound-value.type.ts` (data shape — `export type`, not `interface`)

```typescript
export type CompoundValue = {
  name: string;
  chemicalFormula: string;
  Mr: number;                           // kg/mol
  enthalpyFormation298?: number;        // J/mol (optional when a NASA key is present)
  gibbsEnergy298?: number;              // J/mol (optional when a NASA key is present)
  collisionDiameter?: number;           // Å (Lennard-Jones σ; absent without a published value)
  epsilonToKb?: number;                 // K  (Lennard-Jones ε/k)
  stockmayerDelta?: number;             // [-] Stockmayer δ (polar CE)
  criticalTemperature?: number;         // K
  criticalPressure?: number;            // Pa (T_r, P_r density switch)
  criticalVolume?: number;              // m³/mol
  acentricFactor?: number;              // [-]
  coolpropKey?: string;                 // CoolProp fluid NAME → Helmholtz ρ branch + TRANSPORT λ
  nasa7Key?: string;                    // key in shared/processed/NASA/nasa7.json
  nasa9Key?: string;                    // key in shared/processed/NASA/nasa9.json
  heatCapacity?: {                      // optional when a NASA key is present
    def: number;                        // index of default equation
    values: EquationValue[];
  };
  viscosity: { def: number; values: EquationValue[] };
  thermalConductivity: { def: number; values: EquationValue[] };
};
```

`coolpropKey` is compound-data `coolprop[0]` (CoolProp `INFO.NAME` matched by CAS)
and links `shared/sources/coolprop/fluids/<NAME>.json` for Helmholtz \(\rho(T,P)\)
and NIST IR 8209 `TRANSPORT.conductivity` residual \(\lambda^r\)
(`docs/algorithms/thermodynamics/NISTIR_8209_THERMAL_CONDUCTIVITY.md`).
Density solvers live in `modules/thermodynamics/utils/density/`;
conductivity in `utils/conductivity/`; viscosity mixers in `utils/viscosity/`
(see [`HELMHOLTZ_DENSITY.md`](../algorithms/thermodynamics/HELMHOLTZ_DENSITY.md)).

### NASA databases (`utils/nasa-database.ts`)

`shared/processed/NASA/nasa7.json` and `nasa9.json` are the parser output (`make nasa-parse`).
They are read with `fs` on first use and cached
— not imported, so the TypeScript compiler never type-checks the 5 MB files. The directory is found
by walking up from the module, so it works from `src/` (ts-jest, ts-node) and from `dist/`.

| Function | Returns |
|----------|---------|
| `nasa7Species(key)` | `{ name, comment, phase, MW, Tmin, Tmax, nasa7 }` — throws on unknown key |
| `nasa9Species(key)` | `{ name, comment, refCode, phase, MW, Hf298, nasa9 }` — throws on unknown key |
| `compoundNasa7(compound)` / `compoundNasa9(compound)` | the record for `nasa7Key` / `nasa9Key`, or `undefined` |

The NASA-7 validity range comes from the record (`Tmin`/`Tmax`, 200–6000 K for all registry species).

### Heat capacity entries (`utils/heat-capacity-entries.ts`)

`heatCapacityEntries(compound)` → `{ def, values }` is the list every Cp consumer uses:
`heatCapacity.values` (indices kept), then a NASA-9 entry (`nasa9Key`), then a NASA-7 entry
(`nasa7Key`). `def` points to NASA-9, else NASA-7, else `heatCapacity.def` (compounds without NASA data).

---

## EquationValue

**File:** `types/equation-value.type.ts` (data shape — `export type`)

One correlation entry inside `heatCapacity.values[]`:

```typescript
export type EquationValue = {
  type: EquationTypeDto;        // equation family (see below)
  ref: RefKey;                  // literature key — never a raw number
  page?: number;                // page in the reference
  vars: object;                 // coefficient shape depends on `type`
  min: number;                  // valid range lower bound [K]
  max: number;                  // valid range upper bound [K]
};
```

### Supported equation types (`EquationTypeDto`)

| Type | Formula | Coefficient shape |
|------|---------|-------------------|
| `linear` | a + b·T | `{ a, b }` |
| `quadratic` | a + b·T + c·T² | `{ a, b, c }` |
| `cubic` | + d·T³ | `{ a, b, c, d }` |
| `quartic` | + e·T⁴ | `{ a, b, c, d, e }` |
| `maierKelley` | a + b·T + d/T² | `{ a, b, d }` |
| `robieHemingway` | A1 + A2·T + A3/T² + A4/T^0.5 + A5·T², piecewise | `{ ranges: [{ Tmin, Tmax, A1, …, A5 }] }` |
| `dipprN107` | DIPPR 107 (Aly–Lee): c1 + c2·[c3/T / sinh(c3/T)]² + c4·[c5/T / cosh(c5/T)]² | `{ c1, c2, c3, c4, c5 }` |
| `dipprN102` | c1·T^c2 / (1 + c3/T + c4/T²) | `{ c1, c2, c3, c4 }` |
| `nasa7` | 7-coefficient polynomial (Cp, H, S, G) | — read from `nasa7.json` by `nasa7Key`, not here |
| `nasa9` | 9-coefficient (variable ranges) | — read from `nasa9.json` by `nasa9Key`, not here |
| `dipprN114` | DIPPR-114: c1²/τ + c2 − 2·c1·c3·τ − … − c4²·τ⁵/5, τ = 1 − T/Tc (RangeError at T ≥ Tc) | `{ Tc, c1, c2, c3, c4 }` |
| `trcCp` | TRC: a0 + (a1/T²)·e^(−a2/T) + a3·y² + (a4 − a5/(T − a7)²)·y⁸ (Cp/R, k = R) | `{ a0, …, a7, I, J }` |
| `shomate` | a + b·T + c·T² + d·T³ + e/T², piecewise | `{ ranges: [{ Tmin, Tmax, a, b, c, d, e }] }` |
| `zabranskySpline` | a1 + a2·θ + a3·θ² + a4·θ³, θ = T/100, piecewise (Cp/R, k = R) | `{ ranges: [{ Tmin, Tmax, a1, …, a4 }] }` |
| `zabranskyQuasiPolynomial` | a1·ln(1 − Tr) + a2/(1 − Tr) + a3 + a4·Tr + a5·Tr² + a6·Tr³ (Cp/R, k = R; RangeError at T ≥ Tc) | `{ Tc, a1, …, a6 }` |
| `dipprN101` | DIPPR-101: exp(c1 + c2/T + c3·ln T + c4·T^c5) | `{ c1, c2, c3, c4, c5 }` |
| `ppds9` | PPDS 9: e·exp(a·s^(1/3) + b·s^(4/3)), s = (c − T)/(T − d) | `{ a, b, c, d, e }` |
| `ppds10` | PPDS 10: ρc + a·τ^0.35 + b·τ^(2/3) + c·τ + d·τ^(4/3) (ρc above Tc) | `{ Tc, rhoc, a, b, c, d }` |
| `ppds12` | PPDS 12: R·Tc·(a·τ^(1/3) + b·τ^(2/3) + c·τ + d·τ² + e·τ⁶) (0 above Tc) | `{ Tc, a, b, c, d, e }` |
| `dipprN106` | DIPPR-106: c1·τ^(c2 + c3·Tr + c4·Tr² + c5·Tr³) (0 above Tc) | `{ Tc, c1, …, c5 }` |
| `wagner25` | Wagner 2.5/5: Pc·exp((a·τ + b·τ^1.5 + c·τ^2.5 + d·τ⁵)/Tr) (Pc above Tc) | `{ Tc, Pc, a, b, c, d }` |
| `sutherland` | y0·(T/T0)^1.5·(T0 + S)/(T + S) | `{ y0, T0, S }` |
| `powerLaw` | y0·(T/T0)^n | `{ y0, T0, n }` |

> The types from `dipprN114` down are specified in [NEW_EQUATION_TYPES_SPEC.md](NEW_EQUATION_TYPES_SPEC.md).
> `dipprN101`, `ppds9`, `dipprN106` and `wagner25` have no closed-form antiderivative: `integral` uses
> `gaussLegendre20` from `min` (298.15 K when `min` is unbounded). The piecewise types (`shomate`,
> `zabranskySpline`, `robieHemingway`) integrate cumulatively from `ranges[0].Tmin`, continuous across
> range boundaries.

> NASA data is referenced by key on `CompoundValue`, never written into `heatCapacity.values[]`.
> See [CONVENTIONS.md §6](../CONVENTIONS.md) for the rule.

---

## EquationValidity

**File:** `utils/equation-validity.ts`  
**Data shape:** `types/equation-validity.type.ts` (same name in the type space — import the class
from `utils/`, the status object from `types/`).

Static helpers for warn-and-clamp boundary metadata on compound equation evaluations:

| Method | Role |
|--------|------|
| `clampLimits(min, max)` | Null range → ±Infinity + `rangeUnknown` |
| `buildTemperatureValidity(T, min, max, opts?)` | Single-T status (`none` / `clamped` / `extrapolated`) |
| `buildAverageValidity(T1, T2, min, max)` | Endpoint merge for averages |
| `evaluateEquation(entry, T)` | Value + validity at T |
| `evaluateEquationAverage(entry, T1, T2)` | Average over effective interval |
| `aggregateMixtureValidity(components)` | Mixture `allInRange` roll-up |

Used by `CompoundPropertyResolver`, `CompoundGasBounds`, NASA thermo evaluation, and gas/transport
services. Policy: empirical equations clamp; NASA H/S/G may extrapolate with boundary Cp.

---

## CompoundPropertyResolver

**File:** `utils/compound-properties/compound-property-resolver.ts`  
**Usage:** All property evaluations **must** go through this class — never call equation-method
classes directly from business logic (see [CONVENTIONS.md §7](../CONVENTIONS.md)).

```typescript
const resolver = new CompoundPropertyResolver(N2);

// Cp [J/(mol·K)] — uses default equation (def index), or nasa9/nasa7 if present
const cp = resolver.heatCapacity(1000);

// Select by RefKey or by index
const cp = resolver.heatCapacity(1000, RefKey.Yaws1999);
const cp = resolver.heatCapacity(1000, 0);

// Enthalpy, entropy, Gibbs from NASA-9, else NASA-7 (NaN without NASA keys)
const h = resolver.enthalpy(1000);     // J/mol
const s = resolver.entropy(1000);      // J/(mol·K)
const g = resolver.gibbsEnergy(1000);  // J/mol

// Saturation pressure [Pa] when `vaporPressure` is present on the compound
const psat = resolver.vaporPressure(373.15);
```

Default for `heatCapacity`, `enthalpy`, `entropy`, `gibbsEnergy`: **NASA-9 > NASA-7** (> `def` index
polynomial for Cp). NASA-7 stays selectable with `preferred = RefKey.NASA7`.

### Solid phase (no NASA): Cp-integral path

`CompoundValueBuilder.forSolid(id)` builds a solid `CompoundValue` without gas viscosity
(`viscosity` absent; solid `thermalConductivity` included when published; `entropy298` = S°298
[J/(mol·K)]). It reads solid-phase ΔHf°298, S°298, ΔGf°298, `equations.heatCapacity.solid`,
optional `equations.thermalConductivity.solid`, and condensed NASA keys (liquid `(L)` and
gas-phase species skipped; canonical lowercase `(a)` / `(s)` / `(cr)` preferred over mixed-case
duplicates) via `CompoundSolidData`.
`CompoundSolidBounds` and `GET /compounds/:id/solid-bounds` report the solid T window
(`capable` when solid Cp or condensed NASA keys exist; phase window `[…, Tm]`).
When `properties.decompositionTemperature` is published, every phase window’s `Tmax` is capped
at Td (`CompoundDecomposition`) **when Td lies above that phase’s lower bound** so UI / calculators
do not offer properties above decomposition. If Td is at or below the phase floor (ambient parse
artifacts, or Td ≈ Tm), it is exposed as advisory only and does not collapse the window.
`properties.estimatedDecompositionTemperature` (offline NSRDS-21 Arrhenius / Stern equilibrium;
shape `{value, method, reaction, ref:[RefKey,page]}` — see
[`DECOMPOSITION_TEMPERATURE_ESTIMATION.md`](../algorithms/DECOMPOSITION_TEMPERATURE_ESTIMATION.md))
is exposed as `estimatedDecompositionTemperature_K` on gas/liquid/solid bounds and gas-constants for
comparison with experimental Td. It is a **soft** advisory only — it never hard-caps `Tmax`.
A soft message is attached when the estimate is published.

**Solids are not fluids.** Calculator / Other-materials solid Cp and optional λ use
`SolidPropertyService` and `POST /thermodynamics/solid/*` — see
[`SOLID_PROPERTIES_API_SPEC.md`](../api/SOLID_PROPERTIES_API_SPEC.md). Do not route solids
through `FluidPropertyService` or `CompoundFluidPropsService`.

`CompoundLiquidValue.fromId(id, preferredNasa9Key?)` builds a liquid end-member `CompoundValue`
(NASA `(L)` keys via `CompoundLiquidData`; optional preferred key such as `CaO(L)`). Used by
Engine C ideal-liquid Gibbs minimisation. Gas transport is not required.

`CompoundLiquidValue.forTransport(id)` builds a liquid `CompoundValue` with whichever liquid
`heatCapacity`, `viscosity`, `thermalConductivity` and `density` [kg/m³] equations exist
(throws only when none are published). Missing props stay unavailable (NaN). Fluid / Other-materials
`phase: 'liquid'` uses this partial set. Full μ∧λ∧ρ∧Cp (`hasTransport`) remains required for HTC
and search `liquidsOnly`. Search `solidsOnly` keeps compounds with solid heat
capacity (or condensed NASA keys) and a published density or molar volume.
`CompoundPropertyResolver.densityResult` evaluates ρ;
`enthalpyVaporizationResult` evaluates ΔH_vap [J/mol] when the liquid bucket is published
(used for water \(h_{fg}\) in film condensation). `surfaceTensionResult` evaluates liquid
\(\sigma\) [N/m] from the `surfaceTension` bucket (nucleate pool boiling). `forTransport`
attaches `vaporPressure` and `surfaceTension` when those buckets exist.
`CompoundFluidPropsService` uses the density
bucket instead of gas EOS. `CompoundLiquidBounds`
(`capable` = any liquid Cp/μ/λ/ρ **and** a real `[Tm, Tb(P)]` span at this P) and
`GET /compounds/:id/liquid-bounds` report the liquid phase window `[Tm, Tb(P)]` (equation ranges
do not shrink it). Liquid fluid and HTC resolves refuse `(T, P)` outside that window. When `Tb(P) ≤ Tm` (sublimation, e.g. CO₂ at 1 atm), `capable` is false and no
window is invented from equation ceilings. `Tb(P)` comes from the vapour-pressure solve at the
requested P (extrapolated when outside the published span); the normal boiling point is used only
near 1 atm when no VP solution exists. `CompoundGasBounds` reports
`[Tb(P), widest gas correlation ceiling]` and `capable` when any gas Cp/NASA/μ/λ exists (partial OK;
full μ∧λ∧Cp remains `hasGasTransport`). Search `gasesCapable` matches `hasGasData`.
`CompoundValueBuilder.fromId(id)` builds the same partial gas set (throws only when none of those
exist). `CompoundFluidPropsService` soft-fails missing Cp / μ / λ as NaN so fluid / Prandtl
endpoints still return the published properties (e.g. ammonium carbamate gas μ, liquid μ/λ).

`CompoundGasConstants.forCompound(id)` and `GET /compounds/:id/gas-constants` return T-independent
gas scalars (M, Tm, normal Tb ≈1 atm, Td and Td (est.) when published, LJ σ/ε/kB, Stockmayer δ,
critical props, acentric factor, dipole, gas-phase ΔHf°298 / ΔGf°298). Registry keys and catalogue
ids resolve like gas-bounds; composition fluids such as `air` map from `FLUID_REGISTRY`. Null when
unpublished. Pressure-dependent \(T_b(P)\) remains on gas-bounds only. The constants table omits
rows that are null for every shown species (so Td / Td (est.) appear only when published).

`CompoundPhaseConstants.forCompound(id)` returns the T-independent scalars split into `common`, `gas`, `liquid`
and `solid` (the Other materials constants table shows the abbreviation and the short name); `CompoundGasData.nasaKeys(meta)` / `hasNasa(meta)` select gas-phase NASA species only;
`CompoundSolidDensity.kgPerM3(id)` / `ofRecord(record)` return the solid density and never a liquid or gas value.
Source order and routes: [`SOLID_PROPERTIES_API_SPEC.md` §5](../api/SOLID_PROPERTIES_API_SPEC.md).

When no NASA key is set but `enthalpyFormation298`, `entropy298` and Cp exist,
`enthalpy` / `entropy` / `gibbsEnergy` use `SolidThermoFromCp` at
\(T_{ref}=298.15\) K (`STANDARD_CONDITIONS.THERMOCHEMICAL_REFERENCE_TEMPERATURE_K`):

\[
H = \Delta H_f^{298} + \int_{T_{ref}}^{T} C_p\,dT,\quad
S = S^{298} + \int_{T_{ref}}^{T} \frac{C_p}{T}\,dT,\quad
G = H - TS
\]

\(\int C_p\,dT\) uses the equation's closed-form antiderivative; \(\int C_p/T\,dT\) uses composite
Gauss–Legendre (panels from `SOLID_THERMO`). Outside the Cp range, boundary Cp is held constant.
Without data the result is NaN with a message; `viscosityResult` / `thermalConductivityResult`
return NaN (`'No viscosity/conductivity data'`) when the bucket is absent.

### NASA thermodynamics (`utils/nasa-thermo.ts`)

`compoundNasaThermo(compound)` → `{ ref, Tmin, Tmax, cp, enthalpy, entropy, gibbsEnergy }` from NASA-9
(`nasa9Key`), else NASA-7 (`nasa7Key`), else `undefined`. H is formation-referenced, S absolute;
outside `[Tmin, Tmax]` H and S are extrapolated with the boundary Cp and G = H − T·S. Used by
`CompoundPropertyResolver` and `GasPropertiesService`.

---

## Physical Constants (`constants/`)

Exported from `common/thermal` as two grouped objects:

```typescript
PHYSICAL_CONSTANTS = {                     // CODATA 2018
  GAS_CONSTANT_J_MOLK:     8.31446261815324, // Universal gas constant [J/(mol·K)]
  BOLTZMANN_J_K:           1.380649e-23,     // Boltzmann constant [J/K]
  AVOGADRO_PER_MOL:        6.02214076e23,    // Avogadro constant [1/mol]
  STEFAN_BOLTZMANN_W_M2K4: 5.67037441918e-8, // Stefan–Boltzmann constant [W/(m²·K⁴)]
  STANDARD_GRAVITY_M_S2:   9.80665,          // Standard gravity [m/s²]
}
STANDARD_CONDITIONS = {
  PRESSURE_PA:    101_325,                   // Standard atmospheric pressure [Pa]
  TEMPERATURE_K:  293.15,                    // Standard reference temperature [K] (20 °C)
  THERMOCHEMICAL_REFERENCE_TEMPERATURE_K: 298.15, // Reference temperature of formation enthalpies [K]
}
```

The objects are not `as const`: a literal type would break default parameters such as
`P_Pa = STANDARD_CONDITIONS.PRESSURE_PA`.

`Common` (`utils/common.ts`) keeps only the helper methods (`logarithmicAverage`, `average`, `validInterval`, `isValidInterval`, `equation`).

Compound-data and boundary helpers follow the same **static utility class** pattern (not free-function
`*.util.ts` files): `CompoundText`, `CompoundValueBuilder`, `CompoundSearch`, `CompoundGasBounds`,
`CompoundGasConstants`, `CompoundGasRecord`, `CompoundGasEquationSpan`, `EquationValidity`. See [CONVENTIONS.md §1](../CONVENTIONS.md).

---

## Chemistry Library (`backend/src/common/chemistry/`)

| Folder | Exports |
|---|---|
| `elements/` | `PERIODIC_TABLE` (118 elements, CIAAW Abridged Standard Atomic Weights 2024; `null` for elements without a standard atomic weight), `ElementSymbol`, `atomicMass(symbol)` [kg/mol] |
| `formula/` | `parseFormula(formula)` — nested `()`/`[]` groups, decimal counts, `·`/`*` adducts; `calculateMolarMass(formula)` [kg/mol] |
| `compounds/` | `COMPOUND_LIBRARY` — every compound the application uses, keyed by formula, with its molar mass [kg/mol]; `molarMass(formula)` (library value, else calculated from the formula); `molarMassGramsPerMol`, `molarMassTableGramsPerMol` for models that work in g/mol |
| `constants/` | `CHEMISTRY.GRAMS_PER_KILOGRAM` |

`COMPOUND_LIBRARY` is the single source of molar masses:

- gas compounds link to it (`Mr: COMPOUND_LIBRARY.CO2.molarMass_kg_mol`);
- the refractory viscosity tables (`MOLAR_MASSES`, `NAKAMOTO_2007.molarMass`, Iida η₀ keys) list
  only their component keys and take the values from the library;
- combustion `ATOMIC_MASS` is built from `atomicMass()`.

A new compound (e.g. a new equilibrium species) gets its molar mass from `molarMass(formula)`
without a library entry; add an entry only when a tabulated value must be used.

---

## Numeric Utilities (`backend/src/common/utils/`)

One function per `*.util.ts` file, grouped by topic; import from the folder (`index.ts`).

### `quadrature/`
Gauss-Legendre (`gaussLegendre`, `gaussLegendre20`, `GAUSS_LEGENDRE_TABLES`), Simpson,
Clenshaw-Curtis and `adaptiveIntegrate`.  
Used only when no closed-form antiderivative exists (e.g., `dipprN102` with non-integer
exponent — see [CONVENTIONS.md §4](../CONVENTIONS.md)).

### `root-finding/`, `optimization/`, `regression/`, `linear-algebra/`, `interpolation/`
Wrappers named after their SciPy equivalents (`brentq`, `brent`, `nelderMead`, `luSolve`,
`cubicSpline`, …).  
**Never import underlying packages directly in business logic** — use these wrappers
(see [NUMERICAL_METHODS_CONVENTION.md](../NUMERICAL_METHODS_CONVENTION.md)).  
`cubicSpline` is used by `MetalThermalService` for tabulated alloy properties.

### `bessel/`, `math/`
Bessel functions J₀, J₁, Y₀, Y₁ and J₀ roots; modified Bessel I₀, I₁, K₀, K₁ and their exponentially scaled forms; `logMean`; `erfc`.

### `numeric-format/`
Formula-string builders for regression responses.  
All `/numeric/regression/*` endpoints must use these helpers — never construct formula
strings inline in a controller.

---

## Air Composition (`compound/composition/air.composition.ts`)

`AIR_MOLE_COMPOSITION` — dry air mole fractions used by the `"air"` fluid alias:

```typescript
{ N2: 0.7809, O2: 0.2095, AR: 0.0093, CO2: 0.0003 }
```

---

## RefKey Enum (`enum/ref-key.enum.ts`)

Every coefficient set that originates from a literature source **must** reference a `RefKey`
value. Never use raw integers as reference identifiers.

See [REFERENCES.md](../REFERENCES.md) for the full bibliography (author, year, ISBN/URL)
keyed by `RefKey`. The enum is generated from `shared/references/references.json`
(`make references-generate`), together with `REFERENCES_META` and the Python mirror.

---

## Adding a New Gas Compound

1. Create `compound/gas/<formula>.ts` exporting one `const` of type `CompoundValue`.
2. Set `nasa7Key` / `nasa9Key` to the exact species keys in `shared/processed/NASA/nasa7.json` /
   `nasa9.json` (isomers carry a suffix, e.g. `"C3H4,propyne"`). `heatCapacity` only for tabulated
   fits that are not NASA polynomials; omit it when there are none. Check that NASA-9 H(298.15) equals
   `enthalpyFormation298` — some `nasa9.json` keys (CO2, O2, NO2) hold data of another species;
   the `NASA-9 datasets` test in `gas-compounds.spec.ts` does this for the registry.
3. Every `EquationValue` must have `ref: RefKey.Xxx` pointing to `docs/REFERENCES.md`.
4. Add the compound to `compound/gas/registry.ts` under the matching `Species` key.
5. Add a `Species` enum entry if it doesn't exist yet.
6. Write a test in `backend/test/unit/thermal/compound/` verifying Cp at a known T.
7. Update `docs/services/COMMON_THERMAL_LIBRARY.md` (this file) — add a row to the registry table.
8. Update `docs/migration/IMPLEMENTATION_STATUS.md`.

