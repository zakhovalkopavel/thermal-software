"""
NSRDS-21 chapter table extraction tests.

Refs:
  [74] NSRDS21
"""

from __future__ import annotations

import json
from pathlib import Path

from nsrds21.chapter_tables import ChapterTables
from nsrds21.chapter_toc import chapters
from nsrds21.parse_chapters import ChapterParser


_HTML_TABLE = """
<table>
<tr><th rowspan="2">Group</th><th rowspan="2"><math>\\Delta H_f^\\circ(298)</math></th>
<th rowspan="2">S°<sub>298</sub></th><th colspan="3">C°<sub>p</sub></th></tr>
<tr><th>300</th><th>400</th><th>500</th></tr>
<tr><td>C-(H)<sub>3</sub>(C)</td><td>-10.08</td><td>30.41</td><td>6.19</td><td>7.84</td><td>9.40</td></tr>
<tr><td>C<sub>t</sub> -(C<sub>B</sub>)</td><td>29.2</td><td>6.43</td><td>2.57</td><td>3.54</td><td>3.50</td></tr>
</table>
"""


def test_parse_html_group_table_with_caption() -> None:
    parsed = ChapterTables._parse_html_table(
        _HTML_TABLE,
        caption="TABLE A-1. Hydrocarbons. Group values for Delta H.",
        printed_page=40,
    )
    assert parsed is not None
    assert parsed["label"] == "A-1"
    assert parsed["table_source"] == "ocr-json-html"
    assert parsed["printed_page"] == 40
    assert "group" in [c.casefold() for c in parsed["columns"]]
    assert "Cp_300" in parsed["columns"]
    assert parsed["row_count"] == 2
    # Digits juxtaposed (formula); letters underscored (Benson) — never flat CB.
    assert parsed["rows"][0][0] == "C-(H)3(C)"
    assert parsed["rows"][1][0] == "C_t-(C_B)"
    assert parsed["rows"][0][1] == -10.08
    assert "pdf_page" not in parsed


def test_normalize_flat_benson_centers() -> None:
    from nsrds21.benson_indexes import BensonIndexes

    assert BensonIndexes.normalize_group_label("Ct -(CB)") == "C_t-(C_B)"
    assert BensonIndexes.normalize_group_label("Cd-(Ct)(H)") == "C_d-(C_t)(H)"
    assert BensonIndexes.normalize("Cd-(H)2") == "C_d-(H)2"
    assert BensonIndexes.normalize("CH_3—CH_3") == "CH3—CH3"
    assert BensonIndexes.normalize("C_2H_5") == "C2H5"
    assert BensonIndexes.normalize("NA= double bonded") == "N_A= double bonded"
    assert BensonIndexes.normalize("(C-NA) bond") == "(C-N_A) bond"


def test_text_fallback_splits_on_table_caption() -> None:
    text = """
TABLE B-1. Bond stretching frequencies
Bond Frequency
C-H 3000
C-C 1000
TABLE B-2. Bond angle bending frequencies
Angle Frequency
H-C-H 1400
"""
    tables = ChapterTables._from_chapter_text(text, printed_pages=[51])
    assert len(tables) >= 2
    assert tables[0]["label"] == "B-1"
    assert tables[0]["table_source"] == "chapter-text"
    assert tables[0]["row_count"] >= 1


def test_extract_from_ocr_dir_when_present(tmp_path: Path) -> None:
    """Smoke: real App A OCR dump if mounted; else synthetic ocr.json."""
    real = next(
        (
            p
            for p in (
                Path("tmp/sources/chemical-kinetics/gas-phase-reactions/OCR/nsrds-21"),
                Path("/app/tmp/sources/chemical-kinetics/gas-phase-reactions/OCR/nsrds-21"),
            )
            if (p / "page-0060.ocr.json").is_file()
        ),
        None,
    )
    if real is not None:
        appendix_a = next(c for c in chapters() if c.id == "appendix-a-group-additivity")
        tables = ChapterTables.extract(appendix_a, ocr_dir=real)
        assert tables
        assert any(t.get("label") == "A-1" for t in tables)
        assert all(t.get("table_source") == "ocr-json-html" for t in tables)
        return

    ocr_dir = tmp_path / "ocr"
    ocr_dir.mkdir()
    # printed 40 → PDF 60
    (ocr_dir / "page-0060.ocr.json").write_text(
        json.dumps(
            {
                "blocks": [
                    {
                        "html": (
                            "TABLE A-1. Hydrocarbons. Group values for "
                            "\\Delta H_f^\\circ, S°, and C°p."
                        )
                    },
                    {"html": _HTML_TABLE},
                ]
            }
        ),
        encoding="utf-8",
    )
    appendix_a = next(c for c in chapters() if c.id == "appendix-a-group-additivity")
    tables = ChapterTables.extract(appendix_a, ocr_dir=ocr_dir)
    assert len(tables) == 1
    assert tables[0]["label"] == "A-1"


def test_chapter_parser_attaches_tables(tmp_path: Path) -> None:
    ocr_dir = tmp_path / "ocr"
    ocr_dir.mkdir()
    (ocr_dir / "page-0060.txt").write_text(
        "Appendix A - Thermodynamic Group Additivities\n"
        "TABLE A-1. Hydrocarbons.\n"
        "Group  dH  S\n"
        "C-(H)3(C)  -10.08  30.41\n",
        encoding="utf-8",
    )
    (ocr_dir / "page-0060.ocr.json").write_text(
        json.dumps(
            {
                "blocks": [
                    {"html": "TABLE A-1. Hydrocarbons. Group values."},
                    {"html": _HTML_TABLE},
                ]
            }
        ),
        encoding="utf-8",
    )
    appendix_a = next(c for c in chapters() if c.id == "appendix-a-group-additivity")
    pages = ChapterParser._load_pages(ocr_dir)
    chapter = ChapterParser.parse_one(
        appendix_a,
        pages=pages,
        offset=20,
        ocr_dir=ocr_dir,
    )
    assert chapter["table_count"] >= 1
    assert chapter["tables"]
    assert "pdf_pages" not in chapter
