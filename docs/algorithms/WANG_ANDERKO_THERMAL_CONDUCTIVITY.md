# Wang–Anderko electrolyte thermal conductivity (2012)

Status: coefficients are
`shared/processed/solution/wang2012/thermal-conductivity.json`
(`solution-conductivity-model`, `WangAnderko2012`). The paper has no
measurement table. Figures 1–8 were not digitised.
Model `wang-anderko-2012` evaluates a fully dissociated single-salt form on the
thermal-conductivity endpoint (speciation in the dataset remains `closed: false`).

Source: P. Wang and A. Anderko, *Int. J. Thermophys.* **33**, 235–258 (2012),
DOI 10.1007/s10765-012-1154-8. Local file:
`tmp/sources/solutions/transport-models/Modeling thermal conductivity of electrolyte mixtures (Wang, Anderko 2012).pdf`.
`WangAnderko2012` is the reference key. Numbers were read from the
born-digital text layer and checked against the page image, including the
rotated Tables 3–5. The JSON uses that reading. The PDF is born-digital, so
this file is not a Surya transcription.

## What the model covers

Aqueous ions Na⁺, K⁺, Mg²⁺, Ca²⁺, Cl⁻, SO₄²⁻, HCO₃⁻, CO₃²⁻, and Br⁻.
Single salts used to fit the interaction parameters: NaCl, KCl, MgCl₂, CaCl₂,
Na₂SO₄, K₂SO₄, MgSO₄, Na₂CO₃, NaHCO₃, K₂CO₃, KHCO₃, NaBr. Mixtures used for the
like-ion parameters: NaCl–KCl, NaCl–CaCl₂, NaCl–Na₂SO₄, MgCl₂–MgSO₄,
NaCl–MgCl₂–CaCl₂, NaCl–KCl–CaCl₂. Seawater is a prediction. Its measurements
were not used to adjust coefficients.

Of the quench registry, this paper covers NaCl, KCl, CaCl₂, MgCl₂, Na₂CO₃, and
K₂CO₃. Nitrates, nitrites, NaOH, and LiCl are absent.

The authors’ stated window is 273 K to 573 K, pressure up to at least 1400 bar,
and concentration up to solid–liquid saturation. λ is in W·m⁻¹·K⁻¹.

## Conductivity

Three contributions. λ of pure water is the IAPWS 2011 formulation at the
solution temperature and pressure. This paper does not print that formulation.
Allan H. Harvey’s Fortran implementation is the one the authors used.

\[
\lambda = \lambda_{\mathrm{H_2O}}(T, P) + \Delta\lambda^{\mathrm{s}} + \Delta\lambda^{\mathrm{s-s}}
\]

Species term, summed over solute species (ions and ion pairs), not over water.
\(x_i\) is the mole fraction:

\[
\Delta\lambda^{\mathrm{s}} = \sum_i x_i \alpha_i
\]

\[
\alpha_i = \alpha_{1,i} + \alpha_{2,i}\exp\bigl[-K(T - T_0)\bigr]
\]

\(T\) and \(T_0\) are in K, \(T_0 = 273.15\,\mathrm{K}\), and \(K = 0.023\,\mathrm{K^{-1}}\).
\(K\) is universal, carried from Wang and Anderko, *Ind. Eng. Chem. Res.* **47**,
5698 (2008). α has the units of λ. α(Na⁺) is 0 at every temperature; that ion
is the reference. The α of an ion pair is the sum of the α values of its
constituent ions. The paper does not print a stoichiometric multiplier on that
sum. It states that \(\Delta\lambda^{\mathrm{s}}\) is then the same whether or
not ion pairs are present. α carries no explicit pressure term.

Interaction term, summed over every solute index \(i\) and every solute index \(k\):

\[
\Delta\lambda^{\mathrm{s-s}} = \sum_i \sum_k f_i f_k \beta_{ik}
\]

Charge-adjusted solute fraction. The sums run over solute species only:

\[
f_i = \frac{x_i / \max(1, |z_i|)}{\sum_m x_m / \max(1, |z_m|)}
\]

A neutral ion pair has \(|z| = 0\), so \(\max(1, |z|) = 1\).

\[
\beta_{ik} = \beta_{ik}^{(1)} + \beta_{ik}^{(2)} I_x^{2} + \beta_{ik}^{(3)}\exp\bigl(\beta_{ik}^{(0)} I_x\bigr)
\]

