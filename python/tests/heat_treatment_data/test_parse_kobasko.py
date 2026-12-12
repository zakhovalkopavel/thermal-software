"""Kobasko B6/B8 table parser fixtures."""

from __future__ import annotations

from pathlib import Path

from heat_treatment_data.parse_kobasko_params import (
    parse_b6_table6_kf,
    parse_b8_omega_bi,
    table_to_json,
)

_B6_P12 = """\
Table 6. Dimensionless form coefficients k_F for different forms of steel parts.
Form of sample k_F
Slab 0.1013
Cylinder 0.0432
Sphere 0.0253
Cylinder Z = D 0.0303
Cube 0.0338
"""

_B8_P3 = """\
Eq. (2) refs [9, 13, and 14]
\\mathcal{G}_I = 0.293 \\cdot (2)^{0.3}
Bi \\bar{\\Omega} Bi \\bar{\\Omega}
0.1 5.40 2 2.41
0.2 4.72 3 1.98
1.0 3.11 12 0.56
0.5 3.79 6 1.27
0.3 4.32 4 1.69
0.4 4.02 5 1.46
0.6 3.63 7 1.12
0.7 3.47 8 0.98
0.8 3.33 9 0.86
0.9 3.21 10 0.75
"""


def test_b6_kf_table_rows(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0012.txt").write_text(_B6_P12, encoding="utf-8")
    docs = [table_to_json(t) for t in parse_b6_table6_kf(ocr)]
    assert len(docs) == 1
    assert docs[0]["id"] == "shape_factor"
    assert docs[0]["units"] == {"kF": "1"}
    by_form = {r["form"]: r["kF"] for r in docs[0]["rows"]}
    assert by_form["cylinder"] == 0.0432
    assert by_form["cylinder-z-eq-d"] == 0.0303


def test_b8_omega_bi_ignores_equation_noise(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0003.txt").write_text(_B8_P3, encoding="utf-8")
    docs = [table_to_json(t) for t in parse_b8_omega_bi(ocr)]
    assert len(docs) == 1
    assert docs[0]["id"] == "omega_bi"
    by_bi = {r["Bi"]: r["omega"] for r in docs[0]["rows"]}
    assert by_bi[1.0] == 3.11
    assert by_bi[0.1] == 5.40
    assert 0.293 not in by_bi
    assert 13.0 not in by_bi
