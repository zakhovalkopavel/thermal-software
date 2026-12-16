"""B8 powder Table V Ms versus carbon."""

from __future__ import annotations

from pathlib import Path

from heat_treatment_data.parse_b8_ms_carbon import parse_b8_ms_carbon
from heat_treatment_data.parse_kobasko_params import table_to_json
from references import RefKey


def test_b8_ms_carbon_parses_table_v(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0007.txt").write_text(
        "\n".join(
            [
                "TABLE V: MARTENSITE START TEMPERATURE M_S VERSUS CONTENT OF CARBON",
                "Carbon, % wt           0.8     1.0     1.2     1.4       1.6       1.8",
                "M_S , °C               250     215    170     150        100       60",
            ]
        ),
        encoding="utf-8",
    )
    docs = [table_to_json(t) for t in parse_b8_ms_carbon(ocr)]
    assert len(docs) == 1
    doc = docs[0]
    assert doc["id"] == "ms_carbon"
    assert doc["basis"]["ref"] == RefKey.Kobasko2022Powder.value
    assert doc["confidence"] == "measured"
    assert len(doc["rows"]) == 6
    assert doc["rows"][0] == {"carbonMassFraction": 0.008, "ms": 250.0}
    assert doc["rows"][-1] == {"carbonMassFraction": 0.018, "ms": 60.0}
