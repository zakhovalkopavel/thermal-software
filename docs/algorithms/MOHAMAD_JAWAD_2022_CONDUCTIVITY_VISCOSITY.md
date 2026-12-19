# Mohamad–Jawad mineralized-water conductivity and viscosity (2022)

Status: solution-data model `mohamad-2022` evaluates system formula (5) on
`POST /api/v1/solutions/properties/thermal-conductivity` (and the bundle λ field).
Source promote path remains
`shared/processed/solution/mohamad2022/conductivity-viscosity.json`
(`solution-conductivity-model`, `MohamadJawad2022`).

Source: D. Mohamad, M. A. Jawad, and coauthors, *Fluid Dynamics & Materials
Processing*, 2022, vol. 18, no. 3, pp. 851–866. DOI 10.32604/fdmp.2022.019485.
Local file:
`tmp/sources/quenching/solutions/Thermal Conductivity and Dynamic Viscosity of Highly Mineralized Water (Dadang Mohamad1, Mohammed Abed Jawad).pdf`.
`MohamadJawad2022` is the reference key.

The PDF has a text layer. The formulas and Table 1 were checked against the
page image, because several footnote digits sit on the coefficient. The JSON
uses that reading. The PDF is born-digital, so this file is not a Surya
transcription.

The numbered citations in the text do not match the reference list at the end.
Table 1 is attributed to Riedel as reference [17], and reference [17] in the
list is an Abdulagatov viscosity paper. The formulas are the same family as
Магомедов, *Теплофизика высоких температур*, 1998, том 36, № 1, с. 48–54
([`MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md`](./MAGOMEDOV_1998_THERMAL_CONDUCTIVITY.md)),
with the differences written under formula (5). The data source of a sentence
cannot be recovered from this reference list.

## What it covers

Aqueous salts, acids, and alkalis.

The ion formulas (1)–(4) are for the saturation line: 293–473 K and
0.1–2 MPa, with (1) itself only at 293 K. The system formula (5) is for
293–473 K, 0.1–100 MPa, and 0–25 wt%. Viscosity formulas (8) and (9) are for
333–473 K. Solutions go to 100 MPa and 0–25 wt%. Pure-water viscosity is
discussed up to 500 MPa. The abstract says the calculated values agree with
experiment within 1.6 %.

Of the quench registry, Table 1 (the ion formula) includes Na⁺, K⁺, Mg²⁺,
Ca²⁺, Cl⁻, NO₃⁻, NO₂⁻, CO₃²⁻, SO₄²⁻, and OH⁻, so NaOH and the nitrites are
covered there. Table 3 (the high-pressure system formula) includes NaCl, KCl,
CaCl₂, MgCl₂, NaNO₃, KNO₃, Ca(NO₃)₂, and Mg(NO₃)₂. It has no carbonate,
hydroxide, or nitrite row. LiCl is in both tables.

## Conductivity at 293 K

\(\lambda\) is W·m⁻¹·K⁻¹. \(N_i\) is the concentration of ion \(i\) in
mol·dm⁻³. The factor 1.163 converts an \(a_i\) that was tabulated in
kcal·m⁻¹·h⁻¹·K⁻¹:

\[
\lambda^{E}(N, T = 293)
  = \lambda^{W}(T = 293) + 1.163 \sum_i a_i N_i.
\]

The paper prints \(N = 10\, r c / m\), with \(N\) in mol·dm⁻³, \(c\) in wt%,
and \(m\) in g·mol⁻¹, and it also says \(r\) is the density in g·dm⁻³. Those
two statements do not agree. With density in g·dm⁻³ the molarity is
\(r c / (100 m)\). With density in g·cm⁻³, \(N = 10\, r c / m\) is the usual
conversion. The paper does not resolve this.

Along a temperature change at the same \(N\), the paper sets the solution
ratio equal to the water ratio. \(P_s\) is the pressure near saturation,
0.1–2 MPa:

\[
\frac{\lambda^{W}(T)}{\lambda^{W}(T = 293)}
  = \frac{\lambda^{E}(N, T)}{\lambda^{E}(N, T = 293)}
\]

\[
\frac{\lambda^{W}(P_s, T)}{\lambda^{W}(T = 293)}
  = \frac{\lambda^{E}(P_s, N, T)}{\lambda^{E}(N, T = 293)}
\]

Substituting (1) into that ratio produces

