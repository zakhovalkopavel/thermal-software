# Film condensation Nusselt number

**Status:** Implemented (hybrid water auto + overrides)

The HTC calculator Condensation regime uses `condensation_vertical_plate`, `condensation_horizontal_tube`, `condensation_sphere`, `condensation_in_tube`, `condensation_horizontal_tube_bundle`, and `condensation_finned_tube`. These correlations are not offered on solution `/htc`.

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `VDI2010`, `RohsenowHartnettCho1998`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

## Geometry

| FlowGeometry | Characteristic length | Auto correlation |
|---|---|---|
| `condensation_vertical_plate` | height b | by Re<sub>δ</sub> (below) |
| `condensation_horizontal_tube` | diameter | Nusselt tube, `Incropera2011` (10.46) |
| `condensation_sphere` | diameter | Nusselt sphere \(C=0.826\). Optional `nusselt_condensation_sphere_rohsenow` uses \(0.815\) |
| `condensation_in_tube` | diameter | Shah when \(j_g^*\ge 0.5\); Jaster–Kosky when \(j_g^*<0.5\) |
| `condensation_horizontal_tube_bundle` | diameter | Row Nu is the single-tube value times \(N^{-1/4}\), `RohsenowHartnettCho1998` (14.61)–(14.62) |
| `condensation_finned_tube` | root diameter \(d_r=2a\) | Beatty–Katz (14.86)–(14.87); needs `e`, `p`, `c`, and either `condensation.eta_f` or `condensation.lambda_f` |

### Tube diameter from radius
*[Incropera2011, p. 684]*

$$D = 2a$$

`Incropera2011` (10.46) uses this diameter \(D\). CH08: \(a\) = tube radius.

### Vertical-plate auto (`Incropera2011` §10.8)

| Re<sub>δ</sub> | Correlation | API name | Source |
|---|---|---|---|
| Re<sub>δ</sub> ≤ 30 | Nusselt laminar | `nusselt_condensation` | `Incropera2011` (10.32), p. 678 |
| 30 &lt; Re<sub>δ</sub> ≤ 1800 | wavy film | `kutateladze_condensation` | `Incropera2011` (10.39), p. 680, Kutateladze |
| Re<sub>δ</sub> &gt; 1800, Pr<sub>l</sub> ≥ 1 | turbulent film | `labuntsov_condensation` | `Incropera2011` (10.40), p. 680, Labuntsov |

Optional: `nusselt_condensation_wave_free` — `Incropera2011` (10.38), p. 680, valid for \(\mathrm{Re}_\delta \lesssim 30\).

Optional second method: VDI J1 mean film Nu, printed p. 907 (16)–(19). Incropera remains the default plate and tube path.

Retired: `chen_condensation` (invalid migration stub; not listed).

## Film properties

Hybrid resolution (`CondensationFilmService`):

1. Start from optional nested `condensation` overrides on `DimensionlessInputDto`.
2. Fill missing fields for water (`phase: liquid` + catalogue `water`, or `fluid` water/`H2O`):
   - Film temperature from the display equation below
   - Liquid ρ<sub>l</sub>, μ<sub>l</sub>, λ<sub>l</sub>, C<sub>p,l</sub> via liquid catalogue + `CompoundPropertyResolver`
   - Vapour ρ<sub>v</sub> via gas `H2O` density at saturation temperature and pressure
   - h<sub>fg</sub>(T<sub>sat</sub>) via water PPDS-12 (`VDI2010`) → mass-specific J/kg
3. Incomplete props → `BadRequest` (no silent Nu = 0)

### Film temperature
*[Incropera2011, p. 678, eq. text under 10.32]*

$$T_f = \frac{T_{\mathrm{sat}}+T_w}{2}$$

Liquid properties at this film temperature. Same form as the film-temperature definition (7.2), p. 436, with T<sub>∞</sub> replaced by T<sub>sat</sub>.

