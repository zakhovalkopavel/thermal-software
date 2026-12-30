# Plan: HTC code-gap build

Status: implemented. Coefficient patches, documented Auto switches, optional-key
patches, Stephan (7)–(10), and Gorenflo non-water are in code.
Related: [`HTC_CORRELATION_VERIFICATION_STATE.md`](HTC_CORRELATION_VERIFICATION_STATE.md),
[`HTC_SOURCE_AND_META_INVENTORY.md`](HTC_SOURCE_AND_META_INVENTORY.md),
[`HTC_HEAT_FLUX_FIGURE_CHECKLIST.md`](HTC_HEAT_FLUX_FIGURE_CHECKLIST.md),
[`HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md`](HTC_HEAT_FLUX_FIGURE_DIGITIZATION.md).

Code and current session docs override the 2026-12-23 reports under `tmp/reports/htc/`.
Those reports still say boiling and Nu code were unchanged. Later passes restored docs,
`mikheev` now uses the printed \(0.021\), and the nucleate-boiling specs already read
`shared/processed/heat-transfer/`.

## 1. Goal

Bring live HTC / Nu code onto the forms that current session docs print. Keep
`CorrelationName` keys stable. Keep figure digitization on the figure checklist.
Figure reads stay figure reads. Printed author checkpoints stay in `checkpoints.json`.

Decisions locked for this plan:

| Topic | Decision |
|---|---|
| First code pass | Coefficient patches, then Auto switches that current docs already name |
| Later in the same build | Optional-key formula patches; Stephan–Abdelsalam (7)–(10); Gorenflo non-water |
| Unsourced Auto | Keep the keys. Auto uses a documented form when one exists, otherwise refuse the geometry |
| `ELLIPTICAL_CYLINDER` | Refuse Auto until a local original prints ellipse \(C\) and \(m\). Incropera Table 7.3 p. 459 prints square, hexagon, and thin plate |
| Out of this build | CHF / MHF calculator, Labuntsov nucleate Nu, Hamilton micro-fin, `FLUIDIZED_BED` |
| Figure work | Stays on the figure checklist. Do not store Chandra graph tables or unverified automatic mark lists |

## 2. Already done, do not redo

- Specs load `shared/processed/heat-transfer/nucleate-boiling-htc/checkpoints.json` and
  `tolubinsky1980/figure-reads.json` through `HeatTransferProcessedStore`.
- Figure reads stay out of the checkpoint register.
- `mikheev` uses printed \(0.021\) and the Table 3-1 \(\varepsilon_l\) fit.
- Tolubinsky / Stephan saturation state uses Helmholtz vapour density and 1980 kJ groups.
- Auto of `pool_boiling` stays `rohsenow`. Hamilton stays off `pool_boiling`.
- `chen_condensation` stays retired and throws.

The thermo log already records that the specs read the shared JSON.

## 3. Current code facts the later session re-reads

Re-read on 2026-12-26. Patch against these files, not against the 2026-12-23 reports.

| Surface | Current fact |
|---|---|
| `sphere.nu.ts` `ranzMarshall` | prefactor \(0.4\) |
| `pipe-duct.nu.ts` `mills` | \(0.065\) / \(0.4\) |
| `whitakerPipe` | \(\mathrm{Pr}^{1/3}\), comment Eq. (1) |
| `flat-plate.nu.ts` Whitaker | cylinder coefficients, comment Eq. (5) |
| `tube-bank.nu.ts` | Zukauskas omits \(C_2\) and \(\mathrm{Pr}/\mathrm{Pr}_s\); Whitaker uses a Zukauskas-like power law |
| `NuCoefficients.zukauskasCoeffs` | mid-band \(C_1,m\) differ from Table 7.5; \(10^2\)–\(10^3\) is not a single-cylinder approximation |
| `CONDENSATION.nusseltTubeCoeff` | \(0.725\); spec still names \(0.725\) |
| `mcAdamsHotDown` | \(0.27\,\mathrm{Ra}^{1/4}\) |
| `petukhov` | eq. (50) form; friction \(0.79\ln\mathrm{Re}\) |
| `gnielinski` | friction \(0.79\) |
| `gnielinskiV2` | Churchill A-term omits \(0.27\varepsilon/D\); \(\mathrm{Re}<3000\) returns \(3.66\) |
| `martinJet*` | Martin 1977 \(\mathrm{Re}^{0.5}\); selector uses \(D=2a\), and `d_jet` is unread |
| `gorenflo()` | water \(n\) and \(F(p^*)\); \(F_W\) uses roughness only; `other*` constants unused |
| `stephanAbdelsalam` | water eq. (6) only |
| `CorrelationSelectorHelper.best` | packed bed Auto `gunn` / `wakao_funazkri`; coil Auto `seban_mclaughlin`; `FLUIDIZED_BED` falls through to Gnielinski |
| Tube-bank / packed-bed Re | `ChannelGeometryHelper.characteristicLength` default is `a`. Tube-bank \(V_{\max}\) is not built. Packed-bed Whitaker Re is not (51) |
| Raithby \(L\) | concentric default is inner radius `a`. Docs print \(L_c\) (9.60) and \(L_s\) (9.63) |
| `macGregorEmery` | \(H/L=b/a\). Docs print \(b/c\) |
| `mixedPowerSum` | aiding plus branch only; \(\mathrm{Nu}_F\) is Dittus–Boelter |
| Wall Prandtl | selector sets \(\mu_s=\mu_f\). `T_surface_K` exists and is unused for convection \(\mathrm{Pr}_s\) |

