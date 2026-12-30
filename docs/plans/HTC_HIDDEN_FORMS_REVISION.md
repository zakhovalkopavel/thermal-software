# HTC forms hidden for revision

Status: hidden · Parent: [`HTC_SECTION.md`](HTC_SECTION.md).

The HTC calculator hides these object forms. Auto still refuses them. A
preferred unsourced key still evaluates on `POST /thermodynamics/dimensionless`.
`GET /thermodynamics/geometry/list` still returns the keys. Restore a form to
the list only after a sourced Auto Nusselt method is chosen.

| Form | Why Auto is refused now | Revision |
|---|---|---|
| Corrugated pipe | No sourced default Nusselt correlation. VDI G8 p. 731 is baffled shell-and-tube, not corrugated-tube Nu | Choose a printed corrugated-tube method, or keep the form hidden |
| Ribbed channel | No sourced default Nusselt correlation. Kang–Yang 2017 is LES, not a closed Nu | Choose a printed ribbed-channel method, or keep the form hidden |
| Cone | Cone Nu is unsourced | Source a cone crossflow correlation before restoring the form |
| Elliptical cylinder | Incropera Table 7.3 prints no ellipse row. The Owen stub is not Auto | Replace the stub with a sourced ellipse correlation, or keep the form hidden |
| Rotating disk | Incropera Problem 6.16 is not a Nu correlation | Source a rotating-disk Nu method that matches the form inputs |
| Rotating cylinder | Incropera Problem 9.62 is a shaft. The API geometry is concentric cylinders | Align the form with a sourced rotating-cylinder method |

Still visible, and still refused:

| Form | Why Auto is refused now | Revision |
|---|---|---|
| Elliptical duct, laminar | The handbook prints no closed Nu | Keep the refusal, or adopt Hausen on \(D_h=4A/P\) as for the trapezoid and the scalene duct |

Helical coil stays on the form. Auto is VDI G3 and needs \(T_{\mathrm{surface}}\). A later change waits on an explicit choice of coil method.

Laminar Auto for the scalene triangular duct and the trapezoidal duct uses
Hausen on the equivalent diameter \(D_h=4A/P\).
