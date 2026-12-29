# Plan: fluidized-bed calculation

Status: ✅ implemented · Wall-to-bed Nusselt number for a gas-fluidized bed is
`molerus_fluidized`. This plan extended that path to a bed calculation:
fluidization limits, bed expansion, particle-to-gas transfer, and the VDI M5
wall coefficient. The two open decisions in §2 were reviewed on 2026-12-28
and locked.

## 1. What exists

| Piece | State |
|---|---|
| Geometry `fluidized_bed` | Implemented. Particle diameter is `dimensions.a` |
| Auto correlation | `molerus_fluidized`, Rohsenow Table 13.3 eq. (13.3.3) |
| Required inputs | Gas, \(d_p\), \(\alpha_{mf}\), \(U>U_{mf}\), and a particle compound or numeric \(\rho_p\). Gas Auto also needs \(C_{p,p}\). \(\lambda_p\) is needed only for `vdi_m5_gas_fluidized` |
| Fluid | Named gas or `compoundId`. The resolver uses gas properties |
| Missing today | Computed \(U_{mf}\) and \(U_t\), bed voidage, particle-to-gas \(h\), VDI M5 wall \(h\), radiation, liquid-fluidized beds |

`FLUIDIZED_BED` is an internal geometry. The HTC form opens it on a Fluidized bed medium tab after Solution. After the gas, one Particles section holds diameter in µm, material and the read-only \(\alpha_{mf}=0.45\). \(U_{mf}\) and \(U_t\) are computed and read-only. The default gas is air. Particle properties come from the selected solid.

VDI M5, printed pp. 1301–1309, is in the local dump as PDF pages 1370–1378. An earlier plan said those pages were absent. That note is stale.

## 2. Decisions this plan keeps

| Topic | Decision |
|---|---|
| Gas-fluidized wall coefficient | Keep Molerus eq. (13.3.3) as Auto. Add the VDI M5 sum, eqs. (19)–(26), as a preferred key |
| Fluidization limits | Compute \(U_{mf}\) from eq. (2a) when the user does not supply \(U_{mf}\). A supplied \(U_{mf}\) wins. Liquid \(U_t\) is eq. (3a). Gas \(U_t\) is the larger of eqs. (3a) and (3b), as M5 states for eq. (4a) |
| Outside the range | \(U\le U_{mf}\) or \(U\ge U_t\) returns no fluidized-bed \(h\), and names fixed bed or entrainment |
| Bed voidage | Liquid beds use homogeneous expansion, VDI M5 eq. (4), with \(n\) from eq. (33). Gas beds use the linear bubbling expansion, eq. (4a), as M5 §3.3.3 recommends |
| Particle-to-gas | VDI M5 eq. (7): single-sphere Nu at \(\mathrm{Re}_t\). Report it beside the wall coefficient. It is not the wall coefficient |
| Radiation | Include M5 eq. (26) only when emissivity and a bed temperature are supplied. Otherwise omit \(\alpha_R\) and say so |
| Liquid-fluidized bed | Separate preferred key, VDI M5 eqs. (31)–(35), for a liquid whose Pr is inside 1.65–7700. Gas-bed equations are not used |
| Molten salt | Not a fluidized-bed fluid in this plan. See §5 |
| Wen–Yu 1966 | Not used. The original is absent. VDI M5 eq. (2a) is the local printed form |
| Pressure drop | Out of this plan. M5 does not print a bed pressure-drop formula on these pages |

Reviewed and locked:

- Molerus stays Auto for a gas-fluidized bed. It is the live path, and the M5 wall key needs \(C_A\) and molar mass, which Molerus does not.
- A bubbling gas bed uses eq. (4a), not eq. (4). Eq. (4) is homogeneous expansion and remains the liquid-bed relation. M5 §3.3.3 recommends eq. (4a) for \(\alpha(u)\) while the surface lies in \(z<L_{mf}\).

## 3. Formulas to add

Check each formula on the page image before code. OCR of Table 13.3 and of M5 eq. (19) is damaged.