Extended ionic strength. The first sum is over ions, the second over neutral
ion pairs:

\[
I_x = \frac12 \sum_{\mathrm{ions}} z_i^{2} x_i + \sum_{\mathrm{ion\ pair}} x_n
\]

For \(m = 1, 2, 3\), with \(P\) in bar and \(P_0 = 1\,\mathrm{bar}\):

\[
\beta_{ik}^{(m)} = \beta_{ik}^{(m0)}\exp\bigl[\beta_{ik}^{(mT)}(T - T_0)\bigr] + \beta_{ik}^{(mP)}(P - P_0)
\]

Figure captions that print MPa enter this equation after conversion:
\(1\,\mathrm{MPa} = 10\,\mathrm{bar}\).

A blank cell in Table 3 is a parameter that was not regressed. It enters the
formulas as zero. \(\beta^{(3T)}\) and \(\beta^{(3P)}\) are never used, so
\(\beta^{(3)} = \beta^{(30)}\), a constant. \(\beta^{(0)}\) is the coefficient
inside the exponential above. It is not one of the \(\beta^{(m0)}\) prefactors,
and it has no temperature or pressure factor. Only three pairs use both
\(\beta^{(30)}\) and \(\beta^{(0)}\): Cl⁻–SO₄²⁻, Mg²⁺–Cl⁻, and Na⁺–CO₃²⁻.

Table 3 lists each pair once, in the printed order, and lists no \(i = i\) row.
A pair that is absent, including a like-pair and any pair that includes an ion
pair, contributes 0. The printed double sum runs over both index orders. The
paper does not say whether a tabulated β is applied once or as both \((i, k)\)
and \((k, i)\). That factor stays unresolved here.

The calculations reported in the paper were made after a speciation step.
The conductivity formulas above can also be evaluated on stoichiometric mole
fractions, with no ion pairs. That is the path the authors recommend for seawater and for
NaCl + KCl + H₂O, where their thermodynamic model forms no NaCl or KCl pairs
up to 300 °C. The speciation step itself is not closed in this paper; see
below. Mole fractions are the composition variable. The paper does not print
the conversion from molality, mass percent, or salinity.

On reference-composition seawater the authors’ error for dropping ion pairs is
0.006 % at 200 °C and 0.094 % at 300 °C. At a salinity of 160 g·kg⁻¹ the
corresponding figures are 0.009 % and 0.078 %. They say speciation is required
only when Ca, Mg, SO₄, or CO₃ is substantially higher than in seawater.

## Ion coefficients (Table 2)

α₁ and α₂ are for equation (3). The last column is the molality (mol·kg⁻¹
water) in reference seawater, Millero, Feistel, Wright, and McDougall,
*Deep-Sea Res. I* **55**, 50 (2008). The paper does not reprint the reference
salinity those molalities belong to. A seawater calculation keeps these ratios
and scales them to the stated salinity.

| Species | α₁ | α₂ | Reference seawater molality |
|---|---:|---:|---:|
| Na⁺ | 0.0 | 0.0 | 0.4860597 |
| Mg²⁺ | −0.496250 | 0.052652 | 0.0547421 |
| Ca²⁺ | −0.052799 | 0.126519 | 0.0106568 |
| K⁺ | −0.382485 | 0.044932 | 0.0105797 |
| Cl⁻ | −0.360439 | 0.006076 | 0.5657647 |
| SO₄²⁻ | −0.029457 | 0.044903 | 0.0292643 |
| HCO₃⁻ | −0.215690 | −0.167037 | 0.0017803 |
| Br⁻ | −1.147163 | 0.249998 | 0.0008728 |
| CO₃²⁻ | 0.341711 | 0.0 | 0.0002477 |

## Pair coefficients (Table 3)

Columns are \(\beta^{(10)}\), \(\beta^{(20)}\), \(\beta^{(30)}\), \(\beta^{(0)}\),
\(\beta^{(1T)}\), \(\beta^{(2T)}\), \(\beta^{(1P)}\), \(\beta^{(2P)}\).
A dash is a blank cell (zero). The Na⁺–HCO₃⁻ row is printed with the anion
charge as 2−. The ion list in the paper is HCO₃⁻, and that is the species
this row is.

