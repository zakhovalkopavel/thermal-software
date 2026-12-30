# Heat Transfer Coefficient: Film Boiling Regime

> **Activation condition:** see the display inequality below and [HTC_01_CRITICAL_FLUX.md §4](HTC_01_CRITICAL_FLUX.md).

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `IsachenkoHeatTransfer`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

$$T_s > T_{\text{Leidenfrost}}$$

> Heat transitions across the stable continuous vapor curtain via a parallel additive circuit combining the Bromley conductive film derivation and surface thermal radiation.

**API:** `POST /thermodynamics/dimensionless` with `film_boiling_horizontal_cylinder` (`bromley_film_cylinder`, \(C=0.62\)), `film_boiling_sphere` (`bromley_film_sphere`, \(C=0.67\)), `film_boiling_vertical_plate` (`isachenko_film_vertical`, \(c=0.943\); Auto switches to `hsu_westwater_film_vertical` for \(800<\mathrm{Re}_f<5000\)), or `film_boiling_horizontal_plate` (`berenson_film_plate`, \(C=0.425\)). Water auto-fills vapour props at \(T_\mathrm{film}\) and surface tension for Berenson. A \(\Delta T\) below the water Leidenfrost excess \(120\,\mathrm{K}\) still computes and warns.

---

## 1. Leidenfrost Temperature — Phase Selection Marker

Before invoking local film boiling solvers, take the Leidenfrost boundary from [HTC_01_CRITICAL_FLUX.md §4](HTC_01_CRITICAL_FLUX.md). Incropera places film boiling at excess temperatures beyond the Leidenfrost point. For water at 1 atm the printed boiling-curve value is \(\Delta T_{e,D} \approx 120^\circ\text{C}\).

### 1.1. Modified Latent Enthalpy — Bromley
*[Incropera2011, p. 664, eq. text after 10.8]*

Incropera prints the approximation below.

$$r_{\text{evap}}' = r_{\text{evap}} + 0.80 \cdot c_{p,v}(T_{\text{film}}) \cdot (T_s - T_{\text{sat}})$$

### Film temperature
*[Incropera2011, p. 664, eq. text after 10.8]*

$$T_{\text{film}} = \frac{T_s + T_{\text{sat}}}{2}$$

---

## 2. Base Effective Heat Transfer Coefficient

$$T_s > T_{\text{Leidenfrost}}$$

Source for this block: `Incropera2011`, p. 663–664. Author named there: Bromley.

### 2.0. Effective Film Coefficient
*[Incropera2011, p. 664, eq. 10.10]*

Used when \(\bar{h}_{\mathrm{rad}} < \bar{h}_{\mathrm{conv}}\). The transcendental form is (10.9).

$$\alpha_{\text{eff,film}}(T_s) = \alpha_{\text{cond}}(T_s) + \frac{3}{4}\,\alpha_{\text{rad,surf}}(T_s)$$

### Transcendental film coefficient — Bromley
*[Incropera2011, p. 664, eq. 10.9]*

$$\bar{h}^{4/3} = \bar{h}_{\text{conv}}^{4/3} + \bar{h}_{\text{rad}} \bar{h}^{1/3}$$

### 2.1. Conduction Component — Bromley
*[Incropera2011, p. 663, eq. 10.8]*

\(C = 0.62\) for a horizontal cylinder and \(C = 0.67\) for a sphere ([Incropera2011, p. 664]). The documented form below is the heat-transfer coefficient recovered from the Nusselt correlation for a horizontal cylinder.