| Result | Source | Page check |
|---|---|---|
| \(\mathrm{Re}_{mf}\), \(U_{mf}\) | VDI M5 eq. (2a), spherical particles | PDF 1370. Example 3 prints \(\mathrm{Re}_{mf}=31.4\) and \(u_{mf}=0.0213\) m/s |
| \(\mathrm{Re}_t\), \(U_t\) | VDI M5 eq. (3a) | Example 3 prints \(\mathrm{Re}_t=369.9\) and \(u_t=0.251\) m/s |
| Voidage \(\psi\) | VDI M5 eq. (4) | Uses \(\psi_{mf}\) |
| Particle-to-gas Nu | VDI M5 eqs. (6)–(7) | PDF 1371. Example on PDF 1373 prints \(\mathrm{Nu}=41.32\) and \(\alpha_o=200\) W/(m²·K) |
| Wall \(\alpha=\alpha_P+\alpha_G+\alpha_R\) | VDI M5 eqs. (19)–(26) | PDF 1373–1374. Example 2 on PDF 1376 prints \(\alpha_{max}\) for coal in steam |
| Liquid-bed Nu | VDI M5 eqs. (31)–(35) | PDF 1377. Example 3 prints \(\alpha_{max}=3106\) W/(m²·K) |
| Particle-to-gas, high Re | Rohsenow eq. (13.3.1) | PDF 890. Range \(\mathrm{Re}_{pf}>100\). The prefactor is a band, 0.6–1.8, so it is a check, not Auto |
| Bed-to-gas, low Re | Rohsenow eq. (13.3.2) | PDF 890. Range \(0.1<\mathrm{Re}_{pf}<100\) |
| Gas convection | Rohsenow eqs. (13.3.4) and (13.3.5) | Same Baskakov form as M5 eq. (25). Use the M5 form |

Molerus eq. (13.3.3) on the PDF 890 page image writes \(A\) as an inverse group. F1 applies that inverse. The same page writes \(K\) in \(hL/K\) and in \(K/(2c\mu)\) with no particle subscript. Table 13.3 uses \(K\) as the conductivity in Nu, so \(K\) is the gas conductivity and \(c\) is the particle heat capacity. The earlier particle-conductivity reading is not confirmed. The page writes \(L=[\mu/(\sqrt{g}(\rho_p-\rho_g))]^{2/3}\), with the root over \(g\) only.

Example 3 prints \(\psi_{opt}=(2.691-1/0.75)/(2.291-1)=0.803\). Eq. (35) with \(n=2.691\) gives 0.803. The printed denominator 2.291 does not. The checkpoint follows eq. (35) and records the printed denominator as a typesetting error.

## 4. Calculation path

New orchestration stays in new services. `FluidizedBedFilmService` is 61 lines and may grow only to resolve the extra inputs. It must stay under 300 lines. The controller stays one service call.

| Output | Meaning |
|---|---|
| `U_mf_m_s`, `U_t_m_s` | Limits. Mark whether \(U_{mf}\) was supplied or computed |
| `voidage` | \(\psi\) at the stated velocity |
| `h_wall_W_m2K` | Wall-to-bed coefficient from the selected key |
| `h_particle_W_m2K` | Fluid-to-particle coefficient |
| `regime` | `fixed_bed`, `fluidized`, or `above_terminal` |
| `radiationSkippedReason` | Present when \(\alpha_R\) was omitted |

Inputs added to `fluidizedBed`: optional `U_mf_m_s`, particle sphericity is not added until a printed non-sphere correction is chosen. `alpha_mf` remains required, because eq. (2a) needs it. Gas temperature, pressure, and velocity stay on the main request. Liquid-bed mode needs liquid \(\rho\), \(c_p\), \(\lambda\), and \(\mu\).

The HTC form shows the limits before Calculate, and the limits and regime with the result. It does not change the chosen correlation by itself. Particle inputs live in one Particles section after the gas on the Fluidized bed tab. Diameter is shown in µm. The form defaults to air and a fluidizing velocity, and takes \(\rho_p\), \(C_{p,p}\) and \(\lambda_p\) from SiC, alumina, quartz, or another solid at the used temperature.

## 5. Molten salts

Molten salt is a liquid. The present fluidized-bed path resolves a gas and applies a gas-solid correlation. A molten-salt request on `fluidized_bed` is refused.

What the project already stores:

