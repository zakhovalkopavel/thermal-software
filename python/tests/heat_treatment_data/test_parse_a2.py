"""A2 concentrative-properties OCR parser fixtures."""

from __future__ import annotations

from pathlib import Path

from heat_treatment_data.parse_a2 import group_by_salt, parse_a2_ocr

_FIXTURE = """\
CONCENTRATIVE PROPERTIES OF AQUEOUS SOLUTIONS
-21-
Solute Mass % m/mol kg-1 c/mol L-1 \\rho/g cm-3 n \\Delta \\eta/mPa s
Sodium chloride NaCl 0.5 0.086 0.086 1.0018 1.3339 0.30 1.011
1.0 0.173 0.172 1.0053 1.3347 0.59 1.020
20.0 4.278 3.928 1.1478 1.3684 16.46 1.557
26.0 6.012 5.326 1.1972 1.3795 1.990
Sodium citrate (HO)C(COONa)3 1.0 0.039 0.039 1.0049 1.3348 0.20 1.043
20.0 0.969 0.891 1.1492 1.3693 4.39 2.596
Lithium chloride 0.5 0.119 0.118 1.0012 1.3341 0.42 1.019
LiCl 1.0 0.238 0.237 1.0041 1.3351 0.84 1.037
"""


def test_parse_a2_nacl_density_and_skips_foreign_solutes(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    # Parser expects the catalog pages; write the fixture on page 21 only.
    for page in (4, 11, 15, 16, 17, 21, 22):
        (ocr / f"page-{page:04d}.txt").write_text(
            _FIXTURE if page == 21 else "header\n",
            encoding="utf-8",
        )
    records = parse_a2_ocr(ocr)
    dens = [
        r
        for r in records
        if r.quenchant == "NaCl" and r.property == "density" and r.concentration == 0.2
    ]
    assert len(dens) == 1
    assert dens[0].value == 1147.8
    assert dens[0].unit == "kg/m3"
    assert all(r.quenchant != "LiCl" for r in records)
    # Citrate 20% must not overwrite NaCl
    assert dens[0].value != 1149.2
    incomplete = [
        r
        for r in records
        if r.quenchant == "NaCl" and r.concentration == 0.26 and r.property == "viscosity"
    ]
    assert len(incomplete) == 1
    assert incomplete[0].value == 1.990e-3
    docs = group_by_salt(records)
    assert len(docs) == 1
    assert docs[0]["id"] == "a2-nacl"
    assert docs[0]["format"]["version"] == 1
    assert docs[0]["T"] == 293.15
    assert docs[0]["confidence"] == "measured"
    assert docs[0]["basis"] == {
        "ref": "ConcentrativePropertiesHandbook",
        "page": 21,
    }
    assert docs[0]["units"]["density"] == "kg/m3"
    row_w20 = next(r for r in docs[0]["rows"] if r["concentration"] == 0.2)
    assert row_w20["density"] == 1147.8
    assert "viscosity" in row_w20
    assert "unit" not in row_w20
    assert "property" not in row_w20
