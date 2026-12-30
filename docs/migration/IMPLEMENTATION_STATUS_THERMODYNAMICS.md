# Thermodynamics module implementation status

Split from [`IMPLEMENTATION_STATUS.md`](IMPLEMENTATION_STATUS.md) to keep the parent
under the 500-line docs limit. Detail log:
[`IMPLEMENTATION_STATUS_THERMO_LOG.md`](IMPLEMENTATION_STATUS_THERMO_LOG.md).

**Base path:** `backend/src/modules/thermodynamics/`

## Structure
- [x] `thermodynamics.module.ts`
- [x] `thermodynamics.controller.ts` (dimensionless + HTC endpoints)
- [x] `thermodynamics-fluid.controller.ts` (fluid/gas property endpoints)
- [x] `numeric.controller.ts` (Brent, Nelder-Mead, regression endpoints)

## Services

| Service | Lines | Tests | Notes |
|---------|-------|-------|-------|
| `fluid-property.service.ts` | 295 | ✅ Added | Cp/μ/ρ/λ; geometry list includes `transferSide` |
| `dimensionless-calculation.service.ts` | 153 | ✅ Added | rich `/dimensionless`; tiny `nusseltTiny` / `htc` |
| `fluid-resolve.service.ts` / `nusselt-compare.service.ts` | 158 / 39 | ✅ Added | tiny scalars vs rich validity; `allCorrelations`; `compareKeys` |
| `gas-properties.service.ts` | 297 | ✅ Present | NASA H/S/G + Cp (97 lines) |
| `radiation.service.ts` | 165 | ✅ Full (192 lines) | |
| `dimensionless-numbers.service.ts` | 232 | ✅ Added | selected correlation only |
| `transport.service.ts` | 263 | ✅ Present | mixture λ/μ (180 lines) |
| `diffusion.service.ts` / `aerodynamics.service.ts` | 67 / 40 | ✅ Added | Wilke D; Ergun ΔP/L |
| `compound-fluid-props.service.ts` | 187 | ✅ Present | 103 lines |
| `htc-section.service.ts` | 63 | ✅ via pack | UI pack: hint, rank, gas radiation |
| `htc-regime-hint.service.ts` | 149 | ✅ Added | condensation / convection / boiling hint; UI preselects it |
| `htc-correlation-rank.service.ts` | 86 | ✅ Added | selected or Auto, in-range fluid fit, out-of-range |
| `htc-gas-radiation.service.ts` | 112 | ✅ Added | \(h_\mathrm{conv}\), \(h_\mathrm{rad}\), \(L\), skip reasons |

## DTOs (25+ files) — ✅ Complete
Tiny `nusselt-tiny-result.dto.ts` / `htc-tiny-result.dto.ts` sit beside the rich pack in `dto/index.ts`.
HTC pack DTOs: `htc-surface-input.dto.ts`, `gas-radiation-input.dto.ts`, `regime-hint.dto.ts`, `ranked-correlation.dto.ts`.

## Types (4 files) — ✅ Complete
- [x] `known-fluid.type.ts` + `KnownFluids` — named fluids = `FLUID_REGISTRY` keys (+ `gas_mix`); no separate allowlist
- [x] `correlation-name.type.ts`; `fluid-transport-scalars.type.ts`; `resolved-fluid-props.type.ts`
- [x] `flow-regime.type.ts`
- [x] `regime-hint.type.ts`; `ranked-correlation.type.ts`; `gas-radiation-split.type.ts`

## Interfaces / catalogue types — ✅ Complete
- [x] fluid catalogue shapes → `types/flow-mode-entry.type.ts` etc. (Phase 8)
- [x] `nusselt-result.interface.ts`
- [x] `geometry-catalogue-row.type.ts`

## Controller test
- [x] `thermodynamics-fluid.controller.spec.ts` — geometry list `transferSide`

## Documentation
- [x] [`docs/api/THERMODYNAMICS_API_SPEC.md`](../api/THERMODYNAMICS_API_SPEC.md) — API conventions (input format, DTOs, Swagger rules)
- [x] [`docs/api/REFRACTORY_API_SPEC.md`](../api/REFRACTORY_API_SPEC.md) — Refractory API conventions
- [x] `docs/services/THERMODYNAMICS_SERVICES.md` — Service method reference (formulas, correlations)
- [x] [`docs/services/THERMODYNAMICS_HTC_SERVICES.md`](../services/THERMODYNAMICS_HTC_SERVICES.md) — HTC calculator hint, rank, gas radiation
- [x] Algorithm entries in `docs/algorithms/README.md` — thermodynamics section + `docs/algorithms/thermodynamics/`
