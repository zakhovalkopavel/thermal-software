"""Zemaitis Surya tables → parameter records, and the formula list."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from heat_treatment_data.zemaitis_parameter_tables import ZemaitisParameterTables
from heat_treatment_ocr.zemaitis_formula_list import ZemaitisFormulaList
from references import RefKey

_PITZER = """
species \\beta_0 \\beta_1 C^\\phi Max m \\sigma
NaCl 0.0765 0.2664 0.00127 6 0.001
KCl 0.04835 0.2122 -0.00084 4.8 0.0005
HBr 0.1960 0.3564 0.00827 3 a
"""
_SCALED = """
Table 6: Inorganic Compounds of 2-1 Type
species 4/3 \\beta_0 4/3 \\beta_1 2^{5/2}/3 C^\\phi Max m \\sigma
\\text{CaCl}_2 0.4212 2.152 -0.00064 2.5 0.003
Table 11: 2-2 Electrolytes (b = 1.2, \\alpha_1 = 1.4, \\alpha_2 = 12.)
species \\beta_0 \\beta_1 \\beta_2 C^\\phi range \\sigma
MgSO4 0.2210 3.343 -37.23 0.0250 .006-3.0 0.004
"""
_BROMLEY = """
Table 1: B Values at 25°C Determined by the Method of Least Squares on Log Y to I=6.0
1-1 salts B kg/mole \\sigma 1-1 salts B kg/mole \\sigma
KCl 0.0240 0.0005 NaCl 0.0574 0.002
CaCl2 0.0948 0.005
I=3m Ca(NO3)2 0.0410 0.007
"""
_MEISSNER = """
1-1 electrolyte q maximum I
NaCl 2.23 a
CaCl2 2.40 d
"""
_CHEN = """
1-1 electrolyte \\tau_{m,ca} \\tau_{ca,m} \\sigma Max m
NaCl 8.885 -4.549 0.018 6.0
"""
_DERIV = """
species \\left(\\frac{\\partial \\beta_0}{\\partial T}\\right)_P \\times 10^4 \\times 10^4 \\times 10^5 Max. m
NaCl 7.159 7.005 -10.54 6.0
"""


def _by_solute(pages: dict[int, str], prop: str) -> dict[str, dict]:
    rows = [row for row in ZemaitisParameterTables.parse_pages(pages) if row["property"] == prop]
    return {row["solute"]: row for row in rows}


def test_pitzer_keeps_printed_beta_and_scaled_columns() -> None:
    rows = _by_solute({205: _PITZER, 208: _SCALED}, "pitzerBeta")
    nacl = rows["NaCl"]
    assert nacl["basis"]["ref"] == RefKey.Zemaitis1986.value
    assert nacl["basis"]["page"] == 205
    assert nacl["coefficients"]["beta0"] == 0.0765
    assert nacl["coefficients"]["cPhi"] == 0.00127
    assert nacl["coefficients"]["sigma"] == 0.001
    assert nacl["validRange"]["concentrationMax"] == 6
    assert nacl["property"] == "pitzerBeta"
    cacl2 = rows["CaCl2"]
    assert cacl2["coefficients"]["beta0"] == 0.4212
    assert cacl2["coefficients"]["beta1"] == 2.152
    assert "4/3" in cacl2["auxiliaries"]["columnHeader"]
    sulfate = rows["MgSO4"]
    assert sulfate["coefficients"]["beta2"] == -37.23
    assert sulfate["coefficients"]["cPhi"] == 0.0250
    assert sulfate["validRange"]["concentrationMax"] == 3.0
    assert sulfate["auxiliaries"]["molalityMin"] == 0.006
    assert "HBr" in rows
    assert "sigma" not in rows["HBr"]["coefficients"]
    assert rows["HBr"]["auxiliaries"]["sigmaQuality"] == "a"


def test_bromley_meissner_chen_and_derivative() -> None:
    pages = {195: _BROMLEY, 201: _MEISSNER, 214: _DERIV, 217: _CHEN}
    docs = ZemaitisParameterTables.parse_pages(pages)
    bromley = {row["solute"]: row for row in docs if row["property"] == "bromleyB"}
    assert bromley["NaCl"]["coefficients"]["B"] == 0.0574
    assert bromley["NaCl"]["coefficients"]["sigma"] == 0.002
    assert bromley["NaCl"]["validRange"]["concentrationMax"] == 6
    assert bromley["NaCl"]["validRange"]["temperatureMin"] == 298.15
    assert bromley["KCl"]["coefficients"]["B"] == 0.0240
    assert bromley["CaCl2"]["coefficients"]["B"] == 0.0948
    assert bromley["CaCl2"]["validRange"]["concentrationMax"] == 0
    assert bromley["Ca(NO3)2"]["coefficients"]["B"] == 0.0410
    meissner = {row["solute"]: row for row in docs if row["property"] == "meissnerQ"}
    assert meissner["NaCl"]["coefficients"]["q"] == 2.23
    assert meissner["NaCl"]["auxiliaries"]["maximumIKey"] == "a"
    assert meissner["CaCl2"]["auxiliaries"]["maximumIKey"] == "d"
    chen = {row["solute"]: row for row in docs if row["property"] == "chenTau"}
    assert chen["NaCl"]["coefficients"]["tauMca"] == 8.885
    assert chen["NaCl"]["coefficients"]["tauCam"] == -4.549
    deriv = {row["solute"]: row for row in docs if row["property"] == "pitzerBetaDerivative"}
    assert deriv["NaCl"]["coefficients"]["dBeta0dT"] == 7.159
    assert deriv["NaCl"]["coefficients"]["dCPhidT"] == -10.54
    assert deriv["NaCl"]["auxiliaries"]["printedTimes10To"] == [4, 4, 5]
    assert all(row["property"] != "waterActivity" for row in docs)


def test_formula_list_keeps_equation_number_and_page_map_link(tmp_path: Path) -> None:
    ocr = tmp_path / "ocr"
    ocr.mkdir()
    (ocr / "page-0096.ocr.json").write_text(
        json.dumps(
            {
                "blocks": [
                    {
                        "html": (
                            '<math display="block">\\Pi - ckT = 0 \\quad (4.51)</math>'
                        ),
                        "skipped": False,
                    },
                    {"html": "<math>a</math>", "skipped": False},
                ]
            }
        ),
        encoding="utf-8",
    )
    (tmp_path / "page-map.json").write_text(
        json.dumps(
            {
                "pairs": [
                    {
                        "method": "Pitzer",
                        "appendix": "4.4",
                        "equations": ["4.51"],
                        "formulaPdfPages": [96],
                    }
                ]
            }
        ),
        encoding="utf-8",
    )
    report = ZemaitisFormulaList.scan(ocr, tmp_path / "page-map.json")
    assert report["numberedCount"] == 1
    formula = report["formulas"][0]
    assert formula["equationNumber"] == "4.51"
    assert formula["pdfPage"] == 96
    assert formula["links"] == [{"method": "Pitzer", "appendix": "4.4"}]
    assert "(4.51)" not in formula["latex"]
    paths = ZemaitisFormulaList.write(ocr, tmp_path)
    assert paths["markdown"].is_file()
    assert "4.51" in paths["markdown"].read_text(encoding="utf-8")


def test_mounted_ocr_matches_printed_registry_rows() -> None:
    from heat_treatment_data.paths import ocr_report_dir

    ocr = ocr_report_dir() / "zemaitis-1986" / "ocr"
    if not (ocr / "page-0205.txt").is_file():
        pytest.skip("Zemaitis OCR is not mounted")
    docs = {
        (row["property"], row["solute"]): row
        for row in ZemaitisParameterTables.parse_dir(ocr)
    }
    nacl = docs[("pitzerBeta", "NaCl")]
    assert nacl["coefficients"]["beta0"] == 0.0765
    assert nacl["coefficients"]["beta1"] == 0.2664
    assert nacl["validRange"]["concentrationMax"] == 6
    cacl2 = docs[("pitzerBeta", "CaCl2")]
    assert cacl2["coefficients"]["beta0"] == 0.4212
    assert "4/3" in cacl2["auxiliaries"]["columnHeader"]
    assert docs[("pitzerBeta", "MgSO4")]["coefficients"]["beta2"] == -37.23
    assert docs[("bromleyB", "NaCl")]["coefficients"]["B"] == 0.0574
    assert docs[("bromleyB", "CaCl2")]["validRange"]["concentrationMax"] == 0
    assert docs[("meissnerQ", "NaCl")]["auxiliaries"]["maximumIKey"] == "a"
    assert docs[("chenTau", "NaCl")]["coefficients"]["tauMca"] == 8.885
    assert docs[("pitzerBetaDerivative", "NaCl")]["coefficients"]["dBeta0dT"] == 7.159
    report = ZemaitisFormulaList.scan(ocr)
    assert report["numberedCount"] > 0
    assert any(row["equationNumber"] == "4.51" for row in report["formulas"])

