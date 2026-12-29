# Thermodynamics Module — Implementation Checklist

Track each item with `[x]` when done.  
**Prerequisite:** `common/thermal` shared library (recuperator PHASE 1) must be complete first.

---

## PHASE 1 — Scaffolding

- [ ] Create `backend/src/modules/thermodynamics/` directory structure (see CH02)
- [ ] Create `Species` enum
- [ ] Create `GasMixtureInputDto`, `GasPropertiesResultDto`

---

## PHASE 2 — `common/thermal` shared library ✅ COMPLETE

- [x] Add `nasa7 = "nasa7"` to `common/thermal/dto/equation-type.dto.ts`
- [x] Create `common/thermal/type/nasa7-equation.ts` — `Nasa7Coeffs { a1…a7 }`, `Nasa7Equation { low, high, Tswitch }` (named fields, not arrays)
- [x] Create `common/thermal/utils/nasa7-equation-method.ts` — implements `Equation<Nasa7Equation>` + `enthalpy`, `entropy`, `gibbsEnergy`
- [x] Add `nasa7` case to `Common.equation()` dispatch
- [x] Add `nasa9 = "nasa9"` to `common/thermal/dto/equation-type.dto.ts`
- [x] Create `common/thermal/type/nasa9-equation.ts` — `Nasa9Coeffs { a1…a9 }`, `Nasa9Range { Tmin, Tmax, coeffs }`, `Nasa9Equation { ranges }` (modern variable-range format)
- [x] Create `common/thermal/utils/nasa9-equation-method.ts` — implements `Equation<Nasa9Equation>` + `enthalpy`, `entropy`, `gibbsEnergy`
- [x] Add `nasa9` case to `Common.equation()` dispatch
- [x] Add `nasa9?: Nasa9Equation` top-level field to `CompoundValue` interface
- [x] Add `RefKey.NASA9` to `enum/ref-key.enum.ts` and `REFERENCES_META` in `dto/ref-key.dto.ts` (index 23, NASA RP-1311)
- [x] Full-precision NASA TM-2002-211556 coefficients for N2, O2, CO2, CO, H2O, H2, CH4 (ref NASA7)
- [x] NH3 NASA-7 coefficients from Burcat2005 (ANL-05/20)
- [x] `nasa7` field is top-level in `CompoundValue` — **not** inside `heatCapacity.values[]`
- [x] All 8 gas compounds complete: N2, O2, CO2, CO, H2O, H2, CH4, NH3 (see CH04 table)
- [x] `GAS_REGISTRY` in `registry.ts`
- [x] `CompoundPropertyResolver` with `PreferredApprox` (index or RefKey)
- [x] `RefKey` enum in `enum/ref-key.enum.ts`; `REFERENCES_META` in `dto/ref-key.dto.ts`
- [x] `gaussLegendre20` in `common/utils/gauss-legendre.util.ts` (SRP); re-exported from `numeric.util.ts`
- [x] `dippr-equation-102-method.ts` uses `gaussLegendre20` for numerical integral
- [x] `aly-lee-equation-method.ts` uses exact analytic antiderivative (WolframAlpha verified)
- [ ] **Unit tests** — see PHASE 2 tests section below

---

### PHASE 2 — Unit tests

- [x] `test/unit/thermal/utils/gauss-legendre.util.spec.ts` — GL20 nodes/weights, known polynomial integrals
- [x] `test/unit/thermal/utils/linear-equation-method.spec.ts`
- [x] `test/unit/thermal/utils/quadratic-equation-method.spec.ts`
- [x] `test/unit/thermal/utils/cubic-equation-method.spec.ts`
- [x] `test/unit/thermal/utils/quartic-equation-method.spec.ts`
- [x] `test/unit/thermal/utils/linear-hyperbolic-equation-method.spec.ts`
- [x] `test/unit/thermal/utils/linear-hyperbolic-logarithmic-equation-method.spec.ts`
- [x] `test/unit/thermal/utils/aly-lee-equation-method.spec.ts` — exact integral verified
- [x] `test/unit/thermal/utils/dippr-equation-102-method.spec.ts` — numerical integral vs reference
- [x] `test/unit/thermal/utils/nasa7-equation-method.spec.ts` — Cp, H, S, G vs NIST; Tswitch continuity
- [ ] `test/unit/thermal/utils/nasa9-equation-method.spec.ts` — Cp, H, S, G vs NIST; range boundary continuity; multi-range calculateAverage
- [x] `test/unit/thermal/utils/compound-property-resolver.spec.ts` — preferred resolution logic
- [x] `test/unit/thermal/compound/gas-compounds.spec.ts` — all 8 species registry, Cp sanity