\[
\lambda^{E}(P_s, N, T)
  = \lambda^{W}(P_s, T)
    \left[1 + 1.938 \sum_i a_i N_i\right].
\]

The constant 1.938 is printed. It is \(1.163 / \lambda^{W}(293)\), which makes
\(\lambda^{W}(293) = 0.6001\,\mathrm{W\,m^{-1}\,K^{-1}}\). The paper does not
print that water value separately. The deviation of (4) from the experiments
it cites is stated as less than 1.3 %, and the deviation from (1) at 293 K as
less than 1 %.

### Ion coefficients (Table 1)

Riedel coefficients \(a_i\). A mark is a reliability note, not an extra digit.
The page prints CO₃²⁻ as −0.0065 with note 3*, not −0.00653. The same holds
for S₂O₃²⁻, NH₄⁺, Cu²⁺, Zn²⁺, and Pb²⁺.

| Anion | \(a_i\) | Note | Cation | \(a_i\) | Note |
|---|---:|---|---|---:|---|
| OH⁻ | +0.0180 | below 1 mol·L⁻¹ | H⁺ | −0.0078 | |
| F⁻ | +0.0018 | high-concentration deviations | Li⁺ | −0.0030 | high-concentration deviations |
| Cl⁻ | −0.0047 | | Na⁺ | 0.0000 | |
| Br⁻ | −0.0150 | | K⁺ | −0.0065 | |
| I⁻ | −0.0236 | | NH₄⁺ | −0.0100 | little data |
| NO₂⁻ | −0.0040 | | Mg²⁺ | −0.0080 | |
| NO₃⁻ | −0.0060 | | Ca²⁺ | −0.0005 | |
| ClO₃⁻ | −0.0122 | one solution | Sr²⁺ | −0.0034 | |
| ClO₄⁻ | −0.0150 | one solution | Ba²⁺ | −0.0066 | |
| BrO₃⁻ | −0.0122 | one solution | Ag⁺ | −0.0090 | one solution |
| CO₃²⁻ | −0.0065 | below 1 mol·L⁻¹ | Cu²⁺ | −0.0140 | little data |
| SiO₃²⁻ | −0.0080 | one solution | Zn²⁺ | −0.0140 | little data |
| SO₃²⁻ | −0.0020 | one solution | Pb²⁺ | −0.0080 | little data |
| SO₄²⁻ | +0.0010 | | Co²⁺ | −0.0100 | one solution |
| S₂O₃²⁻ | −0.0070 | below 1 mol·L⁻¹ | Al³⁺ | −0.0280 | one solution |
| CrO₄²⁻ | +0.0010 | one solution | Th⁴⁺ | −0.0375 | one solution |
| Cr₂O₇²⁻ | −0.0137 | one solution | | | |

## Conductivity at pressure

\(c_i\) is mass percent of system \(i\). Table 3 prints \(A_i \times 10^5\).
The dataset stores \(A_i\), so the printed 168 is `1.68e-3`. As printed, the cubic term has no subscript and sits inside the
sum, and the pressure term is inside the bracket that multiplies
\(\lambda^{W}\):

\[
\lambda^{E}(P, T, c)
  = \lambda^{W}(P, T)
    \left[
      \left(1 - \sum_i \bigl(A_i c_i + 2\times 10^{-4} c^{3}\bigr)\right)
      - 2\times 10^{-8}\, P T \sum_i c_i
    \right].
\]

Магомедов 1998 is different on three points: the cubic term is \(c_i^{3}\) and
is added to \(c_i\) before multiplication by \(A_i\); the pressure term is
subtracted outside the product with \(\lambda^{\mathrm{H_2O}}\); and the
1998 coefficients are a shorter list. NaCl is 0.00168 here and 0.00165
there. They are not the same table.

Formula (6) changes pressure from the saturation line using the pure-water
density ratio, not the solution density. \(P_s\) is 0.1–2.0 MPa. The paper
does not print \(\lambda^{E}(P_s, T, c)\) or the water density:

\[
\lambda^{E}(P, T, c)
  = \lambda^{E}(P_s, T, c)
    \left[
      \left(1.7\,\frac{\rho^{W}(P, T)}{\rho^{W}(P_s, T)} - 0.7\right)
      - 2.5\times 10^{-8}\, P T \sum_i c_i
    \right].
\]

For pure water, \(c = 0\):