`CorrelationName` has 65 members, including retired `chen_condensation`. The enum comment
forbids renaming or removing a member.

File lengths on 2026-12-26: `pipe-duct.nu.ts` 210, `special.nu.ts` 262,
`natural-convection.nu.ts` 209, `correlation-selector.ts` 235,
`pool-boiling-correlations.ts` 152, `pool-boiling-film.service.ts` 188,
`THERMODYNAMICS_SERVICES.md` 387, `HTC_03_NUCLEATE_BOILING.md` 426,
`CH07_APPENDIX_E_SPECIAL.md` 445. Adding G1, G3, G9, G10, Whitaker plate, or Stephan
classes onto those files will cross 300 / 500. Split by responsibility before appending.

## 4. Implementation rules

- Follow `AGENTS.md` and `docs/CONVENTIONS.md`. One construct per file. New enums in
  `enums/*.enum.ts`. New data shapes in `types/*.type.ts`. Constants in `constants/`.
- New Nu families are kebab-case static classes in `utils/`, matching nearby boiling
  classes. Existing `*.nu.ts` object literals stay until that file is split; a split
  converts the new file to a static class.
- Put related coefficients in one `as const` object per file. No magic numbers.
- Controllers stay thin. Orchestration stays in services.
- Property calculations go through `CompoundPropertyResolver`.
- Keep existing `CorrelationName` string values. Add a new member only when a documented
  method has no key today: VDI G3 coil, VDI G9 packed bed, VDI G1 transitional.
- Before each formula patch, re-open the printed page image. VDI cache names are PDF
  pages; the printed page is on the image. G3 sits on `page-0742` (printed 711). G9 sits
  on `page-0774`–`page-0775` (printed 743–744). G10 sits on `page-0726` onward. G1 (29)–(37)
  sits on `page-0696`.
- Tests, build, and typecheck only inside Docker:
  `docker compose exec backend npm run test -- <pattern>`
  `docker compose exec backend npm run build`
  `docker compose exec backend npx tsc -p tsconfig.json --noEmit`
  `docker compose exec backend npm run test -- conventions`
- Docs stay ≤ 500 lines. Do not grow `IMPLEMENTATION_STATUS.md` or
  `INTERFACES_IMPLEMENTATION_INDEX.md`. HTC changelog lines go in
  `docs/migration/IMPLEMENTATION_STATUS_THERMO_LOG.md`.
- Do not store Chandra graph tables. Working crops stay under project `tmp/`.

## 5. Phase 1 — Auto-path coefficient patches

Re-read the current method, then patch. Update the matching unit test in the same change.

| Key | Patch | Auto? |
|---|---|---|
| `sphere_ranz_marshall` | \(2+0.6\,\mathrm{Re}^{1/2}\mathrm{Pr}^{1/3}\), `Incropera2011` (7.57) | yes, `SPHERE_FORCED` unless `isDiffusion` |
| `mills` | Hausen \(0.0668\) / \(0.04\), `Incropera2011` (8.57). Keep the API name `mills` | yes, laminar pipe |
| `mcadams_hot_down` | \(0.52\,\mathrm{Ra}^{1/5}\), `Incropera2011` (9.32). Validity \(10^4\le\mathrm{Ra}\le 10^9\) | yes, hot-down plate |
| `zukauskas` | Table 7.5 \(C_1,m\); \(10^2\le\mathrm{Re}<10^3\) as a single isolated cylinder; few-row \(C_2\) from Table 7.6; \(\mathrm{Pr}/\mathrm{Pr}_s\) | yes, tube banks |
| `nusselt_condensation` tube | \(C=0.729\), `Incropera2011` (10.46) | yes, horizontal tube |