---

## PHASE 3 — Transport service

- [ ] Port `TransportProperties.js` → `transport.service.ts`
- [ ] Add NH3 Sutherland parameters (σ, T₀, S — from Reid et al.)
- [ ] Implement `viscosity(species, T_K)`
- [ ] Implement `viscosityMix(composition, T_K)` (Wilke rule)
- [ ] Implement `thermalConductivity(species, T_K, Cp_J_molK)` (Eucken)
- [ ] Implement `thermalConductivityMix(composition, T_K)`
- [ ] Unit tests: viscosity of O2 at 300K vs known value; Wilke mix for CO2/N2

---

## PHASE 4 — Diffusion service

- [ ] Port `DiffusionCoefficients.js` → `diffusion.service.ts`
- [ ] Add NH3 Lennard-Jones params (σ=2.900Å, ε/k=558.3K)
- [ ] Implement `binaryDiffusion(A, B, T_K, P_atm)`
- [ ] Implement `effectiveDiffusion(species, composition, T_K, P_atm)`
- [ ] Implement `getAllDiffusionCoefficients(composition, T_K, P_atm)`
- [ ] Unit tests: D_12(O2/N2, 300K, 1atm) ≈ 1.8×10⁻⁵ m²/s

---

## PHASE 5 — Gas properties service (facade)

- [ ] Implement `GasPropertiesService.cpSpecies()` — delegates to `FluidConditionCompound` with compound `def` index
- [ ] Implement `GasPropertiesService.cpSpeciesByIndex()` — uses a specific `values[]` index
- [ ] Implement `GasPropertiesService.cpCompare()` — iterates all `values[]` entries, returns Cp from each
- [ ] Implement `GasPropertiesService.h()` — `Nasa7EquationMethod.enthalpy()` via compound `nasa7` entry
- [ ] Implement `GasPropertiesService.s()` — `Nasa7EquationMethod.entropy()`
- [ ] Implement `GasPropertiesService.g()` — `Nasa7EquationMethod.gibbsEnergy()`
- [ ] Implement `GasPropertiesService.cpMixture()` — mass-fraction weighted
- [ ] Implement `GasPropertiesService.hMixture()` — mole-fraction weighted via NASA-7
- [ ] Implement `GasPropertiesService.density()` — ideal gas
- [ ] Implement `GasPropertiesService.prandtl()` — uses `TransportService`
- [ ] Implement `GasPropertiesService.getMixtureProperties()` — aggregates all
- [ ] Unit tests: N2 Cp at 300K and 1800K; `cpCompare('CO2', 1000)` returns all equation types; `h('CO2', 1000)` vs NIST; mixture ρ at 1000K

---

## PHASE 6 — Dimensionless numbers service

See [CH07_DIMENSIONLESS_NUMBERS.md](CH07_DIMENSIONLESS_NUMBERS.md) for full correlation and formula list.

### Enums and DTOs
- [ ] Create `enums/flow-geometry.enum.ts` — all `FlowGeometry` variants: internal (pipe, annulus, ducts, helical coil, corrugated/ribbed), external forced (flat plate, cylinder, sphere, tube banks, cone, elliptical cylinder), natural (vertical/horizontal/inclined/cavity/concentric), mixed, packed/fluidized beds, phase change, rotating, impinging jets
- [ ] Create `enums/body-geometry.enum.ts` — all `BodyGeometry` variants (sphere, cylinder, cube, prism, cone, truncated cone, hollow cylinder, ellipsoid, hemispherical dome)
- [ ] Create `interfaces/geometry-dims.interface.ts` — `{ a, b, c, L, epsilon, S_T, S_L, angle_deg }`
- [ ] Create `dto/dimensionless-input.dto.ts`, `dto/dimensionless-result.dto.ts`
- [ ] Create `dto/body-geometry-input.dto.ts`, `dto/body-geometry-result.dto.ts`

### Primary dimensionless numbers
- [ ] `reynolds`, `reynoldsKinematic`
- [ ] `prandtl`
- [ ] `grashof`, `rayleigh`
- [ ] `hFromNusselt`

### Flow channel geometry helpers
- [ ] `hydraulicDiameter(area, perimeter)`
- [ ] `channelArea(geometry, dims)` — all `FlowGeometry` cross-section variants
- [ ] `channelPerimeter(geometry, dims)`
- [ ] `characteristicLength(geometry, dims)`

### Nusselt dispatcher — `nusselt(params): NusseltResult`

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `Whitaker1972`, `VDI2010`, `Kutateladze1979`, `Petukhov1970`, `Churchill1977Friction`, `Cooper1984`, `StephanAbdelsalam1980`, `Mikheev1977`, `IsachenkoHeatTransfer`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

