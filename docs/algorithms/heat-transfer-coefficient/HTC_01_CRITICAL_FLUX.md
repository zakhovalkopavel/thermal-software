# Heat Transfer Coefficient: Critical Heat Flux (CHF) & Minimum Heat Flux (MHF) Framework

> **Role:** Computes the two boiling crisis boundaries required by the regime orchestrator ([HTC_00_REGIMES_OVERVIEW.md](HTC_00_REGIMES_OVERVIEW.md)):
> - **First Critical Heat Flux (CHF):** Nucleate-to-film boiling transition.
> - **Second Critical Heat Flux (MHF / Leidenfrost Point):** Film-to-nucleate re-wetting transition.

**Refs** ([REFERENCES](../../REFERENCES.md)): `Incropera2011`, `Kutateladze1979`, `RohsenowHartnettCho1998`, `AhmadMeyerHartwigMudawar2024`

**API:** `POST /thermodynamics/chf`. Water auto-fills saturation properties. The stored dataset value \(k=0.14\) is unchanged; this endpoint uses Lienhard–Dhir.

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known. Unused originals are omitted when the formula text came from a provided source. Formulas without source proof are omitted.

$$q_{\text{crit,1}}$$

$$q_{\text{crit,2}}$$

---

## 1. Input Parameters

### 1.1. Operating & Surface Parameters

| Symbol | Description | Units |
|---|---|---|
| P<sub>s</sub> | Operating saturation pressure | Pa or bar |
| ΔT<sub>sub</sub> | Saturated liquid subcooling margin | K |

### Subcooling
*[Incropera2011, p. 664]*

$$\Delta T_{\text{sub}} \equiv T_{\text{sat}} - T_l$$

### Excess temperature
*[Incropera2011, p. 658]*

$$\Delta T_e \equiv T_s - T_{\text{sat}}$$

### 1.2. Fluid Thermophysical Properties at Saturation

| Symbol | Description | Units |
|---|---|---|
| r | Specific latent heat of vaporization | J/kg |
| ρ<sub>l</sub>, ρ<sub>v</sub> | Saturated liquid and vapor densities | kg/m³ |
| c<sub>pl</sub> | Specific isobaric heat capacity of the liquid | J/(kg·K) |
| σ | Surface tension coefficient | N/m |
| T<sub>sat</sub> | Saturation temperature | K |

**Constant:**

$$g = 9.81\,\text{m/s}^2$$

---

## 2. Saturated Critical Heat Flux

### Critical heat flux — Zuber
*[Incropera2011, p. 662, eq. 10.6]*

Incropera attributes the saturated form to Kutateladze and Zuber. Properties are evaluated at the saturation temperature.

$$q''_{\max} = C h_{fg} \rho_v \left[ \frac{\sigma g (\rho_l - \rho_v)}{\rho_v^2} \right]^{1/4}$$

### Zuber constant
*[Incropera2011, p. 663, eq. text after 10.6]*

For many large finite heated surfaces:

$$C = \pi/24 \approx 0.131$$

For large horizontal plates, Incropera prints \(C = 0.149\).

### Lienhard–Dhir plate and cylinder CHF
*[RohsenowHartnettCho1998, pp. 15.60–15.63]*

