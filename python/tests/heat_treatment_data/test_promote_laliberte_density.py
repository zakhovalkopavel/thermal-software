"""Per-solute Laliberté density datasets omit the calculated fit columns."""

from __future__ import annotations

import json
from pathlib import Path

import pytest

from heat_treatment_data.paths import ocr_report_dir
from heat_treatment_data.promote_laliberte_density import LaliberteDensityDataset
from heat_treatment_data.writers import KIND_DIRS, PROMOTED_KINDS
from references import RefKey

_OMITTED = {
    "apparentVolumeCalcM3Kg",
    "densityCalcKgM3",
    "densityResidualKgM3",
    "apparentVolumeResidualM3Kg",
    "densityResidualSquare",
    "waterDensityKgM3",
    "overflow",
}


def _document() -> dict:
    return {
        "ref": RefKey.LaliberteCooper2004.value,
        "solutes": [
            {
                "solute": "AlCl3",
                "pages": [2, 3],
                "equation": "App vol=(w+c2+c3*t)/(c0*w+c1)/e^(0.000001*(t+c4)^2)",
                "coefficients": {
                    "c0": 221.6811,
                    "c1": 160.896,
                    "c2": 0.151254,
                    "c3": 0.0025,
                    "c4": 1500.0,
                },
                "validRange": {
                    "temperatureMinC": 25.0,
                    "temperatureMaxC": 25.0,
                    "massFractionMin": 0.0023,
                    "massFractionMax": 0.193556,
                },
                "statistics": {
                    "averageDensityResidualKgM3": 0.1,
                    "Avg dens res": 0.1,
                    "No of points in corr": 21,
                    "No of inconsistent poin": 2,
                    "printedRows": 23,
                    "declaredRows": 23,
                },
                "references": [{"number": "23", "text": "Dolian"}],
                "points": [
                    {
                        "usedInFit": True,
                        "temperatureC": 25.0,
                        "massFraction": 0.0023,
                        "densityKgM3": 999.5,
                        "ref": "23",
                        "apparentVolumeExpM3Kg": -6.4e-05,
                        "apparentVolumeCalcM3Kg": 0.000131,
                        "densityCalcKgM3": 999.04,
                        "densityResidualKgM3": 0.447,
                        "apparentVolumeResidualM3Kg": -0.000195,
                        "densityResidualSquare": 0.2,
                        "waterDensityKgM3": 997.0449,
                    },
                    {
                        "usedInFit": False,
                        "temperatureC": 25.0,
                        "massFraction": 0.01,
                        "densityKgM3": 1000.0,
                        "ref": "23",
                        "inconsistentDensity": "!",
                        "overflow": ["#DIV/0!"],
                    },
                ],
            }
        ],
    }


def test_heat_treatment_build_does_not_own_solution_density() -> None:
    assert "solution-density-dataset" not in KIND_DIRS
    assert "solution-density-dataset" not in PROMOTED_KINDS


def test_record_keeps_measurements_and_drops_fit_columns() -> None:
    record = LaliberteDensityDataset.records(_document())[0]
    assert record["id"] == "AlCl3"
    assert LaliberteDensityDataset.file_name("AlCl3") == "AlCl3.json"
    assert record["basis"]["ref"] == RefKey.LaliberteCooper2004.value
    assert record["coefficients"]["c0"] == 221.6811
    assert record["statistics"]["correlationPointCount"] == 21
    assert record["statistics"]["inconsistentPointCount"] == 2
    assert "printedRows" not in record["statistics"]
    assert "Avg dens res" not in record["statistics"]
    row = record["rows"][0]
    assert row["densityKgM3"] == 999.5
    assert row["apparentVolumeExpM3Kg"] == -6.4e-05
    assert _OMITTED.isdisjoint(row)
    excluded = record["rows"][1]
    assert excluded["usedInFit"] is False
    assert excluded["inconsistentDensity"] == "!"
    assert "overflow" not in excluded


def test_file_name_is_the_printed_formula() -> None:
    assert LaliberteDensityDataset.file_name("(NH4)2SO4") == "(NH4)2SO4.json"
    assert LaliberteDensityDataset.file_name("Al2(SO4)3") == "Al2(SO4)3.json"


def test_report_promotes_every_solute_without_calculated_columns() -> None:
    report = ocr_report_dir() / "u2-laliberte-density" / "laliberte-cooper-2004-density.json"
    if not report.is_file():
        pytest.skip("Laliberté density report is not mounted")
    document = json.loads(Path(report).read_text(encoding="utf-8"))
    records = LaliberteDensityDataset.records(document)
    assert len(records) == document["soluteCount"]
    assert sum(len(record["rows"]) for record in records) == document["pointCount"]
    alcl3 = next(record for record in records if record["solute"] == "AlCl3")
    assert alcl3["pages"] == [2, 3]
    assert _OMITTED.isdisjoint(alcl3["rows"][0])
    assert alcl3["rows"][0]["apparentVolumeExpM3Kg"] == -6.4e-05
