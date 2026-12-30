"""Brito vegetable-oil logger workbook → cooling-curve records."""

from __future__ import annotations

import zipfile
from pathlib import Path
from xml.sax.saxutils import escape

import pytest

from heat_treatment_data.brito_cooling_curves import BritoCoolingCurves

_OILS = ("Sunflower", "Soy", "Mineral")
_STEELS = ("1045", "4340")
_BATHS = ("25", "40", "60", "80")


def _sheet_names() -> list[str]:
    return [
        f"{oil}{steel}_{bath}C"
        for oil in _OILS
        for steel in _STEELS
        for bath in _BATHS
    ]


def _write_fixture(path: Path) -> None:
    names = _sheet_names()
    strings = [
        "DATE",
        "TIME",
        "Tempo (s)",
        "T ENT PRINCIPAL",
        "T PRINCIPAL SAID",
        "28/03/2016",
        "21:12:19",
        "21:12:20",
    ]
    shared = (
        '<?xml version="1.0" encoding="UTF-8"?>'
        '<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
        f'count="{len(strings)}" uniqueCount="{len(strings)}">'
        + "".join(f"<si><t>{escape(s)}</t></si>" for s in strings)
        + "</sst>"
    )
    workbook_sheets = []
    rels = [
        '<Relationship Id="rIdSs" '
        'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/sharedStrings" '
        'Target="sharedStrings.xml"/>'
    ]
    with zipfile.ZipFile(path, "w") as book:
        book.writestr("xl/sharedStrings.xml", shared)
        for i, name in enumerate(names, start=1):
            t_header = 4 if name.startswith("Soy") else 3
            sheet_xml = (
                '<?xml version="1.0" encoding="UTF-8"?>'
                '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
                "<sheetData>"
                '<row r="1">'
                '<c r="A1" t="s"><v>0</v></c>'
                '<c r="B1" t="s"><v>1</v></c>'
                '<c r="C1" t="s"><v>2</v></c>'
                f'<c r="D1" t="s"><v>{t_header}</v></c>'
                "</row>"
                '<row r="2">'
                '<c r="A2" t="s"><v>5</v></c>'
                '<c r="B2" t="s"><v>6</v></c>'
                '<c r="C2"><v>1</v></c>'
                '<c r="D2"><v>847</v></c>'
                "</row>"
                '<row r="3">'
                '<c r="A3" t="s"><v>5</v></c>'
                '<c r="B3" t="s"><v>7</v></c>'
                '<c r="C3"><v>2</v></c>'
                '<c r="D3"><v>77.900000000000006</v></c>'
                "</row>"
                "</sheetData></worksheet>"
            )
            book.writestr(f"xl/worksheets/sheet{i}.xml", sheet_xml)
            workbook_sheets.append(
                f'<sheet name="{name}" sheetId="{i}" r:id="rId{i}"/>'
            )
            rels.append(
                f'<Relationship Id="rId{i}" '
                'Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" '
                f'Target="worksheets/sheet{i}.xml"/>'
            )
        book.writestr(
            "xl/workbook.xml",
            '<?xml version="1.0" encoding="UTF-8"?>'
            '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
            'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
            "<sheets>"
            + "".join(workbook_sheets)
            + "</sheets></workbook>",
        )
        book.writestr(
            "xl/_rels/workbook.xml.rels",
            '<?xml version="1.0" encoding="UTF-8"?>'
            '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
            + "".join(rels)
            + "</Relationships>",
        )


def test_fixture_workbook_converts_logger_rows(tmp_path: Path) -> None:
    path = tmp_path / "brito.xlsx"
    _write_fixture(path)
    docs = BritoCoolingCurves.parse(path)
    assert len(docs) == 24
    by_id = {doc["id"]: doc for doc in docs}
    curve = by_id["brito-sunflower-oil-1045-25c"]
    assert curve["quenchant"] == "sunflower-oil"
    assert curve["bathTemperature"] == 298.15
    assert curve["agitation"] == "none"
    assert curve["probe"] == {
        "material": "AISI 1045",
        "diameter": 0.013,
        "length": 0.06,
    }
    assert curve["initialTemperature"] == 1123.15
    assert curve["confidence"] == "measured"
    assert curve["ref"] == "BritoRamosResende2018"
    assert curve["series"] == [
        {"t": 1, "T": 1120.15},
        {"t": 2, "T": 351.05},
    ]
    steel_4340 = by_id["brito-soybean-oil-4340-80c"]
    assert steel_4340["initialTemperature"] == 1143.15
    assert steel_4340["bathTemperature"] == 353.15
    assert steel_4340["quenchant"] == "soybean-oil"


def test_live_workbook_has_twenty_four_measured_curves() -> None:
    path = BritoCoolingCurves.workbook_path()
    if not path.is_file():
        pytest.skip("Brito 2018 workbook is not in the local source pool")
    docs = BritoCoolingCurves.parse(path)
    assert len(docs) == 24
    sunflower = next(d for d in docs if d["id"] == "brito-sunflower-oil-1045-25c")
    assert sunflower["series"][0] == {"t": 1, "T": 1120.15}
    assert sunflower["series"][-1]["t"] == 210
    mineral_short = next(d for d in docs if d["id"] == "brito-mineral-oil-1045-40c")
    assert len(mineral_short["series"]) == 187
    assert all(len(doc["series"]) >= 187 for doc in docs)
