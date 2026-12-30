# Plan: HTC methods from Rohsenow, Hartnett, Cho 1998

Status: phases 2–6 implemented, including laminar duct Auto, liquid-metal Auto, optional chapter 4–5 keys, inclined cavity, and bundle / finned condensation.
Source: *Handbook of Heat Transfer*, 3rd ed. (Rohsenow, Hartnett, Cho 1998).
OCR: `tmp/sources/thermal-exchange/heat-transfer/OCR/rohsenow-hartnett-cho-1998/`,
PDF pages 191–511 (chapters 4–6) and the 34 phase-change pages listed in §4.
Related: [`HTC_CORRELATION_VERIFICATION_STATE.md`](HTC_CORRELATION_VERIFICATION_STATE.md),
[`HTC_SOURCE_AND_META_INVENTORY.md`](HTC_SOURCE_AND_META_INVENTORY.md),
[`HTC_CODE_GAP_BUILD_PLAN.md`](HTC_CODE_GAP_BUILD_PLAN.md).

Commit `97b677282` fixed the code errors found while reading the handbook: latent heat in
Isachenko (13.26), Fanning factor in `webb_eckert_goldstein`, hydraulic diameter for ducts,
coil tube diameter, liquid Grashof from density, concentric `max(1, Nu)` and inner-surface
`h`, rough-plate warning, MacGregor–Emery floor. That commit changed no docs. Phase 0
closes that.

## 1. Goal

Add the correlations the handbook prints that fill real gaps, and switch Auto only where
the current default is wrong for the geometry. Keep `CorrelationName` keys stable. New keys
are added only for a method that has no key today.

Decisions locked for this plan:

| Topic | Decision |
|---|---|
| Formula source | Page image first. OCR and the PDF text layer are orientation only |
| Book misprints | Code the form that matches the handbook's own table or limit, and record the misprint in the doc |
| Circular pipe Auto | Unchanged: Hausen, VDI G1, Gnielinski |
| Non-circular duct Auto, laminar | Shape Nu from chapter 5, fully developed |
| Coil Auto | Stays `vdi_g3_coil`. Manlapaz–Churchill is an optional key |
| Natural-convection Auto | Unchanged. Chapter 4 forms are optional keys |
| Rough pipe | Bhatti–Shah is an optional key for sand-grain roughness. `CORRUGATED_PIPE` and `RIBBED_CHANNEL` Auto stay refused |
| Items still unproven | Ellipse, cone, rotating disk and cylinder, Webb–Eckert–Goldstein formula, `transitional` body, Leidenfrost \(0.127\), Kandlikar CHF. The handbook prints no formula for them |
| Out of this plan | Twisted tape, non-Newtonian fluids, rod bundles, aerospace cone and stagnation flow, figure digitization |

## 2. Page numbers

Printed page \(N.x\) is PDF page \(N\) start \(+ x\), with the chapter starts below.

| Chapter | PDF start | Chapter | PDF start |
|---|---|---|---|
| 4 Natural convection | 191 | 13 Packed and fluidized beds | 870 |
| 5 Internal flow | 290 | 14 Condensation | 915 |
| 6 External flow | 427 | 15 Boiling | 978 |
| | | 17 Heat exchangers | 1223 |

## 3. Phase 0 — docs for the committed fixes

Update the docs that still describe the old code:

- `HTC_02_FILM_BOILING.md`: (13.26) includes the latent heat \(r\). The page image of
  Isachenko p. 274 prints \(r\) in the radical. HTC_02 and the verification state say it does not.
- `HTC_CORRELATION_VERIFICATION_STATE.md` §4: drop "Printed radical has no \(r\)".
- `CH07_APPENDIX_A`: ducts now pass \(D_h\) to every correlation. Coil keys read `D`.
- `CH07_APPENDIX_E` and `THERMODYNAMICS_SERVICES.md`: liquid Grashof uses \(\beta\) from the
  density model. Concentric `h` refers to the inner surface. Rough plate returns a warning.