| Pair | β¹⁰ | β²⁰ | β³⁰ | β⁰ | β¹ᵀ | β²ᵀ | β¹ᴾ | β²ᴾ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Ca²⁺ Na⁺ | 0.393279 | 53.6907 | — | — | −0.0127655 | 0.0032884 | −5.7153×10⁻⁵ | −0.131628 |
| Cl⁻ SO₄²⁻ | −0.476331 | 7.39369 | 0.64766 | −6.7955 | 0.0011964 | 0.0022777 | — | — |
| K⁺ Ca²⁺ | — | 0.140609 | — | — | — | 0.032807 | — | 1.71576 |
| K⁺ Cl⁻ | — | −0.109253 | — | — | — | 0.024143 | — | −0.0181361 |
| K⁺ Na⁺ | — | 28.4987 | — | — | — | 0.0045518 | — | — |
| K⁺ SO₄²⁻ | — | −4.88329 | — | — | — | 0.0085209 | — | −0.0060100 |
| Mg²⁺ Ca²⁺ | 0.000757 | −113.373 | — | — | 0.0330266 | 0.0022158 | 0.0149972 | −1.71478 |
| Mg²⁺ Cl⁻ | 0.0344483 | −0.797660 | −0.0374002 | 0.820409 | −0.0204675 | −0.0906346 | — | 0.00799346 |
| Mg²⁺ Na⁺ | 0.392105 | 28.5040 | — | — | −0.104770 | −0.00152455 | −0.00123718 | 0.245534 |
| Mg²⁺ SO₄²⁻ | — | −0.879678 | — | — | — | 0.00777823 | — | −0.0416195 |
| Na⁺ Br⁻ | 0.008051 | — | — | — | — | — | — | — |
| Na⁺ Cl⁻ | 0.00348241 | −3.00155 | — | — | 0.00718169 | −0.00069711 | −4.3196×10⁻⁶ | −0.0083663 |
| Na⁺ CO₃²⁻ | −0.12133 | −19.0519 | 0.104008 | 9.82429 | −0.00160097 | −0.0042375 | — | — |
| Na⁺ HCO₃⁻ | — | −77.1356 | — | — | — | — | — | — |

## Printed checks

These are the authors’ average absolute deviations and the windows they attach
to them. They are fit-quality statements. They are not measurement rows.

| System | Average deviation | Window | Compared with |
|---|---:|---|---|
| NaCl + H₂O | 0.50 % | 274.1–473.15 K, 1–1000 bar, mole fraction 0–0.096 (molality to 5.89) | Nagasaka et al., Assael et al., Magomedov, Abdulagatov and Magomedov, Ramires et al., Abdullayev et al. |
| KCl + H₂O | 0.47 % | 293.15–473.15 K, pressure to 1000 bar, mole fraction to 0.0745 (molality to 4.47) | Assael et al., Magomedov, Abdulagatov and Magomedov, Ramires et al. |
| NaCl + MgCl₂ + CaCl₂ + H₂O | 0.30 % | 293.15–573.25 K, pressure to 400 bar | Magomedov (1998) |
| NaCl + KCl + CaCl₂ + H₂O | 0.30 % | 293.15–573.22 K, saturation pressure to 500 bar | El’darov (2003, 2004) |
| Seawater, Caldwell | 0.33 % | 273.15–333.15 K, pressure to 1400 bar, salinity 31.5 and 35 g·kg⁻¹. Author’s uncertainty 0.3 %. Not used in the fit | Caldwell (1974) |
| Seawater, Castelli | 2.10 % | Same figure as Caldwell. Stated uncertainty 1.06 %. Systematic shift toward lower λ. Castelli versus Caldwell is about 2 % | Castelli et al. (1974) |
| Seawater, Jamieson | 1.79 % | Salinity 33.57–153.46 g·kg⁻¹, 273.15–348.15 K, plus 153.46 g·kg⁻¹ up to 448.15 K. Stated uncertainty 3 %. Agreement holds to about 323 K. The largest deviation is above 7 % at high temperature | Jamieson and Tudhope (1970) |

