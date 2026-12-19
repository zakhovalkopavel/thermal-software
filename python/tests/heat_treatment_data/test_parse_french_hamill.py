"""French & Hamill Table 2 cooling-time parser fixture."""

from __future__ import annotations

from pathlib import Path

from heat_treatment_data.parse_french_hamill import (
    group_by_quenchant,
    parse_french_hamill,
)

_P8 = """\
TABLE 2.-Comparisons of hot water
AT CENTER
Approximate time, in seconds, to cool from 875° C. to designated temperature
800° C. 700° C. 600° C. 500° C. 400° C. 200° C.
Water at 20° C. . . . . 1.4 2.0 2.6 3.2 4.1 8.6
5 per cent NaOH at 60° C. . . . . 1.6 2.2 2.8 3.5 4.3 8.8
AT SURFACE
Water at 20° C. . . . . 0.02 0.07 0.12 0.21 0.38 1.2
"""

_P16 = """\
TABLE 3.-List of liquids
Liquid and temperature Cooling time from 875° to 200° C.
Surface Center
5 per cent NaOH at 20° C. .... 0.31 7.8
Water at 20° C. .... 1.2 8.6
"""


def test_french_hamill_table_rows(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0008.txt").write_text(_P8, encoding="utf-8")
    (ocr / "page-0016.txt").write_text(_P16, encoding="utf-8")
    docs = group_by_quenchant(parse_french_hamill(ocr))
    by_id = {d["id"]: d for d in docs}
    assert "water" in by_id
    water = by_id["water"]
    assert water["quenchant"] == "water"
    assert water["concentration"] == 0.0
    assert water["units"]["timeSurface"] == "s"
    row = next(
        r
        for r in water["rows"]
        if r["temperature"] == 293.15 and abs(r["targetTemperature"] - 473.15) < 0.01
    )
    assert row["timeCenter"] == 8.6
    assert row["timeSurface"] == 1.2
    naoh = by_id["5-per-cent-naoh"]
    assert naoh["concentration"] == 0.05