- `THERMODYNAMICS_API_SPEC.md`: `GeometryDimsDto.a` is a radius for pipes, cylinders and
  spheres, and a diameter for annuli. The DTO text and the frontend helper text say
  "diameter" for pipes. Align the texts with the code. Do not change the code convention.
- Thermo log line for commit `97b677282`.

Acceptance: no doc says the (13.26) radical lacks \(r\). The DTO, API spec and frontend
helper text describe `a` the same way.

## 4. Phase 1 — catalog key and OCR

1. Add `RohsenowHartnettCho1998` to `shared/references/references.json`. Run
   `make references-generate` and `make references-check` before any citation.
2. Correct the inventory row: the dump covers PDF 191–511 and has `summary.json`.
3. OCR with Surya, into the same folder, these PDF pages (34):
   889–891, 931–933, 937, 943–944, 947–951, 1033, 1037, 1040–1041, 1047–1050,
   1071–1080, 1324–1325.

Acceptance: `make references-check` passes. Each listed page has `page-XXXX.txt`.

## 5. Phase 2 — laminar duct shapes (chapter 5)

New key `duct_laminar_developed`. Auto for laminar `DUCT_SQUARE`, `DUCT_RECTANGULAR`,
`DUCT_TRIANGULAR`, `DUCT_TRIANGULAR_SCALENE`, `PARALLEL_PLATES`, `PIPE_ANNULUS`.
`PIPE_CIRCULAR` keeps Hausen. Turbulent duct Auto stays Gnielinski on \(D_h\); the chapter
warns that \(D_h\) is weak for sharp corners, so the validity note says so.

New input `wallCondition`: `uniform_T` (default) or `uniform_q`. Annulus also needs
`heatedWall`: `inner` or `outer`, default `inner`.

| Shape | Form | Printed / PDF |
|---|---|---|
| Rectangle, aspect \(\alpha\) | (5.232) \(\mathrm{Nu}_T\), (5.233) \(\mathrm{Nu}_{H1}\), polynomial in \(\alpha\) | 5.68 / 357 |
| Parallel plates, both walls | \(\mathrm{Nu}_T=7.541\), \(\mathrm{Nu}_H=8.235\) | 5.59 / 348 |
| Parallel plates, one wall insulated | \(4.861\), \(5.385\) | 5.61 / 350 |
| Annulus, one wall heated | Table 5.14, interpolate in \(r^*=d_i/d_o\) | 5.34–5.35 / 323–324 |
| Equilateral triangle | \(\mathrm{Nu}_T=2.47\), \(\mathrm{Nu}_{H1}=3.111\) | Table 5.56 / 397 |
| Isosceles triangle | Table interpolation by apex angle | Table 5.56 / 397 |
| Scalene triangle | Hausen on \(D_h=4A/P\) | — |
| Ellipse | Refuse laminar Auto: Nu is a figure only | 5.83 |
| Trapezoid | Hausen on \(D_h=4A/P\) | 5.95 |

Misprint: (5.232) prints \(+0.548\alpha^5\). The minus sign gives \(2.978\) at \(\alpha=1\),
matching the table value \(2.970\). Use the minus sign and record it.

Files: `utils/duct-laminar-nusselt.ts` (static class), `constants/duct-laminar.constants.ts`,
`data/annulus-laminar-nu.data.ts` for Table 5.14. `pipe-duct.nu.ts` is 239 lines and
`correlation-auto.ts` is 110; do not append the new family to either.

Acceptance: square duct laminar Auto returns about \(2.97\) for uniform \(T\), parallel plates
\(7.54\), annulus at \(r^*=0.25\) about \(7.37\) on the inner wall. A missing annulus wall
choice uses the inner wall and says so in the result warning.

## 6. Phase 3 — liquid metals (chapter 5)

New key `notter_sleicher`. (5.76) \(\mathrm{Nu}_T=4.8+0.0156\,\mathrm{Re}^{0.85}\mathrm{Pr}^{0.93}\),
(5.77) \(\mathrm{Nu}_H=6.3+0.0167\,\mathrm{Re}^{0.85}\mathrm{Pr}^{0.93}\). Range
\(0.004<\mathrm{Pr}<0.1\), \(10^4<\mathrm{Re}<10^6\). Printed 5.23 / PDF 312.