$$\alpha_{\text{cond}}(T_s) = 0.62 \cdot \left[\frac{\lambda_v^3 \cdot \rho_v \cdot (\rho_{\text{oil}} - \rho_v) \cdot g \cdot r_{\text{evap}}'}{\mu_v \cdot R \cdot (T_s - T_{\text{sat}})}\right]^{0.25}$$

### Film-boiling Nusselt number — Bromley
*[Incropera2011, p. 663, eq. 10.8]*

$$\overline{Nu}_D = \frac{\bar{h}_{\text{conv}}D}{k_v} = C \left[ \frac{g(\rho_l - \rho_v)h'_{fg}D^3}{\nu_v k_v (T_s - T_{\text{sat}})} \right]^{1/4}$$

Where:

- R — characteristic physical dimension of the solid part
- μ<sub>v</sub> — absolute dynamic viscosity of the vapor phase (kinematic viscosity is not used here; see Section 4)

Incropera notes that the condensation analogy is questionable for a vertical surface [p. 664].

### Laminar vertical-wall film boiling — Isachenko
*[IsachenkoHeatTransfer, p. 274, eq. 13.26]*

$$\bar{\alpha}=c\sqrt[4]{\frac{\lambda_{\mathrm{п}}^3\rho_{\mathrm{п}} r g(\rho_{\mathrm{ж}}-\rho_{\mathrm{п}})}{\mu_{\mathrm{п}}\Delta t\, b}}$$

For the free-interface condition (13.24), \(c=0.943\). Height is \(b\). Vapour properties. The page image of Isachenko p. 274 prints the latent heat \(r\) under the radical. Horizontal-cylinder film boiling remains Bromley `Incropera2011` (10.8).

### Horizontal-plate film boiling — Berenson
*[RohsenowHartnettCho1998, p. 15.72, eq. 15.162]*

$$h=0.425\left[\frac{k_v^3 g\rho_v(\rho_l-\rho_v)i'}{\mu_v\Delta T}\sqrt{\frac{g(\rho_l-\rho_v)}{\sigma}}\right]^{1/4}$$

$$i'=i_{fg}(1+0.50\,c_{p,v}\Delta T/i_{fg})$$

Nu uses the Laplace length \(\sqrt{\sigma/[g(\rho_l-\rho_v)]}\).

### Turbulent vertical film boiling — Hsu, Westwater
*[RohsenowHartnettCho1998, p. 15.71, eq. 15.161]*

$$h=0.002\,\mathrm{Re}_f^{0.6}\left[\frac{k_v^3\rho_v(\rho_l-\rho_v)g}{\mu_v^2}\right]^{1/3}$$

Valid for \(800<\mathrm{Re}_f<5000\). \(\mathrm{Re}_f=4\Gamma/\mu_v\). Auto uses this branch when the laminar film Reynolds number lies in that interval.

### 2.2. Radiation Component
*[Incropera2011, p. 664, eq. 10.11]*

$$\alpha_{\text{rad,surf}}(T_s) = \varepsilon_{\text{eff}} \cdot \sigma \cdot (T_{s,\text{K}} + T_{\text{sat,K}}) \cdot (T_{s,\text{K}}^2 + T_{\text{sat,K}}^2)$$

### Stefan–Boltzmann constant
*[Incropera2011]*

$$\sigma = 5.67 \times 10^{-8}\,\text{W/(m}^2\cdot\text{K}^4\text{)}$$

### Surface temperature in kelvin
*[Incropera2011, p. 664]*

$$T_{s,\text{K}} = T_s + 273.15$$

### Saturation temperature in kelvin
*[Incropera2011, p. 664]*

$$T_{\text{sat,K}} = T_{\text{sat}} + 273.15$$

---

## 3. Downstream Execution Branching

Once T<sub>s</sub> drops below T<sub>Leidenfrost</sub>, terminate this solver block and pass execution context downstream:

$$q > q_{\text{CHF2}}$$

See [HTC_03_NUCLEATE_BOILING.md](HTC_03_NUCLEATE_BOILING.md) for the active bubble generation domain.

$$q \le q_{\text{CHF2}}$$

Route to standard single-phase convection modules.

---

## 4. Implementation Notes

1. **Property Interpolation Precision:** All vapor thermophysical properties ν<sub>v</sub>, μ<sub>v</sub>, ρ<sub>v</sub>, λ<sub>v</sub>, c<sub>p,v</sub> must be dynamically interpolated from backend lookup tables using the current film reference temperature.

### Film temperature
*[Incropera2011, p. 664, eq. text after 10.8]*

$$T_{\text{film}} = \frac{T_s + T_{\text{sat}}}{2}$$

2. **Viscosity Mapping:** Use absolute dynamic viscosity μ<sub>v</sub>, not kinematic viscosity ν<sub>v</sub>, in the denominator of Section 2.1 to maintain correct physical unit dimensional consistency (W/(m²·K)).

3. **Modified Latent Heat:** r<sub>evap</sub>' must be recomputed at every time step as T<sub>s</sub> evolves.

---

## 5. References

**Refs** ([REFERENCES](../../REFERENCES.md)):

- [107] `Incropera2011`
- [156] `IsachenkoHeatTransfer`
