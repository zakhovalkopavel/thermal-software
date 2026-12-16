"""Parse B1/B2 boiling-window constants from draft OCR dumps.

Reads Surya ``page-NNNN.txt`` under the Kutateladze and Mikheev OCR job dirs
(same pattern as Kobasko / Conde). Numbers come from the page text — nothing
is invented in this module.

Refs:
  [93] Kutateladze1979
  [21] Mikheev1977
"""

from __future__ import annotations

import re
from pathlib import Path

from heat_treatment_data.parse_kobasko_params import ModelParameterTable
from references import RefKey

_KUT = RefKey.Kutateladze1979.value
_MIK = RefKey.Mikheev1977.value

_DEC = r"\d+(?:[.,]\d+)?"
_NUM = re.compile(_DEC)
# Numbered display equation on its own OCR line: ``… \quad (21.5.1)``.
_EQ_LINE = re.compile(
    r"^(?P<body>.+?)(?:\\quad|\\qquad)?\s*\((?P<num>\d+(?:[.\-]\d+)*)\)\s*$",
    re.M,
)


def parse_boiling_constants(kut_ocr: Path, mik_ocr: Path) -> list[ModelParameterTable]:
    """Extract boiling-window constants from B1 and B2 OCR directories."""
    return [
        _nucleate_exponent(kut_ocr),
        _nucleate_water(mik_ocr),
        _critical_k(kut_ocr),
        _critical_water_atm(mik_ocr),
        _film_beta(kut_ocr),
        _film_bromley(mik_ocr),
        _film_cessation(mik_ocr),
        _bubble_growth(kut_ocr),
    ]


def _read(ocr_dir: Path, pdf_page: int) -> str:
    path = ocr_dir / f"page-{pdf_page:04d}.txt"
    if not path.is_file():
        # Prefer pdftotext companion when Surya dump is missing (born-digital).
        alt = ocr_dir / f"page-{pdf_page:04d}.pdftotext.txt"
        if alt.is_file():
            return alt.read_text(encoding="utf-8")
        raise FileNotFoundError(path)
    return path.read_text(encoding="utf-8")


def _printed_page(text: str, fallback: int) -> int:
    for line in reversed(text.splitlines()):
        s = line.strip()
        if s.isdigit() and 10 <= int(s) <= 999:
            return int(s)
    return fallback


def _f(token: str) -> float:
    return float(token.replace(",", "."))


def _require(match: re.Match[str] | None, label: str) -> re.Match[str]:
    if match is None:
        raise ValueError(f"boiling OCR: missing {label}")
    return match


def _equations(text: str, *numbers: str) -> tuple[dict[str, str], ...]:
    """Pull numbered LaTeX lines from OCR text (ids like ``21.5.1`` / ``4-11``)."""
    wanted = set(numbers)
    found: dict[str, str] = {}
    for match in _EQ_LINE.finditer(text):
        num = match.group("num").replace("–", "-")
        if num not in wanted:
            continue
        latex = match.group("body").strip().rstrip(" .,;")
        found[num] = latex
    missing = [n for n in numbers if n not in found]
    if missing:
        raise ValueError(f"boiling OCR: missing LaTeX for {missing}")
    return tuple({"id": n, "latex": found[n]} for n in numbers)


def _nucleate_exponent(kut_ocr: Path) -> ModelParameterTable:
    """Labuntsov α∼q^(2/3); experimental power 0.6–0.7 (Kutateladze 21.5)."""
    text = _read(kut_ocr, 292)
    power = _require(
        re.search(rf"от\s+({_DEC})\s+до\s+({_DEC})", text),
        "experimental n range 0,6–0,7 on p.292",
    )
    _require(re.search(r"q\^\{?2/3\}?", text), "Labuntsov q^{2/3} (21.5.1)")
    n_min, n_max = _f(power.group(1)), _f(power.group(2))
    # Pressure-plot basis α_*=α/q^{0.7} on the following Sterman page.
    sterman = _read(kut_ocr, 297)
    plot = _require(
        re.search(r"\\?alpha_\*\s*=\s*\\?alpha/q\^\{?(" + _DEC + r")\}?", sterman),
        "α_*=α/q^{0,7} on p.297",
    )
    page = _printed_page(text, 291)
    return ModelParameterTable(
        parameter="nucleate_boiling_exponent",
        quenchant_class="general",
        conditions=(
            "pool nucleate boiling; α∼q^n (21.5.1 Labuntsov n=2/3); "
            "experimental n from OCR; Mikheev (4-8) agrees α=c q^(2/3)"
        ),
        page=page,
        ref=_KUT,
        units={"n": "1"},
        rows=[
            {"role": "labuntsovPreferred", "n": 2.0 / 3.0},
            {"role": "experimentalMin", "n": n_min},
            {"role": "experimentalMax", "n": n_max},
            {"role": "pressurePlotBasis", "n": _f(plot.group(1))},
        ],
        label="B1 nucleate boiling exponent",
        equations=_equations(text, "21.5.1", "21.5.2"),
    )


