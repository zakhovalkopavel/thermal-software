"""
NSRDS-7 Appendix HTML summary tables.

Refs:
  [77] SternNSRDS7
"""

from __future__ import annotations

from pathlib import Path

from stern_nsrds.chapter_toc import chapters_for
from stern_nsrds.stern_appendix_tables import SternAppendixTables
from stern_nsrds.stern_json_values import SternJsonValues


def test_doubled_backslash_sci_coerces() -> None:
    # Surya emits literal ``\\times`` in HTML text nodes.
    value = SternJsonValues.cell(r"2 \\times 10^{-13}")
    assert isinstance(value, float)
    assert abs(value - 2e-13) / 2e-13 < 1e-9


def test_parse_relative_stability_with_product() -> None:
    rows = [
        ["Sulfate", "Product", r"P_{\text{SO}_3}"],
        ["", "", "atm"],
        ["Al2(SO4)3", "Al2O3", r"3.74 \times 10^{-1}"],
        ["Na2SO4", "Na2O", r"2.15 \times 10^{-22}"],
    ]
    table = SternAppendixTables._relative_stability(
        rows,
        printed_page=35,
        has_product=True,
        criterion_note="criterion: equilibrium partial pressure of SO3 at 1000 °K",
        criterion_T_K=1000.0,
    )
    assert table is not None
    assert table["id"] == "relative-thermal-stability-1000k"
    assert len(table["records"]) == 2
    assert table["records"][0]["sulfate"] == "Al2(SO4)3"
    assert abs(table["records"][0]["P_SO3_atm"] - 0.374) < 1e-9


def test_parse_arrhenius_multi_ea_and_oxysulfate_dot() -> None:
    rows = [
        ["Reactant", "Product", "Ea"],
        ["kJ"],
        ["ZnSO4", "2ZnO.3ZnSO4", "212, 271."],
        ["CuO.CuSO4", "CuO", "346, 269."],
    ]
    table = SternAppendixTables._arrhenius(rows, printed_page=36)
    assert table is not None
    assert table["records"][0]["product"] == "2ZnO.3ZnSO4"
    assert table["records"][0]["Ea_kJ_mol"] == [212.0, 271.0]
    assert table["records"][1]["reactant"] == "CuO.CuSO4"


def test_parse_melting_and_boiling() -> None:
    mp = SternAppendixTables._melting_points(
        [
            ["Compound", "MP", "MP"],
            ["", "°K", "°C"],
            ["Tl2SO4", "905", "632"],
            ["SrSO4", "1878", "1605"],
        ],
        printed_page=36,
    )
    bp = SternAppendixTables._boiling_points(
        [
            ["Compound", "BP"],
            ["", "°K"],
            ["Na2SO4", "1702"],
            ["Cs2SO4", "1900"],
        ],
        printed_page=36,
    )
    assert mp is not None and bp is not None
    assert mp["records"][0] == {"compound": "Tl2SO4", "MP_K": 905.0, "MP_C": 632.0}
    assert bp["records"][-1]["BP_K"] == 1900.0


def test_extract_from_ocr_dir_when_present() -> None:
    ocr_dir = next(
        (
            p
            for p in (
                Path("tmp/reports/python/stern-nsrds7/ocr"),
                Path("/app/tmp/reports/python/stern-nsrds7/ocr"),
                Path("/app/reports/stern-nsrds7/ocr"),
            )
            if (p / "page-0045.ocr.json").is_file()
        ),
        None,
    )
    if ocr_dir is None:
        return
    appendix = next(c for c in chapters_for("7") if c.id == "appendix")
    tables = SternAppendixTables.extract(
        appendix, ocr_dir=ocr_dir, source="7"
    )
    ids = [t["id"] for t in tables]
    assert ids == [
        "relative-thermal-stability-1000k",
        "relative-thermal-stability-298k",
        "arrhenius-activation-energies",
        "melting-points-increasing-order",
        "boiling-points",
    ]
    assert tables[0]["records"][0]["sulfate"] == "Al2(SO4)3"
    assert tables[1]["records"][0]["sulfate"] == "Sn(SO4)2"
    assert abs(tables[1]["records"][-1]["P_SO3_atm"] - 3e-115) / 3e-115 < 1e-6
    assert tables[3]["records"][0]["MP_K"] == 905.0
    assert tables[4]["records"][0]["BP_K"] == 1702.0
