# Heat Conduction: BC I Even-Polynomial Reconstruction

> **Scope:** Compact read-out of the Luikov BC I series for plate, cylinder,
> sphere, finite cylinder and parallelepiped. The series remains the source of
> truth. The polynomial never replaces the series as the solver.
>
> Plan: [`QUENCH_ENGINE.md`](../../plans/QUENCH_ENGINE.md) §3.7.
> Series: [`HEAT_CONDUCTION_02_BC1_PLATE.md`](HEAT_CONDUCTION_02_BC1_PLATE.md),
> [`HEAT_CONDUCTION_03_BC1_CYLINDER.md`](HEAT_CONDUCTION_03_BC1_CYLINDER.md),
> [`HEAT_CONDUCTION_04_BC1_SPHERE.md`](HEAT_CONDUCTION_04_BC1_SPHERE.md),
> [`HEAT_CONDUCTION_06_BC1_PARALLELEPIPED.md`](HEAT_CONDUCTION_06_BC1_PARALLELEPIPED.md),
> [`HEAT_CONDUCTION_07_BC1_FINITE_CYLINDER.md`](HEAT_CONDUCTION_07_BC1_FINITE_CYLINDER.md).

BC I, uniform start, constant surface temperature. Dimensionless temperature
\(\Theta=(T-T_s)/(T_0-T_s)\). After the series is evaluated on
\(\xi\in\{0,0.25,0.50,0.75,1\}\), fit

\[
\Theta(\xi)=\Theta_c(1-\xi^2)+c_4(\xi^2-\xi^4).
\]

Each 1D body has its own \(\Theta_c\) and \(c_4\). Product bodies multiply the
1D factors; they do not share one polynomial.

## 1. Error definitions

| Name | Definition |
|---|---|
| Absolute | \(\max\lvert\Delta\Theta\rvert=\max\lvert\Theta_{\mathrm{poly}}-\Theta_{\mathrm{series}}\rvert\) on a fine grid |
| Relative to the initial drop | the same number as a percent of \(T_0-T_s\) |
| Relative to local remaining temperature | \(\max\lvert\Delta\Theta\rvert/\Theta_{\mathrm{series}}\) where \(\Theta_{\mathrm{series}}\ge 0.05\); a dash means the remaining field is already below that floor |
| Kelvin | \(\max\lvert\Delta T\rvert=\max\lvert\Delta\Theta\rvert\times 800\,\mathrm{K}\). Scale linearly for another drop |

\(\max\lvert\Delta\Theta\rvert=0.015\) is \(1.5\%\) of the initial drop, not
\(1.5\%\) of the local remaining \(\Theta\).

## 2. Approximation boundaries

Use the series at every \(Fo\). Use a compact read-out only inside these gates.

| Gate | Rule |
|---|---|
| Series | Always available. Default 100 terms. At \(Fo=0.01\), 5 terms leave the plate centre at \(1.005\); 20 terms recover the series |
| Plate polynomial | \(Fo\ge 0.20\): max \(\lvert\Delta\Theta\rvert\le 0.001\) (\(0.8\,\mathrm{K}\) on \(800\,\mathrm{K}\)) |
| Cylinder polynomial | \(Fo\ge 0.15\): max \(\lvert\Delta\Theta\rvert\le 0.0004\) |
| Sphere polynomial | \(Fo\ge 0.11\): max \(\lvert\Delta\Theta\rvert\le 0.002\) |
| Product body | Wait until the **longest** axis has \(Fo\ge 0.20\). Shorter axes then already have larger \(Fo\) |
| Early time | \(Fo<0.15\): do not use the 4th-degree polynomial as the local field. Keep the series, or a short-time \(\operatorname{erfc}\) form |
| Through-thickness cut | A midplane 1D cut of a product body follows the corresponding 1D gate, even while a long axis is still early |
| Kelvin error | Absolute kelvin error can fall earlier than the shape gate, because the remaining drop is already small |

The longest-axis rule is the product-body form of the plate gate. For a
\(1\times 2\times 5\) plate, \(Fo_{\mathrm{long}}=0.20\) means
\(Fo_{\mathrm{thin}}=5\). The body is then nearly at bath temperature.

