# Minimum-film temperature checks

> **Role:** Formulas for the minimum-film methods named by the Leidenfrost gate.
> Parent: [HTC_01_LEIDENFROST_GATE.md](HTC_01_LEIDENFROST_GATE.md).

**Refs** ([REFERENCES](../../REFERENCES.md)): `Berenson1961`, `Henry1973`, `Carbajo1985`, `PlummerIloejeGriffith1973`, `IloejePlummerRohsenow1975`, `PetersonBajorek2002`, `GroeneveldStewart1982`

`MinimumFilmCheckService.evaluate` returns Berenson, Henry, Iloeje, Groeneveld–Stewart and Peterson–Bajorek. The gate selects those methods inside the printed boundaries. `POST /thermodynamics/leidenfrost` can force one of them. Water-only models return no value for another liquid. Missing properties return no value.

Citation layout: formula title on its own heading; reference codes in italics on the next line.

---

## 1. Berenson

*[Berenson1961, p. 356, eq. (40); Carbajo1985, p. 35, eq. (19)]*

Berenson printed the English form

\[
(\Delta T)_{\min}
= 0.127\frac{\rho_{vf}\Delta h}{k_{vf}}
\left[\frac{g(\rho_l-\rho_v)}{\rho_l+\rho_v}\right]^{2/3}
\left[\frac{g_c\sigma}{g(\rho_l-\rho_v)}\right]^{1/2}
\left[\frac{\mu_f}{g_c(\rho_l-\rho_v)}\right]^{1/3}.
\]

The implemented SI form keeps film-vapour \(\rho_{vf}\) and \(k_{vf}\) and liquid viscosity \(\mu_f\), and uses the Carbajo denominators \(g(\rho_l-\rho_v)\). ICONE10-22520 eq. (1) reprints \(\mu_g\) and \(\rho_g\); the original viscosity is \(\mu_f\). Vapour properties are taken at the film temperature, so the wall temperature is solved with `brentq`. Printed checks at 1 atm: n-pentane \(98^\circ\mathrm{F}\), carbon tetrachloride \(153^\circ\mathrm{F}\).

## 2. Henry

*[PetersonBajorek2002, p. 2, eq. (2); Carbajo1985, eq. (20)]*

\[
T_{\min}^{H}
= T_{\min}^{B}
+ 0.42(T_{\min}^{B}-T_{\infty})
\left[
\left(\frac{(k\rho c)_f}{(k\rho c)_w}\right)^{1/2}
\frac{h_{lv}}{c_w(T_{\min}^{B}-T_{\mathrm{sat}})}
\right]^{0.6}.
\]

Wall properties are at the wall temperature, liquid properties at the bulk temperature. ICONE cites Henry 1974; the registry key remains `Henry1973`. The original Henry paper is not in the local pool.

## 3. Iloeje

*[IloejePlummerRohsenow1975, p. 171, eqs. (5)–(6); PlummerIloejeGriffith1973, eqs. (3.5)–(3.6)]*

Water only. The journal form is

\[
\Delta T_{\min}
= 0.29\,\Delta T_{\mathrm{BER}}
(1-0.295 X_E^{2.45})
\bigl(1+(G\times 10^{-4})^{0.49}\bigr),
\]

with \(G\) in \(\mathrm{lb}/(\mathrm{hr}\cdot\mathrm{ft}^2)\). The fit used \(40\,000\)–\(50\,000\) and \(100\,000\,\mathrm{lb}/(\mathrm{hr}\cdot\mathrm{ft}^2)\) at qualities \(0.3\), \(0.6\) and \(0.8\). Confidence outside \(40\,000\le G\le 100\,000\) is doubtful, and the check warns there. The printed equation is evaluated as written, so \(G\to 0\) and \(X_E\to 0\) give the pool limit \(0.29\,\Delta T_{\mathrm{BER}}\). Negative quality returns no value. An omitted quality is taken as zero. The data are water at \(1000\,\mathrm{psia}\).

The journal print of \(\Delta T_{\mathrm{BER}}\) uses the prefactor \(0.217\). Berenson 1961 eq. (40) and the 1973 report eq. (3.5) print \(0.127\). The check keeps \(0.127\) and warns.

## 4. Groeneveld–Stewart

*[Carbajo1985, p. 41, eqs. (46)–(47)]*

Water only. For \(P\le 9\,\mathrm{MPa}\) and \(x\le 0\) (positive \(x\) is taken as zero)

\[
T_{\mathrm{MFB}}
= 284.7 + 44.1 P - 3.72 P^2 - \frac{10^4 x}{2.82+1.22 P},
\]

with \(T_{\mathrm{MFB}}\) in \(^\circ\mathrm{C}\) and \(P\) in \(\mathrm{MPa}\). At \(0.101\,\mathrm{MPa}\) and \(x=0\) the printed value is \(289^\circ\mathrm{C}\). Above \(9\,\mathrm{MPa}\)

\[
\Delta T_{\mathrm{MFB}}
= (\Delta T_{\mathrm{MFB}},\,P=9\,\mathrm{MPa})
\frac{P_{\mathrm{cr}}-P}{P_{\mathrm{cr}}-9}.
\]

The original 1982 paper is not in the local pool. Pool subcooling is not an HTC quality input. When quality is omitted, the check uses \(x=-c_p\Delta T_{\mathrm{sub}}/h_{fg}\) and warns.

## 5. Peterson–Bajorek

*[PetersonBajorek2002, p. 7, eqs. (6)–(8)]*

Water vertical cylinders, \(0.101\)–\(3.0\,\mathrm{MPa}\), subcooling to \(34^\circ\mathrm{C}\). \(T_i=\min(T_{\min}^{B},T_{HN})\) with Lienhard

\[
T_{HN}=T_{\mathrm{CR}}\Bigl[0.905+0.095\bigl(T_{\mathrm{sat}}/T_{\mathrm{CR}}\bigr)^8\Bigr]
\]

in kelvin. With roughness \(R_a\) in \(\mu\mathrm{m}\) and \(R_{\mathrm{ref}}=1.0\,\mu\mathrm{m}\),

\[
T_{\min}
= T_i + 0.095(T_i-T_{\infty})
(R_a/R_{\mathrm{ref}})^{0.283}
\bigl((k\rho c)_f/(k\rho c)_w\bigr)^{0.170}
\bigl(h_{lv}/(c_w(T_i-T_{\mathrm{sat}}))\bigr)^{0.957}.
\]

When roughness is omitted, eq. (8) uses \(0.239\), \(0.250\) and \(0.832\). Outside the printed pressure or subcooling range the check still returns a value and warns.

## 6. Gate

[HTC_01_LEIDENFROST_GATE.md](HTC_01_LEIDENFROST_GATE.md) §3 places these methods on the gate inside their printed boundaries. A case outside a boundary leaves that row.
