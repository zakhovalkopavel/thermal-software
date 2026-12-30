"""Text-layer extract of the Laliberté–Cooper 2004 density supporting information."""

from __future__ import annotations

import pytest

from heat_treatment_data.parse_laliberte_density import (
    parse_laliberte_density,
    parse_laliberte_pages,
)
from heat_treatment_data.paths import repo_root

PDF_NAME = "Density of aqueous electrolyte solutions (Laliberté, Cooper 2004).pdf"


def _line(*words: tuple[float, str] | tuple[float, float, str]) -> list[tuple[float, float, str]]:
    lines: list[tuple[float, float, str]] = []
    for word in words:
        if len(word) == 2:
            x_min, token = word
            lines.append((float(x_min), float(x_min) + 8.0, str(token)))
        else:
            x_min, x_max, token = word
            lines.append((float(x_min), float(x_max), str(token)))
    return lines


def test_column_assignment_keeps_a_split_layout_row() -> None:
    header = _line(
        (64.1, "molality"),
        (106.0, "molarity"),
        (162.2, "t"),
        (167.5, "/"),
        (172.2, "°C"),
        (185.0, "mass"),
        (209.2, "frac"),
        (237.0, "Density"),
        (283.3, "Ref"),
        (322.3, "App"),
        (341.3, "vol"),
        (365.2, "App"),
        (384.1, "vol"),
        (408.4, "Density"),
        (451.2, "Density"),
        (492.7, "App"),
        (511.7, "Vol"),
        (528.8, "Square"),
        (558.7, "of"),
        (571.6, "Inconsistent"),
        (614.4, "Inconsistent"),
        (630.0, "Relative"),
        (665.6, "Density"),
        (690.3, "of"),
    )
    row = _line(
        (79.0, 95.5, "0.05"),
        (171.7, 181.2, "25"),
        (193.4, 224.2, "0.00662"),
        (240.9, 267.0, "1003.0"),
        (282.6, 297.7, "(70)"),
        (317.3, 352.8, "0.000104"),
        (360.1, 395.6, "0.000133"),
        (407.6, 438.4, "1002.81"),
        (455.1, 481.2, "0.1920"),
        (485.7, 524.1, "-0.000029"),
        (536.6, 557.9, "0.037"),
        (630.0, 655.0, "1.001115"),
        (660.0, 695.5, "997.0449"),
    )
    cold = _line(
        (169.9, 174.4, "0"),
        (190.4, 215.0, "0.0200"),
        (226.6, 255.6, "1018.10"),
        (270.6, 284.9, "(90)"),
        (303.2, 336.8, "0.000103"),
        (343.8, 377.3, "0.000114"),
        (388.8, 417.8, "1017.89"),
        (433.8, 458.4, "0.2148"),
        (462.8, 499.0, "-0.000010"),
        (530.1, 550.2, "0.046"),
        (679.0, 712.6, "999.8395"),
    )
    excluded = _line(
        (171.7, 181.2, "25"),
        (198.1, 224.2, "0.0184"),
        (241.0, 267.0, "1015.4"),
        (282.6, 297.7, "(23)"),
        (317.3, 352.8, "0.000020"),
        (360.1, 395.6, "0.000138"),
        (407.6, 438.4, "1013.13"),
        (455.1, 481.2, "2.2294"),
        (485.7, 524.1, "-0.000118"),
        (536.6, 557.9, "4.970"),
        (588.7, 594.0, "!"),
        (660.0, 695.5, "997.0449"),
    )
    document = parse_laliberte_pages(
        [
            [
                _line((55.8, "Density"), (90.0, "of"), (110.0, "aqueous"), (160.0, "solutions"), (220.0, "of"), (250.0, "AlCl3")),
                header,
                row,
                cold,
                _line((55.8, "c0"), (120.0, "221.6811")),
                _line((55.8, "c1"), (120.0, "160.896")),
                _line((55.8, "c2"), (120.0, "0.151254")),
                _line((55.8, "c3"), (120.0, "0.0025")),
                _line((55.8, "c4"), (120.0, "1500")),
                _line((55.8, "Min"), (80.0, "T"), (120.0, "25")),
                _line((55.8, "Max"), (80.0, "T"), (120.0, "25")),
                _line((55.8, "Min"), (80.0, "w"), (120.0, "0.0023")),
                _line((55.8, "Max"), (80.0, "w"), (120.0, "0.193556")),
                _line((55.8, "No"), (80.0, "of"), (100.0, "points"), (130.0, "in"), (150.0, "corr"), (180.0, "2")),
                _line((55.8, "No"), (80.0, "of"), (100.0, "inconsistent"), (170.0, "poin"), (200.0, "1")),
                _line((55.8, "Inconsistent"), (120.0, "data"), (160.0, "not"), (190.0, "used")),
                excluded,
            ]
        ],
        source="fixture",
    )
    assert document["warnings"] == []
    salt = document["solutes"][0]
    assert salt["pages"] == [1]
    assert salt["coefficients"] == {
        "c0": 221.6811,
        "c1": 160.896,
        "c2": 0.151254,
        "c3": 0.0025,
        "c4": 1500.0,
    }
    used = salt["points"][0]
    assert "pdfPage" not in used
    assert used["molality"] == 0.05
    assert "molarity" not in used
    assert "inconsistentDensity" not in used
    assert used["temperatureC"] == 25
    assert used["massFraction"] == 0.00662
    assert used["densityKgM3"] == 1003.0
    assert used["ref"] == "70"
    assert used["apparentVolumeExpM3Kg"] == 0.000104
    assert used["waterDensityKgM3"] == 997.0449
    assert used["relativeDensity"] == 1.001115
    assert "inconsistentApparentVolume" not in used
    assert used["usedInFit"] is True
    cold_point = salt["points"][1]
    assert cold_point["temperatureC"] == 0
    assert cold_point["massFraction"] == 0.02
    assert cold_point["densityKgM3"] == 1018.1
    excluded_point = salt["points"][2]
    assert excluded_point["usedInFit"] is False
    assert excluded_point["inconsistentDensity"] == "!"
    assert excluded_point["massFraction"] == 0.0184