Zukauskas wiring that belongs with the table patch:

- Build \(\mathrm{Re}_{D,\max}\) from (7.60) / (7.61). Docs: use (7.61) when \(S_D<(S_T+D)/2\).
- \(N_L\ge 20\) uses (7.58) without \(C_2\). \(N_L<20\) multiplies by Table 7.6. Add `N_L` to
  `GeometryDimsDto` if it is still absent.
- Evaluate \(\mathrm{Pr}_s\) at `T_surface_K`. If the wall temperature is missing, refuse
  Zukauskas rather than inventing \(\mathrm{Pr}_s=\mathrm{Pr}\).
- For \(S_T/S_L<0.7\), aligned banks stay unused, as Appendix E prints.

Acceptance: Auto of those geometries returns the documented form. Specs that still expect
\(0.725\) or the old Zukauskas mid-band fail until they are updated to the printed form.

## 6. Phase 2 — Auto defaults named by current docs

Keep old keys as optional `preferredCorrelation` values where the source form is still
printed. Change Auto, `availableCorrelations`, and the calculator catalogue together.

| Geometry | Auto after this phase | Optional key that stays |
|---|---|---|
| `PIPE_CIRCULAR` and \(D_h\) ducts, \(2300\le\mathrm{Re}<3000\) | VDI G1 interpolation p. 696 (29)–(37) | `gnielinski` from \(\mathrm{Re}=3000\) |
| `PACKED_BED*` | VDI G9 pp. 743–744 (1)–(14) | `gunn`, `wakao_funazkri`, `whitaker_packed_bed` |
| `HELICAL_COIL` | VDI G3 pp. 709–711 (4), (12)–(16) | `seban_mclaughlin` |
| `IMPINGING_JET_SINGLE` / `_ARRAY` | VDI G10 p. 746 (6) and (8), \(\mathrm{Re}^{2/3}\) on the array. Read `d_jet` | same `martin_jet_*` keys, new bodies |
| `CORRUGATED_PIPE` / `RIBBED_CHANNEL` | refuse Auto | keep `webb_eckert_goldstein` and `isachenko_roughness` as preferred keys until Phase 3 |
| `CONE_CROSSFLOW` | refuse Auto | keep `cone_yuge` |
| `ELLIPTICAL_CYLINDER` | refuse Auto | keep `elliptical_cylinder_owen` |
| `ROTATING_DISK` | refuse Auto. Problem 6.16 is \(h=C\), not a Nu correlation | keep `dorfman_disk` |
| `ROTATING_CYLINDER` | refuse Auto. Problem 9.62 is a shaft in ambient air; the API geometry is concentric | keep `bjorklund_kays` |
| `SPHERE_FORCED` with `isDiffusion` | refuse Auto | keep `sphere_diffusion` |
| `FLUIDIZED_BED` | refuse Auto in this build | no new key yet |

G1 needs \(d_i/l\). Use the pipe length already on the DTO. If \(L\) is missing, refuse G1
rather than inventing a length.

G3 laminar / transition / turbulent uses \(\mathrm{Re}_{\mathrm{crit}}\) from G3 (4). Zone
formulae that need \(\mathrm{Pr}_w\) use `T_surface_K`. Missing wall Prandtl refuses the
wall-correction term only when the printed form requires it; G3 (12) and (13) print that
ratio.

G9 uses \(\mathrm{Re}_\psi=w_{\mathrm{free}}d_s/(\nu\psi)\). Map \(\psi\) to `epsilon`.
Spheres: \(f_a=1+1.5(1-\psi)\). `PACKED_BED_CYLINDER` uses G9 (11) \(f_a=1.6\).

Add the new Auto keys to `CorrelationName`, `CORRELATION_VALIDITY`,
`CORRELATION_NAME_TO_FAMILY`, and the frontend correlation list. Keep
`seban_mclaughlin` and `gunn` selectable.

`pipe-duct.nu.ts` and `special.nu.ts` will exceed 300 lines if G1, G3, G9, and G10 are
appended. Split: coil, packed-bed G9, jets, and transitional interpolation each get their
own static class file.

## 7. Phase 3 — remaining optional keys

