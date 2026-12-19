# Magomedov aqueous thermal conductivity (1998)

Status: coefficients are
`shared/processed/solution/magomedov1998/coefficients.json` and the measured
columns are `shared/processed/solution/magomedov1998/measurements.json`
(`solution-conductivity-model`, `Magomedov1998`).
Model `magomedov-1998` is called from the thermal-conductivity property endpoint.

Source: У. Б. Магомедов, «Теплопроводность бинарных и многокомпонентных водных
растворов неорганических веществ», *Теплофизика высоких температур*, 1998,
том 36, № 1, с. 48–54. Received 21 August 1996. Local file:
`tmp/sources/quenching/solutions/Теплопроводность бинарных и многокомпонентных водных раствов неорганических веществ (Магомедов 1998).pdf`.
`Magomedov1998` is the reference key. The equation pages are a scan. The
numbers below, and the JSON, were read from the page image. The text layer
was used only to locate the tables. This is not a Surya transcription.

## What it covers

Binary and multicomponent aqueous inorganic solutions. \(c_i\) is the mass
percent of salt \(i\), and \(c = \sum_i c_i\). \(P\) is MPa, \(T\) is K, and
\(\lambda\) is W·m⁻¹·K⁻¹.

Formulas (1) and (2) are for 273.15–473.15 K, 0.1–100 MPa, and
\(c = 0.1\)–25 wt%. Formula (3) is the near-saturation form of (1), and the
paper extends that form to 273.15–613.15 K at the same concentrations.
Formula (4) was checked over 273.15–473.15 K, 0.1–100 MPa, and 0.1–25 wt%.

Calculated values from (1) and from (3) stay within 1.6 % of the sources
cited as [1–29]. Formula (2) stays within 1.8 %. Of the quench registry this
coefficient table covers NaCl, KCl, CaCl₂, MgCl₂, NaNO₃, KNO₃, Ca(NO₃)₂,
Na₂CO₃, and K₂CO₃. NaOH, the nitrites, and Mg(NO₃)₂ are not in Table 1.

## Conductivity

\(A_i\) is the coefficient of binary system \(i\). Table 1 prints \(A \times 10^7\).
The dataset stores \(A\), so the printed 16500 is `1.65e-3`.
The pressure term is outside the bracket. The line break in the paper repeats
the minus sign; it is one subtraction.

\[
\lambda_{P,T,c}
  = \lambda^{\mathrm{H_2O}}_{P,T}
    \left[
      1.00 - \sum_{i=1}^{n} A_i \bigl(c_i + 2.00\times 10^{-4} c_i^{3}\bigr)
    \right]
    - 2.00\times 10^{-8}\, P T \sum_{i=1}^{n} c_i
\]

Formula (2) replaces the water conductivity with a polynomial. The same
concentration bracket and the same pressure term follow:

\[
\begin{align*}
\lambda_{P,T,c}
  &= \bigl(
      7.00\times 10^{-9} T^{3}
      - 1.51\times 10^{-5} T^{2}
      + 8.80\times 10^{-3} T
      - 8.62\times 10^{-1}
      + 1.60\times 10^{-6}\, P T
    \bigr) \\
  &\quad\times
    \left[
      1.00 - \sum_{i=1}^{n} A_i \bigl(c_i + 2.00\times 10^{-4} c_i^{3}\bigr)
    \right]
    - 2.00\times 10^{-8}\, P T \sum_{i=1}^{n} c_i.
\end{align*}
\]

Near saturation, formula (3) is formula (1) with the saturation-line water
conductivity \(\lambda^{\mathrm{H_2O}}_{s,T}\). Water conductivities in (1)
and (3) are taken from the international water tables cited as [30]
(*Теплоэнергетика*, 1980, № 4, с. 70). Those tables are not reprinted here.

Formula (4) raises the saturation-line solution conductivity with the solution
density. \(\rho_{P,T,c}\) and \(\rho_{s,T,c}\) are the solution densities at
the same composition. This paper does not print a density formula. The
densities used for the calculated Tables 6 and 7 are cited to [46] (LiBr) and
[49] (NaF + NaCl).

\[
\lambda_{P,T,c}
  = \lambda_{s,T,c}
    \left(1.90\,\frac{\rho_{P,T,c}}{\rho_{s,T,c}} - 0.90\right)
\]

The paper says (4) had been proposed earlier for binary solutions in
Магомедов, *ТВТ*, 1993, том 31, № 5, с. 744.

## Salt coefficients (Table 1)

The table below repeats the printed \(A \times 10^7\). The dataset stores
\(A\). A star means the solubility is below 20 wt%.