\[
\lambda^{W}(P, T)
  = \lambda^{W}(P_s, T)
    \left(1.7\,\frac{\rho^{W}(P, T)}{\rho^{W}(P_s, T)} - 0.7\right).
\]

### System coefficients (Table 3)

The table below repeats the printed \(A_i \times 10^5\). The dataset stores
\(A_i\). The second number is the molar mass in g·mol⁻¹ printed
in the column headed \(l\) [6]. Formula (5) uses mass percent and does not
use that molar mass.

| System | \(A_i \times 10^5\) | \(M\) | System | \(A_i \times 10^5\) | \(M\) |
|---|---:|---:|---|---:|---:|
| AgF | 119 | 126.866 | KI | 380 | 166.003 |
| KF | 185 | 58.096 | LiI | 417 | 133.846 |
| KCl | 315 | 74.551 | NaI | 310 | 149.894 |
| LiCl | 380 | 42.394 | NH₄I | 487 | 144.943 |
| NaCl | 168 | 58.443 | RbI | 317 | 212.372 |
| RbCl | 229 | 120.921 | BaI₂ | 289 | 391.139 |
| BaCl₂ | 160 | 208.236 | CaI₂ | 340 | 293.889 |
| CaCl₂ | 187 | 110.986 | CoI₂ | 384 | 312.813 |
| CdCl₂ | 170 | 183.316 | MgI₂ | 417 | 278.113 |
| CoCl₂ | 314 | 129.839 | NiI₂ | 392 | 312.496 |
| CuCl₂ | 350 | 134.452 | SrI₂ | 310 | 341.425 |
| FeCl₂ | 280 | 126.753 | ZnI₂ | 403 | 319.189 |
| FeCl₃ | 286 | 162.206 | HNO₃ | 350 | 63.012 |
| MgCl₂ | 384 | 95.211 | AgNO₃ | 185 | 169.872 |
| MnCl₂ | 265 | 125.844 | KNO₃ | 260 | 101.102 |
| NiCl₂ | 330 | 129.606 | LiNO₃ | 274 | 68.945 |
| SrCl₂ | 170 | 158.526 | NaNO₃ | 148 | 84.994 |
| ZnCl₂ | 360 | 136.286 | RbNO₃ | 206 | 147.480 |
| NaClO₃ | 240 | 106.440 | Ca(NO₃)₂ | 160 | 164.087 |
| NaClO₄ | 250 | 122.438 | Cd(NO₃)₂ | 155 | 236.417 |
| K₂CrO₄ | 130 | 194.190 | Co(NO₃)₂ | 252 | 182.941 |
| Na₂CrO₄ | −13 | 161.972 | Cu(NO₃)₂ | 280 | 187.553 |
| Na₂S₂O₃ | 93 | 158.110 | Mg(NO₃)₂ | 283 | 148.312 |
| KBr | 362 | 119.002 | Ni(NO₃)₂ | 255 | 182.717 |
| LiBr | 410 | 86.845 | Pb(NO₃)₂ | 127 | 331.224 |
| NaBr | 280 | 102.894 | Sr(NO₃)₂ | 153 | 211.627 |
| NH₄Br | 514 | 97.942 | Zn(NO₃)₂ | 288 | 189.387 |
| RbBr | 286 | 165.372 | CoSO₄ | 118 | 154.989 |
| BaBr₂ | 244 | 297.138 | CuSO₄ | 168 | 159.602 |
| CaBr₂ | 297 | 199.888 | MgSO₄ | 122 | 120.361 |
| CdBr₂ | 258 | 272.218 | NiSO₄ | 121 | 154.756 |
| CoBr₂ | 364 | 218.741 | ZnSO₄ | 169 | 161.436 |
| FeBr₂ | 350 | 215.655 | Li₂SO₄ | 96 | 109.938 |
| MgBr₂ | 410 | 184.113 | (NH₄)₂SO₄ | 302 | 132.133 |
| NiBr₂ | 362 | 218.496 | NaBrO₃ | 170 | 150.891 |
| SrBr₂ | 266 | 247.428 | H₂SO₄ | 290 | 98.077 |
| ZnBr₂ | 392 | 225.210 | H₂CrO₄ | 260 | 118.009 |

## Viscosity

