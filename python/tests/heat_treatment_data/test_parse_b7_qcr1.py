"""B7 Fig.1 digitised q_cr1 versus density."""

from __future__ import annotations

from pathlib import Path

from heat_treatment_data.parse_b7_qcr1 import parse_b7_qcr1
from heat_treatment_data.parse_kobasko_params import table_to_json
from references import RefKey


def test_b7_qcr1_requires_ocr_caption(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0002.txt").write_text(
        "Fig.1 First critical heat flux density q_{cr1} versus density\n",
        encoding="utf-8",
    )
    docs = [table_to_json(t) for t in parse_b7_qcr1(ocr)]
    assert len(docs) == 1
    doc = docs[0]
    assert doc["id"] == "q_cr1_concentration"
    assert doc["confidence"] == "digitised"
    assert doc["basis"]["ref"] == RefKey.KobaskoIq2Salt.value
    assert doc["calibrationError"]["density"] == 15.0
    by_solute = {}
    for row in doc["rows"]:
        by_solute.setdefault(row["solute"], []).append(row)
    assert set(by_solute) == {"NaCl", "LiCl"}
    nacl_peak = max(by_solute["NaCl"], key=lambda r: r["qCr1"])
    licl_peak = max(by_solute["LiCl"], key=lambda r: r["qCr1"])
    assert nacl_peak["density"] == 1065.0
    assert nacl_peak["qCr1"] == 11.7e6
    assert licl_peak["density"] == 1140.0
    assert licl_peak["qCr1"] == 9.2e6