Auto: circular pipe with \(\mathrm{Pr}<0.1\) and turbulent flow. The catalogue has no liquid
metal today, so the key is reachable only when the caller supplies such a fluid. Add the
key and the Auto branch; do not add a fluid in this plan.

Acceptance: at \(\mathrm{Pr}=0.02\), \(\mathrm{Re}=5\cdot10^4\), Auto returns `notter_sleicher`.
At \(\mathrm{Pr}=0.7\) Auto is unchanged.

## 7. Phase 4 — optional internal-flow keys (chapter 5)

| Key | Form | Printed / PDF | Notes |
|---|---|---|---|
| `manlapaz_churchill` | (5.269)–(5.273), laminar coil, \(\mathrm{Nu}_T\) and \(\mathrm{Nu}_{H1}\) | 5.86 / 375 | Reads `D` and `D_c`. (5.270) prints \(x_3\) where \(x_1\) belongs |
| `bhatti_shah_rough` | Table 5.12 with Nikuradse friction, Table 5.9 | 5.27 / 316, 5.24 / 313 | Needs `e`. \(0.5<\mathrm{Pr}<10\), \(0.002<e/D<0.05\), \(\mathrm{Re}>10^4\). Sand-grain roughness |
| `duct_laminar_entry` | Developing laminar, circular uniform \(q\) (5.58) and plates (5.210), (5.213) | 5.12 / 301, 5.62–5.63 / 351–352 | Optional. Check (5.58) against the limit \(\mathrm{Nu}\to4.364\): the printed "\(-1\)" makes a jump at \(x^*=0.03\) |
| `churchill_duct_all_regime` | (5.98)–(5.101) | 5.32 / 321 | Optional second transitional method. Use the code's Churchill friction. Table 5.9 prints a Churchill form about \(2.3\times\) too high |

`seban_mclaughlin` turbulent matches the Schmidt factor (5.279), printed 5.90 / 379. Record
that in Appendix A. Its laminar \(0.036\) form is not printed in the handbook.

Acceptance: each key reproduces the printed form at one point inside its range and refuses
outside the inputs it needs.

## 8. Phase 5 — natural convection optional keys (chapter 4)

Auto stays as it is. Each key below is selectable on its geometry.

| Key | Form | Printed / PDF |
|---|---|---|
| `raithby_hollands_vertical_plate` | (4.33a–d) with \(C_l\) (4.13), \(C_t^V\) (4.24) | 4.13 / 203, 4.8 / 198, 4.10 / 200 |
| `raithby_hollands_hot_up` | (4.39), \(L^*=A/P\) | 4.16 / 206 |
| `raithby_hollands_hot_down` | (4.40) | 4.17–4.18 / 207–208 |
| `raithby_hollands_horizontal_cylinder` | (4.45), \(C_t\) by Pr | 4.21 / 211 |
| `raithby_hollands_vertical_cylinder` | (4.44) from the plate form | 4.20 / 210 |
| `vertical_cavity_gases` | (4.91)–(4.95), by \(H/L\) | 4.51–4.52 / 241–242 |
| `vertical_cavity_liquids` | (4.96)–(4.97), \(\mathrm{Pr}\ge4\) | 4.52 / 242 |
| `hollands_prandtl` | (4.78), (4.80)–(4.81) with \(k_1,k_2(\mathrm{Pr})\) | 4.44–4.45 / 234–235 |

New geometry `INCLINED_CAVITY`: (4.103), (4.106), (4.110)–(4.114), printed 4.56–4.57 /
PDF 246–247. Needs the tilt angle. Add it only after the vertical-cavity keys pass.

Book notes: (4.78) prints \(5803\); (4.89) and (4.110) print \(5830\). Use \(5830\).
OCR reads `Nut` as `Nu_r` in (4.33c); take the image.

Files: one static class per family, for example `utils/raithby-hollands-external.ts` and
`utils/enclosure-nusselt.ts`. `natural-convection.nu.ts` is 222 lines.

Acceptance: the vertical-plate key is continuous across \(\mathrm{Ra}=10^9\). Each key
matches a hand value from the printed formula at one \(\mathrm{Ra}\).

