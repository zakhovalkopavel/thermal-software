"""
Density-side Stern equations: liquid d(T) fits vs braced α systems.

Refs:
  [78] SternNSRDS30
"""

from __future__ import annotations

from stern_nsrds.stern_equations import SternEquations
from stern_nsrds.stern_json_values import SternJsonValues
from stern_nsrds.parse_ocr_blocks import OcrBlockParser


_CALCITE_ARAGONITE = """
<table><tr>
<td><math>\\text{CaCO}_3 : \\text{Calcite . .}</math></td>
<td><math>\\begin{cases} \\alpha(2^\\circ \\text{ to } 81^\\circ) = 25.1353 \\\\
+ 0.0118t, \\parallel \\text{ opt. axis;} \\\\
\\text{and } -5.5782 + 0.00138t, \\\\
\\perp \\text{ opt. axis} \\end{cases}</math><br/>
<math>\\alpha^{40} = 26.21 + 0.0160(t - 40), \\\\
\\parallel \\text{ opt. axis; and } = -5.40 \\\\
\\cdot 0.0087(t - 40), \\perp \\text{ opt.} \\end{cases}</math><br/>axis<br/>
<math>a(50^\\circ \\text{ to } 60^\\circ) = 1.447</math></td>
<td>9, Vol. III</td>
</tr><tr>
<td><math>\\text{CaCO}_3 : \\text{Aragonite . .}</math></td>
<td><math>20^\\circ - 70^\\circ</math></td>
<td><math>\\begin{cases}
\\alpha_1^{40} = 34.60 + 0.0337t \\\\
\\alpha_2^{40} = 17.19 + 0.0368t \\\\
\\alpha_3^{40} = 10.16 + 0.0064t
\\end{cases}</math></td>
<td></td>
</tr></table>
"""

_SIDERITE = """
<table><tr><td>FeCO<sub>3</sub>: Siderite...</td>
<td><math>\\left\\{ \\begin{array}{l}
\\alpha^{40} = 19.2 \\text{ with } \\Delta(20^\\circ-70^\\circ) = 25.5 \\text{ } ||; \\\\
\\text{and } \\alpha^{40} = 6.05 \\text{ with} \\\\
\\Delta(20^\\circ-70^\\circ) = 917 \\text{ } \\perp
\\end{array} \\right.</math></td>
<td>9, Vol. III</td></tr></table>
"""

_MAGNESITE = """
<p>MgCO<sub>3</sub>:Magnesite <math>\\left\\{ \\begin{array}{l}
\\alpha^{30} = 21.3 \\text{ with } \\Delta(20^{\\circ} - 70^{\\circ}), \\\\
= 33.9 ||; \\text{ and } \\alpha^{40} = 5.99 \\\\
\\text{with } \\Delta(20^{\\circ} - 70^{\\circ}) = 24.3 \\pm
\\end{array} \\right.</math> 9, Vol. III</p>
"""


def _parse(html: str):
    text = SternJsonValues.detex(OcrBlockParser.html_to_text(html))
    return SternEquations._parse_thermal_expansion(
        text, html=html, pdf_page=22, printed_page=14, block_index=0
    )


def test_calcite_aragonite_brace_systems() -> None:
    eqs = _parse(_CALCITE_ARAGONITE)
    assert [e["polymorph"] for e in eqs] == ["Calcite", "Aragonite"]
    calcite = eqs[0]["branches"]
    assert calcite[0]["expression"] == "25.1353 + 0.0118t"
    assert calcite[0]["orientation"] == "parallel_to_optic_axis"
    assert calcite[0]["T_interval_C"] == [2, 81]
    assert calcite[1]["expression"] == "-5.5782 + 0.00138t"
    assert calcite[1]["orientation"] == "perpendicular_to_optic_axis"
    assert calcite[2]["expression"] == "26.21 + 0.0160(t - 40)"
    assert calcite[2]["ref_C"] == 40
    assert calcite[3]["expression"] == "-5.40 + 0.0087(t - 40)"
    assert calcite[4]["symbol"] == "a"
    assert calcite[4]["value"] == 1.447
    arag = eqs[1]
    assert arag["T_interval_C"] == [20, 70]
    assert len(arag["branches"]) == 3
    assert arag["branches"][0]["component"] == 1


def test_siderite_mean_expansion_arms() -> None:
    eqs = _parse(_SIDERITE)
    assert eqs[0]["formula"] == "FeCO3"
    b0, b1 = eqs[0]["branches"]
    assert b0["expression"] == "19.2"
    assert b0["mean_expansion"]["value"] == 25.5
    assert b0["orientation"] == "parallel_to_optic_axis"
    assert b1["expression"] == "6.05"
    assert b1["orientation"] == "perpendicular_to_optic_axis"


def test_magnesite_delta_values_and_pm_as_perp() -> None:
    eqs = _parse(_MAGNESITE)
    b0, b1 = eqs[0]["branches"]
    assert b0["mean_expansion"] == {
        "T_interval_C": [20, 70],
        "value": 33.9,
    }
    assert b0["orientation"] == "parallel_to_optic_axis"
    assert b1["expression"] == "5.99"
    assert b1["orientation"] == "perpendicular_to_optic_axis"
    assert b1["mean_expansion"]["value"] == 24.3


def test_liquid_density_fit_sense() -> None:
    fit = SternEquations._parse_density_fit(
        "d = 2.4797 - 0.4487 x 10-3 T (1140-1280 K)",
        html="",
        pdf_page=30,
        printed_page=22,
        block_index=1,
        after_intro=True,
        formula="Na2CO3",
    )
    assert fit is not None
    assert fit["kind"] == "liquid_density_fit"
    assert fit["sense"] == "mass_density_of_liquid_vs_T"
    assert fit["a"] == 2.4797
    assert abs(fit["b"] - (-0.0004487)) < 1e-12
    assert fit["T_interval_K"] == [1140, 1280]