**Internal forced (all D_h-based variants delegate to PIPE_CIRCULAR):**
- [x] `PIPE_CIRCULAR` — Hausen `Incropera2011` (8.57); Sieder–Tate laminar `Whitaker1972` (20); Gnielinski (8.62); Dittus–Boelter (8.60); Petukhov `Petukhov1970` (48)–(50); Churchill friction `Churchill1977Friction` (18); Sandall `SandallHanna1979` (6); Mikheev `Mikheev1977` (3-38); Gomelauri rough pipe `IsachenkoHeatTransfer` (8.20); optional VDI G1 p. 696 (26)–(27) and (29)–(37)
- [ ] `PIPE_ANNULUS` — D_h = D_o − D_i → PIPE_CIRCULAR; printed inner-wall Nu `IsachenkoHeatTransfer` (8.16)
- [x] `DUCT_SQUARE`, `DUCT_RECTANGULAR`, `DUCT_TRIANGULAR`, `DUCT_TRIANGULAR_SCALENE`, `DUCT_ELLIPTICAL`, `DUCT_TRAPEZOIDAL`, `PARALLEL_PLATES` — D_h = 4A/P → PIPE_CIRCULAR
- [x] `HELICAL_COIL` — `VDI2010` G3 pp. 709–711 (4), (12)–(16); `Schmidt1967`; printed Isachenko zones `IsachenkoHeatTransfer` (8.11), (8.17)–(8.19)
- [ ] `CORRUGATED_PIPE` / `RIBBED_CHANNEL` — no VDI 2010 ribbed-tube Nu chapter; G8 p. 731 is baffled shell-and-tube

**External forced:**
- [x] `FLAT_PLATE` — Churchill–Ozoe `Incropera2011` (7.33); laminar (7.30); turbulent (7.38); Whitaker `Whitaker1972` (23)–(29)
- [ ] `FLAT_PLATE_ROUGH` — VDI 2010 F2 pp. 667–672 is free convection; G4 pp. 713–715 has no roughness Nu
- [x] `CYLINDER_CROSSFLOW` — Churchill–Bernstein `Incropera2011` (7.54); Hilpert (7.52), Table 7.2; Whitaker `Whitaker1972` (34)
- [ ] `ELLIPTICAL_CYLINDER` — `Incropera2011` (7.52), Table 7.3
- [x] `SPHERE_FORCED` — Whitaker `Incropera2011` (7.56) / `Whitaker1972` (33); Ranz–Marshall `Incropera2011` (7.57)
- [ ] `CONE_CROSSFLOW` — VDI 2010 F5 pp. 685–690; profiled cylinders G6 pp. 723–724; cone Nu still unsourced
- [x] `TUBE_BANK_INLINE` / `TUBE_BANK_STAGGERED` — Zukauskas `Incropera2011` (7.58), Tables 7.5 and 7.6

**Natural convection:**
- [x] `VERTICAL_PLATE` / `VERTICAL_CYLINDER` — Churchill–Chu `Incropera2011` (9.26)–(9.27); cylinder D/L ≥ 35/Gr^0.25
- [x] `INCLINED_PLATE` — Churchill–Chu with g_eff = g·cos(θ); Table 9.2, 0 ≤ θ ≤ 60°
- [x] `HORIZONTAL_CYLINDER` — Morgan `Incropera2011` (9.33), Table 9.1; Churchill–Chu (9.34)
- [x] `HORIZONTAL_PLATE_HOT_UP` / `HOT_DOWN` — `Incropera2011` (9.30)–(9.32); L_c = A/P (9.29)
- [x] `SPHERE_NATURAL` — Churchill `Incropera2011` (9.35)
- [x] `CONCENTRIC_CYLINDERS` — Raithby–Hollands `Incropera2011` (9.58)–(9.60)
- [x] `CONCENTRIC_SPHERES` — Raithby–Hollands `Incropera2011` (9.61)–(9.63)
- [x] `HORIZONTAL_CAVITY` — Globe–Dropkin `Incropera2011` (9.49); Hollands (9.54) at τ = 0
- [x] `VERTICAL_CAVITY` — MacGregor–Emery `Incropera2011` (9.50)–(9.53)

**Mixed convection:**
- [x] `MIXED_PIPE_VERTICAL` — power-sum n=3; Gr/Re² threshold; `Incropera2011` (9.64)
- [x] `MIXED_PLATE_VERTICAL` — combined form aiding/opposing; `Incropera2011` (9.64)