Pure-water IAPWS uncertainty, used by the authors as the floor for the
solution model: 0.7 % on the saturation line; 1.5 % up to about 523 K and
50 MPa; 2 % from 50 MPa to 250 MPa and up to 700 K. Electrolyte sets limited
to about 373 K on the saturation line are cited as better than 0.5 %. Sets
that reach 573 K and 140 MPa are cited as, in general, under 2 %.

Tufeu, Le Neindre, and Johannin agree closely with the seawater prediction.
Nukiyama and Yoshizawa are described as reasonable, with deviations somewhat
above that set’s stated uncertainty. No numeric average is printed for either.

## Speciation coefficients

The conductivity sum needs mole fractions of ions and, when they are used, of
ion pairs. The appendix is the mixed-solvent electrolyte model. It is a summary.
The six ion pairs are MgCl₂(aq), CaCl₂(aq), MgSO₄(aq), CaSO₄(aq), MgCO₃(aq),
and CaCO₃(aq). Table 4 prints the subscript as (ab); the text calls them (aq).

Excess Gibbs energy, symmetrical and on the mole-fraction scale:

\[
\frac{G^{\mathrm{ex}}}{RT}
  = \frac{G^{\mathrm{ex}}_{\mathrm{LR}}}{RT}
  + \frac{G^{\mathrm{ex}}_{\mathrm{II}}}{RT}
  + \frac{G^{\mathrm{ex}}_{\mathrm{SR}}}{RT}
\]

Long-range term, Pitzer–Debye–Hückel. \(\rho = 14.0\).
\(I_{x,i}^{0} = \tfrac12 z_i^{2}\) is the ionic strength of pure species \(i\).
The appendix calls \(I_x\) the mole-fraction ionic strength and does not reprint
the sum. Equation (7) above is the extended strength used in \(\beta_{ik}\).
The appendix does not say that the two are the same quantity.

\[
\frac{G^{\mathrm{ex}}_{\mathrm{LR}}}{RT}
  = -\left(\sum_i n_i\right)
    \frac{4 A_x I_x}{\rho}
    \ln\left(
      \frac{1 + \rho I_x^{1/2}}
           {\sum_i x_i \bigl[1 + \rho (I_{x,i}^{0})^{1/2}\bigr]}
    \right)
\]

\[
A_x = \frac13 (2\pi N_A d_s)^{1/2}
  \left(\frac{e^{2}}{4\pi\varepsilon_0\varepsilon_s k_B T}\right)^{3/2}
\]

\(d_s\) and \(\varepsilon_s\) are the molar density and the dielectric constant of
the solvent. Neither formula is in this paper.

Ionic-interaction term. \(B_{ij} = B_{ji}\) and \(B_{ii} = 0\). The outer sum
is the total number of moles. \(a_1 = 0.01\):

\[
\frac{G^{\mathrm{ex}}_{\mathrm{II}}}{RT}
  = -\left(\sum_i n_i\right) \sum_i \sum_j x_i x_j B_{ij}(I_x)
\]

\[
B_{ij}(I_x) = b_{ij} + c_{ij}\exp\bigl(-\sqrt{I_x + a_1}\bigr)
\]

\[
\begin{align*}
b_{ij} &= b_{0,ij} + b_{1,ij} T + b_{2,ij}/T + b_{3,ij} T^{2} + b_{4,ij}\ln T \\
c_{ij} &= c_{0,ij} + c_{1,ij} T + c_{2,ij}/T + c_{3,ij} T^{2} + c_{4,ij}\ln T
\end{align*}
\]

\(T\) in these two lines is the kelvin temperature used in the rest of the
paper. \(b_{ij}\) and \(c_{ij}\) sit inside \(G^{\mathrm{ex}}/RT\), so as
written they are dimensionless. The short-range term is UNIQUAC. For these
strong-electrolyte mixtures it is not used.

Chemical potential:

\[
\mu_i(T, P, x) = \mu_i^{0}(T, P) + RT \ln\bigl(x_i \gamma_i(T, P, x)\bigr)
\]

\(\mu_i^{0}\) is the Helgeson–Kirkham–Flowers–Tanger equation of state. This
paper does not print that equation. Activity coefficients from the symmetrical
excess Gibbs energy are converted to the unsymmetrical infinite-dilution
standard state, and the molality-based standard chemical potentials are
converted to the mole-fraction scale. Both conversions are cited to Wang,
Anderko, and Young, *Fluid Phase Equilib.* **203**, 141 (2002), and are not
written out. The equilibrium solver is not written out. An ion pair
\(\mathrm{M}_a\mathrm{X}_{b\mathrm{(aq)}}\) is in equilibrium with
\(\mathrm{M}^{m+}\) and \(\mathrm{X}^{x-}\). The paper does not print the six
mass-action expressions.

