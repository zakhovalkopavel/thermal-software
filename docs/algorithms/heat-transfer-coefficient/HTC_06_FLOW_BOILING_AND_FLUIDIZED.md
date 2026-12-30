# Flow boiling and fluidized-bed Nusselt number

**Status:** Implemented.

**Refs** ([REFERENCES](../../REFERENCES.md)): `RohsenowHartnettCho1998`, `VDI2010`

Citation layout: formula title on its own heading; reference codes in italics on the next line.

## Flow boiling

Geometry `flow_boiling_in_tube`. Characteristic length is the tube diameter \(D=2a\). Inputs: `flowBoiling.G_kg_m2s`, `flowBoiling.x` in \((0,1)\), `flowBoiling.q_W_m2`. Water auto-fills saturation liquid and vapour properties. Auto is Gungor–Winterton. Kandlikar is a preferred key.

### Liquid Dittus–Boelter
*[RohsenowHartnettCho1998, eq. 15.230]*

$$\mathrm{Nu}_{lo}=0.023\,\mathrm{Re}_{lo}^{0.8}\,\mathrm{Pr}_l^{0.4},\qquad \mathrm{Re}_{lo}=G(1-x)D/\mu_l$$

### Gungor–Winterton
*[RohsenowHartnettCho1998, eqs. 15.248–15.249]*

$$h=h_l\left[1+3000\,\mathrm{Bo}^{0.86}+1.12\left(\frac{x}{1-x}\right)^{0.75}(\rho_l/\rho_v)^{0.41}\right]$$

Horizontal tubes apply the printed multiplier \(\mathrm{Fr}^{0.1-2\mathrm{Fr}}\) with
\(\mathrm{Fr}_{lo}=G^2/(\rho_l^2 g D)\).

### Kandlikar
*[RohsenowHartnettCho1998, Table 17.26]*

The larger of the convective and nucleate branches. Table 17.26 uses \(\mathrm{Fr}_{lo}=G^2/(g d_i\rho_l^2)\). Chapter 15 prints a different Froude group; the table form is used. Horizontal tubes with \(\mathrm{Fr}_{lo}\le 0.04\) take \(c_5=0.3\), otherwise \(c_5=0\). Water \(F_{fl}=1\). Other fluids need `flowBoiling.F_fl`.

## Fluidized bed

Geometry `fluidized_bed`. Particle diameter is `dimensions.a`. Gas Auto is Molerus. Liquid Auto is `vdi_m5_liquid_fluidized`. A supplied \(U_{mf}\) wins when it is below \(U_t\); a value at or above \(U_t\) is refused. The HTC form sends no \(U_{mf}\); otherwise \(U_{mf}\) comes from M5 eq. (2a). \(U\le U_{mf}\) is `fixed_bed`. \(U\ge U_t\) is `above_terminal`. Both return no fluidized-bed \(h\). Molten salt is refused. Plan: [`HTC_FLUIDIZED_BED_PLAN.md`](../../plans/HTC_FLUIDIZED_BED_PLAN.md).

