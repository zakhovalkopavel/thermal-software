# Thermodynamics HTC DTOs

Split from [`INTERFACES_IMPLEMENTATION_INDEX.md`](INTERFACES_IMPLEMENTATION_INDEX.md) because that file is at the 500-line docs limit.

| DTO | Role |
|---|---|
| `ChfInputDto` / `ChfOverridesDto` / `ChfResultDto` | `POST /thermodynamics/chf` |
| `FlowBoilingInputDto` | Nested `flowBoiling` on `DimensionlessInputDto` |
| `FluidizedBedInputDto` | Nested `fluidizedBed` on `DimensionlessInputDto`; `U_mf_m_s` optional; optional `C_A` |
| `FluidizedBedResultDto` | Nested `fluidizedBed` on `DimensionlessResultDto`: limits, voidage, regime, wall and particle \(h\) |
| `FilmBoilingInputDto.sigma` | Berenson plate surface tension |
| `CondensationFilmInputDto` `G_kg_m2s`, `x`, `Pc_Pa` | In-tube condensation |
| `CondensationFilmInputDto.eta_f` | Beatty–Katz fin efficiency; omit to compute it |
| `CondensationFilmInputDto.lambda_f` | Fin conductivity [W/(m·K)] when `eta_f` is omitted |
| `DimensionlessInputDto.wallCondition` / `heatedWall` | Laminar duct Nu |
| `WallCondition` / `HeatedWall` | `uniform_T` \| `uniform_q`; `inner` \| `outer` \| `both` \| `one` |
| `FlowGeometry.INCLINED_CAVITY` | Inclined enclosure; `angle_deg` from horizontal |
| `FlowGeometry.CONDENSATION_HORIZONTAL_TUBE_BUNDLE` | Needs `N_L` |
| `FlowGeometry.CONDENSATION_FINNED_TUBE` | Needs `a`, `e`, `p`, `c` |
| `GeometryListEntryDto.transferSide` | `internal` or `external` on `GET /geometry/list` |
| `DimensionlessInputDto.transferSide` / `compareKeys` | Side filter (400 on mismatch); selected comparison keys |
| `HtcSurfaceInputDto` | Nested `surface`: material id/kind, scalar \(\varepsilon\), and optional Leidenfrost gate inputs |
| `GasRadiationInputDto` | Nested `gasRadiation` enclosure for external gas \(L\) |
| `RegimeHintDto` / `RankedCorrelationDto` | Predicted regime, boiling-curve windows (`criticalTemperature_K`), and ranked correlation row |
| `DimensionlessResultDto` HTC pack fields | `regimeHint`, `correlations`, radiation split |
| `FlowRegime.NUCLEATE` / `FlowRegime.FILM` | Pool and film boiling packs; `isNatural` is false |
| `CorrelationListEntryDto.title` | Literature name on `GET /thermodynamics/correlations` |
| `SolutionHtcQueryDto.preferredCorrelation` / `compareAll` / `compareKeys` | Solution correlation choice and comparison set |
| `SolutionHtcResultDto.regimeHint` / `correlations` / `allCorrelations` | Same hint on `POST /solutions/htc`; ranked keys and optional compare pack |