Because of those gaps, Tables 4 and 5 do not by themselves make a speciation
program. They are stored here so the printed numbers are not left in the PDF.

### Standard-state parameters (Table 4)

\(\Delta G_f^{0}\) is kJ·mol⁻¹ and \(S^{0}\) is J·mol⁻¹·K⁻¹, as printed.
The caption defines \(a_{\mathrm{HKF},1}\) through \(a_{\mathrm{HKF},4}\),
\(c_{\mathrm{HKF},1}\), \(c_{\mathrm{HKF},2}\), and \(\omega\). The printed
header repeats the label \(a_{\mathrm{HKF},2}\) and then prints
\(a_{\mathrm{HKF},3}\) in the fourth \(a\) column. The numbers are in caption
order: \(a_1, a_2, a_3, a_4, c_1, c_2, \omega\). For the ion rows, those seven
figures are the calorie-based HKF coefficients of the cited sources
(Na⁺ has \(a_1 = 0.1839\), \(a_4 = -27260\), \(\omega = 33060\)). The table
does not print that unit. Ion-pair rows were refit in this study. Treating the
seven coefficients as kJ would disagree with the sources the table cites.

| Species | ΔG_f⁰ | S⁰ | a₁ | a₂ | a₃ | a₄ | c₁ | c₂ | ω |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Na⁺ | −261.881 | 58.4086 | 0.1839 | −228.5 | 3.256 | −27260 | 18.18 | −29810 | 33060 |
| K⁺ | −282.462 | 101.044 | 0.3559 | −147.3 | 5.435 | −27120 | 7.4 | −17910 | 19270 |
| Mg²⁺ | −453.960 | −138.100 | −0.08217 | −859.9 | 8.39 | −23900 | 20.8 | −58920 | 153720 |
| Ca²⁺ | −552.790 | −56.484 | −0.01947 | −725.2 | 5.2966 | −24792 | 9 | −25220 | 123660 |
| Cl⁻ | −131.290 | 56.735 | 0.4032 | 480.1 | 5.563 | −28470 | −4.4 | −57140 | 145600 |
| SO₄²⁻ | −744.495 | 18.828 | 0.83014 | −198.46 | −6.2122 | −26970 | 1.64 | −179980 | 314630 |
| Br⁻ | −104.053 | 82.8432 | 0.5269 | 659.4 | 4.745 | −31430 | −3.8 | −68110 | 138580 |
| MgCl₂(aq) | −623.223 | 2.8920 | 0.62187 | 740.58 | 2.8322 | −30851 | 23.961 | 32720 | −3800 |
| CaCl₂(aq) | −794.040 | 67.7344 | 0.62187 | 740.58 | 2.8322 | −30851 | 23.961 | 32720 | −3800 |
| MgSO₄(aq) | −1192.380 | 10.6358 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| CaSO₄(aq) | −1311.00 | 27.5149 | 0.24079 | −189.92 | 6.4895 | −27004 | −8.4942 | −81271 | −100 |
| MgCO₃(aq) | −1004.34 | 57.4894 | −0.07355 | −957.45 | 9.5062 | −23831 | −10.2416 | −86159 | −3800 |
| CaCO₃(aq) | −1099.61 | 41.2383 | −0.03907 | −873.25 | 9.1753 | −24179 | −11.5309 | −90641 | −3800 |

Ion rows are from the HKF compilations cited as references 46–50 of the paper.
Ion-pair rows were adjusted in this study from multiproperty regressions on
binary salt–water systems.

### Interaction parameters (Table 5)

\(B_{ij} = B_{ji}\). Each pair is stored once. Columns are \(b_0\) through
\(b_4\), then \(c_0\) through \(c_4\). A printed zero is a zero. Two printed
oddities are kept as printed: Na⁺–SO₄²⁻ has \(c_2 = 2.4044\), three to six
orders of magnitude below the other \(c_2\) entries, and CaCl₂(aq)–Na⁺ has
\(b_2\) printed as `17433.` with a trailing decimal point and no further digits.