def test_pdf_extract_splits_every_printed_solute() -> None:
    pdf = (
        repo_root()
        / "tmp"
        / "sources"
        / "solutions"
        / "transport-models"
        / PDF_NAME
    )
    if not pdf.is_file():
        pytest.skip("Laliberté density PDF is not mounted")
    document = parse_laliberte_density(pdf)
    assert document["warnings"] == []
    assert document["ref"] == "LaliberteCooper2004"
    assert document["soluteCount"] == 59
    alcl3 = next(item for item in document["solutes"] if item["solute"] == "AlCl3")
    assert alcl3["coefficients"]["c0"] == 221.6811
    assert alcl3["validRange"]["massFractionMax"] == 0.193556
    assert sum(1 for point in alcl3["points"] if point["usedInFit"]) == 21
    assert sum(1 for point in alcl3["points"] if not point["usedInFit"]) == 2
    cacl2 = next(item for item in document["solutes"] if item["solute"] == "CaCl2")
    assert cacl2["validRange"]["temperatureMaxC"] == 100
    assert cacl2["validRange"]["massFractionMax"] == 0.5132
    hcl = next(item for item in document["solutes"] if item["solute"] == "HCl")
    assert hcl["coefficients"]["c0"] == -80.0605
    assert hcl["validRange"]["temperatureMinC"] == -5
    hcn = next(item for item in document["solutes"] if item["solute"] == "HCN")
    assert hcn["coefficients"]["c0"] == 255.8148
    cucl2 = next(item for item in document["solutes"] if item["solute"] == "CuCl2")
    assert cucl2["coefficients"]["c0"] == 1868.499
    gaps = tuple(
        (
            item["solute"],
            item["statistics"]["printedRows"],
            item["statistics"]["declaredRows"],
        )
        for item in document["solutes"]
        if item["statistics"]["printedRows"] != item["statistics"]["declaredRows"]
    )
    # The inconsistent block often outnumbers the footer. The rows stay in the extract.
    assert gaps == (
        ("CuCl2", 134, 119),
        ("HNO3", 479, 478),
        ("NaBr", 160, 159),
        ("NH4NO3", 163, 188),
    )
    nahso3 = next(item for item in document["solutes"] if item["solute"] == "NaHSO3")
    divided = next(
        point
        for point in nahso3["points"]
        if point.get("molality") == 0.0483 and point.get("temperatureC") == 30
    )
    assert divided["temperatureC"] == 30
    assert divided["massFraction"] == 0.005
    assert "apparentVolumeExpM3Kg" in divided["overflow"]