T<sub>sat</sub> defaults to `T_fluid_K`; wall is `T_surface_K`. Condensation requires the wall below saturation.

### Wall below saturation
*[Incropera2011]*

$$T_{\mathrm{sat}} > T_w$$

## Formulas

Source for the plate block: `Incropera2011`, p. 678. Authors named there: Nusselt; Rohsenow for the modified latent heat.

### Modified latent heat — Rohsenow
*[Incropera2011, p. 678, eq. text above 10.27]*

$$h_{fg}' = h_{fg} + 0.68\,C_{p,l}\,\Delta T$$

### Jakob form — Rohsenow
*[Incropera2011, p. 678, eq. 10.27]*

$$h_{fg}' = h_{fg}(1+0.68\,\mathrm{Ja})$$

### Wall subcooling
*[Incropera2011, p. 678]*

$$\Delta T = T_{\mathrm{sat}}-T_w$$

### Jakob number
*[Incropera2011, p. 678]*

$$\mathrm{Ja}=\frac{C_{p,l}\,\Delta T}{h_{fg}}$$

Vapour density and \(h_{fg}\) at \(T_{\mathrm{sat}}\); liquid properties at \(T_f\).

### Average plate coefficient — Nusselt
*[Incropera2011, p. 678, eq. 10.31]*