Patch the named optional keys after Auto paths match docs.

| Key | Documented form |
|---|---|
| `whitaker_pipe` | `Whitaker1972` (22), \(\mathrm{Pr}^{0.42}\) |
| `whitaker_flat_plate` | plate (23)–(29). Default plate Auto stays laminar / mixed Incropera. Use (28) when \(\mu_s\) is known, else (27) or (29) as the page allows |
| `whitaker_tube_bank` | staggered (58)/(59). Inline fails, as Whitaker p. 369 prints |
| `whitaker_packed_bed` | (54) with no viscosity term; \(\mathrm{Re}\) from (51) \(D_p G/[\mu(1-\varepsilon)]\) |
| `gnielinski` | friction \(0.790\), `Incropera2011` (8.21) |
| `gnielinski_v2` | Churchill (18) with \(0.27\varepsilon/D\); Darcy factor in Gnielinski is \(8f\). Drop the \(\mathrm{Re}<3000\) return of \(3.66\) unless the page prints that cut |
| `petukhov` | preferred (48) with \(K_1,K_2\) and friction (49) |
| `isachenko_roughness` | Gomelauri `IsachenkoHeatTransfer` (8.20). Printed inputs are \(s\), \(\delta\), \(s/\delta\). Map \(\delta\) to `e` and \(s\) to `p` when both exist. Refuse when \(s/\delta\) cannot be formed. \((s/\delta)_{\mathrm{opt}}=13\) for \(\mathrm{Pr}=1\)–\(80\) |

Whitaker plate (23)–(29) is a family of printed forms, not one power law. Put the family
on one static class. Do not keep the cylinder coefficients on the plate key.

Also close wiring notes that are not coefficient mismatches:

- Raithby: build \(L_c\) (9.60) and \(L_s\) (9.63) from the two radii.
- MacGregor–Emery: \(H/L\) from the documented height / gap. Align DTO fields with
  Appendix E `b/c`, or record the live `a`/`b` mapping in CH08 if those are the API fields.
- Mixed convection: keep \(n=3\). Add the opposing-flow minus branch when the request
  marks opposing flow. Keep Dittus–Boelter as \(\mathrm{Nu}_F\) only if docs still print that
  first approximation; otherwise use the Auto pipe correlation.

## 8. Phase 4 — Stephan classes and Gorenflo non-water

Default pool boiling stays Rohsenow. These stay optional `preferredCorrelation` values.

### 8.1 Stephan–Abdelsalam

Keep `stephan_abdelsalam`. Dispatch by printed class on p. 82:

| Class | Eq. | Notes |
|---|---|---|
| water | (6) | already live; keep 1980 kJ \(X_3\) / \(X_4\) |
| hydrocarbon | (7) | contact angle \(35^\circ\) |
| cryogen | (8) | needs wall \(\lambda\rho c\) group \(X_9\) |
| refrigerant | (9) | contact angle \(35^\circ\) |
| general | (10) | use when the class is unknown |

Add a class field on `PoolBoilingInputDto` and `PoolBoilingProps`. Water Auto of this key
stays (6). A non-water request without a class uses (10). Simplified eqs. (11)–(14) stay
unadopted: they need plotted \(c_i(p)\).

Split `pool-boiling-correlations.ts` before adding (7)–(10). The file is 152 lines today.

### 8.2 Gorenflo non-water

Use the stored `otherN0` / `otherNSlope` / `otherNPExponent` and the printed other-fluid
\(F(p^*)\) (7a). Require a printed or caller \(\alpha_0\). Water keeps Table 1
\(\alpha_{0,\mathrm{exp}}=5.60\,\mathrm{kW/m^2K}\).

Complete \(F_W\) (9c): roughness times the wall-material factor. Copper is the reference,
so a missing wall material uses the copper ratio \(1\). Store copper \(\lambda\rho c\) as a
named constant from the H2 page that prints the reference wall.

VDI Example 2 is R22. After non-water Gorenflo, re-run the checkpoint spec. If R22
saturation properties still cannot be filled from printed inputs, keep
`input-not-printed`. Do not invent \(T_s\), \(\sigma\), or \(\alpha_0\).

## 9. Phase 5 — calculator comparisons after the patches

Leave the recorded deviations in place until this phase. Then re-evaluate:

