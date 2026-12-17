# Single-salt activity from Zemaitis 1986

Status: coefficients stored. The property endpoint still evaluates Conde.
These are the calculations the stored coefficients support for one salt in
water.

Source: Zemaitis, Clark, Rafal, and Scrivner, *Handbook of Aqueous Electrolyte
Thermodynamics* (AIChE/DIPPR, 1986), `RefKey.Zemaitis1986`. Equation numbers
below are the Surya formula list
`tmp/reports/python/heat-treatment/zemaitis-1986/formulas.md`
(`make heat-treatment-zemaitis-datasets`). Coefficients are
`shared/processed/solution/zemaitis1986/<compound>.json`, one file per compound.

Chapter 8 density polynomials and the partial-molal enthalpy block are in that
formula list and have no promoted coefficient files. Solution density for the
2004 supporting information is
[`LALIBERTE_DENSITY.md`](../LALIBERTE_DENSITY.md).

## Where a number comes from

| `property` | Appendix | Feeds |
|---|---|---|
| `bromleyB` | 4.2 | salt B in (4.44), 25 °C, with a numeric ionic-strength limit when the OCR heading had one |
| `bromleyIon` | 4.2 | ion B and δ in (4.45) |
| `meissnerQ` | 4.3 | q in (4.46). `auxiliaries.maximumIKey` is the printed maximum-I letter. `validRange.concentrationMax` of 0 means the page did not print a molality |
| `pitzerBeta` | 4.4 | β0, β1, and Cφ, plus β2 when the header is a 2–2 row. Values are as printed |
| `pitzerBetaDerivative` | 4.5 | (∂β0/∂T), (∂β1/∂T), (∂Cφ/∂T) as printed. `auxiliaries.printedTimes10To` is the power in the column header, so the physical slope is the stored number times 10 to the minus that power. NaCl stores 7.159 under ×10⁴, which is 7.159×10⁻⁴ |
| `chenTau` | 4.6 | τ(m,ca) and τ(ca,m) at 298.15 K |

A Pitzer or derivative column that carries `printedTimes10To` is still the
printed digits. Divide by 10 to that power before substituting into (4.63) or
(4.66). Guggenheim’s β table, Criss–Cobble, and Appendix B equilibrium-constant
rows are mapped and are not in these files.

## Quantities shared by the four methods

For one salt of molality m, with ν+ cations of charge z+ and ν− anions of
charge z−:

I = ½ m (ν+ z+² + ν− z−²)

The mean activity coefficient γ± is the output of Bromley, Meissner, Pitzer, or
Chen. Water activity and a solubility product are computed from that γ± and
from the companion osmotic relation of the same method. Two methods that both
have coefficients for the salt are both kept; their difference is reported
rather than averaged.

The Debye–Hückel constant is not a column in these files.

- Bromley’s log₁₀ form uses A from (8.44), pdf 596:
  A = 0.49192 + 0.71445×10⁻³ t + 0.21063×10⁻⁵ t² + 0.11776×10⁻⁷ t³
- Pitzer’s Aφ is (4.64), which needs the solvent dielectric constant D and the
  pure-water density d0. (4.98), (4.99a), and (4.99b) are dielectric fits on
  pdf 113 and 120. Their U and e_ij coefficients are not in the promoted files,
  so Aφ is an extra input.

## Bromley

Use (4.44) as printed on pdf 116. The same equation number on pdf 90 omits the
minus on the first term:

log γ± = − A |z+ z−| √I / (1 + √I)
        + (0.06 + 0.6 B) |z+ z−| I / (1 + 1.5 I / |z+ z−|)²
        + B I

When the salt has no `bromleyB` row, build B from the ion files (4.45):

B = B+ + B− + δ+ δ−

`bromleyB` rows are at 298.15 K. A row whose OCR line had no ionic-strength
heading has `concentrationMax` 0 and no stored limit.

## Meissner

q is `meissnerQ.coefficients.q`. On pdf 265:

B = 0.75 − 0.065 q                                          (4.46a)

log Γ* = −0.5107 √I / (1 + C √I)                           (4.46b)

C = 1 + 0.055 q exp(−0.023 I³)                             (4.46c)

Γ° = {1 + B (1 + 0.1 I)^q − B} Γ*                         (4.46)

Γ° = γ± ^ (1 / |z+ z−|)                                    (4.45, pdf 116)

Reduced activity is Γ°. Raise it to |z+ z−| to recover γ±.

Water activity of the 1–1 reference solution is the integral (4.48). For any
other charge type the book scales that 1–1 value (4.49):

log (a_w°)_(z+z−) = 0.0156 I (1 − 1/|z+ z−|) + log (a_w°)_(1–1)