| Store | Content | Missing for heat transfer |
|---|---|---|
| Pure-salt compound records, for example `NaNO3` and `KNO3` | Liquid density, viscosity, and heat capacity | Liquid thermal conductivity is absent on both records |
| `shared/processed/molten-salt-mixtures/mixtures.json` | 791 mixtures. Density, viscosity, surface tension, electrical conductivity | No heat capacity and no thermal conductivity. A mixture is not a `compoundId` |

`KNO3-NaNO3` is in the mixture file. Solar salt can be named only after a composition and a sourced heat capacity and conductivity exist.

A later molten-salt heat-transfer path, outside this plan, needs all four of \(\rho\), \(c_p\), \(\lambda\), and \(\mu\) at the stated temperature, and a correlation tested on molten salt. VDI M5 liquid-bed eqs. (31)–(35) were fitted to liquid-fluidized beds with \(1.65<\mathrm{Pr}<7700\). Example 3 is an aqueous salt solution, \(\mathrm{Pr}=13.62\), used to keep particles moving so salt does not crystallize on the tube wall. That example is not a molten-salt bed. M5 also says the gas-bed equations do not apply to liquid-fluidized beds.

Until conductivity and heat capacity are sourced, a molten-salt tube or bed request returns no heat-transfer coefficient. Density and viscosity alone are not enough for \(\mathrm{Pr}\).

## 6. Checks

| Check | Printed result |
|---|---|
| M5 Example 3 hydrodynamics | \(\mathrm{Ar}=71051\), \(\mathrm{Re}_{mf}=31.4\), \(u_{mf}=0.0213\) m/s, \(\mathrm{Re}_t=369.9\), \(u_t=0.251\) m/s |
| M5 Example 3 maximum | \(\mathrm{Nu}_{max}=17.1\), \(\alpha_{max}=3106\) W/(m²·K), after the \(\psi_{opt}\) note in §3 |
| M5 particle example | \(\mathrm{Nu}=41.32\), \(\alpha_o=200\) W/(m²·K) |
| M5 Example 2 | \(\alpha_{max}\) table on PDF 1376, after the page image confirms each cell |
| Molerus | One hand value from the PDF 890 page image, including the \(A\) term |
| Refusal | Gas bed at \(U\le U_{mf}\); liquid on the gas path; molten salt with no conductivity |

## 7. Work breakdown

| Step | Content | Done when |
|---|---|---|
| F1 | Recheck Molerus eq. (13.3.3) on the page image | The live Nu matches the printed formula, or the code is corrected and the test records the case |
| F2 | Read M5 eqs. (2a), (3a), (4), (6)–(7), (19)–(26), (31)–(35) on the page images | HTC_06 prints each formula with page and equation |
| F3 | Compute limits, voidage, and regime | Example 3 velocities match. Out-of-range requests return no fluidized \(h\) |
| F4 | Add the M5 gas wall key and the particle-to-gas result | Example 2 and the particle example match within printed rounding |
| F5 | Add the liquid-bed key | Example 3 \(\alpha_{max}\) matches. A gas request does not use eq. (31) |
| F6 | Form shows limits, regime, and both coefficients | Mapper tests cover gas and liquid beds. Particle inputs sit on a Fluidized bed tab after Solution |
| F7 | Docs, tests, `IMPLEMENTATION_STATUS.md` | Docker tests and typecheck pass |

Docs in the same change: `HTC_06_FLOW_BOILING_AND_FLUIDIZED.md`, the thermodynamics API and services docs if they would otherwise pass 500 lines, `INTERFACES_IMPLEMENTATION_INDEX.md` if the DTO grows, and `IMPLEMENTATION_STATUS.md`.

## 8. Risks

| Risk | Handling |
|---|---|
| Molerus \(A\) differs from the page image | F1 before new keys |
| M5 needs accommodation coefficient and gas molar mass for \(\alpha_P\) | Missing \(C_A\) or molar mass returns no M5 wall value. Molerus can still run |
| Fine powder, \(d<40\) µm | M5 says the data do not decide the trend. Warn and still return the equation result |
| Liquid Pr outside 1.65–7700 | No liquid-bed value |
| Molten-salt conductivity absent | Refuse. Do not estimate Pr |
| File length | New Nu methods each in their own file. Orchestration in a new service |