def _nucleate_water(mik_ocr: Path) -> ModelParameterTable:
    """Mikheev water formula (4-11): pressure dependence of nucleate α."""
    text = _read(mik_ocr, 129)
    eq = _require(
        re.search(
            r"\\frac\{(" + _DEC + r")p_s\^\{(" + _DEC + r")\}\}"
            r"\{1\s*-\s*(" + _DEC + r")\s*p_s\}"
            r"\s*q\^\{?2/3\}?",
            text,
        ),
        "Mikheev (4-11) coefficients",
    )
    rng = _require(
        re.search(rf"от\s+({_DEC})\s+до\s+({_DEC})\s+бар", text),
        "Mikheev (4-11) pressure range",
    )
    page = _printed_page(text, 129)
    return ModelParameterTable(
        parameter="nucleate_boiling_water",
        quenchant_class="water",
        conditions=(
            "water; α = [A p_s^b / (1 − c p_s)] q^(2/3); "
            "p_s in bar, q in W/m² (4-11)"
        ),
        page=page,
        ref=_MIK,
        units={
            "prefactor": "1",
            "pressureExponent": "1",
            "pressureDenomCoeff": "1/bar",
            "fluxExponent": "1",
            "pMin": "bar",
            "pMax": "bar",
        },
        rows=[
            {
                "role": "mikheev4-11",
                "prefactor": _f(eq.group(1)),
                "pressureExponent": _f(eq.group(2)),
                "pressureDenomCoeff": _f(eq.group(3)),
                "fluxExponent": 2.0 / 3.0,
                "pMin": _f(rng.group(1)),
                "pMax": _f(rng.group(2)),
            }
        ],
        label="B2 nucleate boiling water (4-11)",
        equations=_equations(text, "4-11"),
    )


def _critical_k(kut_ocr: Path) -> ModelParameterTable:
    """Hydrodynamic CHF constant k (Kutateladze 22.2); Mikheev A≈0.14 cross-check."""
    text = _read(kut_ocr, 307)
    zuber = _require(
        re.search(rf"\\\\?pi\s*/\s*24\s*\\?approx\s*({_DEC})", text),
        "Zuber k≈π/24≈0,13 (22.2.7)",
    )
    recommended = _require(
        re.search(rf"при\s+k\s*=\s*({_DEC})", text),
        "Fig. 22.2 k=0,14",
    )
    page = _printed_page(text, 306)
    return ModelParameterTable(
        parameter="critical_heat_flux_k",
        quenchant_class="general",
        conditions=(
            "large-volume pool boiling; k in (22.2.5); Fig. 22.2 uses recommended k; "
            "Zuber model (22.2.7); Mikheev (4-12) A≈0.14 from [47]"
        ),
        page=page,
        ref=_KUT,
        units={"k": "1"},
        rows=[
            {"role": "kutateladzeRecommended", "k": _f(recommended.group(1))},
            {"role": "zuberApprox", "k": _f(zuber.group(1))},
        ],
        label="B1 critical heat flux k",
        equations=_equations(text, "22.2.5", "22.2.7"),
    )


def _critical_water_atm(mik_ocr: Path) -> ModelParameterTable:
    """First critical flux for water at atmospheric pressure (Mikheev)."""
    text = _read(mik_ocr, 112)
    qcr = _require(
        re.search(
            rf"q_\{{кр\s*1\}}\s*\\approx\s*({_DEC})\s*\\cdot\s*10\^?6",
            text,
        ),
        "q_cr1≈1,2·10^6",
    )
    dt = _require(
        re.search(
            rf"\\Delta t_\{{кр\s*1\}}\s*=\s*({_DEC})\s*[:÷–-]\s*({_DEC})",
            text,
        ),
        "Δt_cr1 = 25–35",
    )
    page = _printed_page(text, 112)
    return ModelParameterTable(
        parameter="critical_heat_flux_water_atm",
        quenchant_class="water",
        conditions=(
            "water; atmospheric pressure; free convection in large volume (p. 112)"
        ),
        page=page,
        ref=_MIK,
        units={"qCr1": "W/m2", "deltaTCr1Min": "K", "deltaTCr1Max": "K"},
        rows=[
            {
                "role": "poolAtm",
                "qCr1": _f(qcr.group(1)) * 1.0e6,
                "deltaTCr1Min": _f(dt.group(1)),
                "deltaTCr1Max": _f(dt.group(2)),
            }
        ],
        label="B2 q_cr1 water atm",
        equations=(
            {
                "id": "q_cr1_atm",
                "latex": (
                    r"q_{\mathrm{cr}\,1}\approx "
                    + qcr.group(1).replace(",", ".")
                    + r"\times 10^{6}\,\mathrm{W/m^{2}}"
                ),
            },
        ),
    )


