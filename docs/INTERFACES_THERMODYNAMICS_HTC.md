# Thermodynamics HTC DTOs

Split from [`INTERFACES_IMPLEMENTATION_INDEX.md`](INTERFACES_IMPLEMENTATION_INDEX.md) because that file is at the 500-line docs limit.

| DTO | Role |
|---|---|
| `ChfInputDto` / `ChfOverridesDto` / `ChfResultDto` | `POST /thermodynamics/chf` |
| `LeidenfrostInputDto` / `LeidenfrostResultDto` | `POST /thermodynamics/leidenfrost`; optional `method` forces one model |
| `FlowBoilingInputDto` | Nested `flowBoiling` on `DimensionlessInputDto` |
| `FluidizedBedInputDto` | Nested `fluidizedBed` on `DimensionlessInputDto`; optional `particleCompoundId`; `U_mf_m_s` optional; optional `C_A` |
| `FluidizedBedLimitsDto` | `POST /thermodynamics/fluidized-bed/limits`: \(U_{mf}\), \(U_t\) and the velocity of the highest wall \(h\) |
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
| `GeometryListEntryDto.description` | Object-form name; convection regime is not part of the form |
| `DimensionlessInputDto.transferSide` / `compareKeys` | Side filter (400 on mismatch); selected comparison keys |
| `HtcSurfaceInputDto` | Nested `surface`: material id/kind, scalar \(\varepsilon\), Carbajo \(\gamma\), Leidenfrost gate inputs, and optional `leidenfrostMethod` |
| `GasRadiationInputDto` | Nested `gasRadiation` enclosure for external gas \(L\) |
| `KobaskoHintInputDto` | Nested `kobasko` on `DimensionlessInputDto`: \(T_\mathrm{o}\), \(R\), object geometry and dimensions for \(\alpha_\mathrm{conv}\) |
| `RegimeHintDto` / `RankedCorrelationDto` | Predicted regime, Kobasko \(T_\mathrm{II}\) / \(T_\mathrm{I}\), CHF wall, and ranked correlation row |
| `DimensionlessResultDto` HTC pack fields | `regimeHint`, `correlations`, radiation split |
| `FlowRegime.NUCLEATE` / `FlowRegime.FILM` | Pool and film boiling packs; `isNatural` is false |
| `CorrelationListEntryDto.title` | Literature name on `GET /thermodynamics/correlations` |
| `SolutionHtcQueryDto.preferredCorrelation` / `compareAll` / `compareKeys` | Solution correlation choice and comparison set |
| `SolutionHtcResultDto.regimeHint` / `correlations` / `allCorrelations` | Same hint on `POST /solutions/htc`; ranked keys and optional compare pack |
| `SolutionHtcSweepQueryDto.axis` | `temperature`, `massFraction`, or `surfaceTemperature` |
| `SolutionHtcSweepQueryDto.surface` / `T_initial_K` / `partRadius_m` | Same Kobasko \(T_\mathrm{I}\) inputs as `SolutionHtcQueryDto` |
| `SolutionHtcPointDto.T_surface_K` | Wall temperature of that evaluation |