$$\bar{h}_L = 0.943\left[\frac{g\rho_l(\rho_l-\rho_v)k_l^3 h_{fg}'}{\mu_l(T_{\mathrm{sat}}-T_w)L}\right]^{1/4}$$

### Average Nusselt number — Nusselt
*[Incropera2011, p. 678, eq. 10.32]*

$$\overline{\mathrm{Nu}}_L = \frac{\bar{h}_L L}{k_l} = 0.943\left[\frac{\rho_l g(\rho_l-\rho_v)\,h_{fg}'\,L^3}{\mu_l\,k_l\,(T_{\mathrm{sat}}-T_w)}\right]^{1/4}$$

### Sphere or horizontal tube — Nusselt
*[Incropera2011, p. 684, eq. 10.46]*

\(C = 0.826\) for a sphere and \(C = 0.729\) for a horizontal tube. RohsenowHartnettCho1998 (14.109) prints the sphere coefficient \(0.815\). Auto stays \(0.826\).

$$\overline{\mathrm{Nu}}_D = \frac{\bar{h}_D D}{k_l} = C\left[\frac{\rho_l g(\rho_l-\rho_v)\,h_{fg}'\,D^3}{\mu_l\,k_l\,(T_{\mathrm{sat}}-T_w)}\right]^{1/4}$$

### Sphere Nusselt number — Dhir, Lienhard
*[RohsenowHartnettCho1998, p. 14.28, eq. 14.109]*

$$\overline{\mathrm{Nu}}_D=0.815\left[\frac{\rho_l(\rho_l-\rho_v)g h_{fg}' D^3}{\mu_l k_l\Delta T}\right]^{1/4}$$

### In-tube Shah condensation
*[RohsenowHartnettCho1998, eqs. 14.139–14.140; Table 17.25]*

$$\mathrm{Nu}=\mathrm{Nu}_{lo}\left[(1-x)^{0.8}+\frac{3.8 x^{0.76}(1-x)^{0.04}}{(p/p_c)^{0.38}}\right]$$

\(\mathrm{Nu}_{lo}=0.023\,\mathrm{Re}_{lo}^{0.8}\,\mathrm{Pr}_l^{0.4}\) with \(\mathrm{Re}_{lo}=GD/\mu_l\).

### Stratified Jaster–Kosky
*[RohsenowHartnettCho1998, eqs. 14.123–14.125]*

Uses the void fraction from the Zivi / Fauske density ratio and a horizontal-tube Nusselt form with coefficient \(0.728\). Auto switches here when the Breber dimensionless vapour velocity \(j_g^*<0.5\).

### Horizontal-tube Nusselt number — Nusselt
*[Incropera2011, p. 684, eq. 10.46]*

$$\overline{\mathrm{Nu}}_D = 0.729\left[\frac{\rho_l(\rho_l-\rho_v)g\,h_{fg}'\,D^3}{\mu_l\,k_l\,\Delta T}\right]^{1/4}$$

### Condensate Reynolds number
*[Incropera2011, p. 679, eq. 10.35]*

$$\mathrm{Re}_\delta \equiv \frac{4\,\Gamma}{\mu_l}$$

### Mass-flow form
*[Incropera2011, p. 679, eq. 10.36]*

$$\mathrm{Re}_\delta = \frac{4m}{\mu_l b}$$

### Velocity form
*[Incropera2011, p. 679, eq. 10.36]*

$$\mathrm{Re}_\delta = \frac{4\rho_l u_m \delta}{\mu_l}$$

### Service bootstrap Reynolds number
*[Incropera2011, p. 678–679]*

Used by the service when \(\Gamma\) is unknown, from (10.32), (10.34), and (10.35):

$$\mathrm{Re}_\delta \approx \frac{4\,\mathrm{Nu}_L\,k_l\,\Delta T}{\mu_l\,h_{fg}'}$$

### Modified Nusselt number
*[Incropera2011, p. 680]*

| Regime | Index |
|---|---|
| Wave-free, Re<sub>δ</sub> ≲ 30 | (10.38) |
| Wavy, 30 ≲ Re<sub>δ</sub> ≲ 1800 | (10.39), Kutateladze |
| Turbulent, Re<sub>δ</sub> ≳ 1800, Pr<sub>l</sub> ≥ 1 | (10.40), Labuntsov |

### Wave-free film
*[Incropera2011, p. 680, eq. 10.38]*

$$\overline{\mathrm{Nu}}_L = \frac{\bar{h}_L(\nu_l^2/g)^{1/3}}{k_l} = 1.47\,\mathrm{Re}_\delta^{-1/3}$$

### Wavy film — Kutateladze
*[Incropera2011, p. 680, eq. 10.39]*

$$\overline{\mathrm{Nu}}_L = \frac{\mathrm{Re}_\delta}{1.08\,\mathrm{Re}_\delta^{1.22}-5.2}$$

### Turbulent film — Labuntsov
*[Incropera2011, p. 680, eq. 10.40]*

$$\overline{\mathrm{Nu}}_L = \frac{\mathrm{Re}_\delta}{8750+58\,\mathrm{Pr}_l^{-1/2}(\mathrm{Re}_\delta^{0.75}-253)}$$

API response uses length-based Nu so HTC stays on the length scale:

### Length-based heat-transfer coefficient
*[Incropera2011, p. 678]*

$$\bar{h}_L = \frac{\mathrm{Nu}_L\,k_l}{L}$$

---

## Optional second method — VDI J1

Vertical-tube mean film Nu, printed p. 907 (16)–(19). Characteristic length as printed in J1 eq. (3), p. 906. Default path stays Incropera.

### Film characteristic length — Numrich, Müller
*[VDI2010, p. 906, eq. 3]*

$$\mathcal{L}=\sqrt{\frac{\nu_F^2}{g}}$$

### Mean laminar film Nusselt number — Nusselt
*[VDI2010, p. 907, eq. 16]*

$$\mathrm{Nu}_{F,l}=0.925\left(\frac{1-\rho_D/\rho_F}{\mathrm{Re}_{F,L}}\right)^{1/3}$$

### Mean turbulent film Nusselt number — Müller
*[VDI2010, p. 907, eq. 17]*

$$\mathrm{Nu}_{F,t}=\frac{0.020\,\mathrm{Re}_{F,L}^{7/24}\,\mathrm{Pr}_F^{1/3}}{1+20.52\,\mathrm{Re}_{F,L}^{-3/8}\,\mathrm{Pr}_F^{-1/6}}$$

### Outlet film Reynolds number
*[VDI2010, p. 907, eq. 18]*

$$\mathrm{Re}_{F,L}=\frac{\dot{\Gamma}_L}{\eta_F}=\frac{\dot{M}_{F,L}}{\pi d\,\eta_F}=\frac{\dot{M}_{F,L}}{b\,\eta_F}$$

### Combined mean film Nusselt number — Müller
*[VDI2010, p. 907, eq. 19]*

$$\mathrm{Nu}_F=\sqrt[1.2]{(f_{\mathrm{well}}\,\mathrm{Nu}_{F,l})^{1.2}+\mathrm{Nu}_{F,t}^{1.2}}\,f_\eta$$

### Waviness correction — Kutateladze, Gogonin
*[VDI2010, p. 907, eq. 12]*

$$f_{\mathrm{well}}=\begin{cases}1 & \mathrm{Re}_{F}<1\\ \mathrm{Re}_{F}^{0.04} & \mathrm{Re}_{F}\ge 1\end{cases}$$

### Property correction — Müller
*[VDI2010, p. 907, eq. 14]*

$$f_\eta=\left(\frac{\eta_{F,S}}{\eta_{F,W}}\right)^{1/4}$$

Validity of the local form, also used for the mean: \(\mathrm{Re}_{F}<10^4\), \(0.5<\mathrm{Pr}_F<500\), \(0.2<\eta_{F,S}/\eta_{F,W}<5\).

## Tube bundle and finned tube

### Tube-bundle row average
*[RohsenowHartnettCho1998, pp. 14.17–14.18, eqs. 14.61–14.62]*

(14.61) uses \(0.728\) and the latent heat \(i_{\ell g}\). The row average is \(N^{-1/4}\) times the single-tube value.

### Beatty–Katz finned tube
*[RohsenowHartnettCho1998, p. 14.23, eqs. 14.86–14.87c]*

$$h_m=0.689\left[\frac{\rho_\ell^2 k_\ell^3 g i_{\ell g}}{\mu_\ell\Delta T\,d_{\mathrm{eq}}}\right]^{1/4}$$

$$\left(\frac{1}{d_{\mathrm{eq}}}\right)^{1/4}=1.30\,\eta_f\frac{A_f}{A_{\mathrm{ef}}}\frac{1}{\bar L^{1/4}}+\frac{A_u}{A_{\mathrm{ef}}}\frac{1}{d_r^{1/4}}$$

\(A_f\) is the two fin flanks. \(\bar L=\pi(d_o^2-d_r^2)/(4 d_o)\). \(A_{\mathrm{ef}}=\eta_f A_f+A_u\). Nu uses \(d_r\).

Rohsenow names \(\eta_f\) and prints no formula for it. A supplied `condensation.eta_f` is used as given. When it is omitted, the calculator evaluates the rectangular annular-fin efficiency and needs `condensation.lambda_f`.

### Annular fin efficiency
*[Incropera2011, pp. 167–168, eq. (3.96)]*

$$
m=\sqrt{2h_f/(\lambda_f c)},\qquad r_1=a,\qquad r_{2c}=a+e+c/2
$$

$$
\eta_f=\frac{2r_1}{m(r_{2c}^2-r_1^2)}\frac{K_1(mr_1)I_1(mr_{2c})-I_1(mr_1)K_1(mr_{2c})}{K_0(mr_1)I_1(mr_{2c})+I_0(mr_1)K_1(mr_{2c})}
$$

The fin coefficient is the Beatty–Katz flank term at the wall temperature difference:

$$
h_f=0.689\times 1.30\left[\frac{\rho_\ell^2 k_\ell^3 g i_{\ell g}}{\mu_\ell\Delta T\,\bar L}\right]^{1/4}
$$

\(h_f\) does not depend on \(\eta_f\), so the efficiency is evaluated once. Figure 14.14 draws a trapezoidal fin; the efficiency uses a rectangular profile of thickness \(c\).