The HTC form opens this calculation on the Fluidized bed medium tab, after Solution. After the gas or liquid block, one Particles section holds particle diameter in µm, the particle material and the read-only \(\alpha_{mf}\). \(\alpha_{mf}\) is the bed void fraction at minimum fluidization: an input of M5 eq. (2a) set by particle shape and packing, 0.4–0.7 in practice. The form assumes 0.45 and shows it as Void fraction at minimum fluidization. The bed void fraction at the flow velocity comes from eq. (4) or (4a) and is shown with the result. The form uses full names: Minimum fluidization velocity for \(U_{mf}\), Terminal velocity for \(U_t\), Gas accommodation constant for \(C_A\). \(C_A\) sits in Advanced for gas beds; only `vdi_m5_gas_fluidized` uses it. The flow-velocity chart runs from \(U_{mf}\) to \(U_t\) with geometric spacing, so the \(h\) peak near \(U_{mf}\) is resolved. The flow-velocity chart plots \(h\) on the left axis and the bed void fraction on the right axis. A second chart plots \(h\) against bath temperature at the entered velocity. The bath-temperature range is 400 K on each side of \(T_\mathrm{fluid}\), from 293 K up, inside the solid window of the particle and the liquid window of a liquid bed. Temperatures at which the entered velocity does not fluidize the bed are left out and counted in a note. \(U_{mf}\) is the minimum fluidization superficial velocity. The form computes it from M5 eq. (2a) and shows it read-only with \(U_t\). The flow velocity is a slider with a logarithmic scale over \(U_{mf}<U<U_t\). It starts at `U_hmax_m_s`, the velocity of the highest wall \(h\) for the preferred or Auto correlation, and returns there when a new particle, fluid or temperature moves the range past the chosen velocity. The backend scans \(h\) on 40 geometric intervals and refines the maximum with `brent`. For coarse particles \(h\) stays flat up to \(U_t\); the start is then the lowest velocity that reaches 99 % of the maximum. Calculate waits until the range is known. The interval of the flow-velocity chart is set on a slider with two handles. The range comes from `POST /thermodynamics/fluidized-bed/limits` and follows the fluid, temperature, pressure, particle and \(\alpha_{mf}\) before Calculate. The form keeps particle diameter in metres for `dimensions.a`. The default gas is air. The particle list offers SiC (`silicon_carbide`), alumina (`electrocorundum`), quartz (`quartz_(SiO2)`), or another catalogue solid that has solid heat capacity and published density. Particle \(\rho_p\), \(C_{p,p}\) and \(\lambda_p\) come from that solid at \(T_\mathrm{fluid}\). Condensed NASA keys use the canonical lowercase solid suffix when a mixed-case duplicate is also listed, so lime (`CaO(cr)`) resolves a positive \(C_{p,p}\). A material whose solid window does not cover the used temperature is refused. \(\lambda_p\) is optional: Molerus Auto does not need it; preferred `vdi_m5_gas_fluidized` does. A supplied numeric \(\rho_p\), \(C_{p,p}\) or \(\lambda_p\) still overrides the catalogue value. `fluidized_bed` stays off the convection geometry list and is not shown as form helper text. The surface list is searchable and offers every catalogue alloy, non-reactive elemental metals, copper alloys, graphite and bulk dense refractories: dense chamotte, mullite, dense silica, dense corundum and silicon carbide. Lightweight brick, sand and fibre mats stay off that list.

The result pack reports `U_mf_m_s`, `U_t_m_s`, `voidage`, `h_wall_W_m2K`, `h_particle_W_m2K`, and `regime`. Radiation \(\alpha_R\) is included only when emissivity is supplied. Otherwise `radiationSkippedReason` is set.

### Molerus wall-to-bed Nusselt number
*[RohsenowHartnettCho1998, Table 13.3, eq. 13.3.3]*

PDF 890 prints \(A\) as the inverse of the brace product. \(K\) is the gas conductivity. \(c\) is the particle heat capacity. Valid for \(\mathrm{Ar}<10^8\).

$$
\frac{hL}{K}=\frac{0.125(1-\alpha_{mf})(1+A)^{-1}}{1+(K/(2c\mu))[1+BC]}+0.165\,\mathrm{Pr}^{1/3}E
$$

$$
L=\left[\frac{\mu}{\sqrt{g}\,(\rho_p-\rho_g)}\right]^{2/3}
$$

$$
A=33.3\left\{\sqrt[3]{\frac{U-U_{mf}}{U_{mf}}}\sqrt[3]{\frac{\rho_p c}{Kg}}(U-U_{mf})\right\}^{-1}
$$

The root covers \(g\) only, so \(L\) is a length in metres. Nu on diameter \(d_p\) is \(\mathrm{Nu}_L\cdot d_p/L\). For 1 mm SiC in air at \(1.5\,\mathrm{m/s}\), \(\lambda_p=20\) W/(m·K) and \(C_A=2.8\), the wall value stays within 40 % of VDI M5 at 293 K and 1200 K.

