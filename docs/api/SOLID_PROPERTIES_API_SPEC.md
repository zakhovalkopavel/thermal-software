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

| Method | Path | Body | Result |
|--------|------|------|--------|
| `POST` | `/thermodynamics/solid/cp` | `{ compoundId, T_K }` | `Cp_J_kgK`, `molecularWeight_kg_mol`, `compoundId`, `T_K`, `validity?` |
| `POST` | `/thermodynamics/solid/thermal-conductivity` | `{ compoundId, T_K }` | `lambda`, `compoundId`, `T_K`, `validity?` |
| `GET` | `/compounds/:id/solid-bounds` | — | `capable`, `Tmin_K`, `Tmax_K`, `meltingPoint_K`, … |

`thermal-conductivity` returns **400** when no solid λ equation is published for that compound.
Callers treat λ as optional (e.g. Other materials shows λ only when the call succeeds).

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

## 5. Frontend

Other materials uses `MaterialPhase = 'gas' | 'liquid' | 'solid'`:

- **gas / liquid** → existing fluid hooks (`usePureGasProperties` → `/thermodynamics/fluid/*`)
- **solid** → `useSolidCompoundProperties` → `/thermodynamics/solid/*`

`FluidPhase` stays `'gas' | 'liquid'` only.