\(\eta\) is μPa·s. \(c = \sum_i c_i\) in wt%. \(P_1 = 1\,\mathrm{MPa}\) and
\(T_1 = 1\,\mathrm{K}\), so \(PT/(P_1 T_1)\) is the numerical product of \(P\)
in MPa and \(T\) in K. The saturation-line viscosity is an input. This paper
does not give a formula for it. The added term is outside the bracket:

\[
\begin{align*}
\eta^{E}(P, T, c)
  &= \eta^{E}(P_s, T, c)
    \left[
      \left(1.7\,\frac{\rho^{W}(P, T)}{\rho^{W}(P_s, T)} - 0.7\right)
      - 2.5\times 10^{-8}\, P T c
    \right] \\
  &\quad + 1.6\times 10^{-4}\,\frac{P T}{P_1 T_1}.
\end{align*}
\]

Pure water:

\[
\eta^{W}(P, T)
  = \eta^{W}(P_s, T)
    \left(1.7\,\frac{\rho^{W}(P, T)}{\rho^{W}(P_s, T)} - 0.7\right)
    + 1.6\times 10^{-4}\,\frac{P T}{P_1 T_1}.
\]

The sentence under (9) calls the solution viscosity \(\eta^{W}(P_s, T, c)\).
In the formula that quantity is \(\eta^{E}(P_s, T, c)\).

## Extracted

- Formulas (1)–(9) and the constants 1.163, 1.938, \(2\times 10^{-4}\),
  \(2\times 10^{-8}\), 1.7, 0.7, \(2.5\times 10^{-8}\), and \(1.6\times 10^{-4}\).
- Table 1, all 33 ions, with the reliability notes separated from the digits.
- Table 3, all 74 systems, stored as \(A_i\) rather than the printed
  \(A_i \times 10^5\), and the printed molar mass.
- Table 4, the formula (5) grid, as `checkpoints.json`.
- The stated windows and the stated deviations: (4) within 1.3 %; (1) at
  293 K within 1 %; the abstract’s 1.6 %; water viscosity from (9) within 1 %
  for 348–473 K and 0.1–100 MPa, and within 1.5 % for 100–300 MPa; solution
  viscosity within 1 % to 1.6 % on the systems named under the tables.

## Skipped

- Table 2. The caption calls the entries coefficients, and the numbers are
  \(\lambda \times 10^{3}\) at 5–50 wt% and 293 K. The note under the table
  says they are Riedel’s thermal conductivities according to formula (1),
  cited as [17]. They are not a measurement column from this paper. Formula
  (1) also needs a density and \(\lambda^{W}(293)\), which this table does
  not print, so the rows are not a closed check. The quench salts in that
  list are LiOH, NaOH, KOH, HCl, HNO₃, H₂SO₄, LiCl, NaCl, NaNO₂, NaNO₃,
  Na₂SO₄, Na₂CO₃, KCl, KNO₂, KNO₃, K₂CO₃, MgCl₂, Mg(NO₃)₂, MgSO₄, and CaCl₂,
  among many others.
- Tables 5–9 and Figs. 1 and 2. The captions say they were calculated. Table 5
  is formula (9) for water.
  Tables 6–9 are viscosity for Na₂SO₄, NaCl, CaCl₂, and LiCl. The notes quote
  agreement with experiment and, on Tables 6, 8, and 9, cite formula (1) while
  the viscosity formula is (8). The continued header of Table 8 repeats
  “9.72 wt%” over the 18.17 wt% block.
- Pure-water conductivity, pure-water density, and the saturation-line
  solution viscosity. Formulas (4)–(9) need them, and they are not printed.
- The experimental points behind the deviation statements. They are not in
  this PDF, and the reference numbers do not point at the list that is.

## Code

The coefficient file is
`shared/processed/solution/mohamad2022/conductivity-viscosity.json`.
Table 4 is `shared/processed/solution/mohamad2022/checkpoints.json`.
`python/src/heat_treatment_data/write_solution_conductivity_models.py` rewrites
both. `MohamadConductivity.system` evaluates one salt; `mixture` sums
formula (5) over several salts and is the fallback on
`POST /solutions/properties/mixture` when Magomedov does not cover every
salt. Every group is `input-not-printed` in
[`AUTHOR_CHECKPOINT_TESTS.md`](../AUTHOR_CHECKPOINT_TESTS.md): formula (5)
still needs \(\lambda^{W}(P, T)\), which is not printed. The
property endpoint still follows [`SOLUTION_PROPERTIES.md`](./SOLUTION_PROPERTIES.md).
