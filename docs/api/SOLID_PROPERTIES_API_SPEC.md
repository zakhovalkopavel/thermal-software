# Solid Properties API — Design Conventions

**Status:** Mandatory for `/api/v1/thermodynamics/solid/**` and solid catalogue bounds.  
**Related:** [`THERMODYNAMICS_API_SPEC.md`](./THERMODYNAMICS_API_SPEC.md) (fluids only),  
[`COMMON_THERMAL_LIBRARY.md`](../services/COMMON_THERMAL_LIBRARY.md),  
[`THERMODYNAMICS_SERVICES.md`](../services/THERMODYNAMICS_SERVICES.md) § SolidPropertyService.

---

## 1. Solids are not fluids

Solid thermophysical properties **must not** share the flat fluid interface
(`fluid` / `composition` / `phase: 'gas'|'liquid'` / Prandtl / viscosity / fluid density).

| Concern | Fluid stack | Solid stack |
|---------|-------------|-------------|
| HTTP prefix | `/thermodynamics/fluid/*` | `/thermodynamics/solid/*` |
| Identity | `fluid` or `compoundId` (+ optional `composition`) | `compoundId` only |
| Orchestration | `FluidPropertyService` | `SolidPropertyService` |
| Dimensionless (Pr, Re, …) | Yes | **No** |
| Typical props | Cp, Cv, γ, μ, ν, ρ, λ, Pr | Cp, M; optional λ |

Do **not** add `phase: 'solid'` to fluid or dimensionless DTOs.

---

## 2. Endpoints

| Method | Path | Body / query | Result |
|--------|------|--------------|--------|
| `POST` | `/thermodynamics/solid/cp` | `{ compoundId, T_K }` | `Cp_J_kgK`, `molecularWeight_kg_mol`, `compoundId`, `T_K`, `validity?` |
| `POST` | `/thermodynamics/solid/thermal-conductivity` | `{ compoundId, T_K }` | `lambda`, `compoundId`, `T_K`, `validity?` |
| `POST` | `/thermodynamics/solid/range-average` | `{ compoundId, T0_K, T1_K }` | `lambda_WmK`, optional `specificHeat_JkgK`, `density_kgm3`, `thermalDiffusivity_m2s`, `notes?` |
| `GET` | `/compounds/solid-conductors` | — | Catalogue of compounds with solid λ (`compoundId`, `name`, `formula`, `group`, `elemental`, `canComputeDiffusivity`) |
| `GET` | `/compounds/:id/solid-bounds` | — | `capable`, `Tmin_K`, `Tmax_K`, `meltingPoint_K`, … |

`thermal-conductivity` / `range-average` return **400** when no solid λ equation is published for that compound.
Callers treat λ as optional (e.g. Other materials shows λ only when the call succeeds).
`range-average` is used by thermal-distribution material lookup at the selected T (T0=T1); picker only offers rows with `canComputeDiffusivity` whose λ window covers T; Cp falls back to standard 298.15 K when the window has no Cp; ρ is the published solid standard density; UI fills `a = λ/(ρ·Cp)`.

---

## 3. Input rules

```typescript
{
  compoundId: string;  // catalogue id from GET /compounds/search
  T_K: number;         // > 0 K — solid temperature (not T_fluid_K)
}
```

- No `fluid`, `composition`, `P_Pa`, or `phase` on solid property bodies.
- Temperature window for UI defaults: `GET /compounds/:id/solid-bounds`
  (`capable` when solid Cp or condensed NASA keys exist; Tmax ≈ min(Tm, solid Cp ceiling)).

---

## 4. Data path

1. `SolidCompoundResolve.fromId(compoundId)` → `CompoundValueBuilder.forSolid`
2. `CompoundPropertyResolver` evaluates solid Cp (equation and/or condensed NASA) and optional solid λ
3. Results are mapped by `SolidPropertyService` — **never** via `CompoundFluidPropsService`

Formation / Gibbs for solids (Engine C) remains on the common library path
(`SolidThermoFromCp`); this API exposes the Other-materials / calculator surface only.

---

## 5. Properties by state (`/compounds/:id/phase-*`)

Implemented by `CompoundPhasePropertiesService` (`backend/src/modules/compounds/services/`). The routes cover
gas, liquid and solid, so the fluid and dimensionless DTOs keep `FluidPhase = 'gas' | 'liquid'`.

| Method | Path | Body | Returns |
|--------|------|------|---------|
| `GET` | `/compounds/:id/phase-constants` | — | `{ id, common, gas, liquid, solid }`: T-independent scalars |
| `POST` | `/compounds/:id/phase-properties` | `{ phase, temperatures_K[], P_Pa? }` (≤ 101 temperatures, default 101325 Pa) | `{ id, phase, P_Pa, rows[] }` |

**`constants(id)`** — `common` holds values of the compound (M, Tm, Tb, Td, critical data, …). A value that
belongs to a state is returned only under the state it was published for. Unpublished fields are absent.

**`properties(id, dto)`** — one row per temperature:

- gas: Cp, Cv, γ, ρ, μ, ν, λ, a, Pr, H, S, G;
- liquid: Cp, ρ, μ, ν, λ, a, Pr, σ, ΔHvap, Psat, solubility in water, H, S, G;
- solid: Cp, λ, a, H, S, G.

A field is absent when it is not published, when T is outside the window of the state (`gas-bounds`,
`liquid-bounds`, `solid-bounds`) or outside the range of its correlation. Nothing is clamped, extrapolated or
taken from another state. H, S and G need NASA data of the state, or its own ΔHf°298 and S°298 with a Cp valid
at 298.15 K. For a solid, a = λ/(ρ·Cp) uses the room-temperature density.

Gas properties come from `CompoundFluidPropsService.resolvePublishedGas(compound, T_K, P_Pa)`: when the linked
CoolProp model cannot be evaluated it uses the compound's own correlations, and when no density model covers
(T, P) it omits ρ, ν and a. Calculations keep using `resolve`, which refuses such a state.

**Solid density** (`CompoundSolidDensity.ofRecord`) — first available of: a row tagged solid; the CRC row when the
compound is solid at 298.15 K; M/Vm of the solid; a PubChem row. Liquid and gas values are never used.

**Gas NASA data** (`CompoundGasData`) — condensed NASA species are not offered as gas.

## 6. Frontend

Other materials (`MaterialPhase = 'gas' | 'liquid' | 'solid'`) uses only the two routes above and the bounds:

- the constants table is the same for every selected state; each row is the abbreviation with its subscript, then the
  short name, e.g. `Tₘ (melting point)`; a state value carries its state, e.g. `ρ (density at 25 °C, solid)`;
- the calculated table and chart show the selected state only; changing the state clears them; column headers use a
  subscript where the symbol needs one, e.g. `Cₚ`, `Pₛₐₜ`, `ΔHᵥₐₚ`;
- a property without any valid value is not listed, and nothing is reported as missing;
- a state with constants but no equation can be selected and has no Calculate button;
- temperatures and pressures follow the application units (default °C and bar) without a new request.