### Minimum fluidization and terminal velocity
*[VDI2010, M5 p. 1301, eqs. (2a), (3a), (3b)]*

$$
\mathrm{Re}_{mf}=42.9(1-\psi_{mf})\left(\sqrt{1+\frac{\psi_{mf}^3}{(1-\psi_{mf})^2}\frac{\mathrm{Ar}}{3214}}-1\right)
$$

$$
\mathrm{Re}_t=18\left(\sqrt{1+\frac19\sqrt{\mathrm{Ar}}}-1\right)^2,\qquad \mathrm{Ar}<2\cdot10^{10}
$$

$$
\mathrm{Re}_{t(\mathrm{hetero})}\approx\sqrt{\frac43\mathrm{Ar}}\quad\text{if greater than }\mathrm{Re}_t
$$

Liquid beds use eq. (3a). Gas beds use the larger of (3a) and (3b). Example 3 prints \(\mathrm{Ar}=71051\), \(\mathrm{Re}_{mf}=31.4\), \(u_{mf}=0.0213\) m/s, \(\mathrm{Re}_t=369.9\), \(u_t=0.251\) m/s.

### Bed voidage
*[VDI2010, M5 p. 1301, eqs. (4), (4a), (33)]*

Liquid:

$$
\frac{\mathrm{Re}}{\mathrm{Re}_t}=\psi^n,\qquad n=\frac{\ln(\mathrm{Re}_{mf}/\mathrm{Re}_t)}{\ln\psi_{mf}}
$$

Gas, bubbling:

$$
\psi\approx\psi_{mf}+(1-\psi_{mf})\frac{u-u_{mf}}{u_t-u_{mf}}
$$

### Fluid-to-particle Nusselt number
*[VDI2010, M5 p. 1302, eqs. (6a)–(7)]*

$$
\mathrm{Nu}\approx\mathrm{Nu}_{\mathrm{single\,sphere}}(\mathrm{Re}_t,\mathrm{Pr})
$$

with \(\psi=1\) and \(\mathrm{Re}_\psi=\mathrm{Re}_t\). The particle example prints \(\mathrm{Nu}=41.32\) and \(\alpha_o=200\) W/(m²·K). This is not the wall coefficient.

### Gas-fluidized wall coefficient
*[VDI2010, M5 pp. 1304–1305, eqs. (19)–(26)]*

$$
\alpha=\alpha_P+\alpha_G+\alpha_R
$$

$$
\mathrm{Nu}_P=(1-\psi)Z(1-e^{-N}),\qquad N=\mathrm{Nu}_{WP}/(C_K Z),\qquad C_K=2.6
$$

Preferred key `vdi_m5_gas_fluidized`. Missing \(C_A\) or molar mass returns no M5 wall value. Example 2 on p. 1307 prints \(\alpha_G=54.9, 77.6, 109.8, 173.6\) W/(m²·K). Eq. (25) with the printed steam properties and \(g=9.81\) returns \(55.14, 77.98, 110.29, 174.38\). The signed differences stay recorded. Coal \(\lambda_P\) is not printed, so \(\alpha_{P,max}\) is not a closed checkpoint. Printed \(\alpha_R=247\) W/(m²·K) needs a mean temperature that the example does not name; \(T_B=1073.15\) K gives about \(252\) W/(m²·K).

### Liquid-fluidized wall coefficient
*[VDI2010, M5 p. 1308, eqs. (31)–(35)]*

$$
\mathrm{Nu}=c\,\mathrm{Re}^a\mathrm{Pr}^b(1-\psi)^{1-a}\psi^{-1},\qquad c=0.0734,\; a=0.75,\; b=0.63
$$

Valid for \(1.65<\mathrm{Pr}<7700\). Example 3 prints \(\mathrm{Nu}_{max}=17.1\) and \(\alpha_{max}=3106\) W/(m²·K). The printed \(\psi_{opt}\) denominator \(2.291\) is a typesetting error; eq. (35) with \(n=2.691\) gives \(0.803\). A gas request does not use eq. (31).