def _film_beta(kut_ocr: Path) -> ModelParameterTable:
    """Film-boiling laminar β / β₁ multipliers (Kutateladze 21.7)."""
    text = _read(kut_ocr, 299)
    beta = _require(
        re.search(rf"между\s+({_DEC})\s+и\s+({_DEC})", text),
        "β range 0,436–0,690",
    )
    beta1 = _require(
        re.search(
            rf"\\beta_1.*?соответственно\s+({_DEC})\s+и\s+({_DEC})",
            text,
        ),
        "β₁ 0,500 и 0,705",
    )
    horiz = _require(
        re.search(rf"от\s+({_DEC})\s+до\s+({_DEC})", text),
        "horizontal cylinder 0,53–0,72",
    )
    mean = _require(
        re.search(r"\\frac\{4\}\{3\}", text),
        "mean HTC factor 4/3 (21.7.14)",
    )
    del mean  # presence check only
    page = _printed_page(text, 298)
    return ModelParameterTable(
        parameter="film_boiling_beta",
        quenchant_class="general",
        conditions=(
            "laminar vapor film on vertical plate (21.7.8, 21.7.13–14); "
            "α_sum=α_n+α_p (21.7.6)"
        ),
        page=page,
        ref=_KUT,
        units={"value": "1"},
        rows=[
            {"role": "betaMin", "value": _f(beta.group(1))},
            {"role": "betaMax", "value": _f(beta.group(2))},
            {"role": "beta1Min", "value": _f(beta1.group(1))},
            {"role": "beta1Max", "value": _f(beta1.group(2))},
            {"role": "horizontalCylinderMin", "value": _f(horiz.group(1))},
            {"role": "horizontalCylinderMax", "value": _f(horiz.group(2))},
            {"role": "meanToLocal", "value": 4.0 / 3.0},
        ],
        label="B1 film boiling β",
        equations=_equations(text, "21.7.6", "21.7.8", "21.7.13", "21.7.14"),
    )


def _film_bromley(mik_ocr: Path) -> ModelParameterTable:
    """Mikheev horizontal-tube film coefficient (4-13), Bromley-type."""
    text = _read(mik_ocr, 134)
    coef = _require(
        re.search(rf"=?\s*({_DEC})\s*\\\\?sqrt", text),
        "Bromley coefficient 0,62 (4-13)",
    )
    # Prefer the display equation that starts the line / bar form.
    bar = re.search(rf"\\bar\{{[^}}]+\}}\s*=\s*({_DEC})\s*\\\\?sqrt", text)
    if bar:
        coef = bar
    page = _printed_page(text, 134)
    return ModelParameterTable(
        parameter="film_boiling_bromley",
        quenchant_class="general",
        conditions=(
            "film boiling on horizontal tubes in large volume (4-13); "
            "lies inside Kutateladze horizontal-cylinder range 0.53–0.72"
        ),
        page=page,
        ref=_MIK,
        units={"coefficient": "1"},
        rows=[{"role": "horizontalTube", "coefficient": _f(coef.group(1))}],
        label="B2 film Bromley",
        equations=_equations(text, "4-13"),
    )


def _film_cessation(mik_ocr: Path) -> ModelParameterTable:
    """Film-boiling cessation / radiation-related factor (Mikheev 4-15)."""
    text = _read(mik_ocr, 136)
    rng = _require(
        re.search(rf"пределах\s+({_DEC})\s*[-–—]\s*({_DEC})", text),
        "cessation factor c∈[0,8–1,0] (4-15)",
    )
    page = _printed_page(text, 136)
    return ModelParameterTable(
        parameter="film_boiling_radiation",
        quenchant_class="general",
        conditions=(
            "film cessation: Δt_cr2 = c Δt_n (4-15); "
            "Kutateladze adds radiation HTC separately (21.7.6)"
        ),
        page=page,
        ref=_MIK,
        units={"c": "1"},
        rows=[
            {"role": "cessationFactorMin", "c": _f(rng.group(1))},
            {"role": "cessationFactorMax", "c": _f(rng.group(2))},
        ],
        label="B2 film cessation / radiation factor",
        equations=_equations(text, "4-15", "4-16"),
    )


def _bubble_growth(kut_ocr: Path) -> ModelParameterTable:
    """Labuntsov microlayer bubble-growth coefficient β_* (Kutateladze 21.3)."""
    text = _read(kut_ocr, 287)
    beta = _require(
        re.search(
            rf"\\beta_\*\s*.*?равен\s+примерно\s+({_DEC})",
            text,
        ),
        "Labuntsov β_*≈3,5",
    )
    page = _printed_page(text, 286)
    return ModelParameterTable(
        parameter="bubble_growth_beta",
        quenchant_class="general",
        conditions=(
            "Labuntsov microlayer growth (21.3.11); "
            "Tolubinsky originals = U9"
        ),
        page=page,
        ref=_KUT,
        units={"betaStar": "1"},
        rows=[
            {
                "role": "labuntsovOrdinaryWetting",
                "betaStar": _f(beta.group(1)),
            }
        ],
        label="B1 Labuntsov bubble β_*",
        equations=_equations(text, "21.3.11", "21.3.12"),
    )
