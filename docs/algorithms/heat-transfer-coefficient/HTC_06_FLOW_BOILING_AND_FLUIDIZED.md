# Flow boiling and fluidized-bed Nusselt number

**Status:** Implemented.

**Refs** ([REFERENCES](../../REFERENCES.md)): `RohsenowHartnettCho1998`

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

Geometry `fluidized_bed`. Particle diameter is `dimensions.a`. Auto is Molerus. Missing particle inputs refuse.

### Molerus wall-to-bed Nusselt number
*[RohsenowHartnettCho1998, Table 13.3, eq. 13.3.3]*

Page image of PDF 890 prints cube roots, particle density \(\rho_p\), and denominator \(\lambda_p/(2 c_p\mu_g)\). Valid for \(\mathrm{Ar}<10^8\).

$$L=\left(\frac{\mu_g}{\sqrt{g(\rho_p-\rho_g)}}\right)^{2/3}$$

Nu is formed as \(\mathrm{Nu}_L\cdot d_p/L\).
