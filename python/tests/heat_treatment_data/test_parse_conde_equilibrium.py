"""Conde SLE / VLE tables from OCR text."""

from __future__ import annotations

from pathlib import Path

from heat_treatment_data.parse_conde_equilibrium import parse_conde_equilibrium
from references import RefKey

_PAGE6 = """
Table 1 - Parameters of the equations describing the solubility boundary of LiCl-H2O solutions.
Boundary A0 A1 A2
Ice Line 0.422 088 -0.090 410 -2.936 350
LiCl-5H2O -0.005 340 2.015 890 -3.114 590
Table 2 - Parameters of equations describing the solubility boundary of CaCl2-H2O solutions.
Boundary A0 A1 A2 A3
Ice Line 0.422 088 -0.066 933 -0.282 395 -355.514 247
CaCl2-6H2O -0.378 950 3.456 900 -3.531 310 0.0
"""

_PAGE8 = """
Table 3 - Parameters for the vapour pressure (VLE) equation.
\\pi_0 0.28 0.31 \\pi_5 0.49 0.49
\\pi_1 4.30 3.698 \\pi_6 0.362 0.478
\\pi_2 0.60 0.60 \\pi_7 -4.75 -5.20
\\pi_3 0.21 0.231 \\pi_8 -0.40 -0.40
\\pi_4 5.10 4.584 \\pi_9 0.03 0.018
"""


def test_conde_equilibrium_parses_activity_and_boundaries(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0006.txt").write_text(_PAGE6, encoding="utf-8")
    (ocr / "page-0008.txt").write_text(_PAGE8, encoding="utf-8")
    docs = {d["id"]: d for d in parse_conde_equilibrium(ocr)}
    activity = docs["conde-cacl2-water-activity"]
    assert activity["basis"]["ref"] == RefKey.Conde2014.value
    assert activity["coefficients"]["pi"][0] == 0.31
    assert activity["coefficients"]["pi"][7] == -5.20
    ice = docs["conde-licl-sle-ice-line"]
    assert ice["coefficients"]["A"] == [0.422088, -0.090410, -2.936350]
    assert ice["auxiliaries"]["form"] == "licl-ice"
    hydrate = docs["conde-cacl2-sle-cacl2-6h2o"]
    assert hydrate["coefficients"]["A"] == [-0.378950, 3.456900, -3.531310]
    assert hydrate["auxiliaries"]["ice"] is False