| System | \(A \times 10^7\) | System | \(A \times 10^7\) |
|---|---:|---|---:|
| NaF + H₂O * | −9000 | KI + H₂O | 38100 |
| KCl + H₂O | 30500 | NaI + H₂O | 33500 |
| LiCl + H₂O | 36500 | BaI₂ + H₂O | 29500 |
| NaCl + H₂O | 16500 | KNO₃ + H₂O | 26000 |
| BaCl₂ + H₂O | 16500 | NaNO₃ + H₂O | 14500 |
| CaCl₂ + H₂O | 18000 | Ba(NO₃)₂ + H₂O * | 15300 |
| CdCl₂ + H₂O | 16000 | Ca(NO₃)₂ + H₂O | 16000 |
| MgCl₂ + H₂O | 39000 | Cu(NO₃)₂ + H₂O | 29700 |
| ZnCl₂ + H₂O | 36500 | Sr(NO₃)₂ + H₂O | 16300 |
| KBr + H₂O | 37000 | Na₂SO₄ + H₂O * | −1200 |
| LiBr + H₂O | 43000 | MgSO₄ + H₂O * | 12500 |
| NaBr + H₂O | 30500 | ZnSO₄ + H₂O | 18000 |
| BaBr₂ + H₂O | 27500 | K₂CO₃ + H₂O | 29000 |
| CaBr₂ + H₂O | 33000 | Na₂CO₃ + H₂O * | 13000 |
| MgBr₂ + H₂O | 43500 | | |

## Experimental columns

Tables 2–5 print a calculated column beside an experimental column. Only the
experimental column is stored here. The calculated columns of Tables 2–7 are
omitted. The tables below repeat the printed \(\lambda \times 10^{3}\).
The dataset stores W·m⁻¹·K⁻¹, so the printed 586 is `5.86e-1`.
The cited papers are stored once. Each table below keeps its own journal
page, and the temperatures of one composition are one group.

### Table 2, source [15], journal page 49

К. М. Абдуллаев, В. С. Эльдаров, И. И. Вахабов, Ш. Д. Зульфугаров,
*Изв. вузов. Нефть и газ*, 1992, № 3–4, с. 61. There is no experimental
column at 0.1–2 MPa.

H₂O + 4% NaCl + 4% MgCl₂ + 2% CaCl₂, then 5% + 5% + 5%, then
10% NaCl + 5% MgCl₂ + 5% CaCl₂, then 15% NaCl + 10% MgCl₂ + 5% CaCl₂.
Columns are 20 MPa and 40 MPa.

| \(T\), K | 4/4/2, 20 | 4/4/2, 40 | 5/5/5, 20 | 5/5/5, 40 | 10/5/5, 20 | 10/5/5, 40 | 15/10/5, 20 | 15/10/5, 40 |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 293.15 | 595 | 604 | 588 | 597 | 581 | 590 | 562 | 571 |
| 313.15 | 626 | 636 | 619 | 628 | 612 | 621 | 591 | 600 |
| 333.15 | 650 | 660 | 643 | 652 | 635 | 644 | 614 | 623 |
| 353.15 | 666 | 676 | 658 | 669 | 651 | 660 | 629 | 639 |
| 373.15 | 676 | 687 | 668 | 679 | 660 | 671 | 638 | 649 |
| 393.15 | 680 | 692 | 673 | 685 | 666 | 676 | 643 | 654 |
| 423.15 | 681 | 693 | 673 | 686 | 665 | 678 | 643 | 656 |
| 473.15 | 665 | 682 | 658 | 674 | 650 | 666 | 628 | 645 |

### Table 3, source [13], journal page 50

И. И. Вахабов, В. С. Эльдаров, И. Н. Якубова, *Изв. вузов. Нефть и газ*,
1992, № 5, с. 51. Columns are 20 MPa and 40 MPa.

| \(T\), K | 2% MgCl₂ + 1% MgSO₄, 20 | 40 | 5% + 5%, 20 | 40 | 3% MgCl₂ + 2% MgSO₄, 20 | 40 | 10% MgCl₂ + 5% MgSO₄, 20 | 40 |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 293.15 | 601 | 610 | 586 | 595 | 596 | 605 | 571 | 581 |
| 313.15 | 631 | 640 | 615 | 624 | 626 | 636 | 600 | 609 |
| 333.15 | 654 | 666 | 637 | 647 | 649 | 656 | 621 | 631 |
| 353.15 | 670 | 680 | 653 | 664 | 665 | 675 | 637 | 647 |
| 373.15 | 680 | 691 | 665 | 674 | 675 | 684 | 647 | 657 |
| 393.15 | 685 | 697 | 671 | 680 | 680 | 692 | 651 | 665 |
| 473.15 | 669 | 684 | 654 | 670 | 666 | 682 | 638 | 654 |

