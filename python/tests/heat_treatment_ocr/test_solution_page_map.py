"""Solution handbook page map: one coefficient copy, reprinted tables skipped."""

from __future__ import annotations

import json
from pathlib import Path

from heat_treatment_ocr.solution_page_classifier import SolutionPageClassifier
from heat_treatment_ocr.solution_page_ocr import SolutionPageOcr
from heat_treatment_ocr.solution_page_survey import SolutionPageSurvey
from heat_treatment_ocr.solution_source import SolutionSources


def test_methods_keeps_formulas_and_one_coefficient_table() -> None:
    pages = [
        (1, "FOREWORD\nThis book continues earlier work."),
        (3, "1.1 Density\nThe density is calculated by the formula (1.1)."),
        (67, "Table 1.1 Coefficients in Eq. (1.1) for the density\nAgClO4 1.0 2.0"),
        (68, "Table 1.1 Coefficients (Continued)\nNaCl 1.0 2.0 3.0 4.0 5.0"),
        (77, "Table 2.1 Coordination numbers of ionic hydration"),
        (159, "Table 2.8 Comparison of the experimental activity coefficients and those calculated"),
        (173, "Table 2.11 Comparison of the experimental activity coefficients and those calculated"),
        (266, "Table 6.5 Electrical conductivity of a SrCl2 solution calculated"),
        (310, "Table 6.7 Calculated terms of (6.37)"),
        (330, "REFERENCES\n1. A paper"),
    ]
    records = {row.pdf_page: row for row in SolutionPageClassifier.classify("aseyev-methods", pages)}
    assert records[1].role == "skip"
    assert records[3].step == "coefficients"
    assert records[3].role == "formula"
    assert records[67].role == "coefficient"
    assert records[67].topic == "density"
    assert records[68].role == "coefficient"
    assert records[77].role == "skip"
    assert records[159].role == "checkpoint"
    assert records[173].role == "checkpoint"
    assert records[266].role == "checkpoint"
    assert records[310].role == "checkpoint"
    assert records[330].role == "skip"


def test_properties_skips_reprinted_coefficients() -> None:
    pages = [
        (12, "Table 1.3 Coefficients in equation (1.1) for the thermal conductivity"),
        (72, "Section II\nIndex of tables of experimental properties"),
        (80, "2.12 Thermal conductivity of CaCl2 solutions, W/(m·K)"),
        (407, "2.122 Thermal conductivity of ZnSO4\n2.123 Surface tension of AgNO3"),
        (408, "2.123 Surface tension of AgNO3 solutions (Continued)"),
        (410, "2.127a Surface tension of BaBr2 solutions, 10^{-3} N/m"),
        (608, "References\nThermal Conductivity of Aqueous Salt Solutions"),
        (609, "REFERENCES"),
    ]
    records = SolutionPageClassifier.classify("aseyev-properties", pages)
    by_page = {row.pdf_page: row for row in records}
    assert by_page[12].role == "skip"
    assert by_page[72].role == "index"
    assert by_page[72].step == "surface-tension"
    assert by_page[80].step == "thermal-conductivity"
    dual = [row for row in records if row.pdf_page == 407]
    assert {row.step for row in dual} == {"surface-tension", "thermal-conductivity"}
    assert by_page[408].step == "surface-tension"
    assert by_page[410].step == "surface-tension"
    assert by_page[608].role == "skip"
    assert by_page[609].role == "skip"


def test_equilibria_skips_part_one() -> None:
    pages = [
        (3, "1.1 Vapor pressure over a multicomponent solution is calculated by the formula"),
        (62, "List of tables of experimental data"),
        (70, "Table 2.1 Vapor pressure (Pa), activity of water, and osmotic coefficients"),
        (749, "References\n1. Aseyev, G. G. Activity of water in electrolyte solutions"),
        (753, "REFERENCES"),
    ]
    records = {row.pdf_page: row for row in SolutionPageClassifier.classify("aseyev-equilibria", pages)}
    assert records[3].role == "skip"
    assert records[62].role == "index"
    assert records[70].step == "equilibria"
    assert records[749].role == "skip"
    assert records[753].role == "skip"


def test_matubayasi_splits_slopes_from_measurements() -> None:
    pages = [
        (67, "Surface tension of water\nB = 235.8 mN\nTc = 647.15\nb = -0.625"),
        (200, "TABLE A.6\nSurface tension of NaCl"),
        (214, "TABLE A.41\nSmoothed dγ/dm"),
        (215, "values are shown in Table A.41.\nTABLE A.42\nSurface Tension of Sucrose"),
        (10, "Chapter 1 introduction"),
    ]
    records = {row.pdf_page: row for row in SolutionPageClassifier.classify("matubayasi-2013", pages)}
    assert records[67].step == "coefficients"
    assert records[67].topic == "matubayasi-water"
    assert records[200].step == "surface-tension"
    assert records[214].topic == "matubayasi-slope"
    assert records[215].step == "surface-tension"
    assert records[10].role == "skip"


def test_interparticle_is_not_opened() -> None:
    assert all(source.source_id != "aseyev-interparticle" for source in SolutionSources.scanned())


def test_survey_records_the_interparticle_skip(tmp_path: Path) -> None:
    drafts = {
        "solutions/aseyev/OCR-tesseract/aseyev-methods": "FOREWORD only\n",
        "solutions/aseyev/OCR-tesseract/aseyev-interparticle": "coefficient table\n",
        "solutions/aseyev/OCR-tesseract/aseyev-properties": "introduction without a table caption\n",
        "solutions/aseyev/OCR-tesseract/aseyev-equilibria": "introduction without a table caption\n",
        "solutions/transport-models/OCR-tesseract/matubayasi-2013": "introduction without a table caption\n",
    }
    for rel, text in drafts.items():
        folder = tmp_path / rel
        folder.mkdir(parents=True)
        (folder / "page-0001.txt").write_text(text, encoding="utf-8")
    report = SolutionPageSurvey.survey(tmp_path)
    skipped = {row["sourceId"] for row in report["skipped"]}
    assert "aseyev-interparticle" in skipped


def test_override_must_be_on_the_step(tmp_path: Path) -> None:
    page_map = tmp_path / "page-map.json"
    page_map.write_text(
        json.dumps({
            "steps": {
                "coefficients": [{
                    "sourceId": "aseyev-methods",
                    "ref": "AseyevMethods2001",
                    "pdfRel": "book.pdf",
                    "ocrPages": [67, 68],
                }],
            },
        })
        + "\n",
        encoding="utf-8",
    )
    sources = SolutionPageOcr.load_step(page_map, "coefficients")
    assert SolutionPageOcr.resolve_pages(sources[0]["ocrPages"], [68], "aseyev-methods") == [68]
    try:
        SolutionPageOcr.resolve_pages(sources[0]["ocrPages"], [12], "aseyev-methods")
    except ValueError as exc:
        assert "not on" in str(exc)
    else:
        raise AssertionError("expected the off-map page to be rejected")