| i | j | b₀ | b₁ | b₂ | b₃ | b₄ | c₀ | c₁ | c₂ | c₃ | c₄ |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| Na⁺ | Cl⁻ | 15611 | 7.9642 | −357990 | −0.0036431 | −2892.7 | −30086 | −15.010 | 699850 | 0.0068210 | 5552.3 |
| Na⁺ | SO₄²⁻ | 54889 | 25.452 | −1320670 | −0.010792 | −10024 | −99000 | −45.463 | 2.4044 | 0.019281 | 18048 |
| Na⁺ | HCO₃⁻ | 115.42 | −0.16614 | −19956 | 0 | 0 | −223.57 | 0.33162 | 39807 | 0 | 0 |
| Na⁺ | CO₃²⁻ | −185.30 | 0.77147 | 4695.4 | −0.0009064 | 0 | 141.71 | −0.97790 | 19526 | 0.0014692 | 0 |
| K⁺ | Cl⁻ | 15088 | 7.2361 | −354190 | −0.0031415 | −2771.6 | −26853 | −12.857 | 635046 | 0.0056499 | 4927.6 |
| K⁺ | SO₄²⁻ | 242.38 | −0.33309 | −50023 | 0 | 0 | −491.11 | 0.71822 | 99893 | 0 | 0 |
| K⁺ | HCO₃⁻ | −65.408 | 0.093347 | 10980 | 0 | 0 | 0 | 0 | 2380.9 | 0 | 0 |
| K⁺ | CO₃²⁻ | 103.87 | −0.12725 | −29244 | 0 | 0 | −322.26 | 0.46417 | 71799 | 0 | 0 |
| Mg²⁺ | Cl⁻ | −46.090 | 0.036682 | −12896 | 8.2938×10⁻⁶ | 0 | 110.43 | −0.24025 | 11645 | 0.00031976 | 0 |
| Mg²⁺ | SO₄²⁻ | −179.74 | 0.27012 | 14930 | 0 | 0 | 86.576 | 0 | 8980.2 | 0 | 0 |
| Mg²⁺ | HCO₃⁻ | 0 | 0 | 2479.1 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Ca²⁺ | Cl⁻ | −95.993 | 0.47023 | −17371 | −5.6755×10⁻⁴ | 0 | −0.69437 | −0.42158 | 43726 | 0.00079111 | 0 |
| Ca²⁺ | SO₄²⁻ | 10888 | −16.973 | −1770400 | 0 | 0 | −15416 | 24.216 | 2508590 | 0 | 0 |
| Ca²⁺ | HCO₃⁻ | −287.82 | 0.51115 | 48333 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Ca²⁺ | CO₃²⁻ | 0 | 0 | −155596 | 0 | 0 | 0 | 0 | 265383 | 0 | 0 |
| Na⁺ | K⁺ | −93.0411 | −0.234488 | 37002.7 | 5.62879×10⁻⁴ | 0 | −64.633 | 0.881525 | −29428.5 | −0.0012859 | 0 |
| Na⁺ | Mg²⁺ | −28.8624 | 0.0351923 | 8744.27 | 0 | 0 | 0 | 0 | −6373.88 | 0 | 0 |
| Na⁺ | Ca²⁺ | 11.2685 | −0.026379 | 2905.5 | 0 | 0 | 0 | 0 | −6685.21 | 0 | 0 |
| K⁺ | Mg²⁺ | −28.2506 | 0.0311345 | 16139.0 | 0 | 0 | 0 | 0 | −13262.6 | 0 | 0 |
| K⁺ | Ca²⁺ | −43.804 | 0.0468862 | 23092.5 | 0 | 0 | 0 | 0 | −18687.4 | 0 | 0 |
| Cl⁻ | SO₄²⁻ | −7.1362 | 0.010742 | 1712.4 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Cl⁻ | HCO₃⁻ | −4.5121 | 0.010091 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Cl⁻ | CO₃²⁻ | 0.84118 | 0 | 504.19 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| SO₄²⁻ | CO₃²⁻ | 41.194 | −0.034779 | 0 | 0 | 0 | −50.512 | 0 | 0 | 0 | 0 |
| CaCl₂(aq) | Na⁺ | −27.3022 | 0 | 17433 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| CaCl₂(aq) | K⁺ | −24.2268 | 0 | 18665.2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| CaCl₂(aq) | H₂O | −9.09197 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| MgCl₂(aq) | Na⁺ | 0 | 0 | −11710.7 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| MgCl₂(aq) | K⁺ | 0 | 0 | −9228.3 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| MgSO₄(aq) | Cl⁻ | 0 | 0 | −1669.9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| CaSO₄(aq) | Na⁺ | −194.69 | 0.33604 | 28460 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| CaSO₄(aq) | K⁺ | 372.48 | −0.34581 | −86359 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| CaSO₄(aq) | Mg²⁺ | 0 | 0 | −10443 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| CaSO₄(aq) | Cl⁻ | 205.01 | −0.27042 | −41233 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| CaCO₃(aq) | Na⁺ | 0 | 0 | 2791.9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| CaCO₃(aq) | K⁺ | 0 | 0 | 2791.9 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

