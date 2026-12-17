# Chen activity for one salt

**Source:** `Zemaitis1986`, PDF pages 108, 114, 121 and 122. Parameters:
`property` `chenTau`, coefficients `tauMca` and `tauCam`, at 298.15 K
(the table caption).

The evaluator does not call this yet. It is a second model for the mean
activity coefficient. The mapped pages do not print a Chen osmotic
coefficient, so this model does not yet produce a water activity. Anhydrous
solubility can use the activity coefficient alone;
[SOLUBILITY.md](./SOLUBILITY.md).

## Coefficients

`τ(ca,m)` is `tauMca` in the file (`τ_ca,m` on the summary card). `τ(m,ca)` is
`tauCam`. `σ` and the maximum molality are stored with them. `α = 0.2` (PDF
page 121). The long-range closest-approach parameter is `ρ = 14.9` (PDF page
122).

`chargeType` is the charge read from the section heading. On a 2–1 block the
stored `columnHeader` can still be the previous 1–2 header line. Trust
`chargeType`.

## Mole fractions and the two contributions

PDF page 108. For each ion:

```
xᵢ = νᵢ m / (ν m + 1000 / M_s)
```

`M_s` is the solvent molecular weight, 18.02 for water (PDF page 264). The
solvent fraction is the rest of the same denominator, so `x_m + x_c + x_a = 1`.

Equation (4.69):

```
ln f± = ln f±ᴾ + ln f±ˡᶜ
```

Long range, equation (4.87) on PDF page 122:

```
ln f±ᴾ = − √(1000 / M_s) Aφ
         [ (2 |z₊ z₋| / ρ) ln(1 + ρ √I_x)
           + (|z₊ z₋| √I_x − 2 I_x^(3/2)) / (1 + ρ √I_x) ]
```

`I_x = ½ Σ xᵢ zᵢ²` on the mole-fraction scale.

Short range, equations (4.84) and (4.85). PDF page 121:

```
F_cm = F_am = exp(−α τ_ca,m)
F_ma = F_mc = exp(−α τ_m,ca)
```

```
ln f±ˡᶜ = (1 / ν) (ν_c ln f₊ˡᶜ + ν_a ln f₋ˡᶜ)
```

The summary card on that page writes both charges as `z₋`, and its
mole-fraction line does not match page 108. Before coding (4.84) and (4.85),
compare the formula-list latex for those two numbers with the page image.
The structure above is what pages 108 and 122 state cleanly. The algebraic
body of the short-range terms is those two equations, not a reconstruction.

Molal activity coefficient, equation (4.89). The card on page 122 writes `Y`;
page 108 writes `γ`. Both are the same conversion:

```
ln γ± = ln f± − ln(1 + 0.001 M_s ν m)
```

## Temperature

PDF page 114: Chen did not publish a ready temperature correction for
`τ_m,ca` and `τ_ca,m`. For NaCl, FeCl₂, KCl and KBr the parameters move very
little with temperature. The book’s suggestion, where no regression is
available, is to keep the 25 °C `τ` values and to put the temperature into
`Aφ`.

That `Aφ` is equation (4.100), PDF pages 114 and 122, with `T` in kelvin:

```
Aφ = −61.44534 exp[(T−273.15)/273.15]
   + 2.864468 {exp[(T−273.15)/273.15]}²
   + 183.5379 ln(T/273.15)
   − 0.6820223 (T−273.15)
   + 0.0007875695 (T² − 273.15²)
   + 58.95788 (273.15 / T)
```

This polynomial replaces the dielectric form of (4.64) inside the Chen
long-range term. It is not a licence to retune `τ`.
