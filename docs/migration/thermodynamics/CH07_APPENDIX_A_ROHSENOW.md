# CH07 Appendix A — Rohsenow internal-flow keys

**Back:** [CH07_APPENDIX_A_INTERNAL_FLOW.md](CH07_APPENDIX_A_INTERNAL_FLOW.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `RohsenowHartnettCho1998`

Citation layout: formula title on its own heading; reference codes in italics on the next line, each used source in brackets with page and equation when known.

Page images of *Handbook of Heat Transfer*, 3rd ed., are the formula source. Circular-pipe laminar Auto stays Hausen. Coil Auto stays `vdi_g3_coil`.

## Laminar duct shapes — `duct_laminar_developed`

Fully developed laminar Auto for square, rectangular, isosceles triangular, annulus and parallel-plate ducts. `wallCondition` is `uniform_T` or `uniform_q`. Annulus `heatedWall` defaults to `inner` and warns. Parallel plates default to both walls heated.

Rectangle \(\mathrm{Nu}_T\) uses (5.232) with a minus on the \(\alpha^{*5}\) term. The page prints a plus; the minus tracks the square-duct table. Fully developed laminar \(\mathrm{Nu}\) is independent of \(\mathrm{Re}\) and \(\mathrm{Pr}\). The HTC is \(h=\mathrm{Nu}\,\lambda/D_h\), so it stays fixed only while \(\lambda\) and the duct size stay fixed.

Tables 5.30 and 5.31 print the four-wall values. The square row is \(\mathrm{Nu}_T=2.970\) and \(\mathrm{Nu}_{H1}=3.608\). Code at \(\alpha^*=1\) returns \(2.9787\) and \(3.6102\). On the printed four-wall rows the \(\mathrm{Nu}_T\) polynomial stays within \(0.053\) of the table, with the largest gap at \(\alpha^*=0.1\). The \(\mathrm{Nu}_{H1}\) polynomial stays within \(0.005\). Parallel-plate limits \(7.541\), \(8.235\), \(4.861\) and \(5.385\) match Table 5.30. The printed rows are `backend/test/unit/thermodynamics/data/rectangle-duct-nu-table.data.ts`.

| Shape | Uniform \(T\) | Uniform \(q\) | Source |
|---|---|---|---|
| Square | \(2.978\) from (5.232) | (5.233) | PDF 357 |
| Parallel plates, both walls | \(7.541\) | \(8.235\) | PDF 348 |
| Parallel plates, one wall | \(4.861\) | \(5.385\) | PDF 350 |
| Annulus | Table 5.14 kind 3 | Table 5.14 kind 2 | PDF 323 |
| Equilateral triangle | \(2.47\) | \(3.111\) | Table 5.56 / PDF 397 |
| Isosceles triangle | Table 5.39 vs apex \(2\phi\) | Table 5.39 | PDF 365 |

Ellipse laminar Auto refuses. Trapezoidal and scalene laminar Auto use Hausen on \(D_h=4A/P\). Circular tube limits of Table 5.14: outer \(r^*\to 0\) gives \(\mathrm{Nu}^{(3)}=3.6568\) and \(\mathrm{Nu}^{(2)}=4.36364\).

## Liquid metals — `notter_sleicher`

*[RohsenowHartnettCho1998, printed 5.23, eqs. (5.76)–(5.77)]*

$$\mathrm{Nu}_T=4.8+0.0156\,\mathrm{Re}^{0.85}\,\mathrm{Pr}^{0.93}$$

$$\mathrm{Nu}_H=6.3+0.0167\,\mathrm{Re}^{0.85}\,\mathrm{Pr}^{0.93}$$

Range \(0.004<\mathrm{Pr}<0.1\), \(10^4<\mathrm{Re}<10^6\). Pipe Auto uses this key only inside that range. The catalogue has no liquid-metal fluid.

## Optional coil, roughness, entry, and all-regime keys

### Manlapaz–Churchill laminar coil — `manlapaz_churchill`
*[RohsenowHartnettCho1998, printed 5.86, eqs. (5.269)–(5.273)]*

$$\mathrm{Nu}_T=\left[\left(3.657+\frac{4.343}{x_1}\right)^3+1.158\left(\frac{\mathrm{De}}{x_2}\right)^{3/2}\right]^{1/3}$$

$$x_1=\left(1+\frac{957}{\mathrm{De}^2\mathrm{Pr}}\right)^3,\quad x_2=1+\frac{0.477}{\mathrm{Pr}}$$

(5.270) prints \(x_3\) where \(x_1\) belongs. Code uses \(x_1\). \(\mathrm{De}=\mathrm{Re}\sqrt{a/R}\) with \(a/R=D/D_c\). Uniform-flux form is (5.272)–(5.273). Coil Auto stays `vdi_g3_coil`.

### Bhatti–Shah fully rough pipe — `bhatti_shah_rough`
*[RohsenowHartnettCho1998, Table 5.12, printed 5.27; Nikuradse Table 5.9, printed 5.24]*

$$\mathrm{Nu}=\frac{\mathrm{Re}\,\mathrm{Pr}\,(f/2)}{1+\sqrt{f/2}\,(4.5\,\mathrm{Re}_\varepsilon^{0.2}\,\mathrm{Pr}^{0.7}-8.48)}$$

$$ \frac{1}{\sqrt{f}}=3.48-1.737\ln(\varepsilon/a),\qquad \mathrm{Re}_\varepsilon=(\varepsilon/D)\,\mathrm{Re}\sqrt{f/2} $$

\(f\) is the Fanning factor and \(a\) is the tube radius. Needs `dimensions.e`. Range \(0.5<\mathrm{Pr}<10\), \(0.002<\varepsilon/D<0.05\), \(\mathrm{Re}>10^4\).

### Developing laminar mean Nu — `duct_laminar_entry`
*[RohsenowHartnettCho1998, (5.58) printed 5.12; (5.210) printed 5.62; (5.213) printed 5.63]*

Circular uniform flux: \(1.953\,x^{*-1/3}-1\) for \(x^*\le 0.03\), else \(4.364+0.0722/x^*\). The printed \(-1\) makes a jump at \(x^*=0.03\); the far field is \(4.364\). Parallel plates use (5.210) or (5.213) by `wallCondition`. Needs streamwise `L`.

### Churchill all-regime pipe — `churchill_duct_all_regime`
*[RohsenowHartnettCho1998, printed 5.32, eqs. (5.98)–(5.101)]*

$$\mathrm{Nu}^{10}=\mathrm{Nu}_l^{10}+\left\{\frac{\exp[(2200-\mathrm{Re})/365]}{\mathrm{Nu}_l^2}+\frac{1}{\mathrm{Nu}_t^2}\right\}^{-5}$$

\(\mathrm{Nu}_l\) is \(3.657\) or \(4.364\). \(\mathrm{Nu}_t=\mathrm{Nu}_0+0.079(f/2)^{1/2}\mathrm{Re}\,\mathrm{Pr}/(1+\mathrm{Pr}^{4/5})^{5/6}\) with \(\mathrm{Nu}_0=4.8\) or \(6.3\). Friction uses the code Churchill factor, not the Table 5.9 print.

## Coil turbulent factor

`seban_mclaughlin` turbulent multiplies a straight-tube Nu by \(1+3.6[1-a/R](a/R)^{0.8}\), which is Schmidt (5.279), printed 5.90. The laminar \(0.036\) form is not printed in this handbook.