A smaller kelvin miss can appear before that. On the same plate,
\(Fo_{\mathrm{thin}}=1\) already gives \(2.4\,\mathrm{K}\) while
\(Fo_{\mathrm{long}}\) is still \(0.040\). That is remaining-drop scaling, not
shape precision of the long-axis polynomial.

### 2.1 Early-time alternatives for \(Fo<0.15\)

| Read-out | Role |
|---|---|
| Series at the requested \(\xi\) | Exact field |
| Plate short-time \(\operatorname{erfc}\) images | Matches the plate series to machine precision |
| Denser series nodes, then local interpolation | Compact profile while a boundary layer remains |
| Even 4th-degree polynomial | Regularized regime only |

One plane \(\operatorname{erf}\) is accurate for the plate while the core is
still at \(T_0\). Cylinder and sphere need their own short-time forms.

## 3. Infinite plate, cylinder, sphere

Five-node fit, comparison on a 101-point grid.

### 3.1 Plate

| \(Fo\) | Absolute max \(\lvert\Delta\Theta\rvert\) | Relative to initial drop | Relative to local \((T-T_s)\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|---|
| 0.01 | 0.0923 | 9.23% | 13.1% | 73.8 K |
| 0.02 | 0.0253 | 2.53% | 14.5% | 20.2 K |
| 0.05 | 0.0383 | 3.83% | 25.4% | 30.6 K |
| 0.08 | 0.0236 | 2.36% | 17.3% | 18.8 K |
| 0.10 | 0.0154 | 1.54% | 12.4% | 12.3 K |
| 0.12 | 0.0097 | 0.97% | 8.08% | 7.8 K |
| 0.15 | 0.0046 | 0.46% | 4.24% | 3.7 K |
| 0.20 | 0.0010 | 0.10% | 0.94% | 0.8 K |
| 0.30 | 0.0005 | 0.05% | 0.67% | 0.4 K |
| 0.50 | 0.0004 | 0.04% | 0.75% | 0.3 K |

### 3.2 Cylinder

| \(Fo\) | Absolute max \(\lvert\Delta\Theta\rvert\) | Relative to initial drop | Relative to local \((T-T_s)\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|---|
| 0.01 | 0.0769 | 7.69% | 10.4% | 61.5 K |
| 0.02 | 0.0376 | 3.76% | 25.4% | 30.1 K |
| 0.05 | 0.0419 | 4.19% | 31.0% | 33.5 K |
| 0.08 | 0.0181 | 1.81% | 16.3% | 14.4 K |
| 0.10 | 0.0088 | 0.88% | 8.60% | 7.0 K |
| 0.12 | 0.0036 | 0.36% | 3.86% | 2.9 K |
| 0.15 | 0.0004 | 0.04% | 0.27% | 0.3 K |
| 0.20 | 0.0015 | 0.15% | 2.55% | 1.2 K |
| 0.30 | 0.0011 | 0.11% | 2.15% | 0.9 K |
| 0.50 | 0.0004 | 0.04% | 0.37% | 0.3 K |

### 3.3 Sphere

| \(Fo\) | Absolute max \(\lvert\Delta\Theta\rvert\) | Relative to initial drop | Relative to local \((T-T_s)\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|---|
| 0.01 | 0.0640 | 6.40% | 8.45% | 51.2 K |
| 0.02 | 0.0542 | 5.42% | 37.5% | 43.3 K |
| 0.05 | 0.0392 | 3.92% | 33.3% | 31.4 K |
| 0.08 | 0.0100 | 1.00% | 11.0% | 8.0 K |
| 0.10 | 0.0024 | 0.24% | 1.92% | 2.0 K |
| 0.12 | 0.0015 | 0.15% | 2.68% | 1.2 K |
| 0.15 | 0.0027 | 0.27% | 5.25% | 2.2 K |
| 0.20 | 0.0022 | 0.22% | 4.11% | 1.8 K |
| 0.30 | 0.0009 | 0.09% | 0.81% | 0.7 K |
| 0.50 | 0.0001 | 0.01% | — | 0.1 K |

Mean-temperature error is smaller than the local max. At plate \(Fo=0.10\)
the mean error is \(0.0007\) while the local max is still \(0.015\).

## 4. Finite cylinders

Product of a cylinder polynomial and a plate polynomial. \(Fo_R\) is radial.
\(Fo_L=Fo_R(R/l)^2\).

### 4.1 \(h=d\), \(l/R=1\)

| \(Fo_R\) | \(Fo_L\) | Absolute max \(\lvert\Delta\Theta\rvert\) | Relative to initial drop | Relative to local \((T-T_s)\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|---|---|
| 0.05 | 0.050 | 0.0445 | 4.45% | 37.6% | 35.6 K |
| 0.10 | 0.100 | 0.0139 | 1.39% | 11.1% | 11.1 K |
| 0.15 | 0.150 | 0.0030 | 0.30% | 3.49% | 2.4 K |
| 0.20 | 0.200 | 0.0011 | 0.11% | 2.20% | 0.9 K |

### 4.2 \(h=2d\), \(l/R=2\)

| \(Fo_R\) | \(Fo_L\) | Absolute max \(\lvert\Delta\Theta\rvert\) | Relative to initial drop | Relative to local \((T-T_s)\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|---|---|
| 0.10 | 0.025 | 0.0257 | 2.57% | 18.9% | 20.6 K |
| 0.20 | 0.050 | 0.0192 | 1.92% | 21.3% | 15.4 K |
| 0.30 | 0.075 | 0.0073 | 0.73% | 12.4% | 5.9 K |
| 0.40 | 0.100 | 0.0024 | 0.24% | 3.98% | 1.9 K |
| 0.50 | 0.125 | 0.0008 | 0.08% | 0.89% | 0.6 K |
| 0.80 | 0.200 | 0.00005 | 0.005% | — | 0.04 K |

The midplane radial cut of \(h=2d\) has the infinite-cylinder error:
\(0.0088\) at \(Fo_R=0.10\).

### 4.3 \(h=4d\), \(l/R=4\)

| \(Fo_R\) | \(Fo_L\) | Absolute max \(\lvert\Delta\Theta\rvert\) | Relative to initial drop | Relative to local \((T-T_s)\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|---|---|
| 0.10 | 0.0063 | 0.147 | 14.7% | 26.0% | 118 K |
| 0.20 | 0.0125 | 0.0305 | 3.05% | 9.97% | 24.4 K |
| 0.50 | 0.031 | 0.0034 | 0.34% | 3.73% | 2.7 K |
| 0.80 | 0.050 | 0.0006 | 0.06% | — | 0.5 K |

## 5. Parallelepipeds

Product of three plate polynomials. Full sides \(1\times 2\times 5\), halves
\(0.5:1:2.5\). \(Fo_{\mathrm{thin}}\) is the thin-axis Fourier number.

### 5.1 Cube \(1\times 1\times 1\)

| \(Fo\) | Absolute max \(\lvert\Delta\Theta\rvert\) | Relative to initial drop | Relative to local \((T-T_s)\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|---|
| 0.05 | 0.0547 | 5.47% | 32.3% | 43.8 K |
| 0.10 | 0.0227 | 2.27% | 12.4% | 18.2 K |
| 0.20 | 0.0011 | 0.11% | 0.73% | 0.8 K |
| 0.50 | 0.00007 | 0.007% | 0.01% | 0.06 K |

### 5.2 Plate \(1\times 2\times 5\)

Axis Fourier numbers scale as \(1:1/4:1/25\).

| \(Fo_{\mathrm{thin}}\) | \(Fo_{\mathrm{mid}}\) | \(Fo_{\mathrm{long}}\) | Absolute max \(\lvert\Delta\Theta\rvert\) | Relative to initial drop | Relative to local \((T-T_s)\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|---|---|---|
| 0.10 | 0.025 | 0.004 | 0.242 | 24.2% | 39.4% | 194 K |
| 0.20 | 0.050 | 0.008 | 0.104 | 10.4% | 31.5% | 83.5 K |
| 0.30 | 0.075 | 0.012 | 0.0435 | 4.35% | 23.9% | 34.8 K |
| 0.50 | 0.125 | 0.020 | 0.0085 | 0.85% | 10.0% | 6.8 K |
| 0.80 | 0.200 | 0.032 | 0.0052 | 0.52% | 7.59% | 4.2 K |
| 1.00 | 0.250 | 0.040 | 0.0030 | 0.30% | 2.09% | 2.4 K |
| 1.50 | 0.375 | 0.060 | 0.0005 | 0.05% | — | 0.4 K |

At \(Fo_{\mathrm{thin}}=0.20\) the through-thickness midplane cut is already
about \(0.001\). The \(83.5\,\mathrm{K}\) miss is the full 3D field, near the
long-face surface.

When the long axis itself reaches the plate gate:

| \(Fo_{\mathrm{long}}\) | \(Fo_{\mathrm{thin}}\) | Max \(\lvert\Delta\Theta\rvert\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|
| 0.040 | 1.00 | 0.0030 | 2.4 K |
| 0.060 | 1.50 | 0.0005 | 0.4 K |
| 0.20 | 5.00 | \(\lt 10^{-5}\) | \(\lt 0.01\,\mathrm{K}\) |

### 5.3 Bar \(1\times 1\times 5\)

| \(Fo_{\mathrm{thin}}\) | \(Fo_{\mathrm{long}}\) | Absolute max \(\lvert\Delta\Theta\rvert\) | Relative to initial drop | Relative to local \((T-T_s)\) | Max \(\lvert\Delta T\rvert\) |
|---|---|---|---|---|---|
| 0.20 | 0.008 | 0.0768 | 7.68% | 18.8% | 61.4 K |
| 0.50 | 0.020 | 0.0035 | 0.35% | 4.22% | 2.8 K |
| 1.00 | 0.040 | 0.0005 | 0.05% | — | 0.4 K |

## 6. Worked times: SAE 1045 cylinder \(d=20\,\mathrm{mm}\), \(h=50\,\mathrm{mm}\)

\(R=10\,\mathrm{mm}\), half-height \(l=25\,\mathrm{mm}\), \(Fo_L=0.16\,Fo_R\).
Mean properties from \(50^\circ\mathrm{C}\) to \(850^\circ\mathrm{C}\):
\(\bar\lambda=39.2\,\mathrm{W/(m\cdot K)}\), \(\bar c=668\,\mathrm{J/(kg\cdot K)}\),
\(\rho=7850\,\mathrm{kg/m^3}\), \(\bar a=7.47\times 10^{-6}\,\mathrm{m^2/s}\).

\[
\tau=\frac{Fo_R R^2}{\bar a}.
\]

| \(Fo_R\) | Time | \(Fo_L\) at that time |
|---|---|---|
| 0.01 | 0.134 s | 0.0016 |
| 0.02 | 0.268 s | 0.0032 |
| 0.05 | 0.669 s | 0.0080 |
| 0.08 | 1.07 s | 0.0128 |
| 0.10 | 1.34 s | 0.0160 |
| 0.20 | 2.68 s | 0.032 |
| 0.80 | 10.7 s | 0.128 |

Diffusivity changes with temperature: about \(1.31\times 10^{-5}\,\mathrm{m^2/s}\)
at \(100^\circ\mathrm{C}\) and \(5.20\times 10^{-6}\,\mathrm{m^2/s}\) at
\(800^\circ\mathrm{C}\).

## 7. Live solver note

The tests above use the Luikov product
\(\Theta_{\mathrm{cyl}}(r)\,\Theta_{\mathrm{plate}}(z)\) and
\(\Theta_x\Theta_y\Theta_z\), each factor at its own Fourier number. The live
BC I product-body path still multiplies factors at one shared \(Fo\) and one
shared relative depth. A \(1\times 2\times 5\) plate or an \(h=2d\) cylinder
is therefore not yet evaluated with those separate axis Fourier numbers.