There is no Br⁻ row in Table 5. Br⁻ has a standard state in Table 4 and one
conductivity coefficient, Na⁺–Br⁻ \(\beta^{(10)}\), in Table 3.

## Extracted

- Conductivity equations, \(K = 0.023\,\mathrm{K^{-1}}\), \(T_0 = 273.15\,\mathrm{K}\), \(P_0 = 1\,\mathrm{bar}\), and α(Na⁺) = 0.
- Table 2: α₁, α₂, and the nine reference-seawater molalities.
- Table 3: every printed β for 14 ion pairs. Blank cells kept as zero.
- Excess-Gibbs equations of the appendix, \(\rho = 14.0\), \(a_1 = 0.01\), and \(I_{x,i}^{0} = \tfrac12 z_i^{2}\).
- Table 4: 7 ions and 6 ion pairs.
- Table 5: 36 binary rows, including the printed zeros.
- The authors’ deviation windows in the table above, the shortcut errors for skipping seawater speciation, and the 0.002 % estimate for leaving out Sr²⁺, B(OH)₄⁻, B(OH)₃, F⁻, and OH⁻.
- Table 1 as a list of which salt systems were fit, and the figure captions as the conditions of the plots (3 molal NaCl; KCl at 2.5–25 wt%; the NaCl–MgCl₂–CaCl₂ and NaCl–KCl–CaCl₂ mass-percent sets; seawater salinities and the pressure and temperature spans named in Figs. 1–8).

## Skipped

- Point values in Figs. 1–8. The measurements are plotted, not tabulated. Reading them off the axes would be a digitised series, and that was not done.
- Jamieson and Tudhope’s smoothed seawater series. The paper treats the high-temperature crossover near 360 K as an artifact of the smoothing.
- Fabuss and Korosi as a calibration set. The paper says those values disagree with the other seawater sets and with the model, and that Fabuss and Korosi called them tentative.
- The seawater measurements themselves as fitting data. They were withheld from the regression, and the numbers are only in the figures.
- Sr²⁺, B(OH)₄⁻, B(OH)₃, F⁻, OH⁻, and CO₂, and the 2008 Riedel coefficients used for the 0.002 % estimate. Those coefficients are not printed here.
- Pressure-independent β values from the 2008 paper for ion pairs that are outside Tables 2 and 3. The 2012 text says they remain usable over a narrow pressure range. It does not reprint them.
- IAPWS 2011 coefficients for pure-water thermal conductivity.
- The HKF formula, the solvent density, and the solvent dielectric constant.
- The activity-coefficient conversion and the speciation solver.
- UNIQUAC parameters. The short-range term is unused for these mixtures.
- Nitrates, nitrites, hydroxides, and LiCl. They are outside this paper.
- Model curves drawn on the figures.

## Code

No evaluator reads the coefficient file. Every group is `no-printed-result`
in [`AUTHOR_CHECKPOINT_TESTS.md`](../AUTHOR_CHECKPOINT_TESTS.md): the paper
does not print \(\lambda\) at a stated composition.

The dataset is `shared/processed/solution/wang2012/thermal-conductivity.json`.
`python/src/heat_treatment_data/write_solution_conductivity_models.py` rewrites
it. The property endpoint still follows
[`SOLUTION_PROPERTIES.md`](./SOLUTION_PROPERTIES.md) and refuses thermal
conductivity.