H₂O + 10% MgCl₂ + 10% MgSO₄ is printed at four temperatures only.

| \(T\), K | 20 MPa | 40 MPa |
|---:|---:|---:|
| 293.15 | 569 | 573 |
| 333.15 | 613 | 623 |
| 373.15 | 638 | 649 |
| 473.15 | 629 | 646 |

### Table 4, source [16], journal page 50

В. С. Эльдаров, И. И. Вахабов, С. Ш. Бабаева, Р. Э. Ахмедова, *Изв. вузов.
Нефть и газ*, 1992, № 9–10, с. 59. Near saturation. A dash in the paper’s
formula-(2) column at 523.15 K is a calculated blank, not a measured blank.
The measured column is filled at 523.15 K for the KCl mixtures only.

| \(T\), K | 6.7% NaCl + 3.3% Na₂SO₄ | 10% + 5% Na₂SO₄ | 13.3% + 6.7% Na₂SO₄ | 6.7% NaCl + 3.3% KCl | 10% + 5% KCl | 13.3% + 6.7% KCl |
|---:|---:|---:|---:|---:|---:|---:|
| 293.15 | 587 | 582 | 577 | 586 | 580 | 574 |
| 313.15 | 619 | 614 | 610 | 618 | 612 | 606 |
| 333.15 | 643 | 638 | 633 | 642 | 636 | 630 |
| 353.15 | 658 | 653 | 648 | 657 | 651 | 645 |
| 373.15 | 667 | 662 | 661 | 666 | 650 | 654 |
| 393.15 | 671 | 666 | 661 | 675 | 665 | 658 |
| 453.15 | | | | 661 | 656 | 649 |
| 473.15 | 652 | 647 | 642 | 651 | 646 | 639 |
| 523.15 | | | | 609 | 603 | 597 |

### Table 5, source [15], journal page 51

Same paper as Table 2. Near saturation. NaCl / MgCl₂ / CaCl₂ mass percents.

| \(T\), K | 2/2/1 | 4/4/2 | 5/5/5 | 10/5/5 | 15/10/5 | 15/15/10 |
|---:|---:|---:|---:|---:|---:|---:|
| 293.15 | 592 | 586 | 579 | 573 | 553 | 536 |
| 333.15 | 647 | 641 | 633 | 626 | 605 | 586 |
| 373.15 | 671 | 669 | 657 | 650 | 627 | 609 |
| 423.15 | 675 | 667 | 660 | 652 | 630 | 615 |
| 473.15 | 657 | 650 | 642 | 635 | 613 | 594 |
| 523.15 | 615 | 608 | 601 | 595 | 574 | 557 |

## Extracted

- Formulas (1)–(4), including the water polynomial in (2) and the factor
  1.90 / 0.90 in (4).
- Table 1, all 29 binary coefficients, stored as \(A\) rather than the
  printed \(A \times 10^7\), with the solubility stars.
- Experimental columns of Tables 2, 3, 4, and 5, with the mixture, pressure
  or saturation condition, and the cited source.
- The stated windows and the 1.6 % and 1.8 % agreement figures.

## Skipped

- Calculated columns marked (1), (2), (3), and (4) in Tables 2–5.
- Tables 6 and 7 entirely. They are calculations for H₂O + LiBr at 30 and
  40 wt% and for H₂O + 0.5% NaF + 5, 10, or 20% NaCl. They have no
  experimental column. Above 40 MPa, Table 7 leaves formula (4) blank.
- The density numbers required by formula (4). They are cited to [31–56] and
  are not printed.
- The international water-conductivity table [30]. It is not printed.
- The underlying measurement sets [1–29] beyond the four experimental columns
  above. The bibliography names them; this PDF does not reprint their tables.
- NaOH, nitrites, and Mg(NO₃)₂. They are not in Table 1.

## Code

The datasets are `shared/processed/solution/magomedov1998/coefficients.json`,
`measurements.json`, and `checkpoints.json`. The checkpoint file holds the
ten printed formula (2) cells from Table 3.
`python/src/heat_treatment_data/write_solution_conductivity_models.py` rewrites
them. `MagomedovConductivity.waterPolynomial` evaluates formula (2) from those
coefficients. Ten printed Table 3 cells are the author checkpoints in
[`AUTHOR_CHECKPOINT_TESTS.md`](../AUTHOR_CHECKPOINT_TESTS.md). The property
endpoint still follows [`SOLUTION_PROPERTIES.md`](./SOLUTION_PROPERTIES.md)
and refuses thermal conductivity.