**Packed / porous:**
- [x] `PACKED_BED` — `VDI2010` G9 pp. 743–744 (1)–(14); Gunn `Gunn1978` (4.2); Whitaker `Whitaker1972` (54); wall Nu `GunnAhmadSabri1987` (15)
- [x] `PACKED_BED_CYLINDER` — Whitaker `Whitaker1972` \(D_p = 6V_p/A_p\)
- [x] `FLUIDIZED_BED` — Gas Auto `molerus_fluidized` (`RohsenowHartnettCho1998` Table 13.3 eq. 13.3.3). Preferred `vdi_m5_gas_fluidized`. Liquid Auto `vdi_m5_liquid_fluidized`. Particle diameter is `dimensions.a`. Particle properties from `particleCompoundId` or numeric overrides. \(U_{mf}\) optional. VDI 2010 heat transfer is M5 pp. 1301–1310, not L3.4

**Phase change:**
- [x] `CONDENSATION_VERTICAL_PLATE` — Nusselt `Incropera2011` (10.32); Kutateladze wavy (10.39); Labuntsov turbulent (10.40) by Re_δ; h_fg' (10.27); optional VDI J1 p. 907 (16)–(19)
- [x] `CONDENSATION_HORIZONTAL_TUBE` — Nusselt horizontal tube, `Incropera2011` (10.46) `C = 0.729`
- [x] `CONDENSATION_SPHERE` — Auto Incropera \(0.826\); optional `nusselt_condensation_sphere_rohsenow` \(0.815\)
- [x] `CONDENSATION_IN_TUBE` — Auto Shah when \(j_g^*\ge 0.5\), otherwise Jaster–Kosky
- [x] `POOL_BOILING` — Rohsenow `Incropera2011` (10.5); Cooper `Cooper1984` (8); Stephan–Abdelsalam (6)–(10); optional VDI H2 p. 757 Gorenflo (5)–(9c). Hamilton micro-fin stays off this geometry
- [x] `FILM_BOILING_HORIZONTAL_PLATE` — Auto `berenson_film_plate`
- [x] `FLOW_BOILING_IN_TUBE` — Auto `gungor_winterton`; preferred `kandlikar_flow_boiling`
- [x] `POST /thermodynamics/chf` — Lienhard–Dhir CHF, Ivey–Morris subcooling, Berenson \(q_{\min}\)

**Rotating / special:**
- [ ] `ROTATING_DISK` — Incropera Problem 6.16 states laminar \(h=C\) independent of radius; Problem 6.17 prints rotor–stator \(\mathrm{Nu}_r\); Dorfman \(0.36\) / \(0.0195\) stay omitted
- [ ] `ROTATING_CYLINDER` — Incropera Problem 9.62 prints shaft \(\overline{\mathrm{Nu}}_D=0.133\,\mathrm{Re}_D^{2/3}\,\mathrm{Pr}^{1/3}\); API geometry is concentric; Bjorklund–Kays stays omitted
- [x] `IMPINGING_JET_SINGLE` — `VDI2010` G10 p. 746 (6)
- [x] `IMPINGING_JET_ARRAY` — `VDI2010` G10 p. 746 (8)

### Body geometry methods
- [ ] `bodyArea(geometry, dims, insulationH)` — all `BodyGeometry` variants with insulation offset
- [ ] `bodyVolume(geometry, dims)` — all `BodyGeometry` variants
- [ ] `meanBeamLength(geometry, dims)` — Hottel; `3.6·V/S` fallback for non-tabulated shapes

### Controller endpoints
- [ ] `POST /thermodynamics/dimensionless` — Re, Pr, Gr, Ra, Nu, h
- [ ] `POST /thermodynamics/body-geometry` — surface, volume, meanBeamLength, characteristicLength

### Tests
- [ ] Unit tests per geometry correlation (see CH07 test table)
- [ ] Unit tests for body area, volume, meanBeamLength for all 10 BodyGeometry variants
- [ ] Edge cases: Re=0 (natural convection fallback), Ra=0, insulation h=0

---

## PHASE 7 — Aerodynamics service

- [ ] Port `Aerodynamics.js` → `aerodynamics.service.ts`
- [ ] Implement `pressureDrop` (Ergun equation)
- [ ] Implement `superficialVelocity`
- [ ] Unit tests

---

## PHASE 8 — Module wiring

- [ ] `ThermodynamicsModule` providers + full exports
- [ ] `ThermodynamicsController` — `POST /thermodynamics/properties` (dev/debug)
- [ ] Register in `AppModule`

---

## PHASE 9 — Cleanup

- [ ] No `console.log` in any service
- [ ] All coefficient values cite source (NASA TM-4513, Reid et al., etc.)
- [ ] Update `docs/migration/IMPLEMENTATION_STATUS.md`