| Register | After this build |
|---|---|
| Mikheev Example 4-1 | still a Rohsenow-versus-Mikheev (4-11) comparison. Formula patches do not change that Auto path. Keep `deviation` unless the signed difference moves |
| VDI Example 1 | Gorenflo water path. Recompute after \(F_W\) (9c). Keep `deviation` if the printed last digit still misses |
| VDI Table 1 \(\alpha_{0,\mathrm{calc}}\) | stays `checked` for eq. (8) |
| VDI Example 2 | see §8.2 |
| Kobasko Table 7 | stays `input-not-printed` |

Do not retune coefficients to force a checkpoint match. A later change that moves a
recorded deviation fails the test.

## 10. Catalog, CHECKLIST, and deferred work

Add these `RefKey`s only through `shared/references/references.json`, then
`make references-generate` and `make references-check`, before any new citation:

- Kutateladze–Borishansky 1958
- Kutateladze–Nakoryakov 1984
- Gogonin 2023
- Gelperin 1981

Resolve the Rini catalog / PDF author spelling before any new Rini citation. This build
does not add a Rini formula.

Bring `docs/migration/thermodynamics/CHECKLIST.md` PHASE 6 boxes in line with code after
each phase. A checked box is a code-presence mark, not formula proof. Tube condensation
is already checked at \(C=0.729\) while code still uses \(0.725\); Phase 1 closes that.

Leave these documented and unimplemented in this build:

- HTC_01 CHF / MHF / Leidenfrost calculator. The regime switch stays caller-supplied.
- Labuntsov nucleate Nu (13.14). Coefficients are proven. Printed \(l_*\) / \(w_*\)
  expansions stay open.
- Hamilton micro-fin eq. (6). Separate flow-boiling geometry.
- `FLUIDIZED_BED` M5 / Molerus–Wirth. M5 printed pp. 1301–1310 are absent from the local
  VDI dump. Appendix E already records that the mix is not printed in M5.
- VDI J1 condensation, Nusselt sphere \(C=0.826\), Sandall (6), Isachenko annulus (8.16)
  and coil zones, VDI G1 optional Gnielinski (26)–(27) as a second turbulent method.
- `heat-treatment/index.json` empty `quench-htc-profile` entries.

Figure digitization continues on the figure checklist. Specs already read the shared JSON.

## 11. Tests and docs, same change as the code

| Phase | Tests | Docs |
|---|---|---|
| 1 | Unit tests for each patched Auto form; update the \(0.725\) spec | CH07 A/B/E comments that still say “code still”; API spec already prints \(0.729\) |
| 2 | Auto selection tests; refuse-path tests for unsourced geometries; G1 / G3 / G9 / G10 formula tests | Appendix A/E default tables; API correlation catalogue |
| 3 | Optional-key tests against the printed forms | Appendix A/B/E Whitaker / Gomelauri / Petukhov notes that still say “until the code pass” |
| 4 | Stephan class tests; Gorenflo other-fluid test; Example 2 re-run | HTC_03 §7 and §9; `THERMODYNAMICS_SERVICES.md` pool-boiling paragraph. Split HTC_03 if it would pass 500 |
| 5 | Re-run `nucleate-boiling-htc` specs | HTC_03 §13 comparison column if a status changes |

Coverage stays ≥ 80 % on touched services. New spec files stay ≤ 500 lines.
`dimensionless-calculation.service.spec.ts` is already 434 lines: put new Auto tests in a
new spec file.

After each phase, update:

- `docs/plans/HTC_CORRELATION_VERIFICATION_STATE.md` code-gap tables
- `docs/migration/IMPLEMENTATION_STATUS_THERMO_LOG.md`
- `docs/plans/README.md` status of this plan
- `docs/api/THERMODYNAMICS_API_SPEC.md` if a request field or Auto default changes

## 12. Work order and done-when

1. Phase 1 coefficient patches and tests.
2. Phase 2 Auto switches, new keys, refuse paths, file splits.
3. Phase 3 optional keys and remaining wiring.
4. Phase 4 Stephan classes and Gorenflo non-water.
5. Phase 5 checkpoint re-evaluation.
6. Catalog keys, CHECKLIST boxes, inventory tables, thermo log.

Done when:

- Every §5 Auto coefficient matches the printed form.
- Every §6 Auto default matches current docs, or the geometry refuses Auto.
- Optional keys in §7 match the printed forms.
- Stephan (7)–(10) and Gorenflo non-water evaluate from printed coefficients.
- Figure reads stay on the figure checklist and stay out of `checkpoints.json`.
- Docker tests, build, typecheck, and conventions pass.
- Grandfathered 500-line docs did not grow.
