# Film condensation Nusselt number

**Status:** Implemented (hybrid water auto + overrides)

The HTC calculator Condensation regime uses `condensation_vertical_plate` and `condensation_horizontal_tube`. These correlations are not offered on solution `/htc`.

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `VDI2010`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

## Geometry

| FlowGeometry | Characteristic length | Auto correlation |
|---|---|---|
| `condensation_vertical_plate` | height b | by Re<sub>δ</sub> (below) |
| `condensation_horizontal_tube` | diameter | Nusselt tube, `Incropera2011` (10.46) |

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

\(C = 0.826\) for a sphere and \(C = 0.729\) for a horizontal tube.

$$\overline{\mathrm{Nu}}_D = \frac{\bar{h}_D D}{k_l} = C\left[\frac{\rho_l g(\rho_l-\rho_v)\,h_{fg}'\,D^3}{\mu_l\,k_l\,(T_{\mathrm{sat}}-T_w)}\right]^{1/4}$$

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