(4.50) is the same water activity written with the osmotic coefficient φ.
The integral in (4.48) has no closed form in the formula list.

The letter in `maximumIKey` is the table’s maximum-I mark. It is not a
molality, so the fit window is that printed mark.

## Pitzer

For a 1–1 row, pdf 119:

f^γ = −Aφ [ √I / (1 + b √I) + (2/b) ln(1 + b √I) ]         (4.62)

with b = 1.2 printed in (4.62) on pdf 99.

B±^γ = 2 β0 + (2 β1 / (α1² I)) {1 − (1 + α1 √I − ½ α1² I) exp(−α1 √I)}   (4.63)

A 2–2 header adds the β2 term with α2 (4.66). α1 and α2 appear as symbols in
those equations and are not columns in `pitzerBeta`.

C±^γ = (3/2) C±^φ                                           (4.65)

ln γ± = |z+ z−| f^γ + m (2 ν+ ν− / ν) B±^γ
        + m² (2 (ν+ ν−)^1.5 / ν) C±^γ                      (4.61)

ν = ν+ + ν−. (4.67) is the shorter writing of the same mean coefficient.
β0, β1, β2, and Cφ are the scaled coefficients from `pitzerBeta`.

Appendix 4.5 stores the temperature slopes. The numbered blocks do not write
the β(T) expression those slopes enter; use the relation printed beside
Appendix 4.5, after undoing `printedTimes10To`.

## Chen

τ(m,ca) is `tauMca` and τ(ca,m) is `tauCam`, both at 298.15 K. The local
compositions use pdf 121, which is the clean printing. Pdf 106’s (4.84) and
(4.85) are a damaged reading of the same numbers.

F_cm = F_am = exp(−α τ_ca,m)

F_ma = F_mc = exp(−α τ_m,ca)

α is the non-randomness factor in (4.70b). It is not a column in `chenTau`.

On pdf 121 the cation and anion local-composition terms are (4.84) and (4.85).
The cation subscript in the Surya reading of (4.84) is printed f±; the anion
line is f−:

ln f±^lc = x_m² τ_ca,m F_cm / (x_c F_cm + x_a F_am + x_m)²
         − z− x_a τ_m,ca x_m F_ma / (x_c + x_m F_ma)²
         + z− x_m τ_m,ca F_mc / (x_a + x_m F_mc)
         − z− τ_m,ca − F_cm τ_ca,m

ln f−^lc = x_m² τ_ca,m F_am / (x_c F_cm + x_a F_am + x_m)²
         − z− x_c τ_m,ca x_m F_mc / (x_a + x_m F_mc)²
         + z− x_m τ_m,ca F_ma / (x_c + x_m F_ma)
         − z− τ_m,ca − F_am τ_ca,m

The mean is (4.88) on pdf 122:

ln f±^lc = (1/ν) (ν+ ln f+^lc + ν− ln f−^lc)

The long-range piece on a mole-fraction ionic strength Ix is (4.87). The
sum is (4.69):

ln f± = ln f±^P + ln f±^lc

Molal mean activity follows (4.89), with Ms the molar mass of the solvent
in g/mol:

ln γ± = ln f± − ln(1 + 0.001 Ms ν m)

## Water activity and a solubility product

For one salt, Meissner water activity is (4.48)–(4.50) above. The mixture
rule (5.31),

log (a_w)_mix = Σ_i Σ_j W_ij log (a_w°)_ij + r

is the several-salt extension. A single salt keeps that salt’s term. r is
the remainder printed with (5.31).

Once γ± and a_w are known, the solubility product at a known saturation
molality is (3.13) and, when the solid brings hydration water, (5.55):

K_sp = a_c^νc a_a^νa a_w^νw = (γ_c m_c)^νc (γ_a m_a)^νa a_w^νw

(5.56) packs the same product as K_sp = (Q γ± m)^ν a_w^h. Q and h are the
stoichiometric factors in that equation. (3.15) is the same K_sp from
ΔG°_Ksp when that Gibbs energy is known. The saturation molality itself is
not in the parameter files; it comes from a solubility source. With m_sat(T)
known, K_sp(T) follows from the activity model, and the boiling relation
already used for Conde is P = a_w(T, m) · Psat_water(T).

## Code

| Piece | Path |
|---|---|
| Formula list | `python/src/heat_treatment_ocr/zemaitis_formula_list.py` |
| Parameter tables | `python/src/heat_treatment_data/zemaitis_parameter_tables.py` |
| Page map | [`ZEMAITIS_PAGE_MAP.md`](../../scripts/heat-treatment/ZEMAITIS_PAGE_MAP.md) |
| Property chain | [`SOLUTION_PROPERTIES.md`](../SOLUTION_PROPERTIES.md) |
