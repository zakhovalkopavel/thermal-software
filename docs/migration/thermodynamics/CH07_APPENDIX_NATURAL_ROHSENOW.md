# CH07 — Rohsenow natural-convection keys

**Back:** [CH07_DIMENSIONLESS_NUMBERS.md](CH07_DIMENSIONLESS_NUMBERS.md)

**Refs** ([REFERENCES](../../REFERENCES.md)): `RohsenowHartnettCho1998`

Natural-convection Auto stays Churchill–Chu, Morgan, McAdams and MacGregor–Emery. The keys below are preferred selections. Page images of chapter 4 are the formula source.

## External plates and cylinders

\(\bar C_\ell\) is (4.13). Vertical-plate \(C_t^V\) is (4.24). Upward-facing \(C_t^U\) is (4.25).

| Key | Form | Printed / PDF |
|---|---|---|
| `raithby_hollands_vertical_plate` | (4.33a–d), \(m=6\) | 4.13 / 203 |
| `raithby_hollands_hot_up` | (4.39), \(C_t^U\), \(m=10\), \(L^*=A/P\) | 4.16 / 206 |
| `raithby_hollands_hot_down` | (4.40a–b) | 4.18 / 208 |
| `raithby_hollands_horizontal_cylinder` | (4.45), Table 4.2 \(C/L=1\); \(\mathrm{Ra}\ge 10^{-4}\) uses \(f=0.8\) | 4.21 / 211, 4.24 / 214 |
| `raithby_hollands_vertical_cylinder` | (4.44) on the plate laminar Nu, then (4.33d) | 4.20 / 210 |

(4.33c) uses \(1.4\times 10^9\mathrm{Pr}/\mathrm{Ra}\). (4.40a) is \(0.527/[1+(1.9/\mathrm{Pr})^{9/10}]^{2/9}\,\mathrm{Ra}^{1/5}\).

## Enclosures

| Key | Form | Printed / PDF |
|---|---|---|
| `hollands_prandtl` | (4.78) with \(k_1\) (4.80) and \(k_2\) (4.81) | 4.44–4.45 / 234–235 |
| `vertical_cavity_gases` | (4.91) for \(H/L\ge 40\); (4.92)–(4.95) for \(5<H/L<40\) | 4.51–4.52 / 241–242 |
| `vertical_cavity_liquids` | (4.96)–(4.97), \(\mathrm{Pr}\ge 4\) | 4.52 / 242 |

(4.78) prints \(5803\). (4.110) prints \(5830\). Code uses \(5830\). (4.96) uses \((L/H)^{0.36}\) and \((L/H)^{0.1}\).

## Inclined cavity — `inclined_cavity`

New geometry `INCLINED_CAVITY`. `angle_deg` is the tilt from horizontal. Gap is `a`, height is `b`. Auto is `inclined_cavity`.

Liquids, \(\mathrm{Pr}\ge 4\): (4.103) for \(90^\circ<\theta<180^\circ\); (4.106) for \(0<\theta<90^\circ\) when \(H/L\ge 6\). PDF 246.

Gases: (4.110) for \(0\le\theta\le 60^\circ\) and \(H/L>5\); (4.111)–(4.113) at \(60^\circ\); (4.114) between \(60^\circ\) and \(90^\circ\). PDF 247. The dots in (4.110) keep only positive arguments.