Large plate: \(K=0.149\). Horizontal cylinder: \(K=0.118\) when \(R'>1.17\), otherwise \(K=0.123/(R')^{0.25}\) for \(R'\ge 0.12\).

$$R'=R\left[\frac{g(\rho_l-\rho_v)}{\sigma}\right]^{1/2}$$

The handbook recommends Lienhard–Dhir \(0.149\) for a large plate. It does not print the stored dataset \(k=0.14\).

### First-crisis flux — Kutateladze
*[Kutateladze1979, p. 307, eq. 22.2.5]*

$$q_{\text{кр}} = kr \sqrt{\rho''} \sqrt[4]{g\sigma(\rho' - \rho'')}$$

The printed water curve uses \(k = 0.14\).

### Hydrodynamic constant — Zuber
*[Kutateladze1979, p. 307, eq. 22.2.7]*

$$k \approx \pi/24 \approx 0.13$$

---

## 3. Subcooled Critical Heat Flux — Kutateladze

### Enthalpy subcooling
*[Kutateladze1979, p. 312]*

At constant \(c_p\):

$$\Delta i = c_p (T'' - \bar{T})$$

### Relative first-crisis flux
*[Kutateladze1979, p. 313, eq. 22.6.4]*

$$\tilde{q}_{\text{кр}} \approx 1 + \zeta (\rho'/\rho'')^{3/4} \Delta i/r$$

### Subcooling coefficient
*[Kutateladze1979, p. 314]*

In practice (22.6.4) may be used with

$$\zeta \approx 0.1$$

### Ivey–Morris subcooling
*[RohsenowHartnettCho1998, p. 15.66, eq. 15.122]*

$$q_{\text{crit}} = F \, q_{\text{crit,sat}}, \qquad
F = 1 + 0.102 \left(\frac{\rho_l}{\rho_v}\right)^{3/4} \frac{c_{p,l}\,\Delta T_{sub}}{h_{fg}}$$

The limit on \(F\) in the CHF endpoint depends on the liquid:

| Liquid | \(F\) |
|---|---|
| Pure water | No limit. Above \(\Delta T_{sub} = 72\) K, where the Ivey–Morris water data end, the result carries a warning |
| Any other liquid, and overrides without a liquid name (salt solutions) | At most \(2.5\) |

The handbook gives the \(2.5\) limit from `ElkassabgiLienhard1988` and calls it probably fluid
dependent. That paper measured acetone, methanol, isopropanol and Freon-113, not water. Its Fig. 8
shows the Ivey–Morris water data reaching about 4 times the saturated flux near 70 K subcooling.

`Lienhard1988` (p. 1279, eq. 23) prints the same correlation with 0.1 in place of 0.102 and states
its basis: horizontal wires 1.22–2.67 mm in diameter, water, \(0 < \Delta T_{sub} \le 72\) K,
accurate within ±25 %. It adds that the correlation "failed to represent data for other geometries".
The endpoint also applies it to plates and other cylinder sizes. It then returns a warning for any
subcooled liquid. The HTC and solution regime hints repeat the CHF warnings in their notes when the
surface is above the boiling point.

For water at 1 atm the limit was reached at about 31 K subcooling. Without it, \(F\) is about 2.9
in a 60 °C bath and 4.9 in a 20 °C bath. The 20 °C value is above the tested range.

`ElkassabgiLienhard1988` correlates its low-subcooling data by eq. (21). The 1988 print has
\(\mathrm{Pe}^{1/4}\); the errata `ElkassabgiLienhard1991` correct it to \(\mathrm{Pe}^{1/2}\).
The calculator does not use this equation.

### Subcooled first-crisis flux
*[Kutateladze1979, p. 312, eq. 22.6.2]*

$$\tilde{q}_{\text{кр}} = q_{\text{кр}} / q_{\text{кр}*}$$

$$q_{\text{crit,1}} = \tilde{q}_{\text{кр}} \cdot q''_{\max}$$

---

## 4. Minimum Heat Flux and Leidenfrost Point

### Minimum heat flux — Zuber; Berenson
*[Incropera2011, p. 663, eq. 10.7]*

Incropera attributes the stability form to Zuber and the constant \(C = 0.09\) to Berenson. Properties are evaluated at the saturation temperature.

$$q''_{\min} = 0.09 \cdot \rho_v h_{fg} \left[ \frac{g\sigma(\rho_l - \rho_v)}{(\rho_l + \rho_v)^2} \right]^{1/4}$$

### Minimum heat flux, cryogenic liquids — Ahmad
*[AhmadMeyerHartwigMudawar2024, p. 22, eq. (6)]*

Saturated pool boiling of He, H₂, N₂ and Ar. Use this form for those cryogenic liquids. The CHF endpoint still returns the Berenson form above. The full \(T_{\min}\) and surface multipliers are in [HTC_01_LEIDENFROST_GATE.md](HTC_01_LEIDENFROST_GATE.md).

$$q''_{\min} = 0.043\left[\frac{c_{p,g} k_g^2}{\mu_g}\rho_g g(\rho_f - \rho_g)\right]^{0.567}\left[-0.107 + 0.38\,(\Delta T_{\min})^{0.39}\right]^{3.094} S_q$$

### Leidenfrost excess temperature, water at 1 atm
*[Incropera2011, p. 659]*

Figure 10.4 is the boiling curve for water at 1 atm. Transition boiling ends at

$$\Delta T_{e,D} \approx 120^\circ\text{C}$$

### Leidenfrost temperature, water at 1 atm
*[Incropera2011, p. 658, eq. excess-temperature definition; p. 659]*

$$T_{\text{Leidenfrost}} = T_{\text{sat}} + \Delta T_{e,D}$$

Film boiling occupies excess temperatures beyond the Leidenfrost point ([Incropera2011, p. 663]).

### Leidenfrost model by liquid

The model is chosen by the gate in [HTC_01_LEIDENFROST_GATE.md](HTC_01_LEIDENFROST_GATE.md), which lists the fluids and printed boundaries of each method. A case outside a boundary leaves that row. Measured cooling curves come first. Oils without a curve return no value. Cryogens at rest use Kalinin. Water uses Iloeje, Peterson–Bajorek, Groeneveld–Stewart, Carbajo, Henry or Berenson only inside the boundary printed for that method. Other pure liquids use Baumeister–Simon. Ahmad 2024 eqs. (3)–(8) can be used for cryogenic liquids in saturated pool boiling. Cryogen pipe flow returns no value until the De Salve–Panella Figure 5 check is repeated.

The Incropera marker \(\Delta T_{e,D} \approx 120\,\text{K}\) remains a film-boiling warning for water.
The HTC calculator hint calls the gate. `POST /thermodynamics/leidenfrost`
returns that gate value, or one forced method. Missing wall properties, a
missing oil curve, or a salt solution leave nucleate versus film unnamed.

---

## 5. Measured boiling curves

Confirmed figure reads with a measured maximum and transition branch are
`buiDhir1985`, `petersonBajorek2002` and `kalinin1987` under
`shared/processed/heat-transfer/<source-id>/figure-reads.json`. They record the
wall, the finish, and steady or transient mode where the source prints them.
No calculator formula is fitted to them. The figure list is
[`HTC_HEAT_FLUX_FIGURE_CHECKLIST.md`](../../plans/HTC_HEAT_FLUX_FIGURE_CHECKLIST.md).

---

## 6. References

**Refs** ([REFERENCES](../../REFERENCES.md)):

- [107] `Incropera2011`
- [93] `Kutateladze1979`
- [199] `AhmadMeyerHartwigMudawar2024`
- [198] `BuiDhir1985`
- [202] `PetersonBajorek2002`
- [205] `KalininBerlinKostiouk1987`
- [180] `RohsenowHartnettCho1998`
- [208] `ElkassabgiLienhard1988`
- [209] `ElkassabgiLienhard1991`
- [210] `Lienhard1988`