## 9. Phase 6 — after the OCR of Phase 1

Each item needs its page image checked before code. Order by gap size.

| Item | Printed form seen so far | PDF | Needs |
|---|---|---|---|
| CHF calculator | Zuber \(\pi/24\) p. 15.60; plate \(0.149\), cylinder \(0.118\) p. 15.63; \(q_{\min}\) \(C=0.09\) p. 15.70 | 1037, 1040, 1047 | New endpoint or regime output. HTC_01 already documents the switch |
| Film boiling, horizontal plate | Berenson (15.162), \(0.425\), \(i'\) with \(C=0.5\) | 1050 | New geometry `FILM_BOILING_HORIZONTAL_PLATE` |
| Film boiling, vertical plate, turbulent | (15.161), \(800<\mathrm{Re}_f<5000\) | 1049 | Branch on film Reynolds number |
| Fluidized bed | Molerus (13.3.3), \(\mathrm{Ar}<10^8\) | 890 | Cross-check with VDI M5 before lifting the refusal |
| Flow boiling | Gungor–Winterton (15.248)–(15.249); Kandlikar with fluid factors, Table 17.26 | 1080, 1325 | New geometry and mass-flux, quality inputs |
| In-tube condensation | Shah and others | 947–951, 1324 | New geometry |
| Sphere condensation | (14.109), coefficient \(0.815\) | 943 | New geometry. VDI prints \(0.826\); record both |
| Bundle and finned condensation | Row corrections; Beatty–Katz | 931–933, 937–938 | New geometry |

The handbook does not print CHF \(k=0.14\); it recommends Lienhard–Dhir \(0.149\). Record
that in HTC_01 and keep the stored dataset value until a local original prints \(0.14\).

## 10. Tests and docs, same change as the code

| Phase | Tests | Docs |
|---|---|---|
| 0 | Existing `htc-code-errors` spec | §3 list |
| 2 | Shape Nu at the table limits; refusal paths; Auto selection | Appendix A duct sections; API spec `wallCondition`, `heatedWall` |
| 3 | Notter–Sleicher value; Auto branch on Pr | Appendix A |
| 4 | One value per key; input refusals | Appendix A |
| 5 | Continuity at \(\mathrm{Ra}=10^9\); one value per key | Appendix E or the natural-convection doc |
| 6 | One value per method from the printed form | HTC_01, HTC_02, HTC_04, new flow-boiling doc |

New spec files stay at or below 500 lines. `dimensionless-calculation.service.spec.ts` is
434 lines; put new Auto tests in a new spec file.

After each phase update:

- `docs/plans/HTC_CORRELATION_VERIFICATION_STATE.md`
- `docs/plans/HTC_SOURCE_AND_META_INVENTORY.md`
- `docs/migration/IMPLEMENTATION_STATUS_THERMO_LOG.md`
- `docs/plans/README.md` status of this plan
- `docs/api/THERMODYNAMICS_API_SPEC.md` when an input or Auto default changes

Tests, build and typecheck run inside Docker:

```bash
docker compose exec backend npm run test -- thermodynamics conventions
docker compose exec backend npx tsc -p tsconfig.json --noEmit
docker compose exec backend npm run build
```

## 11. Work order and done-when

1. Phase 0 docs.
2. Phase 1 catalog key and OCR.
3. Phase 2 duct shapes.
4. Phase 3 liquid metals.
5. Phase 4 optional internal-flow keys.
6. Phase 5 natural-convection keys, then `INCLINED_CAVITY`.
7. Phase 6 items in the table order, each after its page image is checked.

Done when:

- Every new key reproduces its printed form and refuses missing inputs.
- Laminar non-circular duct Auto uses the shape Nu, or refuses where the handbook prints no Nu.
- Circular-pipe Auto stays Hausen / VDI G1 / Gnielinski except liquid-metal turbulent Pr. Coil and natural-convection Auto stay unchanged.
- Every misprint used by code is recorded in the doc.
- Docker tests, typecheck and build pass.
- No doc over 500 lines grew past the limit.
